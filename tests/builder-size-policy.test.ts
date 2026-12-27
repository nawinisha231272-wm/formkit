import { expect, test } from "vitest";
import {
  bulkEditorLimit,
  exceedsLimit,
  fullInitialLimit,
  settingsLimit,
  settingsRetryLimit,
} from "../scripts/builder-size-policy.mjs";

test("S3 full initial, both Settings, and Bulk ceilings allow equality and reject one byte over", () => {
  for (const limit of [
    fullInitialLimit,
    settingsLimit,
    settingsRetryLimit,
    bulkEditorLimit,
  ]) {
    expect(exceedsLimit(limit, limit)).toBe(false);
    expect(exceedsLimit(limit + 1, limit)).toBe(true);
  }
  expect(fullInitialLimit).toBe(79_300);
  expect(settingsLimit).toBe(12_700);
  expect(settingsRetryLimit).toBe(12_700);
  expect(bulkEditorLimit).toBe(4_850);
});
