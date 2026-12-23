import type { Expr, ExprOp } from "@ourform/schema";
import type { CompiledNode } from "@ourform/core";
import { picker } from "../picker";
import { icon, componentIcon } from "../icons";
import { button, element, componentTitle } from "../types";
import type { UI } from "../types";
import {
  activeControl,
  focusControl,
  rawExpression,
  inputField,
} from "./logic-ui";
const comparisons = ["eq", "neq", "gt", "gte", "lt", "lte", "empty"] as const;
export function valueKind(
  entry: CompiledNode | undefined,
): "number" | "boolean" | "string" {
  const schema = entry?.model.value?.jsonSchema?.(
    entry.node.properties ?? {},
  ) as { type?: unknown } | undefined;
  const types = Array.isArray(schema?.type) ? schema.type : [schema?.type];
  return types.includes("number") || types.includes("integer")
    ? "number"
    : types.includes("boolean")
      ? "boolean"
      : "string";
}
export function conditionRow(
  value: Expr,
): { field: string; op: string; values: Expr[] } | undefined {
  if (!Array.isArray(value)) return;
  if (value[0] === "or") {
    const rows = (value.slice(1) as Expr[]).map(conditionRow),
      first = rows[0];
    if (first && rows.every((r) => r?.op === "eq" && r.field === first.field))
      return {
        field: first.field,
        op: "oneOf",
        values: rows.flatMap((r) => r!.values),
      };
  }
  const reference = value[1];
  if (
    !comparisons.includes(value[0] as (typeof comparisons)[number]) ||
    !reference ||
    Array.isArray(reference) ||
    typeof reference !== "object" ||
    !("ref" in reference)
  )
    return;
  if (value.length !== (value[0] === "empty" ? 2 : 3)) return;
  // Expression comparisons must remain in the secondary view, not be stringified/lost.
  if (value.length === 3 && value[2] !== null && typeof value[2] === "object")
    return;
  return {
    field: reference.ref,
    op: value[0],
    values: value.length === 3 ? [value[2]!] : [],
  };
}
/** Draft-only singleton groups collapse; no new expression wire syntax. */
export function canonicalCondition(expr: Expr | undefined): Expr | undefined {
  if (!Array.isArray(expr) || (expr[0] !== "and" && expr[0] !== "or"))
    return expr;
  const children = (expr.slice(1) as Expr[])
    .map(canonicalCondition)
    .filter((child): child is Expr => child !== undefined);
  return children.length === 0
    ? expr[0] === "and"
    : children.length === 1
      ? children[0]
      : [expr[0], ...children];
}
export function fieldPicker(
  ui: UI,
  label: string,
  fields: readonly CompiledNode[],
  initial: string,
  change: (id: string) => void,
) {
  return picker(
    ui,
    label,
    fields.map((field) => ({
      value: field.node.id,
      label: componentTitle(ui, field.node),
    })),
    initial,
    change,
    element,
    (option, id) => {
      const entry = fields.find((field) => field.node.id === id);
      if (entry)
        option.prepend(
          icon(ui.document, componentIcon(entry.node.type), ui.icons),
        );
    },
  );
}
export function mountCondition(
  host: HTMLElement,
  ui: UI,
  initial: Expr | undefined,
  change: (expr: Expr | undefined) => void,
) {
  const fields = ui.form?.()?.nodes.filter((node) => node.model.value) ?? [];
  let current = initial;
  const friendly = element(ui.document, "div", "", "ofb-logic-conditions");
  host.replaceChildren(friendly);
  const raw = rawExpression(
    host,
    ui,
    initial,
    (next) => {
      current = next;
      change(next);
      draw();
    },
    true,
  );
  function publish() {
    const wire = canonicalCondition(current);
    raw.sync(wire);
    change(wire);
  }
  function replace(path: number[], value: Expr | undefined) {
    const update = (old: Expr | undefined, depth: number): Expr | undefined => {
      if (depth === path.length) return value;
      if (!Array.isArray(old)) return old;
      const next = [...old] as [ExprOp, ...Expr[]],
        index = path[depth]!;
      const child = update(next[index] as Expr, depth + 1);
      if (child === undefined) next.splice(index, 1);
      else next[index] = child;
      return next;
    };
    current = update(current, 0);
    publish();
  }
  const clause = (): Expr | undefined =>
    fields[0] ? ["eq", { ref: fields[0].node.id }, null] : undefined;
  function draw() {
    const focus = activeControl(friendly);
    friendly.replaceChildren();
    function render(
      value: Expr | undefined,
      path: number[],
      parent: HTMLElement,
    ) {
      const data = value === undefined ? undefined : conditionRow(value);
      if (data) {
        const line = element(ui.document, "div", "", "ofb-rule-row");
        ui._ofbStyle(
          line,
          "display",
          "flex",
          "gap",
          "8px",
          "align-items",
          "start",
          "flex-wrap",
          "wrap",
        );
        const entry = fields.find((field) => field.node.id === data.field),
          kind = valueKind(entry);
        const save = () => {
          const ref = { ref: data!.field };
          const result: Expr =
            data!.op === "oneOf"
              ? canonicalCondition([
                  "or",
                  ...data!.values.map((item): Expr => ["eq", ref, item]),
                ])!
              : data!.op === "empty"
                ? ["empty", ref]
                : [data!.op as ExprOp, ref, data!.values[0] ?? null];
          replace(path, result);
        };
        const field = fieldPicker(
          ui,
          ui.t("of.builder.conditionField"),
          fields,
          data.field,
          (id) => {
            data.field = id;
            data.op = "eq";
            data.values = [null];
            save();
            draw();
          },
        );
        field.input.dataset.logicControl = `${path}-field`;
        const ops = kind === "number" ? comparisons : ["eq", "neq", "empty"];
        const op = picker(
          ui,
          ui.t("of.builder.operator"),
          [...ops, "oneOf"].map((op) => ({
            value: op,
            label: ui.t(
              op === "oneOf" ? "ofb.logic.oneOf" : `of.builder.op.${op}`,
            ),
          })),
          data.op,
          (next) => {
            data.op = next;
            save();
            draw();
          },
          element,
        );
        op.input.dataset.logicControl = `${path}-op`;
        line.append(field.element, op.element);
        const config =
          entry?.node.properties?.options ??
          entry?.model.properties?.options?.default;
        const options = Array.isArray(config)
          ? config.filter(
              (item): item is { value: string; label: string } =>
                !!item &&
                typeof item === "object" &&
                typeof item.value === "string" &&
                typeof item.label === "string",
            )
          : undefined;
        const choices =
          options ??
          (kind === "boolean"
            ? [
                { value: "true", label: ui.t("ofb.yes") },
                { value: "false", label: ui.t("ofb.no") },
              ]
            : undefined);
        if (data.op !== "empty") {
          if (choices) {
            const selection = picker(
              ui,
              ui.t("of.builder.comparisonValue"),
              choices,
              String(data.values[0] ?? ""),
              (selected) => {
                const literal =
                  kind === "boolean" ? selected === "true" : selected;
                data.values =
                  data.op === "oneOf"
                    ? [
                        ...data.values.filter((value) => value !== literal),
                        literal,
                      ]
                    : [literal];
                save();
                draw();
              },
              element,
            );
            selection.input.dataset.logicControl = `${path}-value`;
            line.append(selection.element);
            if (data.op === "oneOf")
              for (const selected of data.values)
                line.append(
                  button(
                    ui,
                    ui.t("ofb.logic.removeValue", { value: String(selected) }),
                    () => {
                      data.values = data.values.filter(
                        (value) => value !== selected,
                      );
                      save();
                      draw();
                    },
                  ),
                );
          } else {
            const input = inputField(
              ui,
              ui.t(
                data.op === "oneOf"
                  ? "ofb.logic.listValues"
                  : "of.builder.comparisonValue",
              ),
              data.op === "oneOf"
                ? data.values.join(", ")
                : String(data.values[0] ?? ""),
              (text) => {
                data.values = (
                  data.op === "oneOf"
                    ? text.split(",").map((item) => item.trim())
                    : [text]
                ).map((item) =>
                  kind === "number"
                    ? item === ""
                      ? null
                      : Number(item)
                    : item,
                );
                save();
              },
            );
            input.input.dataset.logicControl = `${path}-value`;
            input.input.setAttribute(
              "type",
              kind === "number" && data.op !== "oneOf" ? "number" : "text",
            );
            line.append(input.wrapper);
          }
        }
        line.append(
          button(ui, ui.t("ofb.logic.removeCondition"), () => {
            replace(path, undefined);
            draw();
          }),
        );
        parent.append(line);
        return;
      }
      if (
        value === undefined ||
        typeof value === "boolean" ||
        (Array.isArray(value) && (value[0] === "and" || value[0] === "or"))
      ) {
        const group = element(ui.document, "fieldset", "", "ofb-logic-group");
        group.append(
          element(ui.document, "legend", ui.t("ofb.logic.conditions")),
        );
        const join = picker(
          ui,
          ui.t("of.builder.join"),
          ["and", "or", "always", "never"].map((value) => ({
            value,
            label: ui.t(
              value === "and"
                ? "of.builder.all"
                : value === "or"
                  ? "of.builder.any"
                  : `ofb.logic.${value}`,
            ),
          })),
          value === true
            ? "always"
            : value === false
              ? "never"
              : Array.isArray(value)
                ? value[0]
                : "and",
          (op) => {
            replace(
              path,
              op === "always"
                ? true
                : op === "never"
                  ? false
                  : [
                      op as "and" | "or",
                      ...(Array.isArray(value)
                        ? (value.slice(1) as Expr[])
                        : []),
                    ],
            );
            draw();
          },
          element,
        );
        join.input.dataset.logicControl = `${path}-join`;
        group.append(join.element);
        if (Array.isArray(value))
          (value.slice(1) as Expr[]).forEach((child, i) =>
            render(child, [...path, i + 1], group),
          );
        const add = (nested: boolean) => {
          const child = clause();
          if (!child) return;
          replace(path, [
            Array.isArray(value) ? value[0] : "and",
            ...(Array.isArray(value) ? (value.slice(1) as Expr[]) : []),
            nested ? ["and", child] : child,
          ]);
          draw();
        };
        if (typeof value !== "boolean")
          group.append(
            button(ui, ui.t("ofb.logic.addCondition"), () => add(false)),
            button(ui, ui.t("ofb.logic.addGroup"), () => add(true)),
          );
        if (path.length)
          group.append(
            button(ui, ui.t("ofb.logic.removeGroup"), () => {
              replace(path, undefined);
              draw();
            }),
          );
        parent.append(group);
        return;
      }
      parent.append(element(ui.document, "p", ui.t("ofb.complexExpression")));
    }
    render(current, [], friendly);
    if (conditionRow(current ?? true)) {
      const add = (nested: boolean) => {
        const next = clause();
        if (!next) return;
        current = ["and", current!, nested ? ["and", next] : next];
        publish();
        draw();
      };
      friendly.append(
        button(ui, ui.t("ofb.logic.addCondition"), () => add(false)),
        button(ui, ui.t("ofb.logic.addGroup"), () => add(true)),
      );
    }
    focusControl(friendly, focus);
  }
  draw();
}
