import { defineConfig, devices, webkit } from "@playwright/test";
import { platform, arch } from "node:os";
import { fileURLToPath } from "node:url";
import { e2ePorts, e2eUrl } from "./scripts/e2e-ports.mjs";
import type { E2eServerName } from "./scripts/e2e-ports.mjs";
export default defineConfig({
  // Bound concurrent real framework hosts without changing deadlines or assertions.
  workers: 1,
  reporter: "list",
  snapshotPathTemplate: `{testDir}/__screenshots__/${platform()}-${arch()}/{testFilePath}/{projectName}/{arg}{ext}`,
  testDir: "./tests/e2e",
  use: { baseURL: e2eUrl("playground") },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    {
      name: "webkit",
      use: {
        ...devices["Desktop Safari"],
        ...(platform() === "darwin"
          ? {
              launchOptions: {
                // Process-local AppKit preference; never changes global defaults.
                executablePath: fileURLToPath(
                  new URL("./scripts/webkit-macos.sh", import.meta.url),
                ),
                env: {
                  ...process.env,
                  OURFORM_PINNED_WEBKIT_EXECUTABLE: webkit.executablePath(),
                },
              },
            }
          : {}),
      },
    },
  ],
  webServer: [
    {
      command: `pnpm --filter @ourform/playground exec vite preview --host 127.0.0.1 --port ${e2ePorts.preview} --strictPort`,
      url: e2eUrl("preview"),
      reuseExistingServer:
        !process.env.CI && !process.env.OURFORM_ISOLATE_E2E_SERVERS,
    },
    {
      command: `pnpm --filter @ourform/playground exec vite --host 127.0.0.1 --port ${e2ePorts.playground} --strictPort`,
      url: e2eUrl("playground"),
      reuseExistingServer:
        !process.env.CI && !process.env.OURFORM_ISOLATE_E2E_SERVERS,
    },
    ...(
      [
        ["vanilla-example", "vanilla", "vite"],
        ["react-example", "react", "vite"],
        ["angular-example", "angular", "vite"],
        ["angular21-example", "angular21", "vite"],
        ["script-tag-example", "scriptTag", "preview"],
        ["angular-cli-example", "angularCli", "ng"],
      ] as const satisfies readonly (readonly [
        string,
        E2eServerName,
        "vite" | "preview" | "ng",
      ])[]
    ).map(([name, key, kind]) => ({
      command:
        kind === "vite"
          ? `pnpm --filter @ourform/${name} exec vite --host 127.0.0.1 --port ${e2ePorts[key]} --strictPort`
          : kind === "preview"
            ? `pnpm --filter @ourform/${name} build && pnpm --filter @ourform/${name} exec vite preview --host 127.0.0.1 --port ${e2ePorts[key]} --strictPort`
            : `pnpm --filter @ourform/${name} exec ng serve --host 127.0.0.1 --port ${e2ePorts[key]}`,
      url: e2eUrl(key),
      reuseExistingServer:
        !process.env.CI && !process.env.OURFORM_ISOLATE_E2E_SERVERS,
    })),
  ],
});
