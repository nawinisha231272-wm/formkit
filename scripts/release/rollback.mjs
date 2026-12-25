import { startDeployment } from "./deploy.mjs";
import { spawnSync } from "node:child_process";

export function rollbackTo({
  previousSha,
  expectedVersion,
  build,
  ...deployment
}) {
  if (!/^[0-9a-f]{40}$/i.test(previousSha))
    throw new Error("Rollback requires an exact previous SHA");
  if (build.sha?.toLowerCase() !== previousSha.toLowerCase())
    throw new Error("Stored bundle SHA does not match the rollback SHA");
  if (build.version !== expectedVersion)
    throw new Error(
      "Stored bundle version does not match the requested version",
    );
  return startDeployment({ ...deployment, sha: previousSha });
}

if (process.argv[1]?.endsWith("rollback.mjs")) {
  const [bucket, previousSha, expectedVersion, appId, branch] =
    process.argv.slice(2);
  if (!bucket || !previousSha || !expectedVersion || !appId || !branch)
    throw new Error(
      "Usage: rollback.mjs <bucket> <previous-sha> <version> <app-id> <branch>",
    );
  const downloaded = spawnSync(
    "aws",
    ["s3", "cp", `s3://${bucket}/artifacts/${previousSha}/build.json`, "-"],
    { encoding: "utf8" },
  );
  if (downloaded.status !== 0)
    throw new Error(
      downloaded.stderr || "Could not read rollback build metadata",
    );
  const build = JSON.parse(downloaded.stdout);
  const result = rollbackTo({
    previousSha,
    expectedVersion,
    build,
    bucket,
    appId,
    branch,
    dryRun: process.env.OURFORM_DRY_RUN === "1",
  });
  const jobId = result.jobSummary?.jobId ?? result.jobId ?? "";
  if (process.env.GITHUB_OUTPUT)
    await (
      await import("node:fs/promises")
    ).appendFile(
      process.env.GITHUB_OUTPUT,
      `started=${result.started ? "true" : "false"}\njob_id=${jobId}\n`,
    );
  console.log(JSON.stringify(result));
}
