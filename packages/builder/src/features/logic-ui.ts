import { defaultMessage } from "@ourform/sdk";
import { compileExpression } from "@ourform/core";
import { inspectJson } from "@ourform/schema";
import type { Expr } from "@ourform/schema";
import { element } from "../types";
import type { UI } from "../types";

const english: Readonly<Record<string, string>> = {
  "ofb.logic.rules": "Rules",
  "ofb.logic.search": "Find a rule",
  "ofb.logic.filter": "Filter rules",
  "ofb.logic.all": "All rules",
  "ofb.logic.visibility": "Visibility",
  "ofb.logic.values": "Values",
  "ofb.logic.validation": "Validation",
  "ofb.logic.data": "Data",
  "ofb.logic.new": "New rule",
  "ofb.logic.empty": "No rules yet. Add a rule to connect fields and actions.",
  "ofb.logic.noMatches": "No rules match these filters.",
  "ofb.logic.name": "Rule name",
  "ofb.logic.enabled": "Enabled",
  "ofb.logic.when": "When",
  "ofb.logic.if": "If",
  "ofb.logic.then": "Then",
  "ofb.logic.otherwise": "Otherwise",
  "ofb.logic.trigger": "Run this rule",
  "ofb.logic.change": "A field changes",
  "ofb.logic.load": "The form loads",
  "ofb.logic.submit": "The form is submitted",
  "ofb.logic.event": "A named event occurs",
  "ofb.logic.eventName": "Event name",
  "ofb.logic.refs": "Trigger fields (optional)",
  "ofb.logic.defaultRefs":
    "With no trigger fields selected, condition reads trigger the rule.",
  "ofb.logic.addRef": "Add trigger field",
  "ofb.logic.removeRef": "Remove trigger {label}",
  "ofb.logic.expression": "Condition expression",
  "ofb.logic.conditions": "Match these conditions",
  "ofb.logic.always": "Always",
  "ofb.logic.never": "Never",
  "ofb.logic.oneOf": "is one of",
  "ofb.logic.addCondition": "Add condition",
  "ofb.logic.addGroup": "Add group",
  "ofb.logic.removeCondition": "Remove condition",
  "ofb.logic.removeGroup": "Remove group",
  "ofb.logic.removeValue": "Remove value {value}",
  "ofb.logic.listValues": "Values, separated by commas",
  "ofb.logic.action": "Action",
  "ofb.logic.actionNumber": "Action {index}",
  "ofb.logic.moveAction": "Move action {index}",
  "ofb.logic.addAction": "Add action",
  "ofb.logic.removeAction": "Remove action",
  "ofb.logic.target": "Component",
  "ofb.logic.property": "Property",
  "ofb.logic.readOnly": "Read-only",
  "ofb.logic.valueSource": "Value source",
  "ofb.logic.value": "Value",
  "ofb.logic.literal": "Literal value",
  "ofb.logic.field": "Field value",
  "ofb.logic.expressionSource": "Expression",
  "ofb.logic.valueExpression": "Value expression",
  "ofb.logic.literalType": "Value type",
  "ofb.logic.string": "Text",
  "ofb.logic.number": "Number",
  "ofb.logic.boolean": "Yes / No",
  "ofb.logic.null": "Unset (null)",
  "ofb.logic.function": "Registered function",
  "ofb.logic.arguments": "Function arguments (expressions)",
  "ofb.logic.revert": "Revert this rule's contributions",
  "ofb.logic.none": "Leave the current state",
  "ofb.logic.actions": "Run other actions",
  "ofb.logic.otherwiseMode": "When the condition does not match",
  "ofb.logic.duplicate": "Duplicate rule",
  "ofb.logic.delete": "Delete rule",
  "ofb.logic.moveUp": "Move rule up",
  "ofb.logic.moveDown": "Move rule down",
  "ofb.logic.updated": "Updated {name}",
  "ofb.logic.created": "Added {name}",
  "ofb.logic.deleted": "Deleted {name}",
  "ofb.logic.conflict":
    "This rule changed outside the editor. Reload it before saving your draft.",
  "ofb.logic.reload": "Reload rule",
  "ofb.logic.draft": "Unsaved draft",
  "ofb.logic.invalid": "Fix this rule before continuing: {message}",
  "ofb.logic.test": "Test this rule",
  "ofb.logic.samples": "Sample values (field ids to JSON values)",
  "ofb.logic.payload": "Event payload (JSON)",
  "ofb.logic.runTest": "Run test",
  "ofb.logic.testing": "Testing rule…",
  "ofb.logic.testDisclosure":
    "Tests only this rule in an isolated session with legacy formulas. Other root rules, external services, custom validators and effect callbacks are excluded. Trusted adapters and declared-pure functions are used. Your form and preview are unchanged.",
  "ofb.logic.testNoChanges": "No state changes for these samples.",
  "ofb.logic.testChanges": "{count} state changes",
  "ofb.logic.before": "Before",
  "ofb.logic.after": "After",
  "ofb.logic.invalidSamples": "Enter an object of field ids and valid values.",
  "ofb.logic.map": "Dependency map",
  "ofb.logic.mapDescription":
    "Condition and action reads → rule → targets. Exact value edges are listed separately.",
  "ofb.logic.reads": "Reads",
  "ofb.logic.targets": "Actions",
  "ofb.logic.valueEdges": "Compiled value edges",
  "ofb.logic.legacyEdges": "Legacy expression dependencies",
  "ofb.logic.off": "Disabled",
  "ofb.logic.unused": "No actions",
  "ofb.logic.noEdges": "No dependency edges.",
  "ofb.logic.issues": "Logic issues",
  "ofb.logic.noIssues": "No logic issues.",
  "ofb.logic.openField": "Open {label}",
  "ofb.logic.openRule": "Open rule {name}",
  "ofb.logic.action.show": "Show",
  "ofb.logic.action.hide": "Hide",
  "ofb.logic.action.enable": "Enable",
  "ofb.logic.action.disable": "Disable",
  "ofb.logic.action.require": "Require",
  "ofb.logic.action.optional": "Make optional",
  "ofb.logic.action.setReadOnly": "Set read-only",
  "ofb.logic.action.setProperty": "Set property",
  "ofb.logic.action.setValue": "Set value",
  "ofb.logic.action.clear": "Clear value",
  "ofb.logic.action.calculate": "Calculate value",
  "ofb.logic.action.refreshOptions": "Refresh options",
  "ofb.logic.action.focus": "Focus",
  "ofb.logic.action.emit": "Emit event",
  "ofb.logic.action.call": "Call function",
  "ofb.writeExpression": "Write as expression",
  "ofb.complexExpression":
    "This expression is available in the expression view below.",
};
export function logicUI(ui: UI): UI {
  return {
    ...ui,
    t: (key, params) => {
      const translated = ui.t(key, params);
      if (translated !== key) return translated;
      const text = english[key];
      return text
        ? text.replace(/\{(\w+)\}/g, (match, name: string) =>
            params?.[name] === undefined ? match : String(params[name]),
          )
        : defaultMessage(key, params);
    },
  };
}
export function inputField(
  ui: UI,
  label: string,
  value: string,
  save: (value: string) => void,
  tag: "input" | "textarea" = "input",
) {
  const wrapper = element(ui.document, "label", label, "ofb-logic-input");
  const input = element(ui.document, tag);
  input.className = "ofb-primitive";
  input.dataset.ofbPrimitive = "Input";
  input.value = value;
  input.oninput = () => save(input.value);
  if (tag === "textarea") input.spellcheck = false;
  wrapper.append(input);
  return { wrapper, input };
}
export function focusControl(host: HTMLElement, name: string | undefined) {
  if (!name) return;
  const control = [
    ...host.querySelectorAll<HTMLElement>("[data-logic-control]"),
  ].find((el) => el.dataset.logicControl === name);
  if (!control) return;
  if (control.getAttribute("role") === "combobox")
    control.dataset.ofbSuppressPickerOpen = "true";
  try {
    control.focus();
  } finally {
    // HTMLElement.focus() dispatches focus synchronously when it changes focus,
    // but is a no-op when the control is already active or cannot receive focus.
    // In either case, the suppression is only for this restoration attempt.
    delete control.dataset.ofbSuppressPickerOpen;
  }
}
export function activeControl(host: HTMLElement) {
  const active = (host.getRootNode() as Document | ShadowRoot)
    .activeElement as HTMLElement | null;
  return active && host.contains(active)
    ? active.dataset.logicControl
    : undefined;
}
export function expressionIssue(ui: UI, value: unknown): string | undefined {
  const unsafe = inspectJson(value);
  if (unsafe.length) return unsafe.map((d) => d.message).join(" · ");
  const form = ui.form?.();
  return (
    compileExpression(value, {
      byRef: (id) => (form?.byId[id] ? [id] : undefined),
      byPath: (path) =>
        form?.nodes
          .filter(
            (entry) => JSON.stringify(entry.path) === JSON.stringify(path),
          )
          .map((entry) => entry.node.id),
      functions: ui.engine.functions,
    })
      .diagnostics.filter((d) => d.severity === "error")
      .map((d) => d.message)
      .join(" · ") || undefined
  );
}
/** Invalid JSON/Expr remains local; only safe, valid expressions reach the rule draft. */
export function rawExpression(
  host: HTMLElement,
  ui: UI,
  value: Expr | undefined,
  change: (value: Expr | undefined) => void,
  optional = false,
) {
  const details = element(ui.document, "details");
  details.append(element(ui.document, "summary", ui.t("ofb.writeExpression")));
  const error = element(ui.document, "p");
  error.hidden = true;
  error.setAttribute("role", "status");
  const field = inputField(
    ui,
    ui.t("ofb.logic.expression"),
    value === undefined ? "" : JSON.stringify(value),
    (text) => {
      try {
        const next: unknown =
          optional && !text.trim() ? undefined : JSON.parse(text);
        const issue =
          next === undefined && optional
            ? undefined
            : expressionIssue(ui, next);
        if (issue) throw new Error(issue);
        error.hidden = true;
        field.input.removeAttribute("aria-invalid");
        change(next as Expr | undefined);
      } catch (cause) {
        error.hidden = false;
        error.textContent = ui.t("ofb.logic.invalid", {
          message: cause instanceof Error ? cause.message : String(cause),
        });
        field.input.setAttribute("aria-invalid", "true");
      }
    },
    "textarea",
  );
  details.append(field.wrapper, error);
  host.append(details);
  return {
    details,
    input: field.input,
    sync: (next: Expr | undefined) => {
      error.hidden = true;
      field.input.removeAttribute("aria-invalid");
      field.input.value = next === undefined ? "" : JSON.stringify(next);
    },
  };
}
export function region(ui: UI, label: string) {
  const node = element(ui.document, "section", "", "ofb-logic-block");
  const title = element(ui.document, "h3", label);
  title.id = `ofb-logic-${globalThis.crypto.randomUUID()}`;
  node.setAttribute("aria-labelledby", title.id);
  node.append(title);
  return node;
}
