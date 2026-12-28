import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readFile } from "node:fs/promises";
import { builtinComponents } from "@ourform/components";
import { createEngine, englishMessage } from "@ourform/core";
import { compileForm, validateSubmission } from "@ourform/validation";
import type { FormDefinition } from "@ourform/schema";
import type {} from "../../apps/playground/builder";

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value !== null && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, child]) => [key, canonical(child)]),
    );
  return value;
}

function nodeEngine() {
  const engine = createEngine();
  for (const component of builtinComponents) engine.register(component.model);
  return engine;
}

const allThemes = [
  "base",
  "bootstrap4",
  "bootstrap5",
  "tailwind",
  "material",
] as const;

async function saveDownloadedDefinition(page: Page, filename: string) {
  await page.evaluate((downloadName) => {
    document.getElementById("builder")!.addEventListener(
      "of-save",
      (event) => {
        const definition = (event as CustomEvent<{ definition: unknown }>)
          .detail.definition;
        const link = document.createElement("a");
        link.href = URL.createObjectURL(
          new Blob([JSON.stringify(definition)], {
            type: "application/json",
          }),
        );
        link.download = downloadName;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1_000);
      },
      { once: true },
    );
  }, filename);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page
      .locator(".ofb-header-actions")
      .getByRole("button", { name: "Save", exact: true })
      .click(),
  ]);
  const evidenceDirectory = await mkdtemp(
    join(tmpdir(), "ourform-m09e-single-built-in-"),
  );
  const path = join(evidenceDirectory, filename);
  await download.saveAs(path);
  const text = await readFile(path, "utf8");
  const exported = JSON.parse(text) as FormDefinition;
  await page.getByRole("tab", { name: "JSON", exact: true }).click();
  await page.locator("#builder-json").fill(text);
  await page.getByRole("button", { name: "Apply JSON", exact: true }).click();
  const imported = await page.evaluate(
    () => window.miniBuilder.builder.getState().definition,
  );
  expect(canonical(imported)).toEqual(canonical(exported));
  return { exported, path };
}

async function labelSelectedComponent(page: Page, label: string) {
  await page
    .locator('[data-builder-part="inspector"]')
    .getByRole("button", { name: "Edit settings", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.locator('[data-property="label"]').fill(label);
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
}

async function checkPreviewThemesAndAxe(page: Page) {
  for (const theme of allThemes) {
    await page
      .getByRole("combobox", { name: "Theme", exact: true })
      .selectOption(theme);
    const axe = await new AxeBuilder({ page }).analyze();
    expect(
      axe.violations.filter((violation) =>
        ["serious", "critical"].includes(violation.impact ?? ""),
      ),
    ).toEqual([]);
  }
}

async function assertPreviewSubmissionIsNodeValid(
  page: Page,
  definition: FormDefinition,
) {
  const browser = await page.evaluate(async () => {
    const result = await window.miniBuilder.preview!.submit();
    return result.ok
      ? { ok: true as const, data: result.data }
      : { ok: false as const, errors: result.errors };
  });
  expect(browser.ok).toBe(true);
  if (!browser.ok) throw new Error(JSON.stringify(browser.errors));
  const compiled = compileForm(nodeEngine(), definition);
  if (!compiled.ok) throw new Error(JSON.stringify(compiled.diagnostics));
  const node = await validateSubmission(compiled.form, browser.data);
  expect(node.valid).toBe(true);
  expect(node.errors).toEqual([]);
}

async function dragPaletteItem(
  page: Page,
  title: string,
  parentId: string,
  slot: string,
): Promise<string> {
  await page.getByRole("searchbox").fill(title);
  const source = page.getByRole("button", {
    name: `Add ${title}`,
    exact: true,
  });
  const target = page.locator(
    `#canvas .of-builder-drop[data-drop-parent="${parentId}"][data-drop-slot="${slot}"][data-drop-index="0"]`,
  );
  await source.hover();
  const from = await source.boundingBox();
  const to = await target.boundingBox();
  if (!from || !to)
    throw new Error(`Missing drag endpoint for ${title} → ${slot}.`);
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2 + 8, from.y + from.height / 2, {
    steps: 3,
  });
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, {
    steps: 12,
  });
  await page.mouse.move(to.x + to.width / 2 + 1, to.y + to.height / 2);
  await page.mouse.up();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Save", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  return page.evaluate(() => window.miniBuilder.builder.getState().selection!);
}

function formatNodeError(error: {
  message?: string;
  messageKey: string;
  params?: Record<string, unknown>;
}): string {
  return (
    error.message ??
    englishMessage(error.messageKey, { ...error.params, label: "Amount" })
  );
}

