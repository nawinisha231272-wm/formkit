import { expect, test } from "vitest";
import { createEngine } from "@ourform/core";
import { createLogic } from "@ourform/core/logic";
import { builtinComponents } from "@ourform/components";
import { componentLogicRules } from "../src/index";
import { readFileSync } from "node:fs";
import type { FormDefinition } from "@ourform/schema";
test("component rule inspection includes subtree reads/targets, disabled rules and inherited state without caption inheritance", () => {
  const definition = JSON.parse(
    readFileSync(
      new URL(
        "../../../fixtures/forms/logic/build-signals.json",
        import.meta.url,
      ),
      "utf8",
    ),
  ) as FormDefinition;
  definition.logic!.push(
    {
      id: "caption",
      trigger: { on: "load" },
      then: [
        {
          action: "setProperty",
          target: "panel",
          property: "label",
          value: "Caption",
        },
      ],
    },
    {
      id: "off",
      enabled: false,
      trigger: { on: "change", refs: ["a"] },
      then: [{ action: "require", target: "invoice" }],
    },
  );
  const engine = createEngine({ logic: createLogic() });
  for (const component of builtinComponents) engine.register(component.model);
  const result = engine.compile(definition);
  if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
  const ids = (id: string) =>
    componentLogicRules(result.form, id).map((rule) => rule.id);
  expect(ids("source")).toEqual(["business"]);
  expect(ids("a")).toEqual(["business", "off"]);
  expect(ids("b")).toEqual(["business"]);
  expect(ids("panel")).toEqual(["business", "caption", "off"]);
  expect(ids("invoice")).toEqual(["business", "off"]);
  expect(ids("unknown")).toEqual([]);
  expect(Object.isFrozen(componentLogicRules(result.form, "a")[0])).toBe(true);
});
