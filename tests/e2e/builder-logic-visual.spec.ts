import { test, expect } from "@playwright/test";
import type {} from "../../apps/playground/builder";
for (const theme of [
  "base",
  "bootstrap4",
  "bootstrap5",
  "tailwind",
  "material",
])
  test(`${theme}: root Logic screen, nested conditions and test pane visual`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(`/builder.html?logic&theme=${theme}&settingsPreload=none`);
    await page.evaluate(() => document.fonts.ready);
    await page.getByRole("tab", { name: "Logic", exact: true }).click();
    await expect(page.locator('[data-map-rule="business"]')).toBeVisible();
    await page.mouse.move(0, 0);
    const editor = page.locator(".ofb-logic-editor");
    if (info.project.name === "chromium")
      await expect(page.locator(".of-builder")).toHaveScreenshot(
        `logic-${theme}.png`,
        { animations: "disabled", maxDiffPixelRatio: 0.02 },
      );
    const condition = editor.getByRole("region", { name: "If", exact: true });
    await condition.getByText("Write as expression", { exact: true }).click();
    await condition
      .getByRole("textbox", { name: "Condition expression", exact: true })
      .fill(
        '["and",["eq",{"ref":"customerType"},"business"],["or",["eq",{"ref":"customerType"},"business"],["empty",{"ref":"customerType"}]]]',
      );
    await condition.getByText("Write as expression", { exact: true }).click();
    await editor.getByText("Test this rule", { exact: true }).click();
    await editor
      .getByLabel("Sample values (field ids to JSON values)")
      .fill('{"customerType":"business"}');
    await editor.getByRole("button", { name: "Run test", exact: true }).click();
    await expect(
      editor.getByRole("status").filter({ hasText: /state changes/ }),
    ).toBeVisible();
    await page.getByRole("tab", { name: "Logic", exact: true }).focus();
    await expect(page.locator(".of-builder-toast")).toBeHidden({
      timeout: 8_000,
    });
    await page.mouse.move(0, 0);
    if (info.project.name === "chromium")
      await expect(
        editor.locator("details").filter({ hasText: "Test this rule" }).last(),
      ).toHaveScreenshot(`logic-test-${theme}.png`, {
        animations: "disabled",
        maxDiffPixelRatio: 0.02,
      });
  });
for (const theme of ["bootstrap5", "material"])
  test(`${theme}: component Logic tab related rules`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(`/builder.html?logic&theme=${theme}&settingsPreload=none`);
    await page.locator('#canvas [data-field-id="customerType"]').focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("tab", { name: "Logic", exact: true }).click();
    await expect(
      dialog.getByRole("button", { name: "Business customers", exact: true }),
    ).toBeVisible();
    await page.mouse.move(0, 0);
    if (info.project.name === "chromium")
      await expect(dialog).toHaveScreenshot(`logic-settings-${theme}.png`, {
        animations: "disabled",
        maxDiffPixelRatio: 0.02,
      });
  });
