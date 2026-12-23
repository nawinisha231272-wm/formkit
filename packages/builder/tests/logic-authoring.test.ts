import { expect, test, vi } from "vitest";
import { createEngine, FormSession } from "@ourform/core";
import { createLogic } from "@ourform/core/logic";
import { builtinComponents } from "@ourform/components";
import type { Expr, FormDefinition, LogicRule } from "@ourform/schema";
import {
  canonicalCondition,
  conditionRow,
  valueKind,
} from "../src/features/logic-condition";
import { ruleCategory } from "../src/features/logic";
import { testRule } from "../src/features/logic-sandbox";
import { focusControl } from "../src/features/logic-ui";
function setup(
  rule: LogicRule,
  functions: Parameters<typeof createEngine>[0] = {},
) {
  const engine = createEngine({ logic: createLogic(), ...functions });
  for (const component of builtinComponents) engine.register(component.model);
  const definition: FormDefinition = {
    $formVersion: "1.0",
    id: "trial",
    display: "form",
    components: [
      {
        id: "group",
        type: "container",
        key: "customer",
        components: [
          { id: "source", type: "text", key: "type", label: "Customer type" },
          { id: "target", type: "text", key: "company", label: "Company name" },
          { id: "score", type: "number", key: "score", label: "Score" },
          { id: "agreed", type: "checkbox", key: "agreed", label: "Agreed" },
        ],
      },
    ],
    logic: [rule],
  };
  return {
    engine,
    definition,
    run: (samples: Record<string, unknown> = {}, payload?: unknown) =>
      testRule(
        engine,
        definition,
        rule.id,
        samples,
        new AbortController().signal,
        payload,
      ),
  };
}
const change: LogicRule = {
  id: "business",
  trigger: { on: "change", refs: ["source"] },
  when: ["eq", { ref: "source" }, "business"],
  then: [{ action: "require", target: "target" }],
};
test("condition groups collapse singleton/empty draft nodes without changing Expr wire syntax", () => {
  const clause: Expr = ["eq", { ref: "a" }, "A"];
  expect(canonicalCondition(["and", ["or", clause]])).toEqual(clause);
  expect(canonicalCondition(["and"])).toBe(true);
  expect(canonicalCondition(["or"])).toBe(false);
  expect(canonicalCondition(undefined)).toBeUndefined();
});
test("focus restoration clears picker suppression when focus() does not dispatch focus", () => {
  const control = {
    dataset: { logicControl: "condition-field" } as DOMStringMap,
    getAttribute: (name: string) => (name === "role" ? "combobox" : null),
    focus: () => undefined,
  } as unknown as HTMLElement;
  const host = {
    querySelectorAll: () => [control],
  } as unknown as HTMLElement;
  focusControl(host, "condition-field");
  expect(control.dataset.ofbSuppressPickerOpen).toBeUndefined();
});
test("is one of is OR-of-eq; complex expressions are never coerced to sentence literals", () => {
  expect(
    conditionRow([
      "or",
      ["eq", { ref: "a" }, "US"],
      ["eq", { ref: "a" }, "CA"],
    ]),
  ).toEqual({ field: "a", op: "oneOf", values: ["US", "CA"] });
  expect(
    conditionRow([
      "or",
      ["eq", { ref: "a" }, "US"],
      ["eq", { ref: "b" }, "CA"],
    ]),
  ).toBeUndefined();
  expect(conditionRow(["eq", { ref: "a" }, { ref: "b" }])).toBeUndefined();
  expect(conditionRow(["empty", { ref: "a" }])).toEqual({
    field: "a",
    op: "empty",
    values: [],
  });
});
test("typed comparison operators follow model adapters, not component type names", () => {
  const { engine, definition } = setup(change),
    result = engine.compile(definition);
  expect(result.ok).toBe(true);
  if (!result.ok) return;
  expect(valueKind(result.form.byId.score)).toBe("number");
  expect(valueKind(result.form.byId.source)).toBe("string");
  expect(valueKind(result.form.byId.agreed)).toBe("boolean");
  expect(
    ruleCategory({
      ...change,
      otherwise: [
        { action: "hide", target: "group" },
        { action: "emit", name: "done" },
      ],
    }),
  ).toEqual(["validation", "visibility", "data"]);
});
test("rule tester uses parsed nested paths and isolates schema, host session and providers", async () => {
  const { engine, definition, run } = setup(change),
    original = JSON.stringify(definition);
  const compiled = engine.compile(definition);
  if (!compiled.ok) throw new Error(JSON.stringify(compiled.diagnostics));
  const host = engine.createSession(compiled.form);
  host.setValue("customer.type", "personal");
  const hostBefore = JSON.stringify(host.getData());
  const result = await run({ source: "business" });
  expect(
    result.changes.find((change) => change.id === "target")?.after,
  ).toMatchObject({ required: true });
  expect(JSON.stringify(definition)).toBe(original);
  expect(JSON.stringify(host.getData())).toBe(hostBefore);
  host.dispose();
});
test("load tests seed sample data before one-time initialization", async () => {
  const { run } = setup({
    id: "copy",
    trigger: { on: "load" },
    then: [{ action: "setValue", target: "target", value: { ref: "source" } }],
  });
  const result = await run({ source: "A" });
  expect(
    result.changes.find((change) => change.id === "target")?.after,
  ).toMatchObject({ value: "A" });
});
test("submit and named event tests use real triggers while effect callbacks never run", async () => {
  const hostCall = vi.fn(),
    effect = vi.fn();
  const event = setup(
    {
      id: "event",
      trigger: { on: "event", name: "go" },
      then: [
        { action: "setValue", target: "target", value: "event" },
        { action: "call", function: "lookup", args: [] },
      ],
    },
    {
      functions: {
        lookup: { pure: false, availableInNode: true, run: hostCall, effect },
      },
    },
  );
  expect(
    (await event.run({}, { id: 1 })).changes.find(
      (change) => change.id === "target",
    )?.after,
  ).toMatchObject({ value: "event" });
  expect(hostCall).not.toHaveBeenCalled();
  expect(effect).not.toHaveBeenCalled();
  const submit = setup({
    id: "submit",
    trigger: { on: "submit" },
    then: [{ action: "setValue", target: "target", value: "submitted" }],
  });
  expect(
    (await submit.run()).changes.find((change) => change.id === "target")
      ?.after,
  ).toMatchObject({ value: "submitted" });
});
test("test errors retain validation diagnostics and dispose every session on all exits", async () => {
  const spy = vi.spyOn(FormSession.prototype, "dispose");
  try {
    const { run } = setup(change);
    const result = await run({ source: "business" });
    expect(result.diagnostics).toContainEqual(
      expect.objectContaining({ code: "required", componentId: "target" }),
    );
    expect(spy).toHaveBeenCalledTimes(2);
    spy.mockClear();
    expect((await run({ missing: 5 })).diagnostics).toContainEqual(
      expect.objectContaining({ code: "logic-test-sample" }),
    );
    expect(spy).toHaveBeenCalledTimes(1);
  } finally {
    spy.mockRestore();
  }
});
test("test input, event payload, missing requirements and cancelled tests fail safely", async () => {
  const { engine, definition, run } = setup(change);
  expect(
    (await run(JSON.parse('{"__proto__":{}}'))).diagnostics.length,
  ).toBeGreaterThan(0);
  expect(
    (await run({}, JSON.parse('{"constructor":{}}'))).diagnostics.length,
  ).toBeGreaterThan(0);
  const before = JSON.stringify(definition);
  definition.requires = [{ plugin: "missing", version: "^1.0.0" }];
  expect((await run()).diagnostics).toContainEqual(
    expect.objectContaining({ code: "missing-plugin" }),
  );
  delete definition.requires;
  expect(JSON.stringify(definition)).toBe(before);
  const abort = new AbortController();
  abort.abort();
  await expect(
    testRule(engine, definition, change.id, {}, abort.signal),
  ).rejects.toThrow();
});
