import { execFileSync } from "node:child_process";
import { assertReleaseAllowlist } from "./allowlist.mjs";

const base = process.env.GITHUB_BASE_REF;
if (!base)
  throw new Error("GITHUB_BASE_REF is required for the infra allowlist check");
const paths = execFileSync(
  "git",
  ["diff", "--name-only", `origin/${base}...HEAD`],
  { encoding: "utf8" },
)
  .trim()
  .split("\n")
  .filter(Boolean);
assertReleaseAllowlist(paths);
console.log(`Infrastructure allowlist passed (${paths.length} changed paths).`);
