import { inspectJson, isRecord, isSafeKey } from "./json";
import type { ComponentNode } from "./types";
export const emailPattern = "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$";
export type JSONSchema = Record<string, unknown>;
/** Structural input avoids a schema → core dependency. CompiledForm satisfies this contract. */
export interface SubmissionSchemaSource {
  definition: { id: string; title?: string };
  logic?: {
    submissionSchema(
      build: (source: SubmissionSchemaSource) => JSONSchema,
    ): JSONSchema;
  };
  nodes: readonly {
    dynamicValidation?: boolean;
    node: ComponentNode;
    path: readonly (string | { row: string })[];
    parentId?: string;
    model: {
      dataScope?: string;
      validators?: readonly unknown[];
      properties?: Record<string, { default?: unknown }>;
      value?: {
        empty(): unknown;
        normalize?(value: unknown): unknown;
        isEmpty?(value: unknown): boolean;
        serialize?(value: unknown): unknown;
        jsonSchema?(config: unknown): object;
      };
    };
  }[];
}
function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
export function toSubmissionSchema(form: SubmissionSchemaSource): JSONSchema {
  if (form.logic) {
    const schema = form.logic.submissionSchema(toSubmissionSchema);
    if (!isRecord(schema) || inspectJson(schema).length)
      throw new Error("Logic schema annotations must be safe JSON.");
    return clone(schema);
  }
  const root: JSONSchema = {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    type: "object",
    properties: {},
    additionalProperties: false,
  };
  if (form.definition.title) root.title = form.definition.title;
  const byId = new Map(form.nodes.map((entry) => [entry.node.id, entry]));
  for (const entry of form.nodes) {
    if (!entry.model.value && entry.model.dataScope !== "object") continue;
    if (entry.path.some((part) => typeof part !== "string"))
      throw new Error("Row schemas require M10.");
    if (entry.path.some((key) => typeof key === "string" && !isSafeKey(key)))
      throw new Error("Unsafe schema path.");
    const ancestors = [entry];
    for (
      let parent = entry.parentId;
      parent;
      parent = byId.get(parent)?.parentId
    )
      ancestors.push(byId.get(parent)!);
    const conditions = ancestors
      .filter((e) => e.node.visibleWhen !== undefined)
      .map((e) => ({
        componentId: e.node.id,
        visibleWhen: e.node.visibleWhen,
      }));
    const dynamic = conditions.length > 0 || entry.dynamicValidation === true;
    const config = Object.fromEntries(
      Object.entries(entry.model.properties ?? {}).map(([key, p]) => [
        key,
        Object.hasOwn(entry.node.properties ?? {}, key)
          ? entry.node.properties![key]
          : p.default,
      ]),
    );
    const adapter = entry.model.value;
    const hint = adapter
      ? (adapter.jsonSchema?.(config) ?? {
          "x-ourform-adapter": entry.node.type,
        })
      : { type: "object", properties: {}, additionalProperties: false };
    if (!isRecord(hint) || inspectJson(hint).length)
      throw new Error("ValueAdapter.jsonSchema must return safe JSON.");
    let field: JSONSchema = clone(hint);
    if (adapter) {
      const rules = entry.node.validation ?? {};
      const constraints: JSONSchema = {};
      for (const key of [
        "minLength",
        "maxLength",
        "pattern",
        "minItems",
        "maxItems",
      ] as const)
        if (rules[key] !== undefined) constraints[key] = rules[key];
      if (rules.min !== undefined) constraints.minimum = rules.min;
      if (rules.max !== undefined) constraints.maximum = rules.max;
      const modelValidators = (entry.model.validators ?? []).map((validator) =>
        typeof validator === "string"
          ? validator
          : isRecord(validator) && typeof validator.name === "string"
            ? validator.name
            : "",
      );
      if (modelValidators.includes("email"))
        constraints.allOf = [{ pattern: emailPattern }];
      if (modelValidators.includes("options"))
        constraints.enum = (config.options as { value: string }[]).map(
          (option) => option.value,
        );
      if (
        rules.step !== undefined &&
        rules.step > 0 &&
        (rules.min === undefined || rules.min === 0)
      )
        constraints.multipleOf = rules.step;
      const empty = adapter.serialize
        ? adapter.serialize(adapter.empty())
        : adapter.empty();
      if (inspectJson(empty).length)
        throw new Error("Serialized empty value must be safe JSON.");
      // Boolean adapters have a finite canonical domain. Consent adapters may
      // regard both false and null as empty even though empty() returns null.
      const types = Array.isArray(hint.type) ? hint.type : [hint.type];
      const empties = [
        ...new Set([
          empty,
          ...(types.includes("boolean") &&
          types.every((type) => type === "boolean" || type === "null") &&
          adapter.isEmpty
            ? [false, true, ...(types.includes("null") ? [null] : [])].filter(
                (value) =>
                  adapter.isEmpty!(
                    adapter.normalize ? adapter.normalize(value) : value,
                  ),
              )
            : []),
        ]),
      ];
      const emptySchema =
        typeof empty === "string" && empty.trim() === ""
          ? { type: "string", pattern: "^\\s*$" }
          : empties.length === 1
            ? { const: empties[0] }
            : { enum: empties };
      const nonempty: JSONSchema = {
        allOf: [field, constraints, { not: emptySchema }],
      };
      field = dynamic
        ? { ...field, "x-ourform-validation": rules }
        : rules.required
          ? nonempty
          : { anyOf: [emptySchema, nonempty] };
      if (
        rules.custom?.length ||
        modelValidators.some((v) => !["email", "options"].includes(v))
      )
        field["x-ourform-validators"] = {
          custom: rules.custom ?? [],
          model: modelValidators,
        };
      if (entry.node.calculate)
        field["x-ourform-calculate"] = entry.node.calculate;
      if (entry.node.disabledWhen !== undefined)
        field["x-ourform-disabledWhen"] = entry.node.disabledWhen;
    }
    if (conditions.length) field["x-ourform-visibility"] = conditions;
    if (entry.node.label) field.title = entry.node.label;
    let target = root;
    const path = entry.path as readonly string[];
    for (const [index, key] of path.entries()) {
      const properties = target.properties as Record<string, JSONSchema>;
      if (index === path.length - 1) properties[key] = field;
      else
        properties[key] ??= {
          type: "object",
          properties: {},
          additionalProperties: false,
        };
      if (entry.node.validation?.required && !dynamic) {
        const required = (target.required ??= []) as string[];
        if (!required.includes(key)) required.push(key);
      }
      target = properties[key]!;
    }
  }
  return clone(root);
}
