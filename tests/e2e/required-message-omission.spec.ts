import { expect, test } from "@playwright/test";
import { build } from "esbuild";

const browserHarness = build({
  stdin: {
    contents: `
      import { builtinFields } from "@ourform/components";
      import { createEngine } from "@ourform/core";
      import { validateSubmission } from "@ourform/validation";

      globalThis.__ourFormRequiredHarness = async (definition, providerMode) => {
        const engine = createEngine();
        for (const field of builtinFields) engine.register(field.model);
        const compiled = engine.compile(definition);
        if (!compiled.ok) return { diagnostics: compiled.diagnostics };
        const providers = {
          localization: (key, params) =>
            providerMode === "translated" && key === "amount.required"
              ? "Translated " + String(params.label) + "."
              : key,
        };
        const inputs = [
          ["omitted", {}],
          ["null", { amount: null }],
          ["undefined", Object.assign({}, { amount: undefined })],
        ];
        const results = [];
        for (const [name, submission] of inputs) {
          const result = await validateSubmission(compiled.form, submission, { providers });
          results.push({
            name,
            valid: result.valid,
            errors: result.errors.map(({ componentId, path, error }) => ({
              componentId,
              path,
              code: error.code,
              messageKey: error.messageKey,
              message: error.message ?? null,
            })),
          });
        }
        return { results };
      };
    `,
    resolveDir: process.cwd(),
    sourcefile: "m09e-required-message-browser-harness.js",
  },
  bundle: true,
  format: "iife",
  platform: "browser",
  write: false,
});

type RequiredCase = {
  name: string;
  rules: {
    required: true;
    messages?: Record<string, string>;
    messageKeys?: Record<string, string>;
  };
  providerMode: "unresolved" | "translated";
  expectedMessage: string | null;
};

const cases: readonly RequiredCase[] = [
  {
    name: "neither",
    rules: { required: true },
    providerMode: "unresolved",
    expectedMessage: null,
  },
  {
    name: "literal only",
    rules: { required: true, messages: { required: "Please enter {label}." } },
    providerMode: "unresolved",
    expectedMessage: "Please enter Amount.",
  },
  {
    name: "translation key only, resolved",
    rules: { required: true, messageKeys: { required: "amount.required" } },
    providerMode: "translated",
    expectedMessage: "Translated Amount.",
  },
  {
    name: "translation key only, unresolved",
    rules: { required: true, messageKeys: { required: "amount.required" } },
    providerMode: "unresolved",
    expectedMessage: "Amount is required",
  },
  {
    name: "translated key wins over literal",
    rules: {
      required: true,
      messages: { required: "Please enter {label}." },
      messageKeys: { required: "amount.required" },
    },
    providerMode: "translated",
    expectedMessage: "Translated Amount.",
  },
  {
    name: "unresolved key falls back to literal",
    rules: {
      required: true,
      messages: { required: "Please enter {label}." },
      messageKeys: { required: "amount.required" },
    },
    providerMode: "unresolved",
    expectedMessage: "Please enter Amount.",
  },
];

function definition(rules: RequiredCase["rules"]) {
  return {
    $formVersion: "1.0",
    id: "required-message-test",
    display: "form",
    components: [
      {
        id: "amount",
        key: "amount",
        type: "number",
        label: "Amount",
        validation: rules,
      },
    ],
  };
}

async function installHarness(page: import("@playwright/test").Page) {
  const bundle = await browserHarness;
  const source = bundle.outputFiles[0]?.text;
  if (!source)
    throw new Error("The browser validation harness did not bundle.");
  await page.setContent("<!doctype html><html><body></body></html>");
  await page.addScriptTag({ content: source });
}

for (const current of cases) {
  test(`browser validateSubmission resolves omitted required messages: ${current.name}`, async ({
    page,
  }) => {
    await installHarness(page);
    const output = await page.evaluate(
      async ({ form, providerMode }) => {
        const harness = (
          window as unknown as {
            __ourFormRequiredHarness: (
              definition: unknown,
              providerMode: string,
            ) => Promise<unknown>;
          }
        ).__ourFormRequiredHarness;
        return harness(form, providerMode);
      },
      { form: definition(current.rules), providerMode: current.providerMode },
    );
    const result = output as {
      results: {
        name: string;
        valid: boolean;
        errors: { code: string; message: string | null }[];
      }[];
    };
    const omitted = result.results.find((entry) => entry.name === "omitted");
    const nullValue = result.results.find((entry) => entry.name === "null");
    const undefinedValue = result.results.find(
      (entry) => entry.name === "undefined",
    );
    for (const [name, entry] of [
      ["omitted", omitted],
      ["null", nullValue],
    ] as const) {
      expect(entry, name).toBeDefined();
      expect(entry!.valid, name).toBe(false);
      expect(
        entry!.errors.map((error) => error.code),
        name,
      ).toEqual(["required"]);
      expect(entry!.errors[0]?.message, name).toBe(current.expectedMessage);
    }
    expect(undefinedValue?.valid).toBe(false);
    expect(undefinedValue?.errors.map((error) => error.code)).toEqual([
      "submission",
    ]);
  });
}

test("browser validateSubmission keeps omitted optional and hidden fields valid and preserves error order", async ({
  page,
}) => {
  await installHarness(page);
  const output = await page.evaluate(async () => {
    const harness = (
      window as unknown as {
        __ourFormRequiredHarness: (
          definition: unknown,
          providerMode: string,
        ) => Promise<unknown>;
      }
    ).__ourFormRequiredHarness;
    const cases = [
      {
        $formVersion: "1.0",
        id: "omission-validity",
        display: "form",
        components: [
          { id: "optional", key: "optional", type: "text", label: "Optional" },
          {
            id: "hidden",
            key: "hidden",
            type: "text",
            label: "Hidden",
            visibleWhen: false,
            validation: { required: true },
          },
        ],
      },
      {
        $formVersion: "1.0",
        id: "order",
        display: "form",
        components: [
          {
            id: "first",
            key: "amount",
            type: "text",
            label: "First",
            validation: {
              required: true,
              messages: { required: "First {label}." },
            },
          },
          {
            id: "second",
            key: "amount2",
            type: "text",
            label: "Second",
            validation: {
              required: true,
              messages: { required: "Second {label}." },
            },
          },
        ],
      },
    ];
    return Promise.all(cases.map((form) => harness(form, "unresolved")));
  });
  const results = output as {
    results: {
      valid: boolean;
      errors: { componentId: string; code: string; message: string | null }[];
    }[];
  }[];
  expect(results[0]?.results[0]?.valid).toBe(true);
  expect(
    results[1]?.results[0]?.errors.map(({ componentId, code, message }) => [
      componentId,
      code,
      message,
    ]),
  ).toEqual([
    ["first", "required", "First First."],
    ["second", "required", "Second Second."],
  ]);
});
