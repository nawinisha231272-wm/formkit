import { test as base, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import type {} from "../../apps/playground/builder";

const test = base.extend<object, { taskPage: Page }>({
  taskPage: [
    async ({ browser }, use) => {
      const context = await browser.newContext();
      const page = await context.newPage();
      await use(page);
      await context.close();
    },
    { scope: "worker" },
  ],
});

test.describe.configure({ mode: "serial" });

type TaskSlots = { tabs: string; panel: string; columns: string };
let taskSlots: TaskSlots | undefined;

async function tabTo(
  page: Page,
  target: Locator,
  tab: string,
  backwards = false,
) {
  for (let step = 0; step < 180; step++) {
    if (await target.evaluate((el) => el === el.ownerDocument.activeElement))
      return;
    await page.keyboard.press(backwards ? `Shift+${tab}` : tab);
  }
  throw new Error(
    `Keyboard could not reach ${await target.getAttribute("aria-label")}`,
  );
}

function slot(page: Page, owner: string, name: string) {
  return page
    .locator(
      `#canvas [data-of-slot-owner="${owner}"][data-of-slot="${name}"], #canvas .ofb-empty-slot[data-drop-parent="${owner}"][data-drop-slot="${name}"]`,
    )
    .first();
}

async function add(
  page: Page,
  tab: string,
  title: string,
  label: string,
  destination: Locator,
  condition = false,
) {
  const source = page.getByRole("button", {
    name: `Add ${title}`,
    exact: true,
  });
  await tabTo(page, source, tab, title !== "Tabs");
  await page.keyboard.press("Enter");

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const name = dialog.locator('[data-property="label"]');
  await expect(name).toBeFocused();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type(label);
  if (condition) {
    await page.keyboard.press(`Shift+${tab}`);
    await expect(
      dialog.getByRole("tab", { name: "Display", exact: true }),
    ).toBeFocused();
    for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");

    const expression = dialog.locator('[data-expression="visibleWhen"]');
    const addCondition = expression.getByRole("button", {
      name: "Add condition",
      exact: true,
    });
    await tabTo(page, addCondition, tab);
    await page.keyboard.press("Enter");
    const field = expression.getByRole("combobox", {
      name: "Condition field",
      exact: true,
    });
    const value = expression.getByLabel("Comparison value", { exact: true });
    await tabTo(page, field, tab, true);
    await page.keyboard.press("ControlOrMeta+A");
    await page.keyboard.type("Customer type");
    await page.keyboard.press("Enter");
    await expect(field).toHaveValue("Customer type");
    await tabTo(page, value, tab);
    await page.keyboard.type("business");
  }

  await page.keyboard.press("ControlOrMeta+Enter");
  await expect(dialog).toHaveCount(0);
  return page.evaluate(() => window.miniBuilder.builder.getState().selection!);
}

test("twelve-field keyboard task, part 1 of 4: nest layouts and add first fields", async ({
  taskPage: page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1600, height: 1600 });
  await page.goto("/builder.html?empty&demos");
  const tab =
    browserName === "webkit" && process.platform === "darwin"
      ? "Alt+Tab"
      : "Tab";
  const tabs = await add(
    page,
    tab,
    "Tabs",
    "Customer onboarding",
    page.locator("#canvas .ofb-empty-slot"),
  );
  const panel = await add(
    page,
    tab,
    "Panel",
    "Contact",
    slot(page, tabs, "first"),
  );
  const columns = await add(
    page,
    tab,
    "Columns",
    "Contact details",
    slot(page, panel, "children"),
  );
  for (const [title, label] of [
    ["Text", "Full name"],
    ["Email", "Email"],
    ["Text", "Phone"],
  ])
    await add(page, tab, title!, label!, slot(page, columns, "column_0"));
  taskSlots = { tabs, panel, columns };
});

test("twelve-field keyboard task, part 2 of 4: condition and slot navigation", async ({
  taskPage: page,
  browserName,
}) => {
  if (!taskSlots)
    throw new Error("Keyboard task part 1 did not create layouts.");
  const tab =
    browserName === "webkit" && process.platform === "darwin"
      ? "Alt+Tab"
      : "Tab";
  const { columns } = taskSlots;
  for (const [title, label] of [
    ["Text", "Customer type"],
    ["Text", "Company name"],
    ["Text", "Tax ID"],
  ])
    await add(
      page,
      tab,
      title!,
      label!,
      slot(page, columns, "column_0"),
      label === "Company name",
    );

  const tax = page.getByRole("treeitem", { name: "Tax ID", exact: true });
  await tabTo(page, tax, tab);
  await page.keyboard.press("ArrowDown");
  await expect(
    page.getByRole("treeitem", { name: "Column 2", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
});

test("twelve-field keyboard task, part 3 of 4: add second-column fields", async ({
  taskPage: page,
  browserName,
}) => {
  if (!taskSlots)
    throw new Error("Keyboard task part 1 did not create layouts.");
  const tab =
    browserName === "webkit" && process.platform === "darwin"
      ? "Alt+Tab"
      : "Tab";
  const { columns } = taskSlots;
  for (const [title, label] of [
    ["Customer reference", "Customer reference"],
    ["Rating", "Experience"],
    ["Select", "Industry"],
  ])
    await add(page, tab, title!, label!, slot(page, columns, "column_1"));
});

test("twelve-field keyboard task, part 4 of 4: finish form and verify Preview", async ({
  taskPage: page,
  browserName,
}) => {
  if (!taskSlots)
    throw new Error("Keyboard task part 1 did not create layouts.");
  const tab =
    browserName === "webkit" && process.platform === "darwin"
      ? "Alt+Tab"
      : "Tab";
  const { columns } = taskSlots;
  for (const [title, label] of [
    ["Checkbox", "Terms"],
    ["Text", "Order reference"],
    ["Textarea", "Notes"],
  ])
    await add(page, tab, title!, label!, slot(page, columns, "column_1"));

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
  const build = page.getByRole("tab", { name: "Build", exact: true });
  await tabTo(page, build, tab, true);
  // M09c activates Logic: traverse Logic, Data, then Preview.
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(previewTab).toHaveAttribute("aria-selected", "true");

  const preview = page.locator("#preview");
  const type = preview.getByRole("textbox", {
    name: "Customer type",
    exact: true,
  });
  await expect(
    preview.getByRole("textbox", { name: "Company name", exact: true }),
  ).toBeHidden();
  await tabTo(page, type, tab);
  await page.keyboard.type("business");
  await expect(
    preview.getByRole("textbox", { name: "Company name", exact: true }),
  ).toBeVisible();
  await expect(
    preview.getByRole("textbox", { name: "Customer reference", exact: true }),
  ).toBeVisible();
});
