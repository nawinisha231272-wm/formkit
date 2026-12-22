import { createEngine } from "@ourform/core";
import { createLogic } from "@ourform/core/logic";
import type {
  Engine,
  FieldState,
  FormSession,
  FunctionMap,
} from "@ourform/core";
import { inspectJson } from "@ourform/schema";
import type { Diagnostic, FormDefinition } from "@ourform/schema";
const describe = (state: FieldState, value: boolean) => ({
  ...(value ? { value: state.value } : {}),
  visible: state.visible,
  disabled: state.disabled,
  readOnly: state.readOnly,
  required: state.required,
  ...(state.resolvedNode ? { resolvedNode: state.resolvedNode } : {}),
});
/** Isolated rule session; it never acquires the host's providers or effect callbacks. */
export async function testRule(
  source: Engine,
  definition: FormDefinition,
  ruleId: string,
  samples: Readonly<Record<string, unknown>>,
  signal: AbortSignal,
  eventPayload?: unknown,
) {
  signal.throwIfAborted();
  const result = (
    diagnostics: Diagnostic[],
    changes: { id: string; before: unknown; after: unknown }[] = [],
  ) => ({ diagnostics, changes });
  const unsafe = [
    ...inspectJson(samples),
    ...(eventPayload === undefined ? [] : inspectJson(eventPayload)),
  ];
  if (unsafe.length) return result(unsafe);
  const original = source.compile(definition);
  if (!original.ok) return result(original.diagnostics);
  const rule = definition.logic?.find((rule) => rule.id === ruleId);
  if (!rule)
    return result([
      {
        code: "logic-test-rule",
        severity: "error",
        message: "Unknown test rule.",
      },
    ]);
  const functions: FunctionMap = Object.fromEntries(
    Object.entries(source.functions).map(([name, fn]) => [
      name,
      {
        ...fn,
        run: fn.pure ? fn.run : () => undefined,
        effect: () => undefined,
      },
    ]),
  );
  const builtins = new Set(Object.keys(createEngine().validators));
  const engine = createEngine({
    logic: createLogic(),
    functions,
    validators: Object.fromEntries(
      Object.keys(source.validators)
        .filter((name) => !builtins.has(name))
        .map((name) => [name, { validate: () => null }]),
    ),
  });
  for (const model of source.listFields()) engine.register(model);
  // Validate requirements on the installed engine first. Only the private probe drops
  // them after mirroring trusted models; the authored definition is never modified.
  const probe: FormDefinition = {
    ...definition,
    settings: { ...definition.settings, validateOn: "submit" },
    logic: [],
  };
  delete probe.requires;
  const empty = engine.compile(probe),
    active = engine.compile({ ...probe, logic: [rule] });
  if (!empty.ok || !active.ok)
    return result([...empty.diagnostics, ...active.diagnostics]);
  const sessions = new Set<FormSession>();
  const dispose = () => {
    for (const session of sessions) session.dispose();
    sessions.clear();
  };
  signal.addEventListener("abort", dispose, { once: true });
  const create = (...args: Parameters<Engine["createSession"]>) => {
    const session = engine.createSession(...args);
    sessions.add(session);
    if (signal.aborted) {
      dispose();
      signal.throwIfAborted();
    }
    return session;
  };
  const populate = (session: FormSession) => {
    for (const [id, value] of Object.entries(samples)) {
      const entry = session.form.byId[id];
      if (!entry?.model.value) throw new Error(`Unknown sample field: ${id}`);
      session.setValue(entry.path, value);
    }
  };
  try {
    signal.throwIfAborted();
    const baseline = create(empty.form);
    populate(baseline);
    const before = new Map(
      empty.form.nodes.map((entry) => [
        entry.node.id,
        describe(baseline.getFieldState(entry.node.id), !!entry.model.value),
      ]),
    );
    const seeded = rule.trigger.on === "load";
    const session = create(
      active.form,
      seeded ? { data: baseline.getData() } : {},
    );
    const diagnostics = [...active.diagnostics];
    session.subscribe((patch) => {
      if (patch.diagnostics) diagnostics.push(...patch.diagnostics);
    });
    if (!seeded) populate(session);
    if (rule.trigger.on === "event")
      session.triggerLogicEvent(rule.trigger.name, eventPayload);
    const validation =
      rule.trigger.on === "submit"
        ? await session.submit()
        : await session.validate();
    if ("errors" in validation)
      for (const error of validation.errors)
        diagnostics.push({
          code: error.error.code,
          severity: "error",
          componentId: error.componentId,
          message: error.error.messageKey,
        });
    signal.throwIfAborted();
    const changes = active.form.nodes.flatMap((entry) => {
      const after = describe(
          session.getFieldState(entry.node.id),
          !!entry.model.value,
        ),
        previous = before.get(entry.node.id);
      return JSON.stringify(after) === JSON.stringify(previous)
        ? []
        : [{ id: entry.node.id, before: previous, after }];
    });
    return result(diagnostics, changes);
  } catch (cause) {
    signal.throwIfAborted();
    return result([
      {
        severity: "error",
        code: "logic-test-sample",
        message: cause instanceof Error ? cause.message : String(cause),
      },
    ]);
  } finally {
    signal.removeEventListener("abort", dispose);
    dispose();
  }
}
