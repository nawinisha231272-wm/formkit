import type { Expr, LogicAction } from "@ourform/schema";
import { button, element } from "../types";
import type { UI } from "../types";
import { picker } from "../picker";
import { icon } from "../icons";
import { fieldPicker } from "./logic-condition";
import {
  inputField,
  rawExpression,
  activeControl,
  focusControl,
} from "./logic-ui";
const kinds: readonly LogicAction["action"][] = [
  "show",
  "hide",
  "enable",
  "disable",
  "require",
  "optional",
  "setReadOnly",
  "setProperty",
  "setValue",
  "clear",
  "calculate",
  "refreshOptions",
  "focus",
  "emit",
  "call",
];
/** Typed scalar literals, field references and the unchanged prefix expression format. */
export function valueEditor(
  host: HTMLElement,
  ui: UI,
  value: Expr,
  change: (value: Expr) => void,
) {
  let current = value,
    source = kind(value);
  const control = element(ui.document, "div");
  host.replaceChildren(control);
  const raw = rawExpression(host, ui, value, (next) => {
    current = next!;
    source = kind(current);
    change(current);
    draw();
  });
  function kind(expr: Expr) {
    return expr &&
      typeof expr === "object" &&
      !Array.isArray(expr) &&
      "ref" in expr
      ? "field"
      : expr === null || typeof expr !== "object"
        ? "literal"
        : "expressionSource";
  }
  const fields = ui.form?.()?.nodes.filter((node) => node.model.value) ?? [];
  function publish(next: Expr) {
    current = next;
    raw.sync(next);
    change(next);
  }
  function draw() {
    const focus = activeControl(control);
    control.replaceChildren();
    control.append(
      picker(
        ui,
        ui.t("ofb.logic.valueSource"),
        ["literal", "field", "expressionSource"].map((value) => ({
          value,
          label: ui.t(`ofb.logic.${value}`),
        })),
        source,
        (next) => {
          source = next;
          if (next === "field" && fields[0])
            publish({ ref: fields[0].node.id });
          if (next === "literal") publish("");
          draw();
          if (next === "expressionSource") {
            raw.details.open = true;
            raw.input.focus();
          }
        },
        element,
      ).element,
    );
    if (source === "field")
      control.append(
        fieldPicker(
          ui,
          ui.t("of.builder.conditionField"),
          fields,
          current &&
            typeof current === "object" &&
            !Array.isArray(current) &&
            "ref" in current
            ? current.ref
            : "",
          (id) => publish({ ref: id }),
        ).element,
      );
    if (source === "literal") {
      const type = current === null ? "null" : typeof current;
      control.append(
        picker(
          ui,
          ui.t("ofb.logic.literalType"),
          ["string", "number", "boolean", "null"].map((value) => ({
            value,
            label: ui.t(`ofb.logic.${value}`),
          })),
          type,
          (next) => {
            publish(
              next === "null"
                ? null
                : next === "boolean"
                  ? false
                  : next === "number"
                    ? 0
                    : "",
            );
            draw();
          },
          element,
        ).element,
      );
      if (type === "boolean")
        control.append(
          picker(
            ui,
            ui.t("ofb.logic.value"),
            [
              { value: "true", label: ui.t("ofb.yes") },
              { value: "false", label: ui.t("ofb.no") },
            ],
            String(current),
            (next) => publish(next === "true"),
            element,
          ).element,
        );
      else if (type !== "null") {
        const field = inputField(
          ui,
          ui.t("ofb.logic.value"),
          String(current ?? ""),
          (text) =>
            publish(
              type === "number" ? (text === "" ? null : Number(text)) : text,
            ),
        );
        field.input.setAttribute("type", type === "number" ? "number" : "text");
        control.append(field.wrapper);
      }
    }
    focusControl(control, focus);
  }
  draw();
}
export function mountActions(
  host: HTMLElement,
  ui: UI,
  initial: readonly LogicAction[],
  change: (actions: LogicAction[]) => void,
) {
  let actions = [...initial];
  const form = ui.form?.(),
    fields = form?.nodes ?? [];
  const first =
    fields.find((entry) => entry.model.value)?.node.id ??
    fields[0]?.node.id ??
    "";
  const publish = () => change([...actions]);
  function defaultAction(
    kind: LogicAction["action"],
    target = first,
  ): LogicAction {
    if (kind === "call")
      return {
        action: kind,
        function:
          Object.keys(ui.engine.functions).find(
            (name) => !ui.engine.functions[name]?.pure,
          ) ??
          Object.keys(ui.engine.functions)[0] ??
          "",
        args: [],
      };
    if (kind === "emit") return { action: kind, name: "" };
    if (kind === "setReadOnly") return { action: kind, target, value: true };
    if (kind === "setProperty")
      return {
        action: kind,
        target,
        property: "label",
        value: form?.byId[target]?.node.label ?? "",
      };
    if (kind === "setValue") return { action: kind, target, value: null };
    if (kind === "calculate") return { action: kind, target, expr: null };
    return { action: kind, target };
  }
  function move(from: number, to: number) {
    if (to < 0 || to >= actions.length || from === to) return;
    const next = [...actions];
    next.splice(to, 0, next.splice(from, 1)[0]!);
    actions = next;
    publish();
    draw();
    host
      .querySelector<HTMLElement>(
        `[data-logic-action="${to}"] [data-action-handle]`,
      )
      ?.focus();
  }
  function draw() {
    const focus = activeControl(host);
    host.replaceChildren();
    actions.forEach((initial, index) => {
      let action = initial;
      const row = element(ui.document, "fieldset", "", "ofb-logic-group");
      row.dataset.logicAction = String(index);
      row.append(
        element(
          ui.document,
          "legend",
          ui.t("ofb.logic.actionNumber", { index: index + 1 }),
        ),
      );
      const save = (next: LogicAction) => {
        action = next;
        actions[index] = next;
        publish();
      };
      const handle = button(
        ui,
        ui.t("ofb.logic.moveAction", { index: index + 1 }),
        () => {},
      );
      handle.replaceChildren(icon(ui.document, "move", ui.icons));
      handle.dataset.actionHandle = "";
      handle.dataset.logicControl = `action-${index}-handle`;
      handle.setAttribute("aria-keyshortcuts", "Alt+ArrowUp Alt+ArrowDown");
      handle.onkeydown = (event) => {
        if (event.altKey && ["ArrowUp", "ArrowDown"].includes(event.key)) {
          event.preventDefault();
          event.stopPropagation();
          move(index, index + (event.key === "ArrowUp" ? -1 : 1));
        }
      };
      let drag:
        | { pointer: number; y: number; destination: number; moved: boolean }
        | undefined;
      const clearDrag = () => {
        const previous = drag;
        drag = undefined;
        if (previous && handle.hasPointerCapture(previous.pointer))
          handle.releasePointerCapture(previous.pointer);
        row.removeAttribute("data-dragging");
      };
      handle.onpointerdown = (event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        handle.focus();
        drag = {
          pointer: event.pointerId,
          y: event.clientY,
          destination: index,
          moved: false,
        };
        handle.setPointerCapture(event.pointerId);
      };
      handle.onpointermove = (event) => {
        if (!drag || event.pointerId !== drag.pointer) return;
        drag.moved ||= Math.abs(event.clientY - drag.y) > 4;
        if (!drag.moved) return;
        row.dataset.dragging = "true";
        const rows = [
          ...host.querySelectorAll<HTMLElement>(":scope > [data-logic-action]"),
        ];
        drag.destination = rows.reduce((result, node, i) => {
          const rect = node.getBoundingClientRect();
          return event.clientY >= rect.top + rect.height / 2 ? i : result;
        }, 0);
      };
      handle.onpointerup = (event) => {
        if (!drag || drag.pointer !== event.pointerId) return;
        const { moved, destination } = drag;
        clearDrag();
        if (moved) move(index, destination);
      };
      handle.onpointercancel = clearDrag;
      handle.onlostpointercapture = clearDrag;
      row.append(
        handle,
        picker(
          ui,
          ui.t("ofb.logic.action"),
          kinds.map((value) => ({
            value,
            label: ui.t(`ofb.logic.action.${value}`),
          })),
          action.action,
          (kind) => {
            save(
              defaultAction(
                kind as LogicAction["action"],
                "target" in action ? action.target : first,
              ),
            );
            draw();
          },
          element,
        ).element,
      );
      if ("target" in action) {
        const valueOnly = [
          "setValue",
          "clear",
          "calculate",
          "require",
          "optional",
          "refreshOptions",
          "focus",
        ].includes(action.action);
        row.append(
          fieldPicker(
            ui,
            ui.t("ofb.logic.target"),
            fields.filter((entry) => !valueOnly || entry.model.value),
            action.target,
            (target) => {
              if ("target" in action) save({ ...action, target });
              draw();
            },
          ).element,
        );
      }
      if (action.action === "setReadOnly")
        row.append(
          picker(
            ui,
            ui.t("ofb.logic.readOnly"),
            [
              { value: "true", label: ui.t("ofb.yes") },
              { value: "false", label: ui.t("ofb.no") },
            ],
            String(action.value),
            (value) => {
              if (action.action === "setReadOnly")
                save({ ...action, value: value === "true" });
            },
            element,
          ).element,
        );
      if (action.action === "setProperty") {
        const target = form?.byId[action.target];
        const properties = [
          ...new Set([
            ...(target?.model.logicSettable ?? []),
            ...Object.entries(target?.model.properties ?? {})
              .filter(([, property]) => property.logicSettable)
              .map(([key]) => `properties.${key}`),
          ]),
        ];
        row.append(
          picker(
            ui,
            ui.t("ofb.logic.property"),
            properties.map((value) => ({ value, label: value })),
            action.property,
            (property) => {
              if (action.action === "setProperty")
                save({ ...action, property });
            },
            element,
          ).element,
        );
      }
      if (
        action.action === "setValue" ||
        action.action === "setProperty" ||
        action.action === "calculate"
      ) {
        const value = element(ui.document, "div");
        valueEditor(
          value,
          ui,
          action.action === "calculate" ? action.expr : action.value,
          (expr) => {
            if (action.action === "calculate") save({ ...action, expr });
            else if (
              action.action === "setValue" ||
              action.action === "setProperty"
            )
              save({ ...action, value: expr });
          },
        );
        row.append(value);
      }
      if (action.action === "emit" || action.action === "call") {
        if (action.action === "call")
          row.append(
            picker(
              ui,
              ui.t("ofb.logic.function"),
              Object.keys(ui.engine.functions).map((value) => ({
                value,
                label: value,
              })),
              action.function,
              (value) => {
                if (action.action === "call")
                  save({ ...action, function: value });
              },
              element,
            ).element,
          );
        else
          row.append(
            inputField(
              ui,
              ui.t("ofb.logic.eventName"),
              action.name,
              (value) => {
                if (action.action === "emit") save({ ...action, name: value });
              },
            ).wrapper,
          );
        const value = element(ui.document, "div");
        if (action.action === "emit")
          valueEditor(value, ui, action.payload ?? null, (payload) => {
            if (action.action === "emit") save({ ...action, payload });
          });
        else {
          const error = element(ui.document, "p");
          error.hidden = true;
          error.setAttribute("role", "status");
          const args = inputField(
            ui,
            ui.t("ofb.logic.arguments"),
            JSON.stringify(action.args ?? []),
            (text) => {
              try {
                const args: unknown = JSON.parse(text);
                if (!Array.isArray(args))
                  throw new Error(ui.t("ofb.logic.arguments"));
                // The root compiler validates every argument and its references before committing.
                if (action.action === "call")
                  save({ ...action, args: args as Expr[] });
                error.hidden = true;
              } catch (cause) {
                error.hidden = false;
                error.textContent = ui.t("ofb.logic.invalid", {
                  message:
                    cause instanceof Error ? cause.message : String(cause),
                });
              }
            },
            "textarea",
          );
          value.append(args.wrapper, error);
        }
        row.append(value);
      }
      row.append(
        button(ui, ui.t("ofb.logic.removeAction"), () => {
          actions.splice(index, 1);
          publish();
          draw();
        }),
      );
      host.append(row);
    });
    host.append(
      button(ui, ui.t("ofb.logic.addAction"), () => {
        actions.push(defaultAction("show"));
        publish();
        draw();
      }),
    );
    focusControl(host, focus);
  }
  draw();
}
