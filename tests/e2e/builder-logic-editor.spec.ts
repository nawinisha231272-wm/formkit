import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import type {} from "../../apps/playground/builder";
const url =
  "/builder.html?signals&preload=none&settingsPreload=none&planningPreload=none&dataPreload=none";
const editor = (page: import("@playwright/test").Page) =>
  page.locator(".ofb-logic-editor");
const wire = (page: import("@playwright/test").Page) =>
  page.evaluate(() => window.miniBuilder.builder.getState().definition.logic);
async function open(page: import("@playwright/test").Page, theme = "base") {
  await page.goto(`${url}&theme=${theme}`);
  await page.getByRole("tab", { name: "Logic", exact: true }).click();
  await expect(
    editor(page).getByRole("heading", {
      name: "Business customers",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.locator('[data-map-rule="business"]')).toBeVisible();
}
for (const theme of [
  "base",
  "bootstrap4",
  "bootstrap5",
  "tailwind",
  "material",
]) {
  test(`${theme}: sentence/raw rules, isolated tester, compiled map and axe`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await open(page, theme);
    const body = editor(page),
      condition = body.getByRole("region", { name: "If", exact: true });
    const input = condition.getByLabel("Comparison value", { exact: true });
    await input.fill("personal");
    expect((await wire(page))![0]!.when).toEqual([
      "eq",
      { ref: "source" },
      "personal",
    ]);
    await expect(input).toBeFocused();
    await expect(condition.getByRole("button", { name: /Apply/ })).toHaveCount(
      0,
    );
    await condition.getByText("Write as expression", { exact: true }).click();
    const raw = condition.getByRole("textbox", {
      name: "Condition expression",
      exact: true,
    });
    await raw.fill(
      '["or",["eq",{"ref":"source"},"US"],["eq",{"ref":"source"},"CA"]]',
    );
    await expect(
      condition.getByRole("combobox", { name: "Operator", exact: true }),
    ).toHaveValue("is one of");
    expect((await wire(page))![0]!.when).toEqual([
      "or",
      ["eq", { ref: "source" }, "US"],
      ["eq", { ref: "source" }, "CA"],
    ]);
    await raw.fill('["eq",{"ref":"source"},"business"]');
    const beforeTest = await page.evaluate(() => ({
      definition: JSON.stringify(
        window.miniBuilder.builder.getState().definition,
      ),
      data: JSON.stringify(window.miniBuilder.preview!.session.getData()),
      history: window.miniBuilder.builder.getState().history.past.length,
    }));
    await body.getByText("Test this rule", { exact: true }).click();
    await body
      .getByLabel("Sample values (field ids to JSON values)")
      .fill('{"source":"business"}');
    await body.getByRole("button", { name: "Run test", exact: true }).click();
    await expect(
      body.getByRole("status").filter({ hasText: /state changes/ }),
    ).toBeVisible();
    const afterTest = await page.evaluate(() => ({
      definition: JSON.stringify(
        window.miniBuilder.builder.getState().definition,
      ),
      data: JSON.stringify(window.miniBuilder.preview!.session.getData()),
      history: window.miniBuilder.builder.getState().history.past.length,
    }));
    expect(afterTest).toEqual(beforeTest);
    await expect(page.locator('[data-map-rule="business"]')).toContainText(
      "Company details",
    );
    const axe = await new AxeBuilder({ page }).include(".of-builder").analyze();
    expect(
      axe.violations.filter((violation) =>
        ["serious", "critical"].includes(violation.impact ?? ""),
      ),
    ).toEqual([]);
    expect(errors).toEqual([]);
  });
}
test("condition picker closes on selection, outside pointer and focus leave in pointer and keyboard flows", async ({
  page,
}) => {
  await open(page);
  let condition = editor(page).getByRole("region", { name: "If", exact: true });
  let field = condition.getByRole("combobox", {
    name: "Condition field",
    exact: true,
  });
  await field.click();
  await expect(field).toHaveAttribute("aria-expanded", "true");
  const openList = condition.getByRole("listbox", { name: "Condition field" });
  const [listBox, valueBox] = await Promise.all([
    openList.boundingBox(),
    condition.getByLabel("Comparison value", { exact: true }).boundingBox(),
  ]);
  const geometry = await openList.evaluate((list) => {
    const host = list.parentElement!,
      row = host.parentElement!;
    return {
      listPosition: getComputedStyle(list).position,
      hostFlexBasis: getComputedStyle(host).flexBasis,
      rowDisplay: getComputedStyle(row).display,
      rowWrap: getComputedStyle(row).flexWrap,
      host: host.getBoundingClientRect().toJSON(),
      row: row.getBoundingClientRect().toJSON(),
    };
  });
  expect(listBox).not.toBeNull();
  expect(valueBox).not.toBeNull();
  expect(
    listBox!.x + listBox!.width <= valueBox!.x ||
      valueBox!.x + valueBox!.width <= listBox!.x ||
      listBox!.y + listBox!.height <= valueBox!.y ||
      valueBox!.y + valueBox!.height <= listBox!.y,
    JSON.stringify({ listBox, valueBox, geometry }),
  ).toBe(true);
  const pointerValue = condition.getByLabel("Comparison value", {
    exact: true,
  });
  await pointerValue.click();
  await expect(field).toHaveAttribute("aria-expanded", "false");
  await expect(
    condition.getByRole("listbox", { name: "Condition field" }),
  ).toBeHidden();

  await field.click();
  await condition
    .getByRole("option", { name: "Customer type", exact: true })
    .click();
  field = condition.getByRole("combobox", {
    name: "Condition field",
    exact: true,
  });
  await expect(field).toHaveAttribute("aria-expanded", "false");
  await expect(
    condition.getByRole("listbox", { name: "Condition field" }),
  ).toBeHidden();
  await pointerValue.click();
  await expect(pointerValue).toBeFocused();
  await expect(
    condition.getByRole("listbox", { name: "Condition field" }),
  ).toBeHidden();

  await open(page);
  condition = editor(page).getByRole("region", { name: "If", exact: true });
  field = condition.getByRole("combobox", {
    name: "Condition field",
    exact: true,
  });
  await field.focus();
  await field.fill("");
  await field.pressSequentially("Customer type");
  await field.press("Enter");
  field = condition.getByRole("combobox", {
    name: "Condition field",
    exact: true,
  });
  await expect(field).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(
    condition.getByLabel("Comparison value", { exact: true }),
  ).toBeFocused();
  await expect(
    condition.getByRole("listbox", { name: "Condition field" }),
  ).toBeHidden();

  // Leaving the control closes the popup immediately; the next genuine focus
  // and ArrowDown must still open it. This catches leaked one-shot suppression.
  field = condition.getByRole("combobox", {
    name: "Condition field",
    exact: true,
  });
  await field.focus();
  await field.press("ArrowDown");
  await expect(field).toHaveAttribute("aria-expanded", "true");
  await field.press("Tab");
  await expect(field).toHaveAttribute("aria-expanded", "false");
  await expect(
    condition.getByRole("listbox", { name: "Condition field" }),
  ).toBeHidden();
  await field.focus();
  await field.press("ArrowDown");
  await expect(field).toHaveAttribute("aria-expanded", "true");
  await expect(
    condition.getByRole("listbox", { name: "Condition field" }),
  ).toBeVisible();
});
test("rule edits are immediate atomic commands; invalid expressions never enter history; undo/redo restores the editor", async ({
  page,
}) => {
  await open(page);
  const name = editor(page).getByLabel("Rule name", { exact: true });
  const before = await page.evaluate(
    () => window.miniBuilder.builder.getState().history.past.length,
  );
  await name.fill("Company policy");
  expect((await wire(page))![0]!.name).toBe("Company policy");
  expect(
    await page.evaluate(
      () => window.miniBuilder.builder.getState().history.past.length,
    ),
  ).toBe(before + 1);
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(
    editor(page).getByLabel("Rule name", { exact: true }),
  ).toHaveValue("Business customers");
  await page.getByRole("button", { name: "Redo", exact: true }).click();
  await expect(
    editor(page).getByLabel("Rule name", { exact: true }),
  ).toHaveValue("Company policy");
  const condition = editor(page).getByRole("region", {
    name: "If",
    exact: true,
  });
  await condition.getByText("Write as expression", { exact: true }).click();
  const raw = condition.getByRole("textbox", {
    name: "Condition expression",
    exact: true,
  });
  const stable = JSON.stringify(await wire(page));
  await raw.fill('{"__proto__":{}}');
  await expect(raw).toHaveAttribute("aria-invalid", "true");
  expect(JSON.stringify(await wire(page))).toBe(stable);
  await raw.fill('["eq",{"ref":"source"},"business"]');
  await expect(raw).not.toHaveAttribute("aria-invalid", "true");
});
test("trigger helper only appears when no explicit trigger fields are selected", async ({
  page,
}) => {
  await open(page);
  const when = editor(page).getByRole("region", { name: "When", exact: true });
  const hint = when.getByText(
    "With no trigger fields selected, condition reads trigger the rule.",
    { exact: true },
  );
  await expect(hint).toHaveCount(0);
  await when
    .getByRole("button", { name: "Remove trigger Customer type", exact: true })
    .click();
  await expect(hint).toBeVisible();
  const picker = when.getByRole("combobox", {
    name: "Add trigger field",
    exact: true,
  });
  await picker.fill("Customer type");
  await picker.press("ArrowDown");
  await picker.press("Enter");
  await expect(
    when.getByRole("button", {
      name: "Remove trigger Customer type",
      exact: true,
    }),
  ).toBeVisible();
  await expect(hint).toHaveCount(0);
});
test("Logic Retry entry is requested only after the primary Logic load fails", async ({
  page,
}) => {
  const requests: string[] = [];
  await page.route(
    /\/features\/logic(?:-retry)?\.js(?:\?|$)/,
    async (route) => {
      const file = new URL(route.request().url()).pathname.split("/").at(-1)!;
      requests.push(file);
      if (requests.length === 1) await route.abort("failed");
      else await route.continue();
    },
  );
  await page.goto(url);
  await page.getByRole("tab", { name: "Logic", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Retry", exact: true }),
  ).toBeVisible();
  expect(requests).toEqual(["logic.js"]);
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(
    editor(page).getByRole("heading", {
      name: "Business customers",
      exact: true,
    }),
  ).toBeVisible();
  expect(requests).toEqual(["logic.js", "logic-retry.js"]);
});
test("Logic becomes interactive before separate map loading, and map failure Retry preserves focus/history", async ({
  page,
}) => {
  let fail = true;
  const requests: string[] = [];
  await page.route(/\/features\/map(?:-retry)?\.js(?:\?|$)/, async (route) => {
    const file = new URL(route.request().url()).pathname.split("/").at(-1)!;
    requests.push(file);
    if (fail && requests.length === 1) await route.abort("failed");
    else await route.continue();
  });
  await page.goto(url);
  await page.getByRole("tab", { name: "Logic", exact: true }).click();
  await editor(page)
    .getByLabel("Rule name", { exact: true })
    .fill("Interactive without map");
  expect((await wire(page))![0]!.name).toBe("Interactive without map");
  expect(requests).toEqual(["map.js"]);
  await expect(
    page.getByRole("button", { name: "Retry", exact: true }),
  ).toBeVisible();
  const before = JSON.stringify(await wire(page));
  fail = false;
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(page.locator('[data-map-rule="business"]')).toBeVisible();
  expect(requests).toEqual(["map.js", "map-retry.js"]);
  expect(JSON.stringify(await wire(page))).toBe(before);
});
test("keyboard action reorder, duplicate/delete and rule toggle preserve atomic history", async ({
  page,
}) => {
  await open(page);
  const then = editor(page).getByRole("region", { name: "Then", exact: true });
  await then
    .getByRole("button", { name: "Move action 1", exact: true })
    .focus();
  await page.keyboard.press("Alt+ArrowDown");
  expect((await wire(page))![0]!.then.map((action) => action.action)).toEqual([
    "require",
    "show",
    "setValue",
  ]);
  await then
    .getByRole("button", { name: "Move action 2", exact: true })
    .press("Alt+ArrowUp");
  expect((await wire(page))![0]!.then.map((action) => action.action)).toEqual([
    "show",
    "require",
    "setValue",
  ]);
  await editor(page)
    .getByRole("button", { name: "Duplicate rule", exact: true })
    .click();
  expect(await wire(page)).toHaveLength(2);
  await editor(page)
    .getByRole("button", { name: "Delete rule", exact: true })
    .click();
  expect(await wire(page)).toHaveLength(1);
  await page
    .getByRole("checkbox", { name: "Enabled: Business customers", exact: true })
    .uncheck();
  expect((await wire(page))![0]!.enabled).toBe(false);
  await expect(page.locator('[data-map-rule="business"]')).toContainText(
    "Disabled",
  );
});

test("Settings edits never append visible Logic links; dirty modal navigation preserves its private draft", async ({
  page,
}) => {
  await page.goto(url);
  await page.locator('#canvas [data-field-id="source"]').focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  const label = dialog.getByLabel("Label", { exact: true });
  await label.fill("Customer class");
  await label.fill("Customer category");
  await expect(
    dialog.getByRole("button", { name: "Add logic", exact: true }),
  ).toBeHidden();
  await expect(
    dialog.locator(
      '[data-property-group="Logic"] > button[aria-label="Add logic"]',
    ),
  ).toHaveCount(1);
  await dialog.getByRole("tab", { name: "Logic", exact: true }).click();
  await dialog.getByRole("button", { name: "Add logic", exact: true }).click();
  await expect(dialog).toBeVisible();
  await expect(page.locator(".of-builder-status")).toHaveText(
    "Save or cancel these component settings before editing root rules.",
  );
  await dialog.getByRole("tab", { name: "Display", exact: true }).click();
  await expect(label).toHaveValue("Customer category");
  await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
  expect(
    await page.evaluate(
      () => window.miniBuilder.preview!.session.form.byId.source!.node.label,
    ),
  ).toBe("Customer type");
});

test("Logic/map use a custom local assetBase under strict CSP, with no external services", async ({
  page,
}) => {
  const mirrored: string[] = [],
    violations: string[] = [];
  page.on("console", (message) => {
    if (/content security policy/i.test(message.text()))
      violations.push(message.text());
  });
  await page.route("**/builder.html?*", async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      headers: {
        ...response.headers(),
        "content-security-policy":
          "default-src 'self'; script-src 'self'; style-src 'self' 'nonce-builder-test'; img-src 'self' data:; connect-src 'self'; font-src 'self'",
      },
    });
  });
  await page.route(
    /\/mirror\/(features\/)?(.+\.js)(?:\?.*)?$/,
    async (route) => {
      const path = new URL(route.request().url()).pathname.replace(
        "/mirror/",
        "",
      );
      mirrored.push(path);
      const response = await route.fetch({
        url: new URL(
          `/@fs/${process.cwd()}/packages/builder/dist/${path}`,
          route.request().url(),
        ).href,
      });
      await route.fulfill({ response });
    },
  );
  await page.goto(`${url}&assetBase=/mirror/&styleNonce=builder-test`);
  expect(mirrored).toEqual([]);
  await page.getByRole("tab", { name: "Logic", exact: true }).click();
  await expect(page.locator('[data-map-rule="business"]')).toBeVisible();
  expect(mirrored).toEqual(["features/logic.js", "features/map.js"]);
  await editor(page)
    .getByLabel("Comparison value", { exact: true })
    .fill("enterprise");
  expect((await wire(page))![0]!.when).toEqual([
    "eq",
    { ref: "source" },
    "enterprise",
  ]);
  expect(violations).toEqual([]);
});

