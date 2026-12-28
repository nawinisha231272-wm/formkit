import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { e2eUrl } from "../../scripts/e2e-ports.mjs";
import type {} from "../../apps/playground/builder";

test("workbench modes use the live form and submission schema without remounting controls", async ({
  page,
}) => {
  await page.goto("/builder.html");
  await expect(
    page.getByRole("tab", { name: "Logic", exact: true }),
  ).toBeEnabled();
  const history = await page.evaluate(
    () => window.miniBuilder.builder.getState().history.past.length,
  );
  await page.getByRole("tab", { name: "Preview", exact: true }).click();
  const name = page.locator("#preview").getByRole("textbox", { name: /Name/ });
  await name.fill("Ana");
  const identity = await name.elementHandle();
  await page.getByRole("tab", { name: "Data", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Submission JSON Schema", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".ofb-data-panel pre").first()).toContainText(
    '"additionalProperties": false',
  );
  await expect(page.locator(".ofb-data-panel pre").last()).toContainText(
    '"name": "Ana"',
  );
  await page.getByRole("tab", { name: "JSON", exact: true }).click();
  await expect(
    page.getByRole("textbox", { name: "Form JSON", exact: true }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Preview", exact: true }).click();
  expect(await name.evaluate((node, old) => node === old, identity)).toBe(true);
  await expect(name).toHaveValue("Ana");
  expect(
    await page.evaluate(
      () => window.miniBuilder.builder.getState().history.past.length,
    ),
  ).toBe(history);
  await page.getByRole("tab", { name: "Build", exact: true }).click();
  await expect(page.locator('[data-builder-part="canvas"]')).toBeVisible();
  await expect(page.locator("#preview")).toBeHidden();
});

test("design canvas shows only the active tab and preserves tab DOM/selection on theme switches", async ({
  page,
}) => {
  await page.goto("/builder.html?fixture");
  const canvas = page.locator('[data-builder-part="canvas"]');
  await expect(canvas.locator('[data-field-id="name"]')).toBeVisible();
  await expect(canvas.locator('[data-field-id="email"]')).toBeHidden();
  const email = canvas.locator('[data-field-id="email"]');
  const identity = await email.elementHandle();
  await canvas.getByRole("tab", { name: "Contact", exact: true }).click();
  await expect(email).toBeVisible();
  await expect(canvas.locator('[data-field-id="name"]')).toBeHidden();
  await email.click();
  await page
    .getByRole("combobox", { name: "Theme", exact: true })
    .selectOption("material");
  await expect(
    canvas.getByRole("tab", { name: "Contact", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  expect(await email.evaluate((node, old) => node === old, identity)).toBe(
    true,
  );
  expect(
    await page.evaluate(() => window.miniBuilder.builder.getState().selection),
  ).toBe("email");
  await expect(canvas).toHaveAttribute("data-of-theme", "material");
});

test("Copy in toolbar More captures a snapshot; keyboard paste commits once without opening settings", async ({
  page,
}) => {
  await page.goto("/builder.html");
  const rating = page.locator(
    '[data-builder-part="canvas"] [data-field-id="cmp_rating"]',
  );
  await rating.getByRole("button", { name: "More", exact: true }).click();
  await page
    .locator(".ofb-action-menu")
    .getByRole("button", { name: "Copy", exact: true })
    .click();
  expect(
    await page.evaluate(
      () => window.miniBuilder.builder.getState().history.past.length,
    ),
  ).toBe(0);
  await rating.focus();
  await rating.press("Control+v");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(
    await page.evaluate(() =>
      window.miniBuilder.builder.getState().history.past.map((c) => c.type),
    ),
  ).toEqual(["PasteComponent"]);
  expect(
    await page.evaluate(
      () =>
        window.miniBuilder.builder
          .getState()
          .definition.components.filter((n) => n.type === "rating").length,
    ),
  ).toBe(2);
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  expect(
    await page.evaluate(
      () =>
        window.miniBuilder.builder
          .getState()
          .definition.components.filter((n) => n.type === "rating").length,
    ),
  ).toBe(1);
});

test("context menu and duplicate shortcut share one-step commands; host can cancel deletion", async ({
  page,
}) => {
  await page.goto("/builder.html");
  const rating = page.locator(
    '[data-builder-part="canvas"] [data-field-id="cmp_rating"]',
  );
  await rating.click({ button: "right" });
  await page.getByRole("menuitem", { name: "Duplicate", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(
    await page.evaluate(() =>
      window.miniBuilder.builder.getState().history.past.map((c) => c.type),
    ),
  ).toEqual(["DuplicateComponent"]);
  const selected = page.locator(
    '[data-builder-part="canvas"] [data-of-selected="true"]',
  );
  await selected.focus();
  await selected.press("Control+d");
  expect(
    await page.evaluate(() =>
      window.miniBuilder.builder.getState().history.past.map((c) => c.type),
    ),
  ).toEqual(["DuplicateComponent", "DuplicateComponent"]);
  await page.evaluate(() =>
    document
      .getElementById("builder")!
      .addEventListener("of-before-delete", (e) => e.preventDefault(), {
        once: true,
      }),
  );
  await page
    .locator('[data-builder-part="canvas"] [data-of-selected="true"]')
    .press("Delete");
  expect(
    await page.evaluate(
      () => window.miniBuilder.builder.getState().history.past.length,
    ),
  ).toBe(2);
});

test("workbench chrome and active-tab canvas have no serious/critical axe issues", async ({
  page,
}) => {
  await page.goto("/builder.html?fixture");
  const result = await new AxeBuilder({ page }).analyze();
  expect(
    result.violations.filter((v) =>
      ["serious", "critical"].includes(v.impact ?? ""),
    ),
  ).toEqual([]);
});

test("React native settings preview receives its draft form context and hook writes remain isolated", async ({
  page,
}) => {
  await page.goto(e2eUrl("react", "/builder.html?context-trial"));
  await page
    .getByRole("button", { name: "Add Native text", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator("input[data-builder-native]")).toBeVisible();
  await expect(dialog.locator("[data-builder-context]")).toHaveText(
    "react-builder-context",
  );
  await expect(dialog.locator("[data-builder-session-native]")).not.toHaveText(
    "missing",
  );
  await dialog
    .getByRole("button", { name: "Write through form hook", exact: true })
    .click();
  await expect(dialog.locator("input[data-builder-native]")).toHaveValue(
    "Written through draft hook",
  );
  expect(
    await page.evaluate(() =>
      window
        .builderHost!.builder.getState()
        .definition.components.some((n) => n.type === "acme.native"),
    ),
  ).toBe(false);
  expect(await page.evaluate(() => window.builderChanges.length)).toBe(0);
  await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
  expect(await page.evaluate(() => window.builderChanges.length)).toBe(0);
});

test("approved demo is a real twelve-field nested form with a custom SDK field and existing conditional logic", async ({
  page,
}) => {
  await page.goto("/builder.html?approved&theme=material");
  const canvas = page.locator('[data-builder-part="canvas"]');
  await expect(canvas).toHaveAttribute("data-of-theme", "material");
  await expect(
    page.getByRole("button", { name: "Edit settings", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () =>
        window.miniBuilder.preview!.session.form.nodes.filter(
          (e) => e.model.value,
        ).length,
    ),
  ).toBe(12);
  await expect(
    canvas.locator('[data-field-id="contactColumns"] [data-field-id="email"]'),
  ).toBeVisible();
  await expect(canvas.locator('[data-field-id="customerType"]')).toContainText(
    "Controls 4 fields",
  );
  await expect(
    canvas.locator('[data-field-id="companyDetails"]'),
  ).toContainText("Shown when Customer type is business");
  await page.getByRole("tab", { name: "Preview", exact: true }).click();
  const preview = page.locator('[data-builder-part="preview"]');
  await expect(
    preview.getByRole("textbox", { name: "Email", exact: true }),
  ).toHaveValue("ana@example.com");
  await expect(
    preview.getByRole("textbox", { name: "Customer reference", exact: true }),
  ).toHaveValue("CRM-1042");
  await preview.getByRole("radio", { name: "Individual", exact: true }).check();
  await expect(
    preview.getByRole("textbox", { name: "Company name", exact: true }),
  ).toBeHidden();
  await preview.getByRole("radio", { name: "Business", exact: true }).check();
  await expect(
    preview.getByRole("textbox", { name: "Customer reference", exact: true }),
  ).toHaveValue("");
});

test("public browser factory builds registered components without a framework wrapper", async ({
  page,
}) => {
  await page.goto("/builder.html?factory&approved&theme=material");
  await expect(
    page.getByRole("button", { name: "Edit settings", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () =>
        window.miniBuilder.preview!.session.form.nodes.filter(
          (e) => e.model.value,
        ).length,
    ),
  ).toBe(12);
  await page
    .getByRole("button", { name: "Add Customer reference", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Label", { exact: true }).fill("External reference");
  await dialog.getByRole("tab", { name: "Reference", exact: true }).click();
  await dialog
    .getByLabel("Reference hint", { exact: true })
    .fill("ERP reference");
  await expect(
    dialog.getByRole("textbox", { name: "External reference", exact: true }),
  ).toHaveAttribute("placeholder", "ERP reference");
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  expect(
    await page.evaluate(() =>
      window.miniBuilder.builder.getState().history.past.map((c) => c.type),
    ),
  ).toEqual(["AddComponent"]);
});

test("phone widths expose an accessible read-only preview and retain schema/history when resized", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/builder.html");
  await expect(
    page.getByRole("tab", { name: "Build", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("tab", { name: "Preview", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  const input = page.locator('#preview input[type="text"]');
  await expect(input).toHaveAttribute("readonly", "");
  await expect(input).toHaveAccessibleName("Name");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const before = await page.evaluate(() =>
    JSON.stringify(window.miniBuilder.builder.getState()),
  );
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(input).not.toHaveAttribute("readonly", "");
  expect(
    await page.evaluate(() =>
      JSON.stringify(window.miniBuilder.builder.getState()),
    ),
  ).toBe(before);
  await input.fill("Mobile reader");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(input).toHaveAttribute("readonly", "");
  await expect(input).toHaveValue("Mobile reader");
  const result = await new AxeBuilder({ page }).analyze();
  expect(
    result.violations.filter((v) =>
      ["serious", "critical"].includes(v.impact ?? ""),
    ),
  ).toEqual([]);
});

test("design controls retain real enabled appearance while inert, and signals do not accumulate on restyle", async ({
  page,
}) => {
  await page.goto("/builder.html?approved");
  const canvas = page.locator("#canvas"),
    name = canvas.locator('[data-field-id="fullName"] input');
  await expect(name).not.toHaveAttribute("readonly");
  await expect(name.locator("xpath=ancestor::*[@inert][1]")).toHaveCount(1);
  const type = canvas.locator('[data-field-id="customerType"]');
  await expect(type.locator(".ofb-signal-row")).toHaveCount(1);
  for (const theme of ["bootstrap4", "material", "base"])
    await page.evaluate((t) => window.nestedBuilder.setTheme(t), theme);
  await expect(type.locator(".ofb-signal-row")).toHaveCount(1);
  await expect(
    type.getByText("Controls 4 fields", { exact: true }),
  ).toHaveCount(1);
  const company = canvas.locator('[data-field-id="companyDetails"]');
  await company.locator(":scope > .of-layout-title").click({ button: "right" });
  await page
    .getByRole("menuitem", { name: "Collapse or expand", exact: true })
    .click();
  await expect(company.locator('[data-field-id="companyName"]')).toBeHidden();
  await expect(
    company.getByText("Shown when Customer type is business", { exact: true }),
  ).toBeVisible();
});

test("Material uses elevated rounded cards and a larger outer Tabs title", async ({
  page,
}) => {
  await page.goto("/builder.html?approved&theme=material");
  const panel = page.locator('#canvas [data-field-id="contactPanel"]');
  await expect(panel).toHaveCSS("border-radius", "12px");
  await expect(panel).not.toHaveCSS("box-shadow", "none");
  const submit = page.locator(
    '#canvas [data-field-id="submit"] > button.of-control',
  );
  await expect(submit).toHaveJSProperty("inert", true);
  await expect(submit).toHaveCSS("background-color", "rgb(103, 80, 164)");
  await expect(
    page.locator('#canvas [data-field-id="customerTabs"] > .of-layout-title'),
  ).toHaveCSS("font-size", "26px");
});

test("generated Select options populate the live Material preview and saved form", async ({
  page,
}) => {
  await page.goto("/builder.html?empty&theme=material");
  await page.getByRole("button", { name: "Add Select", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.locator('[data-property="label"]').fill("Industry");
  const choices = dialog.locator('[data-choice-editor="choices"]');
  await expect(choices.locator('[data-choice-label="0"]')).toHaveValue(
    "Option 1",
  );
  await expect(choices.locator('[data-choice-label="1"]')).toHaveValue(
    "Option 2",
  );
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  const before = await page.evaluate(() =>
    JSON.stringify(window.miniBuilder.builder.getState().definition),
  );
  await page
    .getByRole("button", { name: "Edit settings", exact: true })
    .click();
  const editor = dialog.locator('[data-choice-editor="choices"]');
  await editor.locator('[data-choice-label="0"]').fill("Software");
  await editor.locator('[data-choice-label="0"]').press("Tab");
  await editor.locator('[data-choice-label="1"]').fill("Services");
  await editor.locator('[data-choice-label="1"]').press("Tab");
  await editor
    .getByRole("combobox", { name: "Default choice" })
    .selectOption("software");
  const live = dialog.locator('[data-builder-part="editor-preview"]');
  await expect(
    live.getByRole("option", { name: "Software", exact: true }),
  ).toHaveCount(1);
  await expect(
    live.getByRole("option", { name: "Services", exact: true }),
  ).toHaveCount(1);
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  expect(
    await page.evaluate(
      () => window.miniBuilder.builder.getState().history.past.length,
    ),
  ).toBe(2);
  await page.getByRole("tab", { name: "Preview", exact: true }).click();
  const choice = page.getByRole("combobox", { name: "Industry", exact: true });
  await choice.selectOption("software");
  await expect(choice).toHaveValue("software");
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  expect(
    await page.evaluate(() =>
      JSON.stringify(window.miniBuilder.builder.getState().definition),
    ),
  ).toBe(before);
});

test("Number Settings configure numeric defaults and decimal-safe step validation", async ({
  page,
}) => {
  await page.goto("/builder.html?empty&settingsPreload=none");
  await page.getByRole("button", { name: "Add Number", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Label", { exact: true }).fill("Amount");
  await dialog.getByRole("tab", { name: "Data", exact: true }).click();
  await dialog.getByLabel("Default value", { exact: true }).fill("0");
  await dialog.getByRole("tab", { name: "Validation", exact: true }).click();
  await dialog.getByLabel("Minimum", { exact: true }).fill("-1");
  await dialog.getByLabel("Step", { exact: true }).fill("0.1");
  await dialog.getByLabel("Decimal places", { exact: true }).fill("1");
  await dialog.getByRole("button", { name: "Save", exact: true }).click();

  const saved = await page.evaluate(
    () => window.miniBuilder.builder.getState().definition.components[0],
  );
  expect(saved).toMatchObject({
    type: "number",
    defaultValue: 0,
    validation: { min: -1, step: 0.1, decimals: 1 },
  });
  await page.getByRole("tab", { name: "Preview", exact: true }).click();
  const amount = page.locator('#preview input[type="number"]');
  const errors = page.locator("#preview .of-error");
  await expect(amount).toHaveAttribute("step", "0.1");
  await amount.fill("0.31");
  await amount.blur();
  await expect(errors).toHaveCount(2);
  await expect(errors.nth(0)).toHaveText(
    "Amount must use no more than 1 decimal places",
  );
  await expect(errors.nth(1)).toHaveText("Amount must use increments of 0.1");
  await amount.fill("0.3");
  await amount.blur();
  await expect(errors).toHaveCount(0);
});

test("Radio structured choices preserve starters and store a typed default", async ({
  page,
}) => {
  await page.goto("/builder.html?empty&settingsPreload=none");
  await page.getByRole("button", { name: "Add Radio", exact: true }).click();
  const dialog = page.getByRole("dialog");
  const choices = dialog.locator('[data-choice-editor="choices"]');
  await expect(choices.locator('[data-choice-label="0"]')).toHaveValue(
    "Option 1",
  );
  await expect(choices.locator('[data-choice-label="1"]')).toHaveValue(
    "Option 2",
  );
  await choices.locator('[data-choice-label="0"]').fill("Business");
  await choices.locator('[data-choice-label="0"]').press("Tab");
  await choices.locator('[data-choice-label="1"]').fill("Individual");
  await choices.locator('[data-choice-label="1"]').press("Tab");
  await choices
    .getByRole("combobox", { name: "Default choice" })
    .selectOption("business");
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  const saved = await page.evaluate(
    () => window.miniBuilder.builder.getState().definition.components[0],
  );
  expect(saved).toMatchObject({
    type: "radio",
    defaultValue: "business",
    properties: {
      options: [
        { value: "business", label: "Business" },
        { value: "individual", label: "Individual" },
      ],
    },
  });
  await page
    .getByRole("button", { name: "Edit settings", exact: true })
    .click();
  const edited = page
    .getByRole("dialog")
    .locator('[data-choice-editor="choices"]');
  await edited.getByRole("button", { name: "Remove choice 1" }).click();
  await expect(
    edited.getByRole("combobox", { name: "Default choice" }),
  ).toHaveValue("");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Save", exact: true })
    .click();
  const withoutDefault = await page.evaluate(
    () => window.miniBuilder.builder.getState().definition.components[0],
  );
  expect(withoutDefault?.defaultValue).toBeUndefined();
});

test("choice paste imports labels and values and rejects duplicate values", async ({
  page,
}) => {
  await page.goto("/builder.html?empty&settingsPreload=none");
  await page.getByRole("button", { name: "Add Select", exact: true }).click();
  const dialog = page.getByRole("dialog");
  const choices = dialog.locator('[data-choice-editor="choices"]');
  await choices
    .locator("[data-choice-paste]")
    .fill("North | north\nSouth | south");
  await choices.getByRole("button", { name: "Import choices" }).click();
  await expect(choices.locator('[data-choice-label="0"]')).toHaveValue("North");
  await expect(choices.locator('[data-choice-value="0"]')).toHaveValue("north");
  await choices.locator(".ofb-choice-value summary").nth(1).click();
  await choices.locator('[data-choice-value="1"]').fill("north");
  await choices.locator('[data-choice-value="1"]').press("Tab");
  await expect(choices.getByRole("alert")).toHaveText(
    "Choice values must be unique.",
  );
  await expect(
    dialog.getByRole("button", { name: "Save", exact: true }),
  ).toBeDisabled();
});

for (const theme of [
  "base",
  "bootstrap4",
  "bootstrap5",
  "tailwind",
  "material",
]) {
  test(`${theme}: Tabs settings preserve stable slots and occupied children`, async ({
    page,
  }) => {
    await page.goto(
      `/builder.html?fixture&theme=${theme}&settingsPreload=none`,
    );
    const before = await page.evaluate(() =>
      JSON.stringify(window.miniBuilder.builder.getState().definition),
    );
    const item = page.getByRole("treeitem", {
      name: "Customer details",
      exact: true,
    });
    await item.locator(":scope > .of-builder-tree-name").click();
    await page
      .locator('[data-builder-part="inspector"]')
      .getByRole("button", { name: "Edit settings", exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("tab", { name: "Layout", exact: true }).click();
    const tabs = dialog.locator("[data-tabs-editor]");
    await expect(tabs.locator("[data-tab-label]")).toHaveCount(2);
    await expect(tabs.locator('[data-tab-occupied="first"]')).toBeVisible();
    const profile = tabs.getByRole("group", { name: "Tab 1", exact: true });
    await expect(
      profile.getByRole("textbox", { name: "Tab 1 label", exact: true }),
    ).toHaveValue("Profile");
    const occupiedRemove = tabs.getByRole("button", {
      name: "Remove Profile",
      exact: true,
    });
    await occupiedRemove.focus();
    await occupiedRemove.press("Enter");
    await expect(tabs.getByRole("alert")).toHaveText(
      "This tab has components. Move them before removing it.",
    );
    await expect(occupiedRemove).toBeFocused();
    await tabs.locator('[data-tab-label="0"]').focus();
    await occupiedRemove.click();
    await expect(occupiedRemove).toBeFocused();
    await tabs.locator('[data-tab-label="0"]').fill("Overview");
    await tabs.locator('[data-tab-label="0"]').press("Tab");
    await tabs
      .getByRole("button", { name: "Move Contact up", exact: true })
      .click();
    await expect(
      tabs.getByRole("button", { name: "Move Contact up", exact: true }),
    ).toBeFocused();
    await tabs.getByRole("button", { name: "Add tab", exact: true }).click();
    await expect(
      tabs.getByRole("textbox", { name: "Tab 3 label", exact: true }),
    ).toBeFocused();
    const axe = await new AxeBuilder({ page }).analyze();
    expect(
      axe.violations.filter((violation) =>
        ["serious", "critical"].includes(violation.impact ?? ""),
      ),
    ).toEqual([]);
    await dialog.getByRole("button", { name: "Save", exact: true }).click();
    expect(
      await page.evaluate(() =>
        window.miniBuilder.builder
          .getState()
          .history.past.map((command) => command.type),
      ),
    ).toEqual(["UpdateComponent"]);
    const saved = await page.evaluate(() =>
      JSON.stringify(window.miniBuilder.builder.getState().definition),
    );
    const definition = JSON.parse(saved) as {
      components: Array<{
        properties?: { tabs?: unknown };
        components?: Array<{ id: string; slot?: string }>;
      }>;
    };
    expect(definition.components[0]?.properties?.tabs).toEqual([
      { value: "second", label: "Contact" },
      { value: "first", label: "Overview" },
      { value: "tab_1", label: "Tab 3" },
    ]);
    expect(
      definition.components[0]?.components?.map((child) => [
        child.id,
        child.slot,
      ]),
    ).toEqual([
      ["panel", "first"],
      ["contact", "second"],
    ]);
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    expect(
      await page.evaluate(() =>
        JSON.stringify(window.miniBuilder.builder.getState().definition),
      ),
    ).toBe(before);
    await page.getByRole("button", { name: "Redo", exact: true }).click();
    expect(
      await page.evaluate(() =>
        JSON.stringify(window.miniBuilder.builder.getState().definition),
      ),
    ).toBe(saved);
    await page.getByRole("tab", { name: "JSON", exact: true }).click();
    await page.locator("#builder-json").fill(saved);
    await page.getByRole("button", { name: "Apply JSON", exact: true }).click();
    expect(
      await page.evaluate(() =>
        JSON.stringify(window.miniBuilder.builder.getState().definition),
      ),
    ).toBe(saved);
  });

  test(`${theme}: Columns settings rebalance widths without dropping children`, async ({
    page,
  }) => {
    await page.goto(
      `/builder.html?fixture&theme=${theme}&settingsPreload=none`,
    );
    const before = await page.evaluate(() =>
      JSON.stringify(window.miniBuilder.builder.getState().definition),
    );
    const item = page.getByRole("treeitem", {
      name: "Name and rating",
      exact: true,
    });
    await item.locator(":scope > .of-builder-tree-name").click();
    await page
      .locator('[data-builder-part="inspector"]')
      .getByRole("button", { name: "Edit settings", exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("tab", { name: "Layout", exact: true }).click();
    const columns = dialog.locator("[data-columns-editor]");
    await expect(columns.locator("[data-column-width]")).toHaveCount(2);
    await columns.locator('[data-column-width="0"]').fill("4");
    await columns.locator('[data-column-width="0"]').press("Enter");
    await expect(columns.locator('[data-column-width="0"]')).toBeFocused();
    await columns
      .getByRole("button", { name: "Add column", exact: true })
      .click();
    await expect(columns.locator("[data-column-width]")).toHaveCount(3);
    const occupiedRemove = columns.getByRole("button", {
      name: "Remove column 2",
      exact: true,
    });
    await occupiedRemove.focus();
    await occupiedRemove.press("Enter");
    await expect(columns.getByRole("alert")).toHaveText(
      "Column 2 contains components. Move them before removing it.",
    );
    await expect(columns.locator("[data-column-width]")).toHaveCount(3);
    await expect(occupiedRemove).toBeFocused();
    await columns.locator('[data-column-width="0"]').fill("5");
    await columns.locator('[data-column-width="0"]').press("Tab");
    await expect(columns.getByRole("alert")).toBeEmpty();
    await columns
      .getByRole("button", { name: "Remove column 3", exact: true })
      .click();
    await expect(columns.locator("[data-column-width]")).toHaveCount(2);
    await expect(
      columns.getByRole("button", { name: "Remove column 2", exact: true }),
    ).toBeFocused();
    const axe = await new AxeBuilder({ page }).analyze();
    expect(
      axe.violations.filter((violation) =>
        ["serious", "critical"].includes(violation.impact ?? ""),
      ),
    ).toEqual([]);
    await dialog.getByRole("button", { name: "Save", exact: true }).click();
    expect(
      await page.evaluate(() =>
        window.miniBuilder.builder
          .getState()
          .history.past.map((command) => command.type),
      ),
    ).toEqual(["UpdateComponent"]);
    const savedJson = await page.evaluate(() =>
      JSON.stringify(window.miniBuilder.builder.getState().definition),
    );
    const saved = await page.evaluate(
      () =>
        window.miniBuilder.builder.getState().definition.components[0]!
          .components?.[0]?.components?.[0],
    );
    if (!saved) throw new Error("Columns layout was not saved.");
    expect(saved.columns?.map((column) => column.width)).toEqual([5, 7]);
    expect(
      saved.columns?.map((column) =>
        column.components.map((child) => child.id),
      ),
    ).toEqual([["name"], ["rating"]]);
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    expect(
      await page.evaluate(() =>
        JSON.stringify(window.miniBuilder.builder.getState().definition),
      ),
    ).toBe(before);
    await page.getByRole("button", { name: "Redo", exact: true }).click();
    expect(
      await page.evaluate(() =>
        JSON.stringify(window.miniBuilder.builder.getState().definition),
      ),
    ).toBe(savedJson);
    await page.getByRole("tab", { name: "JSON", exact: true }).click();
    await page.locator("#builder-json").fill(savedJson);
    await page.getByRole("button", { name: "Apply JSON", exact: true }).click();
    expect(
      await page.evaluate(() =>
        JSON.stringify(window.miniBuilder.builder.getState().definition),
      ),
    ).toBe(savedJson);
  });
}

for (const theme of [
  "base",
  "bootstrap4",
  "bootstrap5",
  "tailwind",
  "material",
])
  test(`${theme}: structured choice editor supports keyboard and pointer with axe clean`, async ({
    page,
  }) => {
    await page.goto(`/builder.html?empty&theme=${theme}&settingsPreload=none`);
    await page.getByRole("button", { name: "Add Select", exact: true }).click();
    const dialog = page.getByRole("dialog");
    const choices = dialog.locator('[data-choice-editor="choices"]');
    const first = choices.getByRole("group", { name: "Choice 1" });
    await expect(
      first.getByRole("textbox", { name: "Choice 1 label" }),
    ).toHaveValue("Option 1");
    await first.getByText("Advanced value", { exact: true }).click();
    await expect(
      first.getByRole("textbox", { name: "Choice 1 value" }),
    ).toHaveValue("option1");
    const unavailableUp = first.getByRole("button", {
      name: "Move choice 1 up",
    });
    await expect(unavailableUp).toHaveAttribute("aria-disabled", "true");
    await expect(unavailableUp).toBeDisabled();
    expect(await unavailableUp.ariaSnapshot()).toContain("[disabled]");
    const tokenStyles = await unavailableUp.evaluate((button) => {
      const root = button.closest<HTMLElement>(".of-builder");
      if (!root) throw new Error("Choice editor is outside the builder root.");
      const probe = document.createElement("span");
      probe.style.color = "var(--ofb-text-muted)";
      probe.style.backgroundColor = "var(--ofb-surface-raised)";
      root.append(probe);
      const disabled = getComputedStyle(button);
      const tokens = getComputedStyle(probe);
      const result = {
        color: disabled.color,
        tokenColor: tokens.color,
        background: disabled.backgroundColor,
        tokenBackground: tokens.backgroundColor,
      };
      probe.remove();
      return result;
    });
    expect(tokenStyles.color).toBe(tokenStyles.tokenColor);
    expect(tokenStyles.background).toBe(tokenStyles.tokenBackground);
    await expect(
      first.getByRole("button", { name: "Move choice 1 down" }),
    ).toHaveAttribute("aria-disabled", "false");
    await expect(
      first.getByRole("button", { name: "Remove choice 1" }),
    ).toBeVisible();
    await expect(
      choices.getByRole("combobox", { name: "Default choice" }),
    ).toBeVisible();
    const up = choices.getByRole("button", { name: "Move choice 2 up" });
    await up.focus();
    await page.keyboard.press("Enter");
    await expect(choices.locator('[data-choice-label="0"]')).toHaveValue(
      "Option 2",
    );
    await choices.getByRole("button", { name: "Add choice" }).click();
    await expect(choices.locator('[data-choice-label="2"]')).toHaveValue(
      "Option 3",
    );
    const axe = await new AxeBuilder({ page }).analyze();
    expect(
      axe.violations.filter((violation) =>
        ["serious", "critical"].includes(violation.impact ?? ""),
      ),
    ).toEqual([]);
  });

test("choice row focus is restored after add, remove, reorder and paste", async ({
  page,
}) => {
  await page.goto("/builder.html?empty&settingsPreload=none");
  await page.getByRole("button", { name: "Add Select", exact: true }).click();
  const choices = page
    .getByRole("dialog")
    .locator('[data-choice-editor="choices"]');

  await choices.getByRole("button", { name: "Add choice" }).click();
  await expect(
    choices.getByRole("textbox", { name: "Choice 3 label" }),
  ).toBeFocused();

  const moveThirdUp = choices.getByRole("button", {
    name: "Move choice 3 up",
  });
  await moveThirdUp.focus();
  await page.keyboard.press("Enter");
  const moveSecondUp = choices.getByRole("button", {
    name: "Move choice 2 up",
  });
  await expect(moveSecondUp).toBeFocused();
  await page.keyboard.press("Enter");
  const moveFirstUp = choices.getByRole("button", {
    name: "Move choice 1 up",
  });
  await expect(moveFirstUp).toBeFocused();
  await expect(moveFirstUp).toHaveAttribute("aria-disabled", "true");
  const boundaryOrder = await choices
    .locator("[data-choice-label]")
    .evaluateAll((controls) =>
      controls.map((control) => (control as HTMLInputElement).value),
    );
  for (const key of ["Enter", "Space"]) {
    await page.keyboard.press(key);
    await expect(moveFirstUp).toBeFocused();
    expect(
      await choices
        .locator("[data-choice-label]")
        .evaluateAll((controls) =>
          controls.map((control) => (control as HTMLInputElement).value),
        ),
    ).toEqual(boundaryOrder);
  }
  const moveFirstUpBox = await moveFirstUp.boundingBox();
  if (!moveFirstUpBox) throw new Error("Move control is not visible.");
  await page.mouse.click(
    moveFirstUpBox.x + moveFirstUpBox.width / 2,
    moveFirstUpBox.y + moveFirstUpBox.height / 2,
  );
  expect(
    await page
      .getByRole("dialog")
      .evaluate(
        (dialog) =>
          document.activeElement === dialog ||
          dialog.contains(document.activeElement),
      ),
  ).toBe(true);
  expect(
    await choices
      .locator("[data-choice-label]")
      .evaluateAll((controls) =>
        controls.map((control) => (control as HTMLInputElement).value),
      ),
  ).toEqual(boundaryOrder);

  await choices.getByRole("button", { name: "Remove choice 1" }).click();
  await expect(
    choices.getByRole("textbox", { name: "Choice 1 label" }),
  ).toBeFocused();
  await choices.getByRole("button", { name: "Remove choice 1" }).click();
  await expect(
    choices.getByRole("textbox", { name: "Choice 1 label" }),
  ).toBeFocused();
  await choices.getByRole("button", { name: "Remove choice 1" }).click();
  await expect(
    choices.getByRole("button", { name: "Add choice" }),
  ).toBeFocused();

  await choices
    .locator("[data-choice-paste]")
    .fill("North | north\nSouth | south");
  await choices.getByRole("button", { name: "Import choices" }).click();
  await expect(
    choices.getByRole("textbox", { name: "Choice 1 label" }),
  ).toBeFocused();
  await choices.getByRole("button", { name: "Remove choice 2" }).click();
  await expect(
    choices.getByRole("textbox", { name: "Choice 1 label" }),
  ).toBeFocused();
});