test("Number Settings → Preview → downloaded export → import → public Node validation", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto("/builder.html?empty&settingsPreload=none&manual-save");
  await page.getByRole("button", { name: "Add Number", exact: true }).click();

  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Label", { exact: true }).fill("Amount");
  await dialog.getByRole("tab", { name: "Validation", exact: true }).click();
  await dialog.getByLabel("Required", { exact: true }).check();
  await dialog.getByLabel("Step", { exact: true }).fill("0.1");
  await dialog.getByLabel("Decimal places", { exact: true }).fill("1");
  await dialog
    .getByLabel("Required error message", { exact: true })
    .fill("Please enter {label}.");
  await dialog
    .getByLabel("Required translation key", { exact: true })
    .fill("amount.required");
  await dialog.getByRole("button", { name: "Save", exact: true }).click();

  const number = page.locator('#preview input[type="number"]');
  const errors = page.locator("#preview .of-error");
  await page.getByRole("tab", { name: "Preview", exact: true }).click();
  await number.fill("0.31");
  await number.blur();
  await expect(errors.nth(0)).toContainText("no more than 1 decimal places");
  await expect(errors.nth(1)).toContainText("increments of 0.1");
  const browserOffGrid = await errors.allTextContents();

  await number.fill("0.3");
  await number.blur();
  await expect(errors).toHaveCount(0);
  const browserValid = await errors.allTextContents();

  await number.fill("");
  await number.blur();
  await expect(errors).toContainText("Please enter Amount.");
  const browserRequired = await errors.allTextContents();

  // The builder exposes Save as a host event. This consumer test host preserves its definition
  // as an actual browser download; the builder itself does not claim to persist files.
  await page.evaluate(() => {
    document.getElementById("builder")!.addEventListener(
      "of-save",
      (event) => {
        const definition = (event as CustomEvent<{ definition: unknown }>)
          .detail.definition;
        const blob = new Blob([JSON.stringify(definition)], {
          type: "application/json",
        });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = "number-authored.json";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1_000);
      },
      { once: true },
    );
  });
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page
      .locator(".ofb-header-actions")
      .getByRole("button", { name: "Save", exact: true })
      .click(),
  ]);
  expect(download.suggestedFilename()).toBe("number-authored.json");
  const evidenceDirectory = await mkdtemp(
    join(tmpdir(), "ourform-m09e-number-"),
  );
  const exportPath = join(evidenceDirectory, "number-authored.json");
  await download.saveAs(exportPath);
  const exportedText = await readFile(exportPath, "utf8");
  const exported = JSON.parse(exportedText) as FormDefinition;

  // Re-import the bytes from the downloaded file through the builder's actual JSON import UI.
  await page.getByRole("tab", { name: "JSON", exact: true }).click();
  await page.locator("#builder-json").fill(exportedText);
  await page.getByRole("button", { name: "Apply JSON", exact: true }).click();
  const imported = await page.evaluate(
    () => window.miniBuilder.builder.getState().definition,
  );
  expect(canonical(imported)).toEqual(canonical(exported));
  const idsBefore = exported.components.map((component) => component.id).sort();
  const idsAfter = imported.components.map((component) => component.id).sort();
  expect(idsAfter).toEqual(idsBefore);

  await page.getByRole("tab", { name: "Preview", exact: true }).click();
  await number.fill("0.31");
  await number.blur();
  await expect(errors.nth(0)).toContainText("no more than 1 decimal places");
  await expect(errors.nth(1)).toContainText("increments of 0.1");
  expect(await errors.allTextContents()).toEqual(browserOffGrid);
  await number.fill("0.3");
  await number.blur();
  await expect(errors).toHaveCount(0);
  expect(await errors.allTextContents()).toEqual(browserValid);
  await number.fill("");
  await number.blur();
  await expect(errors).toContainText("Please enter Amount.");
  expect(await errors.allTextContents()).toEqual(browserRequired);

  const engine = nodeEngine();
  const compiled = compileForm(engine, exported);
  if (!compiled.ok) throw new Error(JSON.stringify(compiled.diagnostics));
  const numberNode = exported.components.find(
    (component) => component.type === "number",
  );
  if (!numberNode?.key) throw new Error("Exported Number has no data key.");
  const input = (value: unknown) => ({ [numberNode.key!]: value });
  const unresolved = {
    providers: { localization: (key: string) => key },
  };
  const nodeOffGrid = await validateSubmission(
    compiled.form,
    input(0.31),
    unresolved,
  );
  const nodeValid = await validateSubmission(
    compiled.form,
    input(0.3),
    unresolved,
  );
  const nodeRequired = await validateSubmission(compiled.form, {}, unresolved);
  expect(nodeOffGrid.valid).toBe(false);
  expect(
    nodeOffGrid.errors.map((entry) => formatNodeError(entry.error)).sort(),
  ).toEqual(browserOffGrid.slice().sort());
  expect(nodeValid.valid).toBe(true);
  expect(nodeValid.errors.map((entry) => formatNodeError(entry.error))).toEqual(
    browserValid,
  );
  const nodeNullRequired = await validateSubmission(
    compiled.form,
    input(null),
    unresolved,
  );
  expect(nodeNullRequired.valid).toBe(false);
  expect(
    nodeNullRequired.errors.map((entry) => formatNodeError(entry.error)),
  ).toEqual(browserRequired);

  const translated = await validateSubmission(compiled.form, input(null), {
    providers: {
      localization: (key, params) =>
        key === "amount.required" ? `Translated ${String(params.label)}.` : key,
    },
  });
  expect(translated.errors[0]?.error.message).toBe("Translated Amount.");
  expect(nodeRequired.valid).toBe(false);
  expect(
    nodeRequired.errors.map((entry) => formatNodeError(entry.error)),
  ).toEqual(browserRequired);
  expect(nodeRequired.errors[0]?.error.message).toBe("Please enter Amount.");
  expect(pageErrors).toEqual([]);
  test
    .info()
    .annotations.push({ type: "downloaded-export", description: exportPath });
});

