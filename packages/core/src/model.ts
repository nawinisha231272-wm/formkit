import type { ComponentNode, Expr } from "@ourform/schema";
import type { Validator } from "./validators";
export type PropertyKind =
  | "string"
  | "number"
  | "boolean"
  | "select"
  | "expr"
  | "options"
  | "json";
export type PropertyGroup =
  | "Display"
  | "Data"
  | "Validation"
  | "Conditional"
  | "Layout"
  | "Accessibility"
  | (string & {});
export interface PropertyDefinition<T = unknown> {
  /** Explicit permission for root rules to derive this registered config value. */
  logicSettable?: boolean;
  kind: PropertyKind;
  label: string;
  default: T;
  group: PropertyGroup;
  min?: number;
  max?: number;
  options?: { value: string; label: string }[];
  description?: string;
  visibleWhen?: Expr;
  editor?: string;
}
export type LogicPropertyPath =
  | `properties.${string}`
  | "label"
  | "labelKey"
  | "description"
  | "placeholder"
  | "tooltip"
  | "prefix"
  | "suffix"
  | "ariaLabel"
  | `validation.${"min" | "max" | "minLength" | "maxLength" | "minItems" | "maxItems" | "pattern"}`;
export type PropertyMap = Record<string, PropertyDefinition>;
/** Trusted component-code validator; form JSON can only refer to registered names. */
export interface ModelValidator extends Validator {
  readonly name: string;
}
export type ConfigOf<P extends PropertyMap> = {
  [K in keyof P]: P[K] extends PropertyDefinition<infer T> ? T : never;
};
export interface ValueAdapter<T> {
  empty: () => T;
  normalize: (input: unknown) => T;
  isEmpty: (value: T) => boolean;
  equals?: (a: T, b: T) => boolean;
  serialize?: (value: T) => unknown;
  jsonSchema?: (config: unknown) => object;
}
export interface ComponentModel<T = unknown> {
  /** Safe wire-property capabilities; omitted means no wire-property permission. */
  logicSettable?: readonly LogicPropertyPath[];
  type: string;
  title: string;
  kind?: "field" | "layout" | "composite";
  dataScope?: "none" | "object" | "array";
  slots?:
    | readonly ComponentSlot[]
    | ((node: Readonly<ComponentNode>) => readonly ComponentSlot[]);
  expand?: (node: ComponentNode) => ComponentNode[];
  value?: ValueAdapter<T>;
  validators?: readonly (string | ModelValidator)[];
  properties?: PropertyMap;
  builder?: {
    title: string;
    group: string;
    icon?: string;
    caption?: string | false;
    order?: number;
    rootOnly?: boolean;
  };
}
export interface ComponentSlot {
  readonly name: string;
  readonly label: string;
  readonly labelKey?: string;
  readonly accepts: readonly string[];
  readonly max?: number;
}
