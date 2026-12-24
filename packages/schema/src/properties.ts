import { isRecord, inspectJson } from "./json";
import { shape } from "./shape";
import schema from "./form-structure.schema.json";
import type { Diagnostic, PropertyDescriptor } from "./types";
export function validateProperties(
  properties: Record<string, PropertyDescriptor>,
  input: unknown,
): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  if (!isRecord(input) || inspectJson(input).length)
    return [
      {
        severity: "error",
        code: "invalid-property",
        message: "Properties must be safe JSON objects.",
      },
    ];
  for (const [key, value] of Object.entries(input)) {
    const p = Object.hasOwn(properties, key) ? properties[key] : undefined;
    let valid = !!p;
    let message = `Invalid property: ${key}`;
    if (p)
      switch (p.kind) {
        case "number":
          valid =
            typeof value === "number" &&
            Number.isFinite(value) &&
            (p.min === undefined || value >= p.min) &&
            (p.max === undefined || value <= p.max);
          break;
        case "string":
        case "boolean":
          valid = typeof value === p.kind;
          break;
        case "select":
          valid =
            typeof value === "string" &&
            !!p.options?.some((o) => o.value === value);
          break;
        case "expr":
          valid = shape(value, schema.$defs.expr);
          break;
        case "options":
          valid = Array.isArray(value);
          if (Array.isArray(value)) {
            valid = value.every(
              (o) =>
                isRecord(o) &&
                typeof o.value === "string" &&
                o.value.trim().length > 0 &&
                typeof o.label === "string" &&
                o.label.trim().length > 0 &&
                Object.keys(o).every((k) => ["value", "label"].includes(k)),
            );
            const values = value.map((option) =>
              isRecord(option) && typeof option.value === "string"
                ? option.value
                : undefined,
            );
            if (valid && new Set(values).size !== value.length) {
              valid = false;
              message = "Choice values must be unique.";
            } else if (!valid) {
              message = "Each choice needs a non-empty value and label.";
            }
          }
          break;
        case "json":
          valid = true;
          break;
        default:
          valid = false;
      }
    if (!valid)
      diagnostics.push({
        severity: "error",
        code: "invalid-property",
        message,
      });
  }
  return diagnostics;
}