const fieldCases = [
  { type: "Text", label: "Cross text", valid: "sample text", control: "text" },
  {
    type: "Checkbox",
    label: "Cross checkbox",
    valid: true,
    control: "checkbox",
  },
  { type: "Rating", label: "Cross rating", valid: 3, control: "rating" },
  {
    type: "Textarea",
    label: "Cross notes",
    valid: "sample notes",
    control: "textarea",
  },
  {
    type: "Email",
    label: "Cross email",
    valid: "person@example.test",
    control: "email",
  },
  {
    type: "Password",
    label: "Cross password",
    valid: "example-secret",
    control: "password",
  },
  {
    type: "Hidden",
    label: "Cross hidden",
    valid: "host-supplied",
    control: "hidden",
  },
  { type: "Select", label: "Cross select", valid: "", control: "select" },
  { type: "Radio", label: "Cross radio", valid: "", control: "radio" },
] as const;

for (const field of fieldCases) {
  test(`${field.type} Settings → Preview → downloaded export → import → public Node validation`, async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await page.goto("/builder.html?empty&settingsPreload=none");
    await page
      .getByRole("button", { name: `Add ${field.type}`, exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await dialog.locator('[data-property="label"]').fill(field.label);
    const expectedChoices =
      field.control === "select" || field.control === "radio"
        ? [
            { label: "Renamed option", value: "renamed_option" },
            { label: "Option 2", value: "option2" },
            { label: "Added option", value: "added_option" },
          ]
        : undefined;
    if (expectedChoices) {
      const choices = dialog.locator('[data-choice-editor="choices"]');
      await choices.locator('[data-choice-label="0"]').fill("Renamed option");
      await choices.locator('[data-choice-label="0"]').press("Tab");
      await choices.getByRole("button", { name: "Add choice" }).click();
      await choices.locator('[data-choice-label="2"]').fill("Added option");
      await choices.locator('[data-choice-label="2"]').press("Tab");
      await expect(choices.locator('[data-choice-label="0"]')).toHaveValue(
        "Renamed option",
      );
      await expect(choices.locator('[data-choice-value="0"]')).toHaveValue(
        "renamed_option",
      );
      await expect(choices.locator('[data-choice-label="2"]')).toHaveValue(
        "Added option",
      );
      await expect(choices.locator('[data-choice-value="2"]')).toHaveValue(
        "added_option",
      );
    }
    await dialog.getByRole("tab", { name: "Validation", exact: true }).click();
    await dialog.getByLabel("Required", { exact: true }).check();
    await dialog
      .getByLabel("Required error message", { exact: true })
      .fill("Please enter {label}.");
    if (field.control === "select" || field.control === "radio")
      await dialog
        .getByLabel("Option error message", { exact: true })
        .fill("Choose a listed value for {label}.");
    await dialog.getByRole("button", { name: "Save", exact: true }).click();

    await page.getByRole("tab", { name: "Preview", exact: true }).click();
    const preview = page.locator("#preview");
    const id = await page.evaluate(
      () => window.miniBuilder.builder.getState().definition.components[0]!.id,
    );
    const node = await page.evaluate(
      () => window.miniBuilder.builder.getState().definition.components[0]!,
    );
    if (!node.key) throw new Error(`${field.type} has no generated data key.`);

    if (field.control === "hidden") {
      await page.evaluate((key) => {
        window.miniBuilder.preview!.setData({ [key]: null });
      }, node.key);
    } else if (field.control === "select") {
      const choices = preview.locator(`[data-field-id="${id}"] select option`);
      const labels = await choices.allTextContents();
      expect(labels).toContain("Renamed option");
      expect(labels).toContain("Added option");
      await preview.locator(`[data-field-id="${id}"] select`).selectOption("");
    } else if (field.control === "radio") {
      const choices = preview.locator(`[data-field-id="${id}"]`);
      await expect(
        choices.getByRole("radio", { name: "Renamed option", exact: true }),
      ).toBeVisible();
      await expect(
        choices.getByRole("radio", { name: "Added option", exact: true }),
      ).toBeVisible();
    } else if (field.control === "checkbox") {
      await preview
        .locator(`[data-field-id="${id}"] input[type=checkbox]`)
        .uncheck();
    } else if (field.control === "rating") {
      // An untouched rating is the required/empty submission.
    } else {
      const input = preview.locator(
        `[data-field-id="${id}"] input, [data-field-id="${id}"] textarea`,
      );
      await input.fill("");
    }

    const browserInvalid = await page.evaluate(async () => {
      const result = await window.miniBuilder.preview!.submit();
      return {
        data: window.miniBuilder.preview!.session.getData(),
        result: result.ok
          ? { ok: true as const, data: result.data }
          : {
              ok: false as const,
              errors: result.errors.map(({ componentId, error }) => ({
                componentId,
                code: error.code,
                messageKey: error.messageKey,
                message: error.message,
              })),
            },
      };
    });
    expect(browserInvalid.result.ok).toBe(false);

    let browserOptionMismatch:
      | {
          ok: false;
          errors: Array<{
            componentId: string;
            code: string;
            messageKey: string;
            message?: string | undefined;
          }>;
        }
      | undefined;
    let browserOptionMismatchData: unknown;
    if (field.control === "select" || field.control === "radio") {
      const mismatch = await page.evaluate(async (key) => {
        window.miniBuilder.preview!.setData({ [key]: "not-a-listed-choice" });
        const result = await window.miniBuilder.preview!.submit();
        return {
          data: window.miniBuilder.preview!.session.getData(),
          result: result.ok
            ? { ok: true as const, data: result.data }
            : {
                ok: false as const,
                errors: result.errors.map(({ componentId, error }) => ({
                  componentId,
                  code: error.code,
                  messageKey: error.messageKey,
                  message: error.message,
                })),
              },
        };
      }, node.key);
      expect(mismatch.result.ok).toBe(false);
      if (mismatch.result.ok)
        throw new Error(
          "An unknown choice unexpectedly passed Preview validation.",
        );
      browserOptionMismatch = mismatch.result;
      browserOptionMismatchData = mismatch.data;
    }

    await page.evaluate(() => {
      document.getElementById("builder")!.addEventListener(
        "of-save",
        (event) => {
          const definition = (event as CustomEvent<{ definition: unknown }>)
            .detail.definition;
          const blob = new Blob([JSON.stringify(definition)], {
            type: "application/json",
          });
          const link = document.createElement("a");
          link.href = URL.createObjectURL(blob);
          link.download = "field-authored.json";
          link.click();
          setTimeout(() => URL.revokeObjectURL(link.href), 1_000);
        },
        { once: true },
      );
    });
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page
        .locator(".ofb-header-actions")
        .getByRole("button", { name: "Save", exact: true })
        .click(),
    ]);
    const evidenceDirectory = await mkdtemp(
      join(tmpdir(), "ourform-m09e-fields-"),
    );
    const exportPath = join(
      evidenceDirectory,
      `${field.type.toLowerCase()}.json`,
    );
    await download.saveAs(exportPath);
    const exportedText = await readFile(exportPath, "utf8");
    const exported = JSON.parse(exportedText) as FormDefinition;
    if (expectedChoices)
      expect(exported.components[0]?.properties?.options).toEqual(
        expectedChoices,
      );

    await page.getByRole("tab", { name: "JSON", exact: true }).click();
    await page.locator("#builder-json").fill(exportedText);
    await page.getByRole("button", { name: "Apply JSON", exact: true }).click();
    const imported = await page.evaluate(
      () => window.miniBuilder.builder.getState().definition,
    );
    expect(canonical(imported)).toEqual(canonical(exported));
    expect(imported.components[0]?.id).toBe(exported.components[0]?.id);

    await page.getByRole("tab", { name: "Preview", exact: true }).click();
    const importedId = exported.components[0]!.id;
    const importedNode = exported.components[0]!;
    const key = importedNode.key!;
    if (field.control === "hidden") {
      await page.evaluate((fieldKey) => {
        window.miniBuilder.preview!.setData({ [fieldKey]: "host-supplied" });
      }, key);
    } else if (field.control === "checkbox") {
      await preview
        .locator(`[data-field-id="${importedId}"] input[type=checkbox]`)
        .check();
    } else if (field.control === "rating") {
      await preview
        .locator(`[data-field-id="${importedId}"] button`)
        .first()
        .click();
    } else if (field.control === "select") {
      const choice = (
        importedNode.properties?.options as Array<{
          value: string;
          label: string;
        }>
      ).find(({ label }) => label === "Added option");
      if (!choice) throw new Error("Select export has no starter choice.");
      await preview
        .locator(`[data-field-id="${importedId}"] select`)
        .selectOption(choice.value);
      await expect(
        preview.locator(`[data-field-id="${importedId}"] select`),
      ).toHaveValue("added_option");
    } else if (field.control === "radio") {
      const choice = (
        importedNode.properties?.options as Array<{
          value: string;
          label: string;
        }>
      ).find(({ label }) => label === "Added option");
      if (!choice) throw new Error("Radio export has no starter choice.");
      await preview
        .locator(
          `[data-field-id="${importedId}"] input[type=radio][value="${choice.value}"]`,
        )
        .check();
      await expect(
        preview.locator(
          `[data-field-id="${importedId}"] input[type=radio][value="added_option"]`,
        ),
      ).toBeChecked();
    } else {
      await preview
        .locator(
          `[data-field-id="${importedId}"] input, [data-field-id="${importedId}"] textarea`,
        )
        .fill(String(field.valid));
    }
    const browserValid = await page.evaluate(async () => {
      const result = await window.miniBuilder.preview!.submit();
      return result.ok
        ? { ok: true as const, data: result.data }
        : {
            ok: false as const,
            errors: result.errors.map(({ componentId, error }) => ({
              componentId,
              code: error.code,
              messageKey: error.messageKey,
              message: error.message,
            })),
          };
    });
    expect(browserValid.ok).toBe(true);
    if (!browserValid.ok) throw new Error(JSON.stringify(browserValid.errors));

    const engine = nodeEngine();
    const compiled = compileForm(engine, exported);
    if (!compiled.ok) throw new Error(JSON.stringify(compiled.diagnostics));
    const nodeInvalid = await validateSubmission(
      compiled.form,
      browserInvalid.data,
    );
    expect(nodeInvalid.valid).toBe(false);
    expect(
      nodeInvalid.errors.map(({ componentId, error }) => ({
        componentId,
        code: error.code,
        messageKey: error.messageKey,
        message: error.message,
      })),
    ).toEqual(browserInvalid.result.ok ? [] : browserInvalid.result.errors);
    if (browserOptionMismatch) {
      const nodeOptionMismatch = await validateSubmission(
        compiled.form,
        browserOptionMismatchData,
      );
      expect(nodeOptionMismatch.valid).toBe(false);
      expect(
        nodeOptionMismatch.errors.map(({ componentId, error }) => ({
          componentId,
          code: error.code,
          messageKey: error.messageKey,
          message: error.message,
        })),
      ).toEqual(browserOptionMismatch.errors);
      expect(browserOptionMismatch.errors[0]?.message).toBe(
        `Choose a listed value for ${field.label}.`,
      );
    }
    const nodeValid = await validateSubmission(
      compiled.form,
      browserValid.data,
    );
    expect(nodeValid.valid).toBe(true);
    expect(nodeValid.errors).toEqual([]);
    for (const theme of [
      "base",
      "bootstrap4",
      "bootstrap5",
      "tailwind",
      "material",
    ]) {
      await page
        .getByRole("combobox", { name: "Theme", exact: true })
        .selectOption(theme);
      if (field.control === "hidden") {
        await expect(
          preview.locator(`input[type="hidden"][name="${key}"]`),
        ).toBeAttached();
      } else {
        await expect(
          preview.locator(`[data-field-id="${importedId}"]`),
        ).toBeVisible();
      }
      const axe = await new AxeBuilder({ page }).analyze();
      expect(
        axe.violations.filter((violation) =>
          ["serious", "critical"].includes(violation.impact ?? ""),
        ),
      ).toEqual([]);
    }
    expect(pageErrors).toEqual([]);
    test
      .info()
      .annotations.push({ type: "downloaded-export", description: exportPath });
  });
}

