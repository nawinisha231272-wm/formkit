import { runCustomValidators } from "./validators";
import type { Providers } from "./validators";
import type { FieldError } from "./types";
import { englishMessage } from "./messages";
import { isRecord } from "@ourform/schema";
import type { LogicRuntime, LogicWorkCounts } from "./logic-contract";
import type { ComponentNode, LogicTrigger } from "@ourform/schema";
import type {
  CompiledForm,
  CompiledNode,
  FieldState,
  Path,
  PathInput,
  StatePatch,
  SubmitResult,
  ValidationResult,
} from "./types";
import {
  freeze,
  parsePath,
  pathKey,
  readPath,
  snapshot,
  writePath,
} from "./paths";
import { resolveValidationMessage, validateValue } from "./validation";
export class FormSession {
  readonly debug: {
    processorRuns: Record<string, number>;
    logic?: LogicWorkCounts;
  } = {
    processorRuns: Object.create(null) as Record<string, number>,
  };
  #data: Record<string, unknown> = Object.freeze({});
  #states = new Map<string, FieldState>();
  #listeners = new Set<(patch: StatePatch) => void>();
  #overrides = new Set<string>();
  #disposed = false;
  #logic: LogicRuntime | undefined;
  #runs = new Map<string, AbortController>();
  readonly providers: Readonly<Providers>;
  readonly mode: "edit" | "readOnly";
  constructor(
    readonly form: CompiledForm,
    options: {
      data?: unknown;
      mode?: "edit" | "readOnly";
      providers?: Providers;
    } = {},
  ) {
    this.providers = Object.freeze({ ...options.providers });
    this.mode = options.mode ?? "edit";
    this.initialize(options.data ?? {});
  }
  get schema() {
    return this.form.definition;
  }
  private assertActive(): void {
    if (this.#disposed) throw new Error("Session is disposed.");
  }
  private entry(input: PathInput): CompiledNode {
    const entry = this.form.byPath[pathKey(parsePath(input))];
    if (!entry) throw new Error("Unknown field path.");
    return entry;
  }
  private normalize(entry: CompiledNode, value: unknown): unknown {
    return snapshot(entry.model.value!.normalize(value));
  }
  private initialize(input: unknown): void {
    const data = snapshot(input);
    if (!isRecord(data)) throw new Error("Initial data must be an object.");
    this.cancelAll();
    this.#logic = undefined;
    delete this.debug.logic;
    this.#data = Object.freeze({});
    this.#states.clear();
    this.#overrides.clear();
    for (const entry of this.form.nodes) {
      if (entry.model.dataScope === "object")
        this.#data = writePath(this.#data, entry.path, Object.freeze({}));
      if (entry.model.value) {
        const raw = readPath(data, entry.path);
        const value = this.normalize(
          entry,
          raw === undefined
            ? Object.hasOwn(entry.node, "defaultValue")
              ? entry.node.defaultValue
              : entry.model.value.empty()
            : raw,
        );
        this.#data = writePath(this.#data, entry.path, value);
      }
      this.#states.set(
        entry.node.id,
        freeze({
          componentId: entry.node.id,
          path: entry.path,
          value: readPath(this.#data, entry.path),
          visible: true,
          disabled: false,
          readOnly: this.mode === "readOnly" || entry.node.readOnly === true,
          required: entry.node.validation?.required ?? false,
          dirty: false,
          touched: false,
          pending: false,
          errors: [],
        }),
      );
      this.debug.processorRuns[entry.node.id] = 0;
    }
    this.#logic = this.form.logic?.create({
      publish: (ids = []) => this.emit(ids),
      initialData: data,
      overrides: this.#overrides,
      form: this.form,
      states: this.#states,
      context: () => this.context(),
      data: () => this.#data,
      updateData: (data) => {
        this.#data = data;
      },
      affected: (ids) => this.affected(ids),
      stateChanged: (before, after) => this.stateChanged(before, after),
      process: (id, skipCalculate) =>
        this.process(this.form.byId[id]!, false, false, skipCalculate),
    });
    for (const id of this.form.order)
      this.process(this.form.byId[id]!, false, true);
    if (this.#logic) this.debug.logic = this.#logic.counts;
    this.applyLogic({ on: "load" });
  }
  private affected(ids: readonly string[]): string[] {
    const affected = new Set(ids),
      queue = [...ids];
    for (let i = 0; i < queue.length; i++)
      for (const dependent of this.form.dependents[queue[i]!] ?? [])
        if (!affected.has(dependent)) {
          affected.add(dependent);
          queue.push(dependent);
        }
    return [...affected].sort(
      (a, b) => this.form.ranks[a]! - this.form.ranks[b]!,
    );
  }
  private stateChanged(before: FieldState, after: FieldState): boolean {
    return (
      !Object.is(before.value, after.value) ||
      before.visible !== after.visible ||
      before.disabled !== after.disabled ||
      before.readOnly !== after.readOnly ||
      before.required !== after.required ||
      before.logic !== after.logic ||
      before.pending !== after.pending ||
      JSON.stringify(before.errors) !== JSON.stringify(after.errors)
    );
  }
  private applyLogic(
    trigger: LogicTrigger,
    changed?: readonly string[],
  ): readonly string[] {
    return this.#logic?.run(trigger, changed) ?? [];
  }

