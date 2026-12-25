import { defineConfig, devices } from "@playwright/test";
import { e2ePorts, e2eUrl } from "./scripts/e2e-ports.mjs";
export default defineConfig({
  reporter: [
    ["list"],
    ["json", { outputFile: "benchmark-results/results.json" }],
  ],
  testDir: "./tests/benchmarks",
  workers: 1,
  timeout: 180000,
  use: { ...devices["Desktop Chrome"], baseURL: e2eUrl("benchmark") },
  webServer: {
    command: `pnpm --filter @ourform/benchmarks exec vite --host 127.0.0.1 --port ${e2ePorts.benchmark} --strictPort`,
    url: e2eUrl("benchmark"),
    reuseExistingServer:
      !process.env.CI && !process.env.OURFORM_ISOLATE_E2E_SERVERS,
  },
});