test("Content, Button, and nested layouts round-trip through Settings and public Node validation", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto("/builder.html?fixture&settingsPreload=none");

  for (const [oldLabel, newLabel] of [
    ["Customer details", "Reviewed customer details"],
    ["Profile", "Reviewed profile"],
    ["Name and rating", "Reviewed columns"],
    ["Contact", "Reviewed contact"],
    ["How to reach you", "Reviewed contact details"],
  ] as const) {
    const item = page.getByRole("treeitem", { name: oldLabel, exact: true });
    await item
      .locator(":scope > .of-builder-tree-name:not(.ofb-slot-name)")
      .click();
    await page
      .locator('[data-builder-part="inspector"]')
      .getByRole("button", { name: "Edit settings", exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await dialog.locator('[data-property="label"]').fill(newLabel);
    await dialog.getByRole("button", { name: "Save", exact: true }).click();
  }

  await page.getByRole("button", { name: "Add Content", exact: true }).click();
  let dialog = page.getByRole("dialog");
  await dialog
    .locator('[data-property="properties.html"]')
    .fill("<p><strong>Privacy note</strong> before sending.</p>");
  await dialog.getByRole("button", { name: "Save", exact: true }).click();

  await page.getByRole("button", { name: "Add Button", exact: true }).click();
  dialog = page.getByRole("dialog");
  await dialog
    .locator('[data-property="properties.text"]')
    .fill("Review submission");
  await dialog.getByRole("button", { name: "Save", exact: true }).click();

  await page.evaluate(() => {
    document.getElementById("builder")!.addEventListener(
      "of-save",
      (event) => {
        const definition = (event as CustomEvent<{ definition: unknown }>)
          .detail.definition;
        const link = document.createElement("a");
        link.href = URL.createObjectURL(
          new Blob([JSON.stringify(definition)], {
            type: "application/json",
          }),
        );
        link.download = "nested-authored.json";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1_000);
      },
      { once: true },
    );
  });
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page
      .locator(".ofb-header-actions")
      .getByRole("button", { name: "Save", exact: true })
      .click(),
  ]);
  const evidenceDirectory = await mkdtemp(
    join(tmpdir(), "ourform-m09e-layouts-"),
  );
  const exportPath = join(evidenceDirectory, "nested-authored.json");
  await download.saveAs(exportPath);
  const exportedText = await readFile(exportPath, "utf8");
  const exported = JSON.parse(exportedText) as FormDefinition;

  const byId = new Map<string, (typeof exported.components)[number]>();
  const visit = (nodes: typeof exported.components) => {
    for (const node of nodes) {
      byId.set(node.id, node);
      if (node.components) visit(node.components);
      if (node.columns)
        for (const column of node.columns) visit(column.components);
    }
  };
  visit(exported.components);
  expect([...byId.values()].map((node) => node.type)).toEqual(
    expect.arrayContaining([
      "tabs",
      "panel",
      "columns",
      "container",
      "fieldset",
      "content",
      "button",
    ]),
  );
  const tabs = [...byId.values()].find((node) => node.type === "tabs")!;
  const columns = [...byId.values()].find((node) => node.type === "columns")!;
  expect(tabs.components?.map((child) => child.slot)).toEqual([
    undefined,
    "second",
  ]);
  expect(columns.columns?.map((column) => column.width)).toEqual([6, 6]);
  expect(columns.columns?.flatMap((column) => column.components)).toHaveLength(
    2,
  );
  expect(
    [...byId.values()].filter((node) => node.type === "content"),
  ).toHaveLength(1);
  expect(
    [...byId.values()].filter((node) => node.type === "button"),
  ).toHaveLength(1);

  await page.getByRole("tab", { name: "JSON", exact: true }).click();
  await page.locator("#builder-json").fill(exportedText);
  await page.getByRole("button", { name: "Apply JSON", exact: true }).click();
  const imported = await page.evaluate(
    () => window.miniBuilder.builder.getState().definition,
  );
  expect(canonical(imported)).toEqual(canonical(exported));

  await page.getByRole("tab", { name: "Preview", exact: true }).click();
  const preview = page.locator("#preview");
  await preview
    .getByRole("textbox", { name: "Full name", exact: true })
    .fill("Ava Example");
  await preview.getByRole("tab", { name: "Contact", exact: true }).click();
  await preview
    .getByRole("textbox", { name: "Email", exact: true })
    .fill("ava@example.test");
  await expect(
    preview.getByText("Privacy note before sending.", { exact: true }),
  ).toBeVisible();
  await expect(
    preview.getByRole("button", { name: "Review submission", exact: true }),
  ).toBeVisible();
  const browser = await page.evaluate(async () => {
    const result = await window.miniBuilder.preview!.submit();
    return result.ok
      ? { ok: true as const, data: result.data }
      : { ok: false as const, errors: result.errors };
  });
  expect(browser.ok).toBe(true);
  if (!browser.ok) throw new Error(JSON.stringify(browser.errors));
  const engine = nodeEngine();
  const compiled = compileForm(engine, exported);
  if (!compiled.ok) throw new Error(JSON.stringify(compiled.diagnostics));
  const node = await validateSubmission(compiled.form, browser.data);
  expect(node.valid).toBe(true);
  expect(node.errors).toEqual([]);
  for (const theme of [
    "base",
    "bootstrap4",
    "bootstrap5",
    "tailwind",
    "material",
  ]) {
    await page
      .getByRole("combobox", { name: "Theme", exact: true })
      .selectOption(theme);
    await expect(
      preview.getByText("Privacy note before sending.", { exact: true }),
    ).toBeVisible();
    const axe = await new AxeBuilder({ page }).analyze();
    expect(
      axe.violations.filter((violation) =>
        ["serious", "critical"].includes(violation.impact ?? ""),
      ),
    ).toEqual([]);
  }
  expect(pageErrors).toEqual([]);
  test
    .info()
    .annotations.push({ type: "downloaded-export", description: exportPath });
});

