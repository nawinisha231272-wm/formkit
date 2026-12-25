import { defineConfig, devices } from "@playwright/test";
import { e2ePorts, e2eUrl } from "./scripts/e2e-ports.mjs";
export default defineConfig({
  testDir: "./tests/work-counts",
  workers: 1,
  use: { ...devices["Desktop Chrome"], baseURL: e2eUrl("counts") },
  webServer: {
    command: `pnpm --filter @ourform/benchmarks exec vite --host 127.0.0.1 --port ${e2ePorts.counts} --strictPort`,
    url: e2eUrl("counts"),
    reuseExistingServer:
      !process.env.CI && !process.env.OURFORM_ISOLATE_E2E_SERVERS,
  },
});
