import { spawnSync } from "node:child_process";

const sleep = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

export async function waitForJob({
  appId,
  branch,
  jobId,
  timeoutMs = 15 * 60_000,
  run = spawnSync,
  delay = sleep,
}) {
  if (!jobId) throw new Error("Amplify job id is required");
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const result = run(
      "aws",
      [
        "amplify",
        "get-job",
        "--app-id",
        appId,
        "--branch-name",
        branch,
        "--job-id",
        jobId,
        "--output",
        "json",
      ],
      { encoding: "utf8" },
    );
    if (result.status !== 0)
      throw new Error(result.stderr || "Amplify GetJob failed");
    const response = JSON.parse(result.stdout);
    const status = response.job?.summary?.status ?? response.jobSummary?.status;
    if (status === "SUCCEED") return { status, jobId };
    if (["FAILED", "CANCELLED", "CANCELLING"].includes(status))
      throw new Error(`Amplify deployment job ${jobId} ended ${status}`);
    await delay(5_000);
  }
  throw new Error(`Amplify deployment job ${jobId} exceeded ${timeoutMs} ms`);
}

if (process.argv[1]?.endsWith("wait-job.mjs")) {
  const [appId, branch, jobId] = process.argv.slice(2);
  const result = await waitForJob({ appId, branch, jobId });
  console.log(JSON.stringify(result));
}