test("blank-palette Tabs, Panel, Fieldset, Container and Columns author children into stable slots", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.setViewportSize({ width: 1600, height: 1200 });
  await page.goto("/builder.html?empty&settingsPreload=none");
  await page.getByRole("button", { name: "Add Tabs", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Save", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const tabsId = await page.evaluate(
    () => window.miniBuilder.builder.getState().selection!,
  );
  const panelId = await dragPaletteItem(page, "Panel", tabsId, "first");
  const fieldsetId = await dragPaletteItem(
    page,
    "Fieldset",
    panelId,
    "children",
  );
  const containerId = await dragPaletteItem(
    page,
    "Container",
    fieldsetId,
    "children",
  );
  const columnsId = await dragPaletteItem(
    page,
    "Columns",
    containerId,
    "children",
  );
  const firstFieldId = await dragPaletteItem(
    page,
    "Text",
    columnsId,
    "column_0",
  );
  const secondFieldId = await dragPaletteItem(
    page,
    "Text",
    columnsId,
    "column_1",
  );

  const authored = await page.evaluate(
    () => window.miniBuilder.builder.getState().definition,
  );
  const tabs = authored.components[0];
  if (!tabs) throw new Error("The blank builder did not create Tabs.");
  const panel = tabs.components?.[0];
  if (!panel) throw new Error("Tabs did not contain the authored Panel.");
  const fieldset = panel.components?.[0];
  if (!fieldset)
    throw new Error("Panel did not contain the authored Fieldset.");
  const container = fieldset.components?.[0];
  if (!container)
    throw new Error("Fieldset did not contain the authored Container.");
  const columns = container.components?.[0];
  if (!columns)
    throw new Error("Container did not contain the authored Columns.");
  expect([
    tabs.type,
    panel.type,
    fieldset.type,
    container.type,
    columns.type,
  ]).toEqual(["tabs", "panel", "fieldset", "container", "columns"]);
  // The first tab is the canonical default slot and is omitted on the wire.
  expect(tabs.components?.[0]?.slot).toBeUndefined();
  expect(columns.columns?.map((column) => column.width)).toEqual([6, 6]);
  expect(columns.columns?.[0]?.components?.[0]?.id).toBe(firstFieldId);
  expect(columns.columns?.[1]?.components?.[0]?.id).toBe(secondFieldId);

  await page.evaluate(() => {
    document.getElementById("builder")!.addEventListener(
      "of-save",
      (event) => {
        const definition = (event as CustomEvent<{ definition: unknown }>)
          .detail.definition;
        const link = document.createElement("a");
        link.href = URL.createObjectURL(
          new Blob([JSON.stringify(definition)], {
            type: "application/json",
          }),
        );
        link.download = "blank-layouts.json";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1_000);
      },
      { once: true },
    );
  });
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page
      .locator(".ofb-header-actions")
      .getByRole("button", { name: "Save", exact: true })
      .click(),
  ]);
  const evidenceDirectory = await mkdtemp(
    join(tmpdir(), "ourform-m09e-blank-layouts-"),
  );
  const exportPath = join(evidenceDirectory, "blank-layouts.json");
  await download.saveAs(exportPath);
  const exportedText = await readFile(exportPath, "utf8");
  const exported = JSON.parse(exportedText) as FormDefinition;
  await page.getByRole("tab", { name: "JSON", exact: true }).click();
  await page.locator("#builder-json").fill(exportedText);
  await page.getByRole("button", { name: "Apply JSON", exact: true }).click();
  const imported = await page.evaluate(
    () => window.miniBuilder.builder.getState().definition,
  );
  expect(canonical(imported)).toEqual(canonical(exported));

  await page.getByRole("tab", { name: "Preview", exact: true }).click();
  const preview = page.locator("#preview");
  await preview
    .locator(`[data-field-id="${firstFieldId}"] input`)
    .fill("first column");
  await preview
    .locator(`[data-field-id="${secondFieldId}"] input`)
    .fill("second column");
  const browser = await page.evaluate(async () => {
    const result = await window.miniBuilder.preview!.submit();
    return result.ok
      ? { ok: true as const, data: result.data }
      : { ok: false as const, errors: result.errors };
  });
  expect(browser.ok).toBe(true);
  if (!browser.ok) throw new Error(JSON.stringify(browser.errors));
  const engine = nodeEngine();
  const compiled = compileForm(engine, exported);
  if (!compiled.ok) throw new Error(JSON.stringify(compiled.diagnostics));
  const node = await validateSubmission(compiled.form, browser.data);
  expect(node.valid).toBe(true);
  expect(node.errors).toEqual([]);
  for (const theme of [
    "base",
    "bootstrap4",
    "bootstrap5",
    "tailwind",
    "material",
  ]) {
    await page
      .getByRole("combobox", { name: "Theme", exact: true })
      .selectOption(theme);
    await expect(
      preview.locator(`[data-field-id="${firstFieldId}"] input`),
    ).toHaveValue("first column");
    await expect(
      preview.locator(`[data-field-id="${secondFieldId}"] input`),
    ).toHaveValue("second column");
    const axe = await new AxeBuilder({ page }).analyze();
    expect(
      axe.violations.filter((violation) =>
        ["serious", "critical"].includes(violation.impact ?? ""),
      ),
    ).toEqual([]);
  }
  expect(pageErrors).toEqual([]);
  test
    .info()
    .annotations.push({ type: "downloaded-export", description: exportPath });
});