  triggerLogicEvent(name: string, payload?: unknown): void {
    this.assertActive();
    if (typeof name !== "string" || !name)
      throw new TypeError("Logic event requires a nonempty name.");
    const safe = payload === undefined ? undefined : snapshot(payload);
    this.#logic?.event(name, safe);
  }
  private context() {
    return {
      getRef: (id: string) => readPath(this.#data, this.form.byId[id]!.path),
      getPath: (path: Path) => readPath(this.#data, path),
      mode: this.mode,
    };
  }
  private process(
    entry: CompiledNode,
    forceValidation: boolean,
    initial = false,
    skipCalculate = false,
  ): void {
    const id = entry.node.id;
    this.debug.processorRuns[id] = (this.debug.processorRuns[id] ?? 0) + 1;
    const old = this.#states.get(id)!;
    const parent = entry.parentId
      ? this.#states.get(entry.parentId)
      : undefined;
    let value = readPath(this.#data, entry.path);
    const context = this.context();
    const logic = this.#logic?.state(id);
    const calc = logic?.calculate ?? entry.expressions.calculate;
    if (calc && !skipCalculate && !this.#overrides.has(id))
      value = this.normalize(entry, calc.evaluate(context));
    // Conditions can reference a field's own newly calculated value.
    if (
      entry.model.value &&
      !Object.is(value, readPath(this.#data, entry.path))
    )
      this.#data = writePath(this.#data, entry.path, value);
    const visible =
      (parent?.visible ?? true) &&
      (logic?.visible ??
        (entry.expressions.visibleWhen
          ? Boolean(entry.expressions.visibleWhen.evaluate(this.context()))
          : true));
    const disabled =
      (parent?.disabled ?? false) ||
      entry.node.disabled === true ||
      (logic?.disabled ??
        (entry.expressions.disabledWhen
          ? Boolean(entry.expressions.disabledWhen.evaluate(this.context()))
          : false));
    if (entry.model.value && entry.node.clearOnHide !== false) {
      if (!visible) value = this.normalize(entry, entry.model.value.empty());
      else if (!old.visible && !calc)
        value = this.normalize(
          entry,
          Object.hasOwn(entry.node, "defaultValue")
            ? entry.node.defaultValue
            : entry.model.value.empty(),
        );
    }
    if (
      entry.model.value &&
      !Object.is(value, readPath(this.#data, entry.path))
    )
      this.#data = writePath(this.#data, entry.path, value);
    const timing = this.schema.settings?.validateOn ?? "blur";
    this.#runs.get(id)?.abort();
    this.#runs.delete(id);
    const validation = !visible
      ? { errors: [], pending: false }
      : forceValidation ||
          timing === "change" ||
          (timing === "blur" && old.touched)
        ? this.validateEntry(entry, value)
        : { errors: old.errors, pending: false };
    this.#states.set(
      id,
      (logic?.finalize ?? freeze)({
        ...old,
        value,
        visible,
        disabled,
        readOnly:
          this.mode === "readOnly" ||
          entry.node.readOnly === true ||
          parent?.readOnly === true ||
          logic?.readOnly === true,
        required: logic?.required ?? entry.node.validation?.required ?? false,
        dirty: initial ? false : old.dirty,
        errors: validation.errors,
        pending: validation.pending,
      }),
    );
  }
  private emit(ids: readonly string[], includePaths = true): void {
    const paths: Path[] = [];
    const seen = new Set<string>();
    for (const id of ids) {
      const entry = this.form.byId[id]!;
      if (
        includePaths &&
        entry.path.length &&
        (entry.model.value || entry.model.dataScope === "object") &&
        !seen.has(pathKey(entry.path))
      ) {
        paths.push(entry.path);
        seen.add(pathKey(entry.path));
      }
    }
    const patch = freeze({
      changedFields: [...ids],
      changedPaths: paths,
      data: this.#data,
      ...this.#logic?.patch(),
    });
    for (const listener of [...this.#listeners]) listener(patch);
  }
  getData(): Readonly<Record<string, unknown>> {
    return this.#data;
  }
  getValue(input: PathInput): unknown {
    return readPath(this.#data, this.entry(input).path);
  }
  getFieldState(id: string): FieldState {
    const state = this.#states.get(id);
    if (!state) throw new Error(`Unknown component id: ${id}`);
    return state.value === readPath(this.#data, state.path)
      ? state
      : freeze({ ...state, value: readPath(this.#data, state.path) });
  }
  definition(node: ComponentNode) {
    const entry = this.form.byId[node.id];
    if (!entry || entry.node.type !== node.type)
      throw new Error(`Unregistered field type: ${node.type}`);
    return entry.model;
  }
  setValue(
    input: PathInput,
    raw: unknown,
    options: { source?: "user" | "api" } = {},
  ): void {
    this.assertActive();
    const entry = this.entry(input);
    const adapter = entry.model.value;
    if (!adapter) throw new Error("Cannot set a non-value component.");
    const old = this.#states.get(entry.node.id)!;
    if (
      options.source === "user" &&
      (old.disabled || old.readOnly || !old.visible)
    ) {
      // Restore a control that optimistically changed its DOM value. No store,
      // normalization, validation, dirty state or dependent processors change.
      this.emit([entry.node.id], false);
      return;
    }
    const normalized = adapter.normalize(raw);
    if (
      (adapter.equals ?? Object.is)(
        readPath(this.#data, entry.path),
        normalized,
      )
    )
      return;
    const value = snapshot(normalized);
    this.#data = writePath(this.#data, entry.path, value);
    const ordered = this.affected([entry.node.id]);
    for (const id of ordered) this.#overrides.delete(id);
    if (options.source === "user" && entry.node.calculate?.allowOverride)
      this.#overrides.add(entry.node.id);
    const edited = { ...old, dirty: true };
    this.#states.set(entry.node.id, freeze(edited));
    this.#logic?.edited(entry.node.id);
    const changed: string[] = [];
    for (const id of ordered) {
      const before = this.#states.get(id)!;
      this.process(this.form.byId[id]!, false);
      const after = this.#states.get(id)!;
      if (id === entry.node.id || this.stateChanged(before, after))
        changed.push(id);
    }
    this.emit(
      this.#logic
        ? [
            ...new Set([
              ...changed,
              ...this.applyLogic({ on: "change" }, ordered),
            ]),
          ]
        : changed,
    );
  }
  touch(input: PathInput): void {
    this.assertActive();
    const entry = this.entry(input);
    const state = this.#states.get(entry.node.id)!;
    const validation = !state.visible
      ? { errors: [], pending: false }
      : this.schema.settings?.validateOn !== "submit"
        ? this.validateEntry(entry, readPath(this.#data, entry.path))
        : { errors: state.errors, pending: state.pending };
    this.#states.set(
      entry.node.id,
      freeze({
        ...state,
        touched: true,
        errors: validation.errors,
        pending: validation.pending,
      }),
    );
    this.emit([entry.node.id]);
  }
  async validate(
    options: { paths?: PathInput[] } = {},
  ): Promise<ValidationResult> {
    this.assertActive();
    const requested = options.paths
      ? options.paths.map((p) => this.entry(p))
      : this.form.nodes;
    const entries = [
      ...new Map(requested.map((entry) => [entry.node.id, entry])).values(),
    ];
    const runs = entries.map((entry) => {
      const state = this.#states.get(entry.node.id)!;
      const result = state.visible
        ? this.validateEntry(entry, readPath(this.#data, entry.path))
        : { errors: [], pending: false };
      this.#states.set(
        entry.node.id,
        freeze({ ...state, errors: result.errors, pending: result.pending }),
      );
      return {
        entry,
        errors: result.errors,
        wait: "wait" in result ? result.wait : undefined,
      };
    });
    const collect = (results: FieldError[][]): ValidationResult =>
      freeze({
        valid:
          results.every((errors) => errors.length === 0) &&
          !this.#logic?.validationErrors().length,
        errors: [
          ...(this.#logic?.validationErrors() ?? []),
          ...runs.flatMap(({ entry }, i) =>
            results[i]!.map((error) => ({
              path: entry.path,
              componentId: entry.node.id,
              error,
            })),
          ),
        ],
      });
    // Capture synchronous results before notifying re-entrant subscribers (M01 contract).
    const immediate = collect(runs.map((r) => r.errors));
    this.emit([...new Set(entries.map((e) => e.node.id))]);
    if (!runs.some((r) => r.wait)) return immediate;
    return collect(await Promise.all(runs.map((r) => r.wait ?? r.errors)));
  }
  private validateEntry(
    entry: CompiledNode,
    value: unknown,
  ): { errors: FieldError[]; pending: boolean; wait?: Promise<FieldError[]> } {
    const id = entry.node.id;
    this.#runs.get(id)?.abort();
    this.#runs.delete(id);
    const logic = this.#logic?.state(id);
    entry = logic?.entry ?? entry;
    const errors = this.resolveErrors(
      entry,
      validateValue(entry, value, logic?.required),
    );
    if (
      !entry.model.value ||
      entry.model.value.isEmpty(value) ||
      !entry.validators.length
    )
      return { errors, pending: false };
    const controller = new AbortController();
    const data = this.#data;
    const config = Object.freeze(
      Object.fromEntries(
        Object.entries(entry.model.properties ?? {}).map(([key, p]) => [
          key,
          Object.hasOwn(entry.node.properties ?? {}, key)
            ? entry.node.properties![key]
            : p.default,
        ]),
      ),
    );
    const validatorConfig = Object.freeze({
      ...config,
      validation: Object.freeze({ ...(entry.node.validation ?? {}) }),
    });
    const custom = runCustomValidators(
      entry.validators,
      value,
      {
        componentId: id,
        path: entry.path,
        data,
        config: validatorConfig,
        signal: controller.signal,
        providers: this.providers,
      },
      {
        getRef: (ref) => readPath(data, this.form.byId[ref]!.path),
        getPath: (path) => readPath(data, path),
        mode: this.mode,
      },
    );
    if (!custom.pending)
      return {
        errors: [...errors, ...this.resolveErrors(entry, custom.errors)],
        pending: false,
      };
    this.#runs.set(id, controller);
    const wait = custom.pending.then((customErrors) => {
      const result = freeze([
        ...errors,
        ...this.resolveErrors(entry, customErrors),
      ]);
      if (
        !this.#disposed &&
        this.#runs.get(id) === controller &&
        !controller.signal.aborted
      ) {
        this.#runs.delete(id);
        const state = this.#states.get(id)!;
        this.#states.set(
          id,
          freeze({ ...state, pending: false, errors: result }),
        );
        this.emit([id]);
      }
      return result;
    });
    return {
      errors: [...errors, ...this.resolveErrors(entry, custom.errors)],
      pending: true,
      wait,
    };
  }
  private resolveErrors(
    entry: CompiledNode,
    errors: readonly FieldError[],
  ): FieldError[] {
    const rules = entry.node.validation;
    if (!rules?.messages && !rules?.messageKeys) return [...errors];
    const locale = this.schema.settings?.locale ?? "en";
    const translate = (key: string, params: Record<string, unknown>) =>
      this.providers.localization?.(key, params, locale);
    const labelKey = entry.node.labelKey;
    const translatedLabel = labelKey ? translate(labelKey, {}) : undefined;
    const label =
      (translatedLabel && translatedLabel !== labelKey
        ? translatedLabel
        : undefined) ??
      entry.node.label ??
      entry.node.key ??
      entry.node.id;
    return errors.map((error) =>
      resolveValidationMessage(error, rules, label, translate),
    );
  }
  private cancelAll(): void {
    this.#logic?.dispose();
    for (const run of this.#runs.values()) run.abort();
    this.#runs.clear();
  }
  localize(
    key: string,
    params: Record<string, unknown> = {},
    fallback: typeof englishMessage = englishMessage,
  ): string {
    return (
      this.providers.localization?.(
        key,
        params,
        this.schema.settings?.locale ?? "en",
      ) ??
      this.form.logic?.message(key) ??
      fallback(key, params)
    );
  }
  async submit(): Promise<SubmitResult> {
    this.assertActive();
    this.applyLogic({ on: "submit" }, []);
    const submittedData = this.#data;
    const result = await (this.#logic?.settle(this.validate()) ??
      this.validate());
    if (!result.valid) return { ok: false, errors: result.errors };
    let data = submittedData;
    for (const entry of this.form.nodes) {
      const serialize = entry.model.value?.serialize;
      if (serialize)
        data = writePath(
          data,
          entry.path,
          snapshot(serialize(readPath(submittedData, entry.path))),
        );
    }
    return freeze({ ok: true, data });
  }
  reset(data: unknown = {}): void {
    this.assertActive();
    this.initialize(data);
    this.emit(this.form.order);
  }
  subscribe(listener: (patch: StatePatch) => void): () => void {
    this.assertActive();
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  }
  dispose(): void {
    this.cancelAll();
    this.#listeners.clear();
    this.#overrides.clear();
    this.#disposed = true;
  }
}
