import { test, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import { createEngine } from "@ourform/core";
import { builtinFields } from "@ourform/components";
import {
  compileForm,
  validateSubmission,
  toSubmissionSchema,
} from "../src/index";
import { stringValue, numberValue } from "@ourform/sdk";
import type { FormDefinition } from "@ourform/schema";
const load = (file: string): unknown =>
  JSON.parse(
    readFileSync(
      new URL(`../../../fixtures/forms/${file}`, import.meta.url),
      "utf8",
    ),
  );
const engine = () => {
  const e = createEngine();
  for (const f of builtinFields) e.register(f.model);
  return e
    .register({
      type: "container",
      title: "Container",
      dataScope: "object",
      kind: "layout",
    })
    .register({
      type: "panel",
      title: "Panel",
      dataScope: "none",
      kind: "layout",
    });
};
const def = (components: FormDefinition["components"]): FormDefinition => ({
  $formVersion: "1.0",
  id: "test",
  display: "form",
  components,
});
const ajv = new Ajv2020({
  strictSchema: false,
  strictTypes: false,
  allErrors: true,
});
test("every legacy fixture compiles/diagnoses consistently; canonical data yields identical session/submission results", async () => {
  for (const file of readdirSync(
    new URL("../../../fixtures/forms", import.meta.url),
  ).filter((f) => f.endsWith(".json"))) {
    const e = engine();
    const result = compileForm(e, load(file));
    expect(result.ok, file).toBe(!file.includes(".invalid"));
    if (!result.ok) continue;
    const s = e.createSession(result.form);
    expect(await validateSubmission(result.form, s.getData()), file).toEqual(
      await s.validate(),
    );
    const schema = toSubmissionSchema(result.form);
    expect(schema.$schema).toContain("2020-12");
    const validate = ajv.compile(schema);
    // Runtime conditions are explicit annotations, so static Ajv cannot assert their validation.
    if ((await s.validate()).valid)
      expect(
        validate(s.getData()),
        `${file}: ${JSON.stringify(validate.errors)}`,
      ).toBe(true);
    s.dispose();
  }
});
test("custom validation messages use the same key, literal, host-default and English precedence in Node", async () => {
  const e = engine();
  const definition = def([
    {
      id: "name",
      key: "name",
      type: "text",
      label: "Name",
      validation: {
        required: true,
        messages: { required: "Please provide {label}." },
        messageKeys: { required: "form.name.required" },
      },
    },
  ]);
  const compiled = compileForm(e, definition);
  expect(compiled.ok).toBe(true);
  if (!compiled.ok) return;
  const unresolved = {
    localization: (key: string) => key,
  };
  const literal = await validateSubmission(
    compiled.form,
    { name: "" },
    {
      providers: unresolved,
    },
  );
  expect(literal.errors[0]?.error).toMatchObject({
    code: "required",
    message: "Please provide Name.",
  });
  const english = await validateSubmission(
    compiled.form,
    { name: "" },
    { providers: { localization: () => undefined } },
  );
  expect(english.errors[0]?.error.message).toBe("Please provide Name.");
  const translated = await validateSubmission(
    compiled.form,
    { name: "" },
    {
      providers: {
        localization: (key, params) =>
          key === "form.name.required"
            ? `Translated ${String(params.label)}.`
            : key,
      },
    },
  );
  expect(translated.errors[0]?.error.message).toBe("Translated Name.");
  const hostDefaultDefinition = {
    ...definition,
    components: [
      {
        ...definition.components[0]!,
        validation: {
          required: true,
          messageKeys: { required: "form.name.required" },
        },
      },
    ],
  };
  const hostDefaultCompiled = compileForm(e, hostDefaultDefinition);
  expect(hostDefaultCompiled.ok).toBe(true);
  if (!hostDefaultCompiled.ok) return;
  const hostDefault = await validateSubmission(
    hostDefaultCompiled.form,
    { name: "" },
    {
      providers: {
        localization: (key, params) =>
          key === "of.required" ? `Host ${String(params.label)}.` : key,
      },
    },
  );
  expect(hostDefault.errors[0]?.error.message).toBe("Host Name.");
  const englishDefault = await validateSubmission(
    hostDefaultCompiled.form,
    { name: "" },
    { providers: { localization: () => undefined } },
  );
  expect(englishDefault.errors[0]?.error.message).toBe("Name is required");
  const session = e.createSession(compiled.form, { providers: unresolved });
  expect(await session.validate()).toEqual(literal);
  session.dispose();
});
test("validateSubmission resolves required messages for omitted JSON keys and keeps error order", async () => {
  const e = engine();
  const cases = [
    {
      name: "no override",
      rules: {},
      provider: (key: string) => key,
      expected: undefined,
    },
    {
      name: "literal only",
      rules: { messages: { required: "Please enter {label}." } },
      provider: (key: string) => key,
      expected: "Please enter Amount.",
    },
    {
      name: "resolved key only",
      rules: { messageKeys: { required: "amount.required" } },
      provider: (key: string, params: Record<string, unknown>) =>
        key === "amount.required" ? `Translated ${String(params.label)}.` : key,
      expected: "Translated Amount.",
    },
    {
      name: "unresolved key only",
      rules: { messageKeys: { required: "amount.required" } },
      provider: (key: string) => key,
      expected: "Amount is required",
    },
    {
      name: "resolved key beats literal",
      rules: {
        messages: { required: "Please enter {label}." },
        messageKeys: { required: "amount.required" },
      },
      provider: (key: string, params: Record<string, unknown>) =>
        key === "amount.required" ? `Translated ${String(params.label)}.` : key,
      expected: "Translated Amount.",
    },
    {
      name: "unresolved key falls back to literal",
      rules: {
        messages: { required: "Please enter {label}." },
        messageKeys: { required: "amount.required" },
      },
      provider: (key: string) => key,
      expected: "Please enter Amount.",
    },
  ] as const;

  for (const current of cases) {
    const compiled = compileForm(
      e,
      def([
        {
          id: "amount",
          key: "amount",
          type: "number",
          label: "Amount",
          validation: { required: true, ...current.rules },
        },
      ]),
    );
    expect(compiled.ok, current.name).toBe(true);
    if (!compiled.ok) continue;
    for (const [name, submission] of [
      ["omitted", {}],
      ["null", { amount: null }],
    ] as const) {
      const result = await validateSubmission(compiled.form, submission, {
        providers: { localization: current.provider },
      });
      expect(result.valid, `${current.name}: ${name}`).toBe(false);
      expect(
        result.errors.map(({ error }) => error.code),
        `${current.name}: ${name}`,
      ).toEqual(["required"]);
      expect(result.errors[0]?.error.message, `${current.name}: ${name}`).toBe(
        current.expected,
      );
    }
    const undefinedProperty = await validateSubmission(
      compiled.form,
      { amount: undefined },
      { providers: { localization: current.provider } },
    );
    expect(undefinedProperty.valid, `${current.name}: undefined property`).toBe(
      false,
    );
    expect(
      undefinedProperty.errors.map(({ error }) => error.code),
      `${current.name}: undefined property`,
    ).toEqual(["submission"]);
  }

  const ordered = compileForm(
    e,
    def([
      {
        id: "first",
        key: "first",
        type: "text",
        label: "First",
        validation: {
          required: true,
          messages: { required: "First {label}." },
        },
      },
      {
        id: "second",
        key: "second",
        type: "text",
        label: "Second",
        validation: {
          required: true,
          messages: { required: "Second {label}." },
        },
      },
    ]),
  );
  expect(ordered.ok).toBe(true);
  if (!ordered.ok) return;
  const orderedResult = await validateSubmission(
    ordered.form,
    {},
    {
      providers: { localization: (key) => key },
    },
  );
  expect(
    orderedResult.errors.map(({ componentId, error }) => [
      componentId,
      error.message,
    ]),
  ).toEqual([
    ["first", "First First."],
    ["second", "Second Second."],
  ]);

  const omittedOptionalAndHidden = compileForm(
    e,
    def([
      { id: "optional", key: "optional", type: "text", label: "Optional" },
      {
        id: "hidden",
        key: "hidden",
        type: "text",
        label: "Hidden",
        visibleWhen: false,
        validation: { required: true },
      },
    ]),
  );
  expect(omittedOptionalAndHidden.ok).toBe(true);
  if (!omittedOptionalAndHidden.ok) return;
  expect(
    (await validateSubmission(omittedOptionalAndHidden.form, {})).valid,
  ).toBe(true);
});
test("Tier 1 generated schema accepts all good samples and rejects every bad sample in Ajv and runtime", async () => {
  const e = engine();
  const compiled = compileForm(e, load("tier1/registration.json"));
  expect(compiled.ok).toBe(true);
  if (!compiled.ok) return;
  const schema = toSubmissionSchema(compiled.form);
  const validate = ajv.compile(schema);
  expect(validate(load("tier1/registration.data.json"))).toBe(true);
  expect(
    (
      await validateSubmission(
        compiled.form,
        load("tier1/registration.data.json"),
      )
    ).valid,
  ).toBe(true);
  for (const data of load("tier1/registration.invalid.json") as unknown[]) {
    expect(validate(data)).toBe(false);
    expect((await validateSubmission(compiled.form, data)).valid).toBe(false);
  }
});
test("email schema retains both built-in syntax and explicit host patterns", async () => {
  const r = engine().compile(
    def([
      {
        id: "email",
        type: "email",
        key: "email",
        validation: { required: true, pattern: "@example\\.com$" },
      },
    ]),
  );
  if (!r.ok) throw new Error("compile");
  const validate = ajv.compile(toSubmissionSchema(r.form));
  for (const [email, valid] of [
    ["ana@example.com", true],
    ["ana@other.com", false],
    ["@example.com", false],
  ] as const) {
    expect(validate({ email })).toBe(valid);
    expect((await validateSubmission(r.form, { email })).valid).toBe(valid);
  }
});
test("canonical submission boundary rejects unsafe/non-object data, unknown fields, wrong object scopes and coercions", async () => {
  const e = engine();
  const r = e.compile(
    def([
      {
        id: "container",
        type: "container",
        key: "nested",
        components: [{ id: "n", type: "number", key: "n" }],
      },
      { id: "t", type: "text", key: "t" },
    ]),
  );
  if (!r.ok) throw new Error("compile");
  for (const data of [
    null,
    [],
    "text",
    { t: undefined },
    { extra: true },
    { nested: "bad" },
    { nested: { extra: 1 } },
    { nested: { n: "12" } },
    { t: {} },
    JSON.parse('{"__proto__":{"polluted":true}}'),
  ])
    expect((await validateSubmission(r.form, data)).valid).toBe(false);
  expect(
    (await validateSubmission(r.form, { nested: { n: 12 }, t: "ok" })).valid,
  ).toBe(true);
});
test("missing required defaults and forged calculations fail; conditional/custom rules are retained as annotations", async () => {
  const e = engine();
  const r = e.compile(
    def([
      {
        id: "a",
        type: "number",
        key: "a",
        defaultValue: 2,
        validation: { required: true },
      },
      {
        id: "b",
        type: "number",
        key: "b",
        calculate: { expr: ["mul", { ref: "a" }, 2] },
      },
      {
        id: "c",
        type: "text",
        key: "c",
        visibleWhen: ["gt", { ref: "a" }, 4],
        validation: { required: true },
        disabledWhen: false,
      },
    ]),
  );
  if (!r.ok) throw new Error("compile");
  expect(await validateSubmission(r.form, {})).toMatchObject({
    valid: false,
    errors: [{ componentId: "a", error: { code: "required" } }],
  });
  expect(await validateSubmission(r.form, { a: 2, b: 9 })).toMatchObject({
    valid: false,
    errors: [{ error: { code: "calculated" } }],
  });
  expect((await validateSubmission(r.form, { a: 2, b: 4, c: "" })).valid).toBe(
    true,
  );
  const schema = toSubmissionSchema(r.form);
  expect(JSON.stringify(schema)).toContain("x-ourform-visibility");
  expect(JSON.stringify(schema)).toContain("x-ourform-calculate");
  expect(JSON.stringify(schema)).toContain("x-ourform-disabledWhen");
});
test("customer Node providers and async validation share browser rules without a renderer or external runtime dependency", async () => {
  const e = createEngine({
    validators: {
      unique: {
        validate: async (value, ctx) =>
          value === ctx.providers.reserved
            ? { code: "taken", messageKey: "demo.taken" }
            : null,
      },
    },
  }).register({ type: "text", title: "Text", value: stringValue() });
  const r = compileForm(
    e,
    def([
      {
        id: "a",
        type: "text",
        key: "a",
        validation: { custom: [{ validator: "unique" }] },
      },
    ]),
  );
  if (!r.ok) throw new Error("compile");
  expect(
    await validateSubmission(
      r.form,
      { a: "reserved" },
      { providers: { reserved: "reserved" } },
    ),
  ).toMatchObject({ valid: false, errors: [{ error: { code: "taken" } }] });
  expect((await validateSubmission(r.form, { a: "free" })).valid).toBe(true);
  expect(JSON.stringify(toSubmissionSchema(r.form))).toContain(
    "x-ourform-validators",
  );
});
test("custom value adapters may reject malformed inputs without throwing from validateSubmission", async () => {
  const e = createEngine().register({
    type: "strict",
    title: "Strict",
    value: {
      ...stringValue(),
      normalize: (v) => {
        if (typeof v !== "string") throw new Error("bad");
        return v;
      },
    },
  });
  const r = e.compile(def([{ id: "s", type: "strict", key: "s" }]));
  if (!r.ok) throw new Error("compile");
  expect(
    (await validateSubmission(r.form, { s: 3 })).errors[0]!.error.code,
  ).toBe("type");
  const broken = createEngine().register({
    type: "broken",
    title: "Broken",
    value: {
      ...stringValue(),
      normalize: () => {
        throw new Error("bad default");
      },
    },
  });
  const b = broken.compile(def([{ id: "b", type: "broken", key: "b" }]));
  if (!b.ok) throw new Error("compile");
  expect((await validateSubmission(b.form, {})).errors[0]!.error.code).toBe(
    "submission",
  );
});
test("JSON equality ignores custom-object property order and preserves arrays", async () => {
  const adapter = {
    empty: () => null,
    normalize: (value: unknown) =>
      value && typeof value === "object"
        ? { a: (value as { a: unknown }).a, b: (value as { b: unknown }).b }
        : null,
    isEmpty: (v: unknown) => v === null,
    jsonSchema: () => ({ type: ["object", "null"] }),
  };
  const e = createEngine()
    .register({ type: "object", title: "Object", value: adapter })
    .register({
      type: "array",
      title: "Array",
      value: {
        empty: () => [] as number[],
        normalize: (v) => (Array.isArray(v) ? v : []),
        isEmpty: (v) => !v.length,
        jsonSchema: () => ({ type: "array" }),
      },
    });
  const r = e.compile(
    def([
      { id: "o", type: "object", key: "o" },
      {
        id: "a",
        type: "array",
        key: "a",
        validation: { minItems: 1, maxItems: 3 },
      },
    ]),
  );
  if (!r.ok) throw new Error("compile");
  expect(
    (await validateSubmission(r.form, { o: { b: 2, a: 1 }, a: [1, 2] })).valid,
  ).toBe(true);
  expect(
    ajv.compile(toSubmissionSchema(r.form))({ o: null, a: [1, 2, 3, 4] }),
  ).toBe(false);
});
test("schema generation preserves nested required scopes, optional empties and Unicode string lengths", async () => {
  const e = engine();
  const r = e.compile(
    def([
      {
        id: "section",
        type: "container",
        key: "group",
        components: [
          {
            id: "n",
            type: "text",
            key: "name",
            validation: {
              required: true,
              minLength: 2,
              maxLength: 4,
              pattern: "^[A-Z😀]+$",
            },
          },
        ],
      },
    ]),
  );
  if (!r.ok) throw new Error("compile");
  const validate = ajv.compile(toSubmissionSchema(r.form));
  for (const data of [
    {},
    { group: {} },
    { group: { name: " " } },
    { group: { name: "😀" } },
    { group: { name: "lower" } },
  ])
    expect(validate(data)).toBe(false);
  expect(validate({ group: { name: "😀😀" } })).toBe(true);
  expect(
    (await validateSubmission(r.form, { group: { name: "😀😀" } })).valid,
  ).toBe(true);
});
test("schema exports are isolated JSON snapshots, with explicit missing adapter hints and rejected row schemas", () => {
  const e = createEngine().register({
    type: "n",
    title: "No hint",
    value: { ...numberValue(), jsonSchema: undefined },
  } as never);
  const r = e.compile(def([{ id: "n", type: "n", key: "n" }]));
  if (!r.ok) throw new Error("compile");
  const a = toSubmissionSchema(r.form);
  a.title = "changed";
  expect(toSubmissionSchema(r.form).title).toBeUndefined();
  expect(JSON.stringify(a)).toContain("x-ourform-adapter");
  expect(() =>
    toSubmissionSchema({
      definition: { id: "rows" },
      nodes: [
        {
          node: { id: "r", type: "r" },
          path: [{ row: "x" }],
          model: { value: { empty: () => "" } },
        },
      ],
    }),
  ).toThrow("M10");
  expect(() =>
    toSubmissionSchema({
      definition: { id: "bad" },
      nodes: [
        {
          node: { id: "r", type: "r" },
          path: ["r"],
          model: { value: { empty: () => "", jsonSchema: () => new Date() } },
        },
      ],
    }),
  ).toThrow();
});

test("serialized custom values round-trip through normalize/serialize without permitting coercion", async () => {
  const value = {
    empty: () => ({ n: 0 }),
    normalize: (input: unknown) =>
      typeof input === "number" ? { n: input } : { n: 0 },
    isEmpty: (input: { n: number }) => input.n === 0,
    serialize: (input: { n: number }) => input.n,
    jsonSchema: () => ({ type: "number" }),
  };
  const e = createEngine().register({ type: "serial", title: "Serial", value });
  const compiled = e.compile(def([{ id: "n", type: "serial", key: "n" }]));
  if (!compiled.ok) throw new Error("compile");
  expect((await validateSubmission(compiled.form, { n: 2 })).valid).toBe(true);
  expect((await validateSubmission(compiled.form, { n: "2" })).valid).toBe(
    false,
  );
  const check = ajv.compile(toSubmissionSchema(compiled.form));
  expect(check({ n: 0 })).toBe(true);
  expect(check({ n: {} })).toBe(false);
});

test("explicit good/bad data companions for every legacy fixture pass/fail both SDK and Ajv", async () => {
  const names = readdirSync(
    new URL("../../../fixtures/forms", import.meta.url),
  ).filter((f) => f.endsWith(".json") && !f.includes(".invalid"));
  for (const name of names) {
    const result = engine().compile(load(name));
    if (!result.ok) throw new Error(name);
    const good = load(`../submissions/${name.slice(0, -5)}.data.json`);
    const bad = load(
      `../submissions/${name.slice(0, -5)}.invalid.json`,
    ) as unknown[];
    const validate = ajv.compile(toSubmissionSchema(result.form));
    expect(validate(good), name).toBe(true);
    expect((await validateSubmission(result.form, good)).valid, name).toBe(
      true,
    );
    for (const data of bad) {
      expect(validate(data), name).toBe(false);
      expect((await validateSubmission(result.form, data)).valid, name).toBe(
        false,
      );
    }
  }
});

test("null serialization is a canonical empty value, including calculated fields", async () => {
  const e = createEngine().register({
    type: "v",
    title: "Value",
    value: {
      empty: () => ({ n: 0 }),
      normalize: (input: unknown) => ({
        n: typeof input === "number" ? input : 0,
      }),
      isEmpty: (input: { n: number }) => input.n === 0,
      serialize: (input: { n: number }) => input.n || null,
      jsonSchema: () => ({ type: ["number", "null"] }),
    },
  });
  const empty = e.compile(def([{ id: "a", type: "v", key: "a" }]));
  if (!empty.ok) throw new Error("compile");
  expect((await validateSubmission(empty.form, { a: null })).valid).toBe(true);
  expect(ajv.compile(toSubmissionSchema(empty.form))({ a: null })).toBe(true);
  const calc = e.compile(
    def([{ id: "a", type: "v", key: "a", calculate: { expr: 2 } }]),
  );
  if (!calc.ok) throw new Error("compile");
  expect((await validateSubmission(calc.form, { a: 2 })).valid).toBe(true);
  expect(
    (await validateSubmission(calc.form, { a: 3 })).errors[0]!.error.code,
  ).toBe("calculated");
});

test("unknownKeys defaults to reject; strip filters nested scopes before providers without mutating input", async () => {
  const seen: unknown[] = [];
  const e = engine();
  const observer = createEngine({
    validators: {
      inspect: {
        validate: (_value, context) => {
          seen.push(context.data);
          return null;
        },
      },
    },
  });
  for (const field of e.listFields()) observer.register(field);
  const r = observer.compile(
    def([
      {
        id: "box",
        type: "container",
        key: "group",
        components: [
          {
            id: "name",
            key: "name",
            type: "text",
            validation: { required: true, custom: [{ validator: "inspect" }] },
          },
        ],
      },
    ]),
  );
  if (!r.ok) throw new Error("compile");
  const input = {
    extra: "discard",
    group: { name: "Ada", extra: { deep: "discard" } },
  };
  const original = structuredClone(input);
  expect(await validateSubmission(r.form, input)).toMatchObject({
    valid: false,
    errors: [{ path: ["extra"] }, { path: ["group", "extra"] }],
  });
  expect(seen).toEqual([]);
  expect(
    (await validateSubmission(r.form, input, { unknownKeys: "reject" })).valid,
  ).toBe(false);
  expect(
    await validateSubmission(r.form, input, { unknownKeys: "strip" }),
  ).toEqual({ valid: true, errors: [] });
  expect(seen).toEqual([{ group: { name: "Ada" } }]);
  expect(input).toEqual(original);
  for (const bad of [
    { group: "wrong" },
    { group: null },
    { group: [] },
    { group: { name: 42 } },
    { group: {} },
    JSON.parse('{"group":{"name":"Ada"},"extra":{"__proto__":{}}}'),
  ])
    expect(
      (await validateSubmission(r.form, bad, { unknownKeys: "strip" })).valid,
    ).toBe(false);
  await expect(
    validateSubmission(r.form, input, { unknownKeys: "invalid" as never }),
  ).rejects.toThrow("unknownKeys must");
});

test("strip treats adapter-owned objects and arrays as opaque and still rejects forged calculations", async () => {
  const e = engine().register({
    type: "opaque",
    title: "Opaque",
    value: {
      empty: () => null,
      normalize: (value: unknown) => value,
      isEmpty: (value: unknown) => value === null,
    },
  });
  const r = e.compile(
    def([
      { id: "o", type: "opaque", key: "o" },
      { id: "a", type: "number", key: "a" },
      {
        id: "b",
        type: "number",
        key: "b",
        calculate: { expr: ["mul", { ref: "a" }, 2] },
      },
    ]),
  );
  if (!r.ok) throw new Error("compile");
  for (const o of [{ arbitrary: { preserved: true } }, [{ nested: 1 }]])
    expect(
      (
        await validateSubmission(
          r.form,
          { o, a: 2, b: 4, extra: "ignored" },
          { unknownKeys: "strip" },
        )
      ).valid,
    ).toBe(true);
  expect(
    (
      await validateSubmission(
        r.form,
        { o: null, a: 2, b: 99, extra: "ignored" },
        { unknownKeys: "strip" },
      )
    ).errors,
  ).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        error: expect.objectContaining({ code: "calculated" }),
      }),
    ]),
  );
});
