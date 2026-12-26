import { componentChildren } from "@ourform/schema";
import { UpdateProperty } from "@ourform/builder-core";
import type { PanelProperty } from "@ourform/builder-core";
import { defaultMessage } from "@ourform/sdk";
import type { ComponentNode } from "@ourform/schema";
import type { UI } from "./types";

type Choice = { value: string; label: string };
type FocusTarget =
  | { row: number; control: "label" | "value" | "up" | "down" }
  | { control: "add" };
type ChoiceTools = {
  element: typeof import("./types").element;
  button: typeof import("./types").button;
};

const english: Readonly<Record<string, string>> = {
  "ofb.options": "Choices",
  "ofb.choiceLabel": "Label",
  "ofb.choiceValue": "Value",
  "ofb.choiceAdvanced": "Advanced value",
  "ofb.choiceGroup": "Choice {index}",
  "ofb.choiceLabelAccessible": "Choice {index} label",
  "ofb.choiceValueAccessible": "Choice {index} value",
  "ofb.choiceEmpty": "Each choice needs a label and value.",
  "ofb.choiceDuplicate": "Choice values must be unique.",
  "ofb.moveChoiceUp": "Move choice {index} up",
  "ofb.moveChoiceDown": "Move choice {index} down",
  "ofb.removeChoice": "Remove choice {index}",
  "ofb.defaultChoice": "Default choice",
  "ofb.noDefault": "No default",
  "ofb.addChoice": "Add choice",
  "ofb.newChoice": "Option",
  "ofb.pasteChoices": "Paste choices",
  "ofb.importChoices": "Import choices",
  "ofb.rawOptions": "Edit raw choices",
};

function choiceMessage(base: UI["t"]): UI["t"] {
  return (key, params) => {
    const translated = base(key, params);
    const template = translated === key ? english[key] : translated;
    return template
      ? template.replace(/\{([A-Za-z0-9_]+)\}/g, (match, name: string) =>
          params?.[name] === undefined ? match : String(params[name]),
        )
      : defaultMessage(key, params);
  };
}

function choiceValue(label: string, index: number): string {
  const starter = label.trim().match(/^Option\s+(\d+)$/i);
  if (starter) return `option${starter[1]}`;
  const value = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return value || `option_${index + 1}`;
}

function find(nodes: ComponentNode[], id: string): ComponentNode | undefined {
  for (const node of nodes) {
    if (node.id === id) return node;
    const children = find(componentChildren(node), id);
    if (children) return children;
  }
  return undefined;
}

