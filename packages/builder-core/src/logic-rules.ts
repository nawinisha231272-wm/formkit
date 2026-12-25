import type { CompiledForm, CompiledNode } from "@ourform/core";
import type { LogicRule } from "@ourform/schema";

/** Inspect subtree reads/targets and inherited ancestor state, including disabled rules. */
export function componentLogicRules(
  form: CompiledForm,
  id: string,
): readonly LogicRule[] {
  if (!form.byId[id]) return [];
  const inside = (candidate: string) => {
    for (
      let node: CompiledNode | undefined = form.byId[candidate];
      node;
      node = node.parentId ? form.byId[node.parentId] : undefined
    )
      if (node.node.id === id) return true;
    return false;
  };
  const ancestors = new Set<string>();
  for (
    let node: CompiledNode | undefined = form.byId[id];
    node;
    node = node.parentId ? form.byId[node.parentId] : undefined
  )
    ancestors.add(node.node.id);
  return (form.definition.logic ?? []).filter((rule) => {
    const reads = form.logic?.ruleReads;
    return (
      (reads &&
        Object.hasOwn(reads, rule.id) &&
        reads[rule.id]?.some(inside)) ||
      [
        ...rule.then,
        ...(Array.isArray(rule.otherwise) ? rule.otherwise : []),
      ].some(
        (action) =>
          "target" in action &&
          (inside(action.target) ||
            (ancestors.has(action.target) &&
              ["show", "hide", "enable", "disable", "setReadOnly"].includes(
                action.action,
              ))),
      )
    );
  });
}
