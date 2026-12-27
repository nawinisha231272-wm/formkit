import { expect, test } from "vitest";
import {
  exceedsLimit,
  fullInitialLimit,
} from "../scripts/builder-size-policy.mjs";

test("S5b full initial closure passes at equality and rejects one byte over", () => {
  expect(fullInitialLimit).toBe(78_200);
  expect(exceedsLimit(fullInitialLimit, fullInitialLimit)).toBe(false);
  expect(exceedsLimit(fullInitialLimit + 1, fullInitialLimit)).toBe(true);
});