export function choiceEditor(
  inherited: UI,
  property: PanelProperty,
  selected: string,
  tools: ChoiceTools,
): HTMLElement {
  const ui = { ...inherited, t: choiceMessage(inherited.t) };
  const { element, button } = tools;
  const host = element(ui.document, "section", "", "ofb-choice-editor");
  host.dataset.choiceEditor = "choices";
  const title = element(ui.document, "h3", ui.t("ofb.options"));
  const rows = element(ui.document, "div", "", "ofb-choice-rows");
  const problem = element(ui.document, "p", "", "ofb-choice-problem");
  problem.setAttribute("role", "alert");
  let data: Choice[] = Array.isArray(property.value)
    ? property.value.filter(
        (choice): choice is Choice =>
          !!choice &&
          typeof choice === "object" &&
          typeof choice.value === "string" &&
          typeof choice.label === "string",
      )
    : [];
  const currentNode = () =>
    find(ui.builder.getState().definition.components, selected);
  const fail = (message: string) => {
    problem.textContent = message;
    ui.propertyIssue?.(property.key, message);
    ui.announce(message);
  };
  const focusTarget = (target?: FocusTarget) => {
    if (!target) return;
    const control =
      "row" in target
        ? host.querySelector<HTMLElement>(
            `[data-choice-${target.control}="${target.row}"]`,
          )
        : host.querySelector<HTMLElement>("[data-choice-add]");
    control?.focus();
  };
  const commit = (next: unknown[], focus?: FocusTarget) => {
    const choices: Choice[] = [];
    for (const choice of next) {
      if (!choice || typeof choice !== "object" || Array.isArray(choice)) {
        fail(ui.t("ofb.choiceEmpty"));
        return;
      }
      const item = choice as Record<string, unknown>;
      if (typeof item.label !== "string" || typeof item.value !== "string") {
        fail(ui.t("ofb.choiceEmpty"));
        return;
      }
      choices.push({ label: item.label, value: item.value });
    }
    if (
      choices.some((choice) => !choice.label.trim() || !choice.value.trim())
    ) {
      fail(ui.t("ofb.choiceEmpty"));
      return;
    }
    const values = choices.map((choice) => choice.value.trim().toLowerCase());
    if (new Set(values).size !== values.length) {
      fail(ui.t("ofb.choiceDuplicate"));
      return;
    }
    const diagnostics = ui.dispatch(
      new UpdateProperty(selected, property.key, choices),
    );
    const error = diagnostics.find(
      (diagnostic) => diagnostic.severity === "error",
    );
    if (error) {
      fail(error.message);
      return;
    }
    const savedDefault = currentNode()?.defaultValue;
    if (
      typeof savedDefault === "string" &&
      !choices.some((choice) => choice.value === savedDefault)
    )
      ui.dispatch(new UpdateProperty(selected, "defaultValue", undefined));
    data = choices;
    problem.textContent = "";
    ui.propertyIssue?.(property.key, undefined);
    draw();
    focusTarget(focus);
  };
  const importChoices = (text: string) => {
    const parsed = text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, index) => {
        const columns = line.includes("\t")
          ? line.split("\t")
          : line.includes("|")
            ? line.split("|")
            : [line];
        const label = (columns[0] ?? "").trim();
        return {
          label,
          value: (columns[1] ?? choiceValue(label, index)).trim(),
        };
      });
    commit(
      parsed,
      parsed.length ? { row: 0, control: "label" } : { control: "add" },
    );
  };
  const draw = () => {
    rows.replaceChildren();
    data.forEach((choice, index) => {
      const row = element(ui.document, "div", "", "ofb-choice-row");
      row.setAttribute("role", "group");
      row.setAttribute(
        "aria-label",
        ui.t("ofb.choiceGroup", { index: index + 1 }),
      );
      const label = element(
        ui.document,
        "label",
        ui.t("ofb.choiceLabel"),
        "of-builder-property",
      );
      const caption = element(ui.document, "input");
      caption.type = "text";
      caption.value = choice.label;
      caption.dataset.ofbPrimitive = "Input";
      caption.className = "ofb-primitive";
      caption.dataset.choiceLabel = String(index);
      caption.setAttribute(
        "aria-label",
        ui.t("ofb.choiceLabelAccessible", { index: index + 1 }),
      );
      caption.addEventListener(
        "change",
        () => {
          const next = data.map((item, at) =>
            at === index
              ? {
                  label: caption.value,
                  value:
                    item.value === choiceValue(item.label, at)
                      ? choiceValue(caption.value, at)
                      : item.value,
                }
              : item,
          );
          commit(next);
        },
        { signal: ui.signal },
      );
      label.append(caption);
      row.append(label);

      const advanced = element(ui.document, "details", "", "ofb-choice-value");
      advanced.append(
        element(ui.document, "summary", ui.t("ofb.choiceAdvanced")),
      );
      const valueLabel = element(
        ui.document,
        "label",
        ui.t("ofb.choiceValue"),
        "of-builder-property",
      );
      const value = element(ui.document, "input");
      value.type = "text";
      value.value = choice.value;
      value.dataset.ofbPrimitive = "Input";
      value.className = "ofb-primitive";
      value.dataset.choiceValue = String(index);
      value.setAttribute(
        "aria-label",
        ui.t("ofb.choiceValueAccessible", { index: index + 1 }),
      );
      value.addEventListener(
        "change",
        () => {
          const next = data.map((item, at) =>
            at === index ? { ...item, value: value.value } : item,
          );
          commit(next);
        },
        { signal: ui.signal },
      );
      valueLabel.append(value);
      advanced.append(valueLabel);
      row.append(advanced);

      const move = (delta: number) => {
        const target = index + delta;
        if (target < 0 || target >= data.length) return;
        const next = [...data];
        [next[index], next[target]] = [next[target]!, next[index]!];
        commit(next, { row: target, control: delta < 0 ? "up" : "down" });
      };
      const up = button(
        ui,
        ui.t("ofb.moveChoiceUp", { index: index + 1 }),
        () => move(-1),
      );
      up.setAttribute("aria-disabled", String(index === 0));
      up.dataset.choiceMove = "up";
      up.dataset.choiceUp = String(index);
      row.append(up);
      const down = button(
        ui,
        ui.t("ofb.moveChoiceDown", { index: index + 1 }),
        () => move(1),
      );
      down.setAttribute("aria-disabled", String(index === data.length - 1));
      down.dataset.choiceMove = "down";
      down.dataset.choiceDown = String(index);
      row.append(down);
      const remove = button(
        ui,
        ui.t("ofb.removeChoice", { index: index + 1 }),
        () => {
          const next = data.filter((_, at) => at !== index);
          commit(
            next,
            next.length
              ? { row: Math.min(index, next.length - 1), control: "label" }
              : { control: "add" },
          );
        },
      );
      remove.dataset.choiceRemove = String(index);
      row.append(remove);
      rows.append(row);
    });

    const defaultNode = currentNode();
    if (defaultNode) {
      const defaultLabel = element(
        ui.document,
        "label",
        ui.t("ofb.defaultChoice"),
        "of-builder-property",
      );
      const defaultSelect = element(ui.document, "select");
      defaultSelect.dataset.ofbPrimitive = "Select";
      defaultSelect.className = "ofb-primitive";
      const blank = element(ui.document, "option", ui.t("ofb.noDefault"));
      blank.value = "";
      defaultSelect.append(blank);
      for (const choice of data) {
        const option = element(ui.document, "option", choice.label);
        option.value = choice.value;
        defaultSelect.append(option);
      }
      defaultSelect.value =
        typeof defaultNode.defaultValue === "string"
          ? defaultNode.defaultValue
          : "";
      defaultSelect.addEventListener(
        "change",
        () => {
          ui.dispatch(
            new UpdateProperty(
              selected,
              "defaultValue",
              defaultSelect.value || undefined,
            ),
          );
        },
        { signal: ui.signal },
      );
      defaultLabel.append(defaultSelect);
      rows.append(defaultLabel);
    }
  };

  const add = button(ui, ui.t("ofb.addChoice"), () => {
    const index = data.length;
    const label = `${ui.t("ofb.newChoice")} ${index + 1}`;
    commit([...data, { value: choiceValue(label, index), label }], {
      row: index,
      control: "label",
    });
  });
  add.dataset.choiceAdd = "";
  const pasteLabel = element(
    ui.document,
    "label",
    ui.t("ofb.pasteChoices"),
    "of-builder-property",
  );
  const paste = element(ui.document, "textarea");
  paste.rows = 3;
  paste.className = "ofb-primitive";
  paste.dataset.ofbPrimitive = "Input";
  paste.dataset.choicePaste = "";
  const pasteButton = button(ui, ui.t("ofb.importChoices"), () =>
    importChoices(paste.value),
  );
  pasteLabel.append(paste);
  const raw = element(ui.document, "details");
  raw.append(element(ui.document, "summary", ui.t("ofb.rawOptions")));
  const rawInput = element(ui.document, "textarea");
  rawInput.rows = 3;
  rawInput.className = "ofb-primitive";
  rawInput.value = JSON.stringify(data);
  rawInput.addEventListener(
    "change",
    () => {
      try {
        const value: unknown = JSON.parse(rawInput.value);
        if (!Array.isArray(value)) throw new Error(ui.t("ofb.choiceEmpty"));
        commit(value);
      } catch (cause) {
        fail(cause instanceof Error ? cause.message : String(cause));
      }
    },
    { signal: ui.signal },
  );
  raw.append(rawInput);
  host.append(title, rows, problem, add, pasteLabel, pasteButton, raw);
  draw();
  return host;
}