test("onboarding map shows exact compiled calculation edges, inherited state, disabled/unused rules and field navigation", async ({
  page,
}) => {
  await page.goto("/builder.html?logic&settingsPreload=none");
  await page.getByRole("tab", { name: "Logic", exact: true }).click();
  await expect(page.locator('[data-map-rule="business"]')).toContainText(
    "Company details",
  );
  await expect(page.locator('[data-map-rule="draft"]')).toContainText(
    "No actions",
  );
  await expect(page.locator('[data-map-rule="draft"]')).toContainText(
    "Disabled",
  );
  await page
    .locator('[data-map-rule="order-caption"]')
    .getByRole("button", { name: "Order reference from customer", exact: true })
    .click();
  await expect(
    editor(page).getByLabel("Rule name", { exact: true }),
  ).toHaveValue("Order reference from customer");
  const edges = page.getByText("Compiled value edges", { exact: true });
  await edges.click();
  const list = edges.locator("..");
  await expect(list).toContainText("Full name");
  await expect(list).toContainText("Order reference");
  await page
    .locator('[data-map-rule="business"]')
    .getByRole("button", { name: "Tax ID", exact: true })
    .click();
  await expect(
    page
      .getByRole("dialog")
      .getByRole("heading", { name: "Tax ID", exact: true }),
  ).toBeVisible();
});

