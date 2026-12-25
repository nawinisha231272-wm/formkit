const apiRoot = "https://api.github.com";

async function githubJson(url, token, fetchImpl) {
  const response = await fetchImpl(url, {
    headers: {
      accept: "application/vnd.github+json",
      authorization: `Bearer ${token}`,
      "x-github-api-version": "2022-11-28",
    },
  });
  if (!response.ok)
    throw new Error(`GitHub API returned ${response.status} for ${url}`);
  return response.json();
}

async function bundleDigestForRun({ owner, repo, run, token, fetchImpl }) {
  const jobs = await githubJson(
    `${apiRoot}/repos/${owner}/${repo}/actions/runs/${run.id}/jobs?per_page=100`,
    token,
    fetchImpl,
  );
  const verifyJob = (jobs.jobs ?? []).find(
    (job) =>
      job.name === "verify" &&
      job.status === "completed" &&
      job.conclusion === "success",
  );
  if (!verifyJob) return null;
  const successfulSteps = new Set(
    (verifyJob.steps ?? [])
      .filter(
        (step) => step.status === "completed" && step.conclusion === "success",
      )
      .map((step) => step.name),
  );
  if (
    !successfulSteps.has("Measure the reproducible manual preview bundle") ||
    !successfulSteps.has("Print bundle identity only")
  )
    return null;
  const response = await fetchImpl(
    `${apiRoot}/repos/${owner}/${repo}/actions/jobs/${verifyJob.id}/logs`,
    {
      headers: {
        accept: "application/vnd.github+json",
        authorization: `Bearer ${token}`,
        "x-github-api-version": "2022-11-28",
      },
    },
  );
  if (!response.ok)
    throw new Error(
      `GitHub API returned ${response.status} while reading bundle evidence for run ${run.id}`,
    );
  const log = await response.text();
  return log.match(/Bundle SHA-256:\s*([0-9a-f]{64})\b/i)?.[1] ?? null;
}

export async function selectRelease({
  owner,
  repo,
  token,
  workflow = "ci.yml",
  deployedSha = "",
  fetchImpl = fetch,
  maxPages = 10,
}) {
  if (!owner || !repo || !token)
    throw new Error("owner, repo and token are required");
  const runs = [];
  for (let page = 1; page <= maxPages; page++) {
    const query = new URLSearchParams({
      branch: "next",
      event: "push",
      per_page: "100",
      page: String(page),
    });
    const result = await githubJson(
      `${apiRoot}/repos/${owner}/${repo}/actions/workflows/${workflow}/runs?${query}`,
      token,
      fetchImpl,
    );
    const batch = Array.isArray(result.workflow_runs)
      ? result.workflow_runs
      : [];
    runs.push(...batch);
    if (batch.length < 100) break;
  }
  const valid = runs
    .filter(
      (run) =>
        run.head_branch === "next" &&
        run.event === "push" &&
        run.status === "completed" &&
        run.conclusion === "success" &&
        run.run_attempt === 1 &&
        /^[0-9a-f]{40}$/i.test(run.head_sha ?? ""),
    )
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  if (!valid.length)
    return {
      status: "skip",
      reason: "no successful first-attempt Verify run on next",
    };
  let candidate;
  let bundleSha256;
  for (const run of valid) {
    const digest = await bundleDigestForRun({
      owner,
      repo,
      run,
      token,
      fetchImpl,
    });
    if (!digest) continue;
    candidate = run;
    bundleSha256 = digest.toLowerCase();
    break;
  }
  if (!candidate)
    return {
      status: "skip",
      reason:
        "no successful first-attempt Verify run on next has successful bundle packaging and a SHA-256 digest",
    };
  if (candidate.head_sha.toLowerCase() === deployedSha.toLowerCase())
    return {
      status: "skip",
      reason: "newest eligible next SHA is already deployed",
      sha: candidate.head_sha,
      runUrl: candidate.html_url,
      bundleSha256,
    };
  return {
    status: "selected",
    sha: candidate.head_sha.toLowerCase(),
    runId: candidate.id,
    runAttempt: candidate.run_attempt,
    runUrl: candidate.html_url,
    createdAt: candidate.created_at,
    bundleSha256,
  };
}

if (process.argv[1]?.endsWith("select-release.mjs")) {
  const repository = process.env.GITHUB_REPOSITORY ?? "";
  const [owner, repo] = repository.split("/");
  const selection = await selectRelease({
    owner,
    repo,
    token: process.env.GITHUB_TOKEN ?? "",
    deployedSha: process.env.OURFORM_DEPLOYED_SHA ?? "",
  });
  const output = process.env.GITHUB_OUTPUT;
  if (output) {
    const { appendFile } = await import("node:fs/promises");
    await appendFile(
      output,
      `status=${selection.status}\nreason=${selection.reason ?? ""}\nsha=${selection.sha ?? ""}\nrun_id=${selection.runId ?? ""}\nrun_url=${selection.runUrl ?? ""}\nbundle_sha256=${selection.bundleSha256 ?? ""}\n`,
    );
  }
  console.log(JSON.stringify(selection));
}
