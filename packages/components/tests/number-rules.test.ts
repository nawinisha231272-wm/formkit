import { test, expect } from "vitest";
import { createEngine } from "@ourform/core";
import { toSubmissionSchema } from "@ourform/schema";
import { validateSubmission } from "@ourform/validation";
import { numberField } from "../src/index";

function compile(validation: Record<string, number> = {}) {
  const engine = createEngine().register(numberField.model);
  const result = engine.compile({
    $formVersion: "1.0",
    id: "number-rules",
    display: "form",
    components: [
      {
        id: "amount",
        type: "number",
        key: "amount",
        validation,
      },
    ],
  });
  if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
  return result.form;
}

test("number step uses decimal-safe grid math, anchored at min", async () => {
  const form = compile({ min: -1, step: 0.1, decimals: 1 });
  expect((await validateSubmission(form, { amount: -0.7 })).valid).toBe(true);
  expect(
    (await validateSubmission(form, { amount: -0.75 })).errors,
  ).toMatchObject([
    { error: { code: "decimals" } },
    { error: { code: "step" } },
  ]);
  expect((await validateSubmission(form, { amount: 0.3 })).valid).toBe(true);
  expect(
    (await validateSubmission(form, { amount: 0.30000000000000004 })).valid,
  ).toBe(false);
});

test("number decimal precision handles exponents, zero and negative values", async () => {
  expect(
    (await validateSubmission(compile({ decimals: 7 }), { amount: 1e-7 }))
      .valid,
  ).toBe(true);
  expect(
    (await validateSubmission(compile({ decimals: 6 }), { amount: 1e-7 }))
      .errors,
  ).toMatchObject([{ error: { code: "decimals" } }]);
  expect(
    (await validateSubmission(compile({ step: 2, min: -3 }), { amount: -1 }))
      .valid,
  ).toBe(true);
  expect(
    (await validateSubmission(compile({ step: 2, min: -3 }), { amount: 0 }))
      .errors,
  ).toMatchObject([{ error: { code: "step" } }]);
  expect(
    (await validateSubmission(compile({ decimals: 0 }), { amount: 0 })).valid,
  ).toBe(true);
  expect(
    (await validateSubmission(compile({ decimals: 2 }), { amount: null }))
      .valid,
  ).toBe(true);
});

test("submission schema uses multipleOf only for zero-anchored steps", () => {
  const zeroAnchored = toSubmissionSchema(compile({ step: 0.25 }));
  expect(JSON.stringify(zeroAnchored)).toContain('"multipleOf":0.25');
  const minAnchored = toSubmissionSchema(compile({ min: 1, step: 0.25 }));
  expect(JSON.stringify(minAnchored)).not.toContain("multipleOf");
});
