import { UpdateLogic, componentLogicRules } from "@ourform/builder-core";
import { inspectJson } from "@ourform/schema";
import type { LogicRule, LogicTrigger } from "@ourform/schema";
import type { UI, LogicRequest } from "../types";
import { button, element, componentTitle } from "../types";
import type { FeatureLoader } from "../feature-loader";
import { featureOutlet } from "../feature-outlet";
import { picker } from "../picker";
import {
  logicUI,
  inputField,
  region,
  activeControl,
  focusControl,
} from "./logic-ui";
import { mountCondition, fieldPicker } from "./logic-condition";
import { mountActions } from "./logic-actions";
import { testRule } from "./logic-sandbox";

const signature = (rule: LogicRule | undefined) => JSON.stringify(rule);
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
export function ruleCategory(rule: LogicRule): string[] {
  return [
    ...new Set(
      [
        ...rule.then,
        ...(Array.isArray(rule.otherwise) ? rule.otherwise : []),
      ].map((action) =>
        ["show", "hide", "enable", "disable", "setReadOnly"].includes(
          action.action,
        )
          ? "visibility"
          : ["setValue", "clear", "calculate"].includes(action.action)
            ? "values"
            : ["require", "optional"].includes(action.action)
              ? "validation"
              : "data",
      ),
    ),
  ];
}
interface Draft {
  rule: LogicRule;
  base: string | undefined;
  host: HTMLElement;
  error: HTMLElement;
  conflict: boolean;
}
export function mountLogic(
  host: HTMLElement,
  base: UI,
  features: FeatureLoader,
) {
  const ui = logicUI(base);
  const layout = element(ui.document, "div", "", "ofb-logic-workspace");
  ui._ofbStyle(
    layout,
    "display",
    "grid",
    "grid-template-columns",
    "minmax(180px, .7fr) minmax(360px, 1.7fr) minmax(260px, 1fr)",
    "gap",
    "20px",
    "align-items",
    "start",
  );
  const sidebar = region(ui, ui.t("ofb.logic.rules")),
    editor = element(ui.document, "section", "", "ofb-logic-editor"),
    map = region(ui, ui.t("ofb.logic.map"));
  const mapBody = element(ui.document, "div");
  map.append(mapBody);
  mapBody.tabIndex = -1;
  const mapOutlet = featureOutlet(mapBody, ui, features);
  let mapView: ReturnType<typeof import("./map").mountMap> | undefined,
    mapRequested = false;
  const drafts = new Map<string, Draft>();
  let selected: string | undefined,
    component: string | undefined,
    query = "",
    filter = "all",
    active = true,
    publishing = false;
  let test: AbortController | undefined;
  let issues: ReturnType<UI["dispatch"]> = [];
  const rules = () => ui.builder.getState().definition.logic ?? [];
  const current = () => rules().find((rule) => rule.id === selected);
  const name = (rule: LogicRule) => rule.name || rule.id;
  const problem = (draft: Draft, message?: string) => {
    draft.error.hidden = !message;
    draft.error.replaceChildren(message ?? "");
    if (draft.conflict)
      draft.error.append(
        button(ui, ui.t("ofb.logic.reload"), () => {
          drafts.delete(draft.rule.id);
          select(draft.rule.id);
        }),
      );
  };
  const reconcile = (draft: Draft) => {
    if (
      draft.base ===
      signature(rules().find((rule) => rule.id === draft.rule.id))
    )
      return true;
    draft.conflict = true;
    problem(draft, ui.t("ofb.logic.conflict"));
    return false;
  };
  function commit(draft: Draft) {
    if (!reconcile(draft)) return;
    const next = rules().map((rule) =>
      rule.id === draft.rule.id ? draft.rule : rule,
    );
    const unsafe = inspectJson(next);
    if (unsafe.length) {
      problem(draft, unsafe.map((issue) => issue.message).join(" · "));
      return;
    }
    publishing = true;
    try {
      const diagnostics = (issues = ui.dispatch(
        new UpdateLogic(
          next,
          ui.t("ofb.logic.updated", { name: name(draft.rule) }),
        ),
      ));
      const errors = diagnostics.filter((issue) => issue.severity === "error");
      if (errors.length)
        problem(
          draft,
          ui.t("ofb.logic.invalid", {
            message: errors.map((issue) => issue.message).join(" · "),
          }),
        );
      else {
        draft.base = signature(
          rules().find((rule) => rule.id === draft.rule.id),
        );
        problem(draft);
      }
    } finally {
      publishing = false;
    }
    drawList();
    mapView?.update(selected, issues);
  }
  function mutate(draft: Draft, next: Partial<LogicRule>) {
    draft.rule = { ...draft.rule, ...next };
    commit(draft);
  }
  function replaceRules(next: LogicRule[], label: string, focusId?: string) {
    publishing = true;
    let ok = false;
    try {
      ok = !ui
        .dispatch(new UpdateLogic(next, label))
        .some((issue) => issue.severity === "error");
    } finally {
      publishing = false;
    }
    if (ok) {
      if (!focusId) drafts.delete(selected!);
      selected = focusId;
      drawList();
      select(focusId ?? rules()[0]?.id);
      mapView?.update(selected, issues);
    }
    return ok;
  }
  const search = inputField(ui, ui.t("ofb.logic.search"), "", (value) => {
    query = value.toLowerCase();
    drawList();
  });
  search.input.setAttribute("type", "search");
  sidebar.append(
    search.wrapper,
    picker(
      ui,
      ui.t("ofb.logic.filter"),
      ["all", "visibility", "values", "validation", "data"].map((value) => ({
        value,
        label: ui.t(`ofb.logic.${value}`),
      })),
      "all",
      (value) => {
        filter = value;
        drawList();
      },
      element,
    ).element,
  );
  const list = element(ui.document, "div", "", "ofb-logic-rules");
  sidebar.append(
    list,
    button(ui, ui.t("ofb.logic.new"), () => add()),
  );
  function drawList() {
    const focus = activeControl(list);
    list.replaceChildren();
    const related =
      component && ui.form?.()
        ? new Set(
            componentLogicRules(ui.form()!, component).map((rule) => rule.id),
          )
        : undefined;
    const visible = rules().filter(
      (rule) =>
        (!related || related.has(rule.id)) &&
        name(rule).toLowerCase().includes(query) &&
        (filter === "all" || ruleCategory(rule).includes(filter)),
    );
    for (const rule of visible) {
      const row = element(ui.document, "div", "", "ofb-logic-rule");
      ui._ofbStyle(
        row,
        "display",
        "flex",
        "gap",
        "8px",
        "align-items",
        "center",
        "padding",
        "8px",
        "border-radius",
        "var(--ofb-radius)",
        "background",
        rule.id === selected
          ? "var(--ofb-accent-soft)"
          : "var(--ofb-transparent)",
      );
      const choose = button(ui, name(rule), () => select(rule.id));
      choose.dataset.ruleId = rule.id;
      choose.dataset.logicControl = `rule-${rule.id}`;
      choose.setAttribute("aria-pressed", String(rule.id === selected));
      ui._ofbStyle(
        choose,
        "flex",
        "1",
        "text-align",
        "start",
        "white-space",
        "normal",
      );
      const enabled = element(ui.document, "input");
      enabled.type = "checkbox";
      enabled.checked = rule.enabled !== false;
      enabled.setAttribute(
        "aria-label",
        `${ui.t("ofb.logic.enabled")}: ${name(rule)}`,
      );
      enabled.dataset.logicControl = `enabled-${rule.id}`;
      enabled.onchange = () => {
        const draft = getDraft(rule);
        mutate(draft, { enabled: enabled.checked });
        if (selected === rule.id) select(rule.id);
      };
      row.append(choose, enabled);
      const draft = drafts.get(rule.id);
      if (draft && signature(draft.rule) !== draft.base)
        row.append(element(ui.document, "small", ui.t("ofb.logic.draft")));
      list.append(row);
    }
    if (!visible.length)
      list.append(
        element(
          ui.document,
          "p",
          ui.t(rules().length ? "ofb.logic.noMatches" : "ofb.logic.empty"),
        ),
      );
    focusControl(list, focus);
  }
  function add(request?: LogicRequest) {
    const fields =
      ui.form?.()?.nodes.filter((entry) => entry.model.value) ?? [];
    const field =
      fields.find((entry) => entry.node.id === request?.componentId) ??
      fields[0];
    const rule: LogicRule = {
      id: `rule_${globalThis.crypto.randomUUID()}`,
      name: ui.t("ofb.logic.new"),
      trigger: field ? { on: "change", refs: [field.node.id] } : { on: "load" },
      then: [],
    };
    component = undefined;
    replaceRules(
      [...rules(), rule],
      ui.t("ofb.logic.created", { name: name(rule) }),
      rule.id,
    );
  }
  function getDraft(rule: LogicRule): Draft {
    const cached = drafts.get(rule.id);
    if (cached) return cached;
    const error = element(ui.document, "div", "", "ofb-logic-problem");
    error.hidden = true;
    error.setAttribute("role", "status");
    const root = element(ui.document, "div", "", "ofb-logic-draft");
    const draft: Draft = {
      rule: clone(rule),
      base: signature(rule),
      host: root,
      error,
      conflict: false,
    };
    drafts.set(rule.id, draft);
    const heading = element(ui.document, "h2", name(rule));
    heading.tabIndex = -1;
    const title = inputField(
      ui,
      ui.t("ofb.logic.name"),
      rule.name ?? "",
      (value) => {
        heading.textContent = value || rule.id;
        mutate(draft, { name: value });
      },
    );
    root.append(heading, title.wrapper, error);
    const trigger = region(ui, ui.t("ofb.logic.when")),
      triggerBody = element(ui.document, "div");
    trigger.append(triggerBody);
    function drawTrigger() {
      triggerBody.replaceChildren();
      const now = draft.rule.trigger;
      triggerBody.append(
        picker(
          ui,
          ui.t("ofb.logic.trigger"),
          ["change", "load", "submit", "event"].map((value) => ({
            value,
            label: ui.t(`ofb.logic.${value}`),
          })),
          now.on,
          (on) => {
            mutate(draft, {
              trigger:
                on === "event"
                  ? { on, name: "" }
                  : { on: on as "change" | "load" | "submit" },
            });
            drawTrigger();
          },
          element,
        ).element,
      );
      if (now.on === "event")
        triggerBody.append(
          inputField(ui, ui.t("ofb.logic.eventName"), now.name, (value) =>
            mutate(draft, { trigger: { on: "event", name: value } }),
          ).wrapper,
        );
      if (now.on === "change") {
        const refs = element(ui.document, "div");
        triggerBody.append(refs);
        const redraw = () => {
          const value = draft.rule.trigger as Extract<
            LogicTrigger,
            { on: "change" }
          >;
          refs.replaceChildren();
          if (!value.refs?.length)
            refs.append(
              element(ui.document, "p", ui.t("ofb.logic.defaultRefs")),
            );
          for (const id of value.refs ?? [])
            refs.append(
              button(
                ui,
                ui.t("ofb.logic.removeRef", {
                  label: ui.form?.()?.byId[id]
                    ? componentTitle(ui, ui.form()!.byId[id]!.node)
                    : id,
                }),
                () => {
                  mutate(draft, {
                    trigger: {
                      ...value,
                      refs: value.refs!.filter((ref) => ref !== id),
                    },
                  });
                  redraw();
                },
              ),
            );
          refs.append(
            fieldPicker(
              ui,
              ui.t("ofb.logic.addRef"),
              ui
                .form?.()
                ?.nodes.filter(
                  (entry) =>
                    entry.model.value && !value.refs?.includes(entry.node.id),
                ) ?? [],
              "",
              (id) => {
                mutate(draft, {
                  trigger: { ...value, refs: [...(value.refs ?? []), id] },
                });
                redraw();
              },
            ).element,
          );
        };
        redraw();
      }
    }
    drawTrigger();
    const condition = region(ui, ui.t("ofb.logic.if")),
      conditionBody = element(ui.document, "div");
    condition.append(conditionBody);
    mountCondition(conditionBody, ui, rule.when, (when) => {
      if (when === undefined) {
        const next = { ...draft.rule };
        delete next.when;
        draft.rule = next;
        commit(draft);
      } else mutate(draft, { when });
    });
    const then = region(ui, ui.t("ofb.logic.then")),
      thenBody = element(ui.document, "div");
    then.append(thenBody);
    mountActions(thenBody, ui, rule.then, (actions) =>
      mutate(draft, { then: actions }),
    );
    const otherwise = region(ui, ui.t("ofb.logic.otherwise")),
      otherwiseBody = element(ui.document, "div");
    otherwise.append(
      picker(
        ui,
        ui.t("ofb.logic.otherwiseMode"),
        ["revert", "none", "actions"].map((value) => ({
          value,
          label: ui.t(`ofb.logic.${value}`),
        })),
        Array.isArray(rule.otherwise)
          ? "actions"
          : (rule.otherwise ?? "revert"),
        (mode) => {
          mutate(draft, {
            otherwise: mode === "actions" ? [] : (mode as "revert" | "none"),
          });
          drawOtherwise();
        },
        element,
      ).element,
      otherwiseBody,
    );
    function drawOtherwise() {
      otherwiseBody.replaceChildren();
      if (Array.isArray(draft.rule.otherwise))
        mountActions(otherwiseBody, ui, draft.rule.otherwise, (actions) =>
          mutate(draft, { otherwise: actions }),
        );
    }
    drawOtherwise();
    root.append(trigger, condition, then, otherwise);
    const tools = element(ui.document, "div", "", "ofb-logic-tools");
    tools.append(
      button(ui, ui.t("ofb.logic.duplicate"), () => {
        const duplicate = clone(draft.rule);
        duplicate.id = `rule_${globalThis.crypto.randomUUID()}`;
        replaceRules(
          [...rules(), duplicate],
          ui.t("ofb.logic.duplicate"),
          duplicate.id,
        );
      }),
      button(ui, ui.t("ofb.logic.delete"), () =>
        replaceRules(
          rules().filter((item) => item.id !== rule.id),
          ui.t("ofb.logic.deleted", { name: name(rule) }),
        ),
      ),
    );
    for (const direction of [-1, 1])
      tools.append(
        button(
          ui,
          ui.t(direction < 0 ? "ofb.logic.moveUp" : "ofb.logic.moveDown"),
          () => {
            const next = [...rules()],
              index = next.findIndex((item) => item.id === rule.id),
              target = index + direction;
            if (target < 0 || target >= next.length) return;
            next.splice(target, 0, next.splice(index, 1)[0]!);
            replaceRules(
              next,
              ui.t(direction < 0 ? "ofb.logic.moveUp" : "ofb.logic.moveDown"),
              rule.id,
            );
          },
        ),
      );
    root.append(tools, makeTest(rule.id));
    return draft;
  }
  function makeTest(ruleId: string) {
    const panel = element(ui.document, "details");
    panel.append(
      element(ui.document, "summary", ui.t("ofb.logic.test")),
      element(ui.document, "p", ui.t("ofb.logic.testDisclosure")),
    );
    const samples = inputField(
      ui,
      ui.t("ofb.logic.samples"),
      "{}",
      () => {},
      "textarea",
    );
    const payload = inputField(
      ui,
      ui.t("ofb.logic.payload"),
      "null",
      () => {},
      "textarea",
    );
    const output = element(ui.document, "div");
    output.setAttribute("role", "status");
    panel.append(
      samples.wrapper,
      payload.wrapper,
      button(ui, ui.t("ofb.logic.runTest"), () => {
        test?.abort();
        test = new AbortController();
        const run = test;
        output.textContent = ui.t("ofb.logic.testing");
        void (async () => {
          try {
            const data: unknown = JSON.parse(samples.input.value);
            if (!data || typeof data !== "object" || Array.isArray(data))
              throw new Error(ui.t("ofb.logic.invalidSamples"));
            const result = await testRule(
              ui.engine,
              ui.builder.getState().definition,
              ruleId,
              data as Record<string, unknown>,
              run.signal,
              JSON.parse(payload.input.value),
            );
            if (run.signal.aborted || !active || !panel.isConnected) return;
            output.replaceChildren(
              element(
                ui.document,
                "p",
                ui.t(
                  result.changes.length
                    ? "ofb.logic.testChanges"
                    : "ofb.logic.testNoChanges",
                  { count: result.changes.length },
                ),
              ),
            );
            for (const diagnostic of result.diagnostics)
              output.append(
                element(
                  ui.document,
                  "p",
                  `${diagnostic.code}: ${diagnostic.message}`,
                ),
              );
            for (const change of result.changes) {
              const entry = ui.form?.()?.byId[change.id];
              output.append(
                element(
                  ui.document,
                  "h4",
                  entry ? componentTitle(ui, entry.node) : change.id,
                ),
                element(
                  ui.document,
                  "pre",
                  `${ui.t("ofb.logic.before")}: ${JSON.stringify(change.before, null, 2)}\n${ui.t("ofb.logic.after")}: ${JSON.stringify(change.after, null, 2)}`,
                ),
              );
            }
          } catch (cause) {
            if (!run.signal.aborted)
              output.textContent =
                cause instanceof Error ? cause.message : String(cause);
          }
        })();
      }),
      output,
    );
    return panel;
  }
  function select(id?: string) {
    test?.abort();
    selected = id;
    const rule = current();
    editor.replaceChildren();
    if (rule) {
      const draft = getDraft(rule);
      if (!reconcile(draft) && signature(draft.rule) === draft.base) {
        drafts.delete(rule.id);
        editor.append(getDraft(rule).host);
      } else editor.append(draft.host);
    } else editor.append(element(ui.document, "p", ui.t("ofb.logic.empty")));
    drawList();
    mapView?.update(selected, issues);
  }
  function requestMap() {
    if (!active || ui.signal.aborted || mapRequested) return;
    mapRequested = true;
    mapOutlet.open("map", ({ mountMap }) => {
      mapView = mountMap(mapBody, ui, (id) => {
        component = undefined;
        select(id);
        editor.querySelector<HTMLElement>("h2")?.focus();
      });
      mapView.update(selected, issues);
    });
  }
  function update(visible: boolean) {
    active = visible;
    if (!active) {
      test?.abort();
      mapOutlet.cancel();
      if (!mapView) mapRequested = false;
      return;
    }
    if (!publishing) {
      for (const [id, draft] of drafts)
        if (draft.base !== signature(rules().find((rule) => rule.id === id))) {
          if (
            signature(draft.rule) === draft.base &&
            !draft.host.querySelector("[aria-invalid]")
          )
            drafts.delete(id);
          else reconcile(draft);
        }
      if (!current() || !drafts.has(selected!))
        select(current()?.id ?? rules()[0]?.id);
      else drawList();
      mapView?.update(selected, issues);
    }
    if (mapView) mapView.update(selected, issues);
    else requestMap();
  }
  layout.append(sidebar, editor, map);
  host.replaceChildren(layout);
  // Styles stay in the lazy body and use the host's CSP-aware primitive sheet.
  for (const node of [sidebar, editor, map])
    ui._ofbStyle(
      node,
      "min-inline-size",
      "0",
      "display",
      "grid",
      "gap",
      "12px",
    );
  ui.signal.addEventListener(
    "abort",
    () => {
      active = false;
      test?.abort();
      mapOutlet.cancel();
    },
    { once: true },
  );
  select(rules()[0]?.id);
  queueMicrotask(requestMap);
  return {
    update,
    open(request: LogicRequest) {
      component = request.componentId;
      if (request.add) add(request);
      else
        select(
          request.ruleId ??
            (component && ui.form?.()
              ? componentLogicRules(ui.form()!, component)[0]?.id
              : rules()[0]?.id),
        );
    },
  };
}