const singleChildLayouts = [
  { type: "Panel", caption: "Reviewed panel" },
  { type: "Fieldset", caption: "Reviewed fieldset" },
  { type: "Container", caption: "Reviewed container" },
] as const;

for (const layout of singleChildLayouts) {
  test(`${layout.type} blank-palette Settings → Preview → export/import → Node`, async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await page.setViewportSize({ width: 1600, height: 1200 });
    await page.goto("/builder.html?empty&settingsPreload=none");
    await page
      .getByRole("button", { name: `Add ${layout.type}`, exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await dialog.locator('[data-property="label"]').fill(layout.caption);
    await dialog.getByRole("button", { name: "Save", exact: true }).click();
    const layoutId = await page.evaluate(
      () => window.miniBuilder.builder.getState().selection!,
    );
    const childId = await dragPaletteItem(page, "Text", layoutId, "children");
    await labelSelectedComponent(page, `${layout.type} answer`);

    const { exported, path } = await saveDownloadedDefinition(
      page,
      `${layout.type.toLowerCase()}-authored.json`,
    );
    const root = exported.components[0]!;
    expect(root.type).toBe(layout.type.toLowerCase());
    expect(root.label).toBe(layout.caption);
    expect(root.components?.map((child) => [child.id, child.type])).toEqual([
      [childId, "text"],
    ]);

    await page.getByRole("tab", { name: "Preview", exact: true }).click();
    await page
      .locator("#preview")
      .getByRole("textbox", { name: `${layout.type} answer`, exact: true })
      .fill("Nested layout answer");
    await assertPreviewSubmissionIsNodeValid(page, exported);
    await checkPreviewThemesAndAxe(page);
    expect(pageErrors).toEqual([]);
    test
      .info()
      .annotations.push({ type: "downloaded-export", description: path });
  });
}

test("Tabs blank-palette Settings → Preview → export/import → Node", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.setViewportSize({ width: 1600, height: 1200 });
  await page.goto("/builder.html?empty&settingsPreload=none");
  await page.getByRole("button", { name: "Add Tabs", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("tab", { name: "Layout", exact: true }).click();
  const tabsEditor = dialog.locator("[data-tabs-editor]");
  await expect(tabsEditor.locator("[data-tab-label]")).toHaveCount(2);
  const firstLabel = tabsEditor.locator('[data-tab-label="0"]');
  await firstLabel.fill("Overview");
  await firstLabel.press("Tab");
  const secondLabel = tabsEditor.locator('[data-tab-label="1"]');
  await secondLabel.fill("Details");
  await secondLabel.press("Tab");
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  const tabsId = await page.evaluate(
    () => window.miniBuilder.builder.getState().selection!,
  );
  const overviewId = await dragPaletteItem(page, "Text", tabsId, "first");
  await labelSelectedComponent(page, "Overview answer");
  await page
    .locator("#canvas")
    .getByRole("tab", { name: "Details", exact: true })
    .click();
  const detailsId = await dragPaletteItem(page, "Text", tabsId, "second");
  await labelSelectedComponent(page, "Details answer");

  const { exported, path } = await saveDownloadedDefinition(
    page,
    "tabs-authored.json",
  );
  const root = exported.components[0]!;
  expect(root.type).toBe("tabs");
  expect(root.properties?.tabs).toEqual([
    { value: "first", label: "Overview" },
    { value: "second", label: "Details" },
  ]);
  expect(root.components?.map((child) => [child.id, child.slot])).toEqual([
    [overviewId, undefined],
    [detailsId, "second"],
  ]);

  await page.getByRole("tab", { name: "Preview", exact: true }).click();
  const preview = page.locator("#preview");
  await preview.getByRole("tab", { name: "Overview", exact: true }).click();
  await preview
    .getByRole("textbox", { name: "Overview answer", exact: true })
    .fill("First tab value");
  await preview.getByRole("tab", { name: "Details", exact: true }).click();
  await preview
    .getByRole("textbox", { name: "Details answer", exact: true })
    .fill("Second tab value");
  await assertPreviewSubmissionIsNodeValid(page, exported);
  await checkPreviewThemesAndAxe(page);
  expect(pageErrors).toEqual([]);
  test
    .info()
    .annotations.push({ type: "downloaded-export", description: path });
});

test("Columns blank-palette Settings → Preview → export/import → Node", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.setViewportSize({ width: 1600, height: 1200 });
  await page.goto("/builder.html?empty&settingsPreload=none");
  await page.getByRole("button", { name: "Add Columns", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("tab", { name: "Layout", exact: true }).click();
  const columnsEditor = dialog.locator("[data-columns-editor]");
  await expect(columnsEditor.locator("[data-column-width]")).toHaveCount(2);
  await columnsEditor
    .getByRole("button", { name: "Add column", exact: true })
    .click();
  await expect(columnsEditor.locator("[data-column-width]")).toHaveCount(3);
  for (const index of [0, 1, 2]) {
    const width = columnsEditor.locator(`[data-column-width="${index}"]`);
    await width.fill("4");
    await width.press("Enter");
  }
  await expect(columnsEditor.getByRole("alert")).toBeEmpty();
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  const columnsId = await page.evaluate(
    () => window.miniBuilder.builder.getState().selection!,
  );
  const childIds: string[] = [];
  for (const [index, slot] of ["column_0", "column_1", "column_2"].entries()) {
    const id = await dragPaletteItem(page, "Text", columnsId, slot);
    childIds.push(id);
    await labelSelectedComponent(page, `Column ${index + 1} answer`);
  }

  const { exported, path } = await saveDownloadedDefinition(
    page,
    "columns-authored.json",
  );
  const root = exported.components[0]!;
  expect(root.type).toBe("columns");
  expect(root.columns?.map((column) => column.width)).toEqual([4, 4, 4]);
  expect(
    root.columns?.map((column) => column.components.map((child) => child.id)),
  ).toEqual([[childIds[0]], [childIds[1]], [childIds[2]]]);

  await page.getByRole("tab", { name: "Preview", exact: true }).click();
  const preview = page.locator("#preview");
  for (const [index, label] of [
    "Column 1 answer",
    "Column 2 answer",
    "Column 3 answer",
  ].entries()) {
    await preview
      .getByRole("textbox", { name: label, exact: true })
      .fill(`Value ${index + 1}`);
  }
  await assertPreviewSubmissionIsNodeValid(page, exported);
  await checkPreviewThemesAndAxe(page);
  expect(pageErrors).toEqual([]);
  test
    .info()
    .annotations.push({ type: "downloaded-export", description: path });
});

test("Content blank-palette Settings → Preview → export/import", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto("/builder.html?empty&settingsPreload=none");
  await page.getByRole("button", { name: "Add Content", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog
    .locator('[data-property="properties.html"]')
    .fill("<p><strong>Instructions</strong> for this form.</p>");
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  const { exported, path } = await saveDownloadedDefinition(
    page,
    "content-authored.json",
  );
  const root = exported.components[0]!;
  expect(root.type).toBe("content");
  expect(root.properties?.html).toBe(
    "<p><strong>Instructions</strong> for this form.</p>",
  );
  await page.getByRole("tab", { name: "Preview", exact: true }).click();
  await expect(
    page
      .locator("#preview")
      .getByText("Instructions for this form.", { exact: true }),
  ).toBeVisible();
  await checkPreviewThemesAndAxe(page);
  expect(pageErrors).toEqual([]);
  test
    .info()
    .annotations.push({ type: "downloaded-export", description: path });
});

test("Button blank-palette Settings → Preview → export/import", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto("/builder.html?empty&settingsPreload=none");
  await page.getByRole("button", { name: "Add Button", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.locator('[data-property="properties.text"]').fill("Clear draft");
  await dialog
    .locator('[data-property="properties.action"]')
    .selectOption("reset");
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  const { exported, path } = await saveDownloadedDefinition(
    page,
    "button-authored.json",
  );
  const root = exported.components[0]!;
  expect(root.type).toBe("button");
  expect(root.properties?.text).toBe("Clear draft");
  expect(root.properties?.action).toBe("reset");
  await page.getByRole("tab", { name: "Preview", exact: true }).click();
  await expect(
    page
      .locator("#preview")
      .getByRole("button", { name: "Clear draft", exact: true }),
  ).toBeVisible();
  await checkPreviewThemesAndAxe(page);
  expect(pageErrors).toEqual([]);
  test
    .info()
    .annotations.push({ type: "downloaded-export", description: path });
});
