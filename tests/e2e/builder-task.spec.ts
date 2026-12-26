import { test, expect } from "@playwright/test";
import type { Locator } from "@playwright/test";
import type {} from "../../apps/playground/builder";

test("twelve-field task built with pointer only: nested slots, conditional and SDK component", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 1600 });
  await page.goto("/builder.html?empty&demos");
  async function add(
    title: string,
    label: string,
    destination: Locator,
    condition = false,
  ) {
    const source = page.getByRole("button", {
      name: `Add ${title}`,
      exact: true,
    });
    await destination.scrollIntoViewIfNeeded();
    await source.hover();
    const from = (await source.boundingBox())!,
      to = (await destination.boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(
      from.x + from.width / 2 + 8,
      from.y + from.height / 2,
    );
    await page.mouse.move(to.x + to.width / 2, to.y + to.height - 8, {
      steps: 12,
    });
    await page.mouse.up();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.locator('[data-property="label"]').fill(label);
    if (condition) {
      await dialog
        .getByRole("tab", { name: "Conditional", exact: true })
        .click();
      const expression = dialog.locator('[data-expression="visibleWhen"]');
      const addCondition = expression.getByRole("button", {
        name: "Add condition",
        exact: true,
      });
      await addCondition.click();
      const field = expression.getByRole("combobox", {
        name: "Condition field",
        exact: true,
      });
      const value = expression.getByLabel("Comparison value", { exact: true });
      await field.fill("Customer type");
      await field.press("Enter");
      await value.fill("business");
    }
    await dialog.getByRole("button", { name: "Save", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    return page.evaluate(
      () => window.miniBuilder.builder.getState().selection!,
    );
  }
  const slot = (owner: string, name: string) =>
    page
      .locator(
        `#canvas [data-of-slot-owner="${owner}"][data-of-slot="${name}"], #canvas .ofb-empty-slot[data-drop-parent="${owner}"][data-drop-slot="${name}"]`,
      )
      .first();
  const tabs = await add(
    "Tabs",
    "Customer onboarding",
    page.locator("#canvas .ofb-empty-slot"),
  );
  const panel = await add("Panel", "Contact", slot(tabs, "first"));
  const columns = await add(
    "Columns",
    "Contact details",
    slot(panel, "children"),
  );
  for (const [title, label] of [
    ["Text", "Full name"],
    ["Email", "Email"],
    ["Text", "Phone"],
    ["Text", "Customer type"],
    ["Text", "Company name"],
    ["Text", "Tax ID"],
  ])
    await add(
      title!,
      label!,
      slot(columns, "column_0"),
      label === "Company name",
    );
  for (const [title, label] of [
    ["Customer reference", "Customer reference"],
    ["Rating", "Experience"],
    ["Select", "Industry"],
    ["Checkbox", "Terms"],
    ["Text", "Order reference"],
    ["Textarea", "Notes"],
  ])
    await add(title!, label!, slot(columns, "column_1"));
  const state = await page.evaluate(() => {
    const c = window.miniBuilder;
    return {
      definition: c.builder.getState().definition,
      count: c.preview!.session.form.nodes.filter((n) => n.model.value).length,
      history: c.builder.getState().history.past.length,
    };
  });
  expect(state.count).toBe(12);
  expect(state.history).toBe(15);
  const grid = state.definition.components[0]!.components![0]!.components![0]!;
  expect(grid.columns!.map((c) => c.components.length)).toEqual([6, 6]);
  expect(grid.columns![0]!.components[4]!.visibleWhen).toEqual([
    "eq",
    { ref: grid.columns![0]!.components[3]!.id },
    "business",
  ]);
  expect(grid.columns![1]!.components[0]!.type).toBe("acme.customer-reference");
  const previewTab = page.getByRole("tab", { name: "Preview", exact: true });
  await previewTab.click();
  await expect(previewTab).toHaveAttribute("aria-selected", "true");
  const preview = page.locator("#preview");
  const type = preview.getByRole("textbox", {
    name: "Customer type",
    exact: true,
  });
  await expect(
    preview.getByRole("textbox", { name: "Company name", exact: true }),
  ).toBeHidden();
  await type.fill("business");
  await expect(
    preview.getByRole("textbox", { name: "Company name", exact: true }),
  ).toBeVisible();
  await expect(
    preview.getByRole("textbox", { name: "Customer reference", exact: true }),
  ).toBeVisible();
});
