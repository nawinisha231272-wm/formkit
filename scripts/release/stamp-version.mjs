import { appendFile, readFile, writeFile } from "node:fs/promises";
import { stampBuildMetadata } from "./version.mjs";

const [buildPath, milestone, sha] = process.argv.slice(2);
if (!buildPath || !milestone || !sha)
  throw new Error("Usage: stamp-version.mjs <build.json> <MNN> <full-sha>");
const build = JSON.parse(await readFile(buildPath, "utf8"));
const stamped = stampBuildMetadata(build, {
  milestone,
  date: new Date().toISOString().slice(0, 10).replaceAll("-", ""),
  sha,
});
await writeFile(buildPath, `${JSON.stringify(stamped, null, 2)}\n`);
if (process.env.GITHUB_OUTPUT)
  await appendFile(process.env.GITHUB_OUTPUT, `version=${stamped.version}\n`);
console.log(stamped.version);
