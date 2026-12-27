export type ExprOp =
  | "and"
  | "or"
  | "not"
  | "eq"
  | "neq"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "in"
  | "add"
  | "sub"
  | "mul"
  | "div"
  | "mod"
  | "if"
  | "empty"
  | "len"
  | "sum"
  | "min"
  | "max"
  | "concat"
  | "call";
export type Expr =
  | null
  | boolean
  | number
  | string
  | { ref: string }
  | { path: string }
  | [ExprOp, ...Expr[]];
export interface ValidationRules {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  step?: number;
  decimals?: number;
  pattern?: string;
  minItems?: number;
  maxItems?: number;
  custom?: { validator: string; args?: Record<string, Expr> }[];
  /** Author text is literal and only interpolates the existing rule parameters. */
  messages?: Record<string, string>;
  /** Optional host-localized override; unresolved keys fall back to messages. */
  messageKeys?: Record<string, string>;
}
export type ColumnWidth = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
export interface ComponentColumn {
  width: ColumnWidth;
  components: ComponentNode[];
}
export interface ComponentNode {
  id: string;
  type: string;
  key?: string;
  label?: string;
  /** Explicit translation key; label remains the literal/English fallback. */
  labelKey?: string;
  description?: string;
  placeholder?: string;
  tooltip?: string;
  prefix?: string;
  suffix?: string;
  disabled?: boolean;
  readOnly?: boolean;
  ariaLabel?: string;
  defaultValue?: unknown;
  validation?: ValidationRules;
  visibleWhen?: Expr;
  disabledWhen?: Expr;
  calculate?: { expr: Expr; allowOverride?: boolean };
  clearOnHide?: boolean;
  properties?: Record<string, unknown>;
  layout?: { width?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 };
  components?: ComponentNode[];
  columns?: ComponentColumn[];
  slot?: string;
  meta?: Record<string, unknown>;
}
export type FormField = ComponentNode;
/** Data-only root rule triggers; refs default to the condition reads for change. */
export type LogicTrigger =
  | { on: "change"; refs?: string[] }
  | { on: "load" | "submit" }
  | { on: "event"; name: string };
export type LogicAction =
  | {
      action:
        | "show"
        | "hide"
        | "enable"
        | "disable"
        | "require"
        | "optional"
        | "clear"
        | "refreshOptions"
        | "focus";
      target: string;
    }
  | { action: "setReadOnly"; target: string; value: boolean }
  | { action: "setProperty"; target: string; property: string; value: Expr }
  | { action: "setValue"; target: string; value: Expr }
  | { action: "calculate"; target: string; expr: Expr }
  | { action: "emit"; name: string; payload?: Expr }
  | { action: "call"; function: string; args?: Expr[] };
export interface LogicRule {
  id: string;
  name?: string;
  enabled?: boolean;
  trigger: LogicTrigger;
  when?: Expr;
  then: LogicAction[];
  otherwise?: "revert" | "none" | LogicAction[];
}
export interface FormDefinition {
  $formVersion: "1.0";
  id: string;
  title?: string;
  display: "form" | "wizard";
  requires?: { plugin: string; version: string }[];
  settings?: { locale?: string; validateOn?: "change" | "blur" | "submit" };
  components: ComponentNode[];
  logic?: LogicRule[];
}
export interface Diagnostic {
  severity: "error" | "warning";
  code: string;
  componentId?: string;
  message: string;
}
export interface DefinitionRegistry {
  get(type: string):
    | {
        value?: unknown;
        dataScope?: "none" | "object" | "array";
        properties?: Record<string, PropertyDescriptor>;
      }
    | undefined;
}

export interface PropertyDescriptor {
  kind: string;
  default?: unknown;
  min?: number;
  max?: number;
  options?: { value: string; label?: string }[];
}
