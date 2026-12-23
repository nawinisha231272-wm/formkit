import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { e2eUrl } from "../../scripts/e2e-ports.mjs";
import type { BuilderController } from "@ourform/builder";
import type { FormDefinition } from "@ourform/schema";
const fixture = JSON.parse(
  readFileSync(
    new URL("../../fixtures/forms/logic/build-signals.json", import.meta.url),
    "utf8",
  ),
) as FormDefinition;
const hosts = [
  ["DOM", e2eUrl("vanilla", "/builder.html"), "builderHost", true],
  [
    "Element light",
    e2eUrl("vanilla", "/builder.html?element"),
    "builderHost",
    true,
  ],
  [
    "Element shadow",
    e2eUrl("vanilla", "/builder.html?element&shadow"),
    "builderHost",
    true,
  ],
  ["React", e2eUrl("react", "/builder.html"), "builderHost", true],
  ["Angular", e2eUrl("angular", "/builder.html"), "builderHost", true],
  ["Angular 21", e2eUrl("angular21", "/builder.html"), "builderHost", true],
  ["script-tag", e2eUrl("scriptTag", "/"), "scriptTagBuilder", false],
  ["Angular CLI", e2eUrl("angularCli", "/"), "angularCliBuilder", false],
] as const;
for (const [host, url, controllerKey, allThemes] of hosts)
  for (const theme of allThemes
    ? ["base", "bootstrap4", "bootstrap5", "tailwind", "material"]
    : ["bootstrap5"])
    test(`${host} ${theme}: Logic/map editing, history, offline reopen, CSP and teardown`, async ({
      page,
      context,
    }) => {
      const errors: string[] = [],
        external: string[] = [],
        violations: string[] = [];
      page.on("pageerror", (error) => {
        errors.push(error.message);
        console.error(`Host page error: ${error.message}`);
      });
      page.on("console", (message) => {
        if (
          /violat|refused/i.test(message.text()) &&
          /content.security.policy/i.test(message.text())
        )
          violations.push(message.text());
      });
      // Vite Angular demos bootstrap with JIT (requires unsafe-eval). The approved strict-CSP
      // Angular target is the separate AOT CLI host, whose HTML enforces CSP itself.
      const origin = new URL(url).origin;
      await page.route("**/*", async (route) => {
        const request = route.request();
        if (
          /^https?:/.test(request.url()) &&
          !request.url().startsWith(origin)
        ) {
          external.push(request.url());
          await route.abort();
          return;
        }
        if (
          allThemes &&
          !host.startsWith("Angular") &&
          request.isNavigationRequest()
        ) {
          const response = await route.fetch();
          const html = (await response.text())
            .replace(/<style>/g, '<style nonce="logic-host">')
            .replace(
              "<head>",
              '<head><meta property="csp-nonce" nonce="logic-host">',
            );
          await route.fulfill({
            response,
            body: html,
            headers: {
              ...response.headers(),
              "content-security-policy":
                "default-src 'self'; script-src 'self'; style-src 'self' 'nonce-logic-host'; connect-src 'self' ws:; font-src 'self'; img-src 'self' data:",
            },
          });
          return;
        }
        await route.continue();
      });
      const location = new URL(url);
      for (const policy of [
        "preload",
        "settingsPreload",
        "planningPreload",
        "dataPreload",
      ])
        location.searchParams.set(policy, "none");
      if (allThemes) location.searchParams.set("styleNonce", "logic-host");
      await page.goto(location.href);
      await expect(
        page.getByRole("tab", { name: "Build", exact: true }),
      ).toBeVisible();
      const diagnostics = await page.evaluate(
        ({ key, schema, theme }) => {
          const controller = (
            window as unknown as Record<string, BuilderController>
          )[key]!;
          const result = controller.load(JSON.parse(schema));
          controller.setTheme(theme);
          return result;
        },
        { key: controllerKey, schema: JSON.stringify(fixture), theme },
      );
      expect(diagnostics.filter((issue) => issue.severity === "error")).toEqual(
        [],
      );
      await page.getByRole("tab", { name: "Logic", exact: true }).click();
      const editor = page.locator(".ofb-logic-editor");
      await expect(page.locator('[data-map-rule="business"]')).toBeVisible();
      const comparison = editor.getByLabel("Comparison value", { exact: true });
      await comparison.fill("enterprise");
      await expect(comparison).toBeFocused();
      expect(
        await page.evaluate(
          (key) =>
            (window as unknown as Record<string, BuilderController>)[
              key
            ]!.builder.getState().definition.logic![0]!.when,
          controllerKey,
        ),
      ).toEqual(["eq", { ref: "source" }, "enterprise"]);
      await page.getByRole("button", { name: "Undo", exact: true }).click();
      await expect(
        editor.getByLabel("Comparison value", { exact: true }),
      ).toHaveValue("business");
      await context.setOffline(true);
      await page.getByRole("tab", { name: "Build", exact: true }).click();
      await page.getByRole("tab", { name: "Logic", exact: true }).click();
      await expect(page.locator('[data-map-rule="business"]')).toBeVisible();
      if (host !== "Element shadow") {
        const axe = await new AxeBuilder({ page })
          .include(".of-builder")
          .analyze();
        expect(
          axe.violations.filter((issue) =>
            ["serious", "critical"].includes(issue.impact ?? ""),
          ),
        ).toEqual([]);
      } else {
        // Axe enters open shadow roots from the element host.
        const axe = await new AxeBuilder({ page })
          .include("our-form-builder")
          .analyze();
        expect(
          axe.violations.filter((issue) =>
            ["serious", "critical"].includes(issue.impact ?? ""),
          ),
        ).toEqual([]);
      }
      await page.evaluate(
        (key) =>
          (window as unknown as Record<string, BuilderController>)[
            key
          ]!.destroy(),
        controllerKey,
      );
      await expect(page.locator(".of-builder")).toHaveCount(0);
      expect(errors).toEqual([]);
      expect(external).toEqual([]);
      expect(violations).toEqual([]);
    });
