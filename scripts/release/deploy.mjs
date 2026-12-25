import { spawnSync } from "node:child_process";

export function s3SitePrefix(bucket, sha) {
  if (!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(bucket))
    throw new Error("Invalid S3 bucket name");
  if (!/^[0-9a-f]{40}$/i.test(sha)) throw new Error("A full SHA is required");
  return `s3://${bucket}/artifacts/${sha.toLowerCase()}/site/`;
}

export function startDeployment({
  bucket,
  sha,
  appId,
  branch,
  dryRun = false,
  run = spawnSync,
}) {
  if (!/^d[a-z0-9]+$/.test(appId)) throw new Error("Invalid Amplify app id");
  if (!branch) throw new Error("Amplify branch is required");
  const args = [
    "amplify",
    "start-deployment",
    "--app-id",
    appId,
    "--branch-name",
    branch,
    "--source-url",
    s3SitePrefix(bucket, sha),
    "--source-url-type",
    "BUCKET_PREFIX",
    "--output",
    "json",
  ];
  if (dryRun)
    return {
      command: `aws ${args.map((arg) => JSON.stringify(arg)).join(" ")}`,
      started: false,
    };
  const result = run("aws", args, { encoding: "utf8" });
  if (result.status !== 0)
    throw new Error(result.stderr || "Amplify StartDeployment failed");
  return { ...JSON.parse(result.stdout), started: true };
}

if (process.argv[1]?.endsWith("deploy.mjs")) {
  const [bucket, sha, appId, branch] = process.argv.slice(2);
  const result = startDeployment({
    bucket,
    sha,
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
