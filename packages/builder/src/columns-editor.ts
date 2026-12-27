import { UpdateComponent } from "@ourform/builder-core";
import { componentChildren } from "@ourform/schema";
import type { ComponentColumn, ComponentNode } from "@ourform/schema";
import { choiceMessage } from "./choice-editor";
import { button, element } from "./types";
import type { UI } from "./types";

function all(nodes: ComponentNode[]): ComponentNode[] {
  return nodes.flatMap((node) => [node, ...all(componentChildren(node))]);
}

function find(ui: UI, id: string): ComponentNode | undefined {
  return all(ui.builder.getState().definition.components).find(
    (entry) => entry.id === id,
  );
}

/** Edit Columns widths/count while retaining each column's exact child array. */
export function renderColumnsEditor(
  host: HTMLElement,
  ui: UI,
  selected: string,
): void {
  const message = choiceMessage(ui.t);
  const node = find(ui, selected);
  if (node?.type !== "columns" || !node.columns) return;
  let group = host.querySelector<HTMLElement>('[data-property-group="Layout"]');
  if (!group) {
    group = element(ui.document, "fieldset");
    group.dataset.propertyGroup = "Layout";
    group.append(element(ui.document, "legend", message("ofb.group.Layout")));
    host.append(group);
  }
  const editor = element(ui.document, "section", "", "ofb-choice-editor");
  editor.dataset.columnsEditor = "";
  const heading = element(ui.document, "h3", message("ofb.columns"));
  const rows = element(ui.document, "div", "", "ofb-choice-rows");
  const alert = element(ui.document, "p", "", "ofb-choice-problem");
  alert.setAttribute("role", "alert");
  const currentColumns = () => find(ui, selected)?.columns ?? [];
  const fail = (reason: string) => {
    alert.textContent = reason;
    ui.propertyIssue?.("JSON", reason);
    ui.announce(reason);
  };
  const update = (
    columns: NonNullable<ComponentNode["columns"]>,
    focus?: { control: "width" | "remove"; index: number },
  ) => {
    if (
      columns.length < 1 ||
      columns.length > 12 ||
      columns.reduce((sum, column) => sum + column.width, 0) !== 12
    ) {
      fail(message("ofb.columnsTotal"));
      return;
    }
    const current = find(ui, selected);
    if (!current) return;
    const diagnostics = ui.dispatch(
      new UpdateComponent(selected, { ...current, columns }),
    );
    const error = diagnostics.find(
      (diagnostic) => diagnostic.severity === "error",
    );
    if (error) {
      fail(error.message);
      return;
    }
    alert.textContent = "";
    ui.propertyIssue?.("JSON", undefined);
    draw();
    if (focus) {
      const attribute =
        focus.control === "width" ? "data-column-width" : "data-column-remove";
      rows
        .querySelector<HTMLElement>(`[${attribute}="${focus.index}"]`)
        ?.focus();
    }
  };
  const draw = () => {
    rows.replaceChildren();
    currentColumns().forEach((column, index, columns) => {
      const row = element(ui.document, "div", "", "ofb-choice-row");
      const caption = element(
        ui.document,
        "label",
        message("ofb.columnWidth", { index: index + 1 }),
        "of-builder-property",
      );
      const field = element(ui.document, "input");
      field.type = "number";
      field.min = "1";
      field.max = "12";
      field.step = "1";
      field.value = String(column.width);
      field.dataset.columnWidth = String(index);
      field.className = "ofb-primitive";
      field.dataset.ofbPrimitive = "Input";
      field.addEventListener(
        "change",
        () => {
          const width = Number(field.value);
          if (!Number.isInteger(width) || width < 1 || width > 12) {
            fail(message("ofb.columnsWidth"));
            return;
          }
          const delta = width - column.width;
          const balance = columns.findIndex(
            (entry, at) =>
              at !== index &&
              entry.width - delta >= 1 &&
              entry.width - delta <= 12,
          );
          if (balance < 0) {
            fail(message("ofb.columnsTotal"));
            return;
          }
          const next = columns.map((entry) => ({
            ...entry,
            components: entry.components,
          }));
          next[index] = {
            ...next[index]!,
            width: width as ComponentColumn["width"],
          };
          next[balance] = {
            ...next[balance]!,
            width: (next[balance]!.width - delta) as ComponentColumn["width"],
          };
          update(next, { control: "width", index });
        },
        { signal: ui.signal },
      );
      caption.append(field);
      row.append(caption);
      const remove = button(
        ui,
        message("ofb.removeColumn", { index: index + 1 }),
        () => {
          if (column.components.length) {
            fail(message("ofb.columnOccupied", { index: index + 1 }));
            return;
          }
          if (columns.length <= 1) {
            fail(message("ofb.columnsMinimum"));
            return;
          }
          const target = index === 0 ? 1 : index - 1;
          const next = columns
            .filter((_, at) => at !== index)
            .map((entry) => ({ ...entry, components: entry.components }));
          const targetAfterRemoval = index === 0 ? 0 : target;
          next[targetAfterRemoval] = {
            ...next[targetAfterRemoval]!,
            width: (next[targetAfterRemoval]!.width +
              column.width) as ComponentColumn["width"],
          };
          update(next, {
            control: "remove",
            index: targetAfterRemoval,
          });
        },
      );
      remove.dataset.columnRemove = String(index);
      row.append(remove);
      rows.append(row);
    });
  };
  const add = button(ui, message("ofb.addColumn"), () => {
    const columns = currentColumns();
    const source = columns.reduce(
      (largest, column, index) =>
        column.width > columns[largest]!.width ? index : largest,
      0,
    );
    if (columns[source]!.width <= 1) {
      fail(message("ofb.columnsTotal"));
      return;
    }
    const next = columns.map((column) => ({
      ...column,
      components: column.components,
    }));
    next[source] = {
      ...next[source]!,
      width: (next[source]!.width - 1) as ComponentColumn["width"],
    };
    next.push({ width: 1, components: [] });
    update(next);
  });
  editor.append(heading, rows, alert, add);
  group.append(editor);
  draw();
}
