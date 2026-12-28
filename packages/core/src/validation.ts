import type { CompiledNode, FieldError } from "./types";
import { englishMessage, formatMessage } from "./messages";
import type { ValidationRules } from "@ourform/schema";
const messageRules = new Set([
  "required",
  "minLength",
  "maxLength",
  "min",
  "max",
  "pattern",
  "minItems",
  "maxItems",
  "email",
  "option",
]);

export function resolveValidationMessage(
  error: FieldError,
  rules: ValidationRules | undefined,
  label: string,
  translate: (
    key: string,
    params: Record<string, unknown>,
  ) => string | undefined,
): FieldError {
  const key = error.code;
  if (!messageRules.has(key)) return error;
  const hasKey = Object.hasOwn(rules?.messageKeys ?? {}, key);
  const hasLiteral = Object.hasOwn(rules?.messages ?? {}, key);
  if (!hasKey && !hasLiteral) return error;
  const params = { ...error.params, label };
  if (hasKey) {
    const messageKey = rules!.messageKeys![key]!;
    const translated = translate(messageKey, params);
    if (translated !== undefined && translated !== messageKey)
      return { ...error, message: translated };
  }
  if (hasLiteral)
    return {
      ...error,
      message: formatMessage(rules!.messages![key]!, params),
    };
  const defaultKey =
    key === "required" && error.messageKey === "of.validation.required"
      ? "of.required"
      : error.messageKey;
  const translated = translate(defaultKey, params);
  return {
    ...error,
    message:
      translated === undefined || translated === defaultKey
        ? englishMessage(defaultKey, params)
        : translated,
  };
}

export function validateValue(
  entry: CompiledNode,
  value: unknown,
  required = entry.node.validation?.required ?? false,
): FieldError[] {
  const rules = entry.node.validation;
  const adapter = entry.model.value;
  if (!adapter) return [];
  const errors: FieldError[] = [];
  const add = (code: string, params?: Record<string, unknown>) =>
    errors.push({
      code,
      messageKey: `of.validation.${code}`,
      ...(params ? { params } : {}),
    });
  if (adapter.isEmpty(value)) {
    if (required) add("required");
    return errors;
  }
  if (!rules) return [];
  if (typeof value === "string") {
    if (
      rules.minLength !== undefined &&
      Array.from(value).length < rules.minLength
    )
      add("minLength", { min: rules.minLength });
    if (
      rules.maxLength !== undefined &&
      Array.from(value).length > rules.maxLength
    )
      add("maxLength", { max: rules.maxLength });
    if (entry.pattern && !entry.pattern.test(value))
      add("pattern", { pattern: rules.pattern });
  }
  if (typeof value === "number") {
    if (rules.min !== undefined && value < rules.min)
      add("min", { min: rules.min });
    if (rules.max !== undefined && value > rules.max)
      add("max", { max: rules.max });
  }
  if (Array.isArray(value)) {
    if (rules.minItems !== undefined && value.length < rules.minItems)
      add("minItems", { min: rules.minItems });
    if (rules.maxItems !== undefined && value.length > rules.maxItems)
      add("maxItems", { max: rules.maxItems });
  }
  return errors;
}
