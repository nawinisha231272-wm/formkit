import { numberLogicProperties } from "./logic-properties";
import {
  defineField,
  h,
  controlAttributes,
  numberValue,
  type ModelValidator,
} from "@ourform/sdk";

function decimal(value: number): { coefficient: bigint; scale: number } {
  const match = /^([+-]?)(\d+)(?:\.(\d*))?(?:e([+-]?\d+))?$/iu.exec(
    value.toString(),
  );
  if (!match) return { coefficient: 0n, scale: 0 };
  const fraction = match[3] ?? "";
  const exponent = Number(match[4] ?? 0);
  const digits = `${match[2]}${fraction}`.replace(/^0+(?=\d)/u, "");
  let coefficient = BigInt(digits || "0") * (match[1] === "-" ? -1n : 1n);
  let scale = fraction.length - exponent;
  if (scale < 0) {
    coefficient *= 10n ** BigInt(-scale);
    scale = 0;
  }
  while (scale && coefficient % 10n === 0n) {
    coefficient /= 10n;
    scale -= 1;
  }
  return { coefficient, scale };
}

const pow10 = (places: number) => 10n ** BigInt(places);
const numberRulesValidator: ModelValidator = {
  name: "number-rules",
  validate(value, context) {
    if (typeof value !== "number" || !Number.isFinite(value)) return null;
    const rules = context.config.validation as
      | { min?: number; step?: number; decimals?: number }
      | undefined;
    if (!rules) return null;
    const errors = [];
    const number = decimal(value);
    if (rules.decimals !== undefined && number.scale > rules.decimals)
      errors.push({
        code: "decimals",
        messageKey: "of.validation.decimals",
        params: { decimals: rules.decimals },
      });
    if (rules.step !== undefined && rules.step > 0) {
      const step = decimal(rules.step);
      const anchor = decimal(rules.min ?? 0);
      const scale = Math.max(number.scale, step.scale, anchor.scale);
      const delta =
        number.coefficient * pow10(scale - number.scale) -
        anchor.coefficient * pow10(scale - anchor.scale);
      const stride = step.coefficient * pow10(scale - step.scale);
      if (delta % stride !== 0n)
        errors.push({
          code: "step",
          messageKey: "of.validation.step",
          params: { step: rules.step },
        });
    }
    return errors.length ? errors : null;
  },
};

export const numberField = defineField({
  type: "number",
  logicSettable: numberLogicProperties,
  title: "Number",
  value: numberValue({ empty: null }),
  validators: [numberRulesValidator],
  control: (p) =>
    h("input", {
      ...controlAttributes(p),
      type: "number",
      ...(p.validation?.min === undefined ? {} : { min: p.validation.min }),
      ...(p.validation?.max === undefined ? {} : { max: p.validation.max }),
      step:
        p.validation?.step && p.validation.step > 0
          ? p.validation.step
          : p.validation?.decimals === undefined
            ? "any"
            : 10 ** -p.validation.decimals,
      value: p.value ?? "",
      class: p.theme.classFor("control"),
      oninput: (e: Event) => {
        const n = (e.target as HTMLInputElement).valueAsNumber;
        p.setValue(Number.isFinite(n) ? n : null);
      },
      onblur: p.onBlur,
    }),
});