test("cycle refusals are visible in both the draft and the compiled map pane without changing saved rules", async ({
  page,
}) => {
  await open(page);
  const action = editor(page)
    .getByRole("region", { name: "Then", exact: true })
    .locator('[data-logic-action="2"]');
  await action
    .getByRole("combobox", { name: "Value source", exact: true })
    .fill("Field value");
  await action
    .getByRole("combobox", { name: "Value source", exact: true })
    .press("Enter");
  const before = JSON.stringify(await wire(page));
  const reference = action.getByRole("combobox", {
    name: "Condition field",
    exact: true,
  });
  await reference.fill("Invoice type");
  await reference.press("Enter");
  await expect(editor(page).locator(".ofb-logic-problem")).toContainText(
    "cycle",
  );
  await expect(
    page.getByRole("region", { name: "Dependency map", exact: true }),
  ).toContainText("cycle");
  expect(JSON.stringify(await wire(page))).toBe(before);
});

test("invalid raw drafts survive creating another rule and stale external edits require reload", async ({
  page,
}) => {
  await open(page);
  const condition = editor(page).getByRole("region", {
    name: "If",
    exact: true,
  });
  await condition.getByText("Write as expression", { exact: true }).click();
  const raw = condition.getByRole("textbox", {
    name: "Condition expression",
    exact: true,
  });
  await raw.fill("{");
  await page.getByRole("button", { name: "New rule", exact: true }).click();
  await page.locator('[data-rule-id="business"]').click();
  await expect(raw).toHaveValue("{");
  await expect(raw).toHaveAttribute("aria-invalid", "true");
  await page.evaluate(async (entry) => {
    const module = await import(new URL(`/@fs/${entry}`, location.href).href);
    const rules = structuredClone(
      window.miniBuilder.builder.getState().definition.logic!,
    );
    rules[0]!.name = "External change";
    window.miniBuilder.builder.dispatch(new module.UpdateLogic(rules));
  }, `${process.cwd()}/packages/builder-core/dist/index.js`);
  await expect(editor(page).locator(".ofb-logic-problem")).toContainText(
    "changed outside",
  );
  await expect(raw).toHaveValue("{");
  await editor(page)
    .getByRole("button", { name: "Reload rule", exact: true })
    .click();
  await expect(
    editor(page).getByLabel("Rule name", { exact: true }),
  ).toHaveValue("External change");
});
