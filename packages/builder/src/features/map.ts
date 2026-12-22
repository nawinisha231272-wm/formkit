import type { Diagnostic } from "@ourform/schema";
import { button, element, componentTitle } from "../types";
import type { UI } from "../types";
import { logicUI, activeControl, focusControl } from "./logic-ui";
/** A keyboard-readable view of the compiler's indexes, not a second rule evaluator. */
export function mountMap(
  host: HTMLElement,
  base: UI,
  selectRule: (id: string) => void,
) {
  const ui = logicUI(base);
  let previous: unknown, selection: string | undefined;
  const update = (
    selected?: string,
    draftDiagnostics: readonly Diagnostic[] = [],
  ) => {
    const definition = ui.builder.getState().definition;
    const key = JSON.stringify([definition, selected, draftDiagnostics]);
    if (key === previous) return;
    previous = key;
    selection = selected;
    const focus = activeControl(host);
    host.replaceChildren(
      element(ui.document, "p", ui.t("ofb.logic.mapDescription")),
    );
    const compiled = ui.engine.compile(definition);
    const form = compiled.ok ? compiled.form : undefined;
    const field = (id: string) => {
      const entry = form?.byId[id],
        label = entry ? componentTitle(ui, entry.node) : id;
      const control = button(ui, label, () => {
        ui.reveal?.(id);
        ui.edit?.(id);
      });
      control.title = ui.t("ofb.logic.openField", { label });
      control.dataset.logicControl = `field-${id}`;
      return control;
    };
    const list = element(ui.document, "ul", "", "ofb-logic-map");
    ui._ofbStyle(
      list,
      "list-style",
      "none",
      "padding",
      "0",
      "display",
      "grid",
      "gap",
      "16px",
    );
    for (const rule of definition.logic ?? []) {
      const row = element(ui.document, "li");
      row.dataset.mapRule = rule.id;
      row.setAttribute("aria-current", String(rule.id === selection));
      ui._ofbStyle(
        row,
        "display",
        "grid",
        "gap",
        "8px",
        "padding",
        "12px",
        "border",
        "1px solid var(--ofb-border)",
        "border-radius",
        "var(--ofb-radius)",
        "background",
        rule.id === selection ? "var(--ofb-accent-soft)" : "var(--ofb-surface)",
        "opacity",
        rule.enabled === false ? ".7" : "1",
      );
      const reads = element(ui.document, "div");
      reads.append(element(ui.document, "small", ui.t("ofb.logic.reads")));
      for (const id of form?.logic?.ruleReads?.[rule.id] ?? [])
        reads.append(field(id));
      const choose = button(ui, rule.name || rule.id, () =>
        selectRule(rule.id),
      );
      choose.title = ui.t("ofb.logic.openRule", { name: rule.name || rule.id });
      choose.dataset.logicControl = `map-rule-${rule.id}`;
      choose.setAttribute("aria-pressed", String(rule.id === selection));
      const actions = element(ui.document, "ul");
      actions.setAttribute("aria-label", ui.t("ofb.logic.targets"));
      for (const action of [
        ...rule.then,
        ...(Array.isArray(rule.otherwise) ? rule.otherwise : []),
      ]) {
        const item = element(
          ui.document,
          "li",
          ui.t(`ofb.logic.action.${action.action}`),
        );
        if ("target" in action) item.append(field(action.target));
        else
          item.append(
            element(
              ui.document,
              "span",
              `: ${action.action === "call" ? action.function : action.name}`,
            ),
          );
        actions.append(item);
      }
      row.append(reads, choose, actions);
      if (rule.enabled === false)
        row.append(element(ui.document, "small", ui.t("ofb.logic.off")));
      if (
        !rule.then.length &&
        (!Array.isArray(rule.otherwise) || !rule.otherwise.length)
      )
        row.append(element(ui.document, "small", ui.t("ofb.logic.unused")));
      list.append(row);
    }
    host.append(list);
    function edges(
      title: string,
      values: readonly { source: string; target: string; label: string }[],
    ) {
      const details = element(ui.document, "details");
      details.append(element(ui.document, "summary", ui.t(title)));
      const rows = element(ui.document, "ul");
      for (const edge of values) {
        const row = element(ui.document, "li");
        row.append(
          field(edge.source),
          element(ui.document, "span", ` → ${edge.label} → `),
          field(edge.target),
        );
        rows.append(row);
      }
      if (!values.length)
        details.append(element(ui.document, "p", ui.t("ofb.logic.noEdges")));
      details.append(rows);
      host.append(details);
    }
    edges(
      "ofb.logic.valueEdges",
      (form?.logic?.edges ?? []).map((edge) => ({
        ...edge,
        label:
          definition.logic?.find((rule) => rule.id === edge.ruleId)?.name ||
          edge.ruleId,
      })),
    );
    edges(
      "ofb.logic.legacyEdges",
      form?.nodes.flatMap((entry) =>
        Object.entries(entry.expressions).flatMap(([name, expression]) =>
          (expression?.dependencies ?? []).map((source) => ({
            source,
            target: entry.node.id,
            label: name,
          })),
        ),
      ) ?? [],
    );
    const issues = [...compiled.diagnostics, ...draftDiagnostics];
    host.append(element(ui.document, "h4", ui.t("ofb.logic.issues")));
    if (!issues.length)
      host.append(element(ui.document, "p", ui.t("ofb.logic.noIssues")));
    for (const issue of issues)
      host.append(element(ui.document, "p", `${issue.code}: ${issue.message}`));
    focusControl(host, focus);
  };
  return { update };
}
