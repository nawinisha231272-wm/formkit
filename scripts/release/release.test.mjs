import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import {
  assertReleaseAllowlist,
  disallowedReleasePaths,
} from "./allowlist.mjs";
import { packageStatic } from "./package-static.mjs";
import { verifyBundle } from "./verify-bundle.mjs";
import { releaseVersion, stampBuildMetadata } from "./version.mjs";
import { selectRelease } from "./select-release.mjs";
import { releaseNotes } from "./release-notes.mjs";
import { rollbackTo } from "./rollback.mjs";
import { readCurrentBuild } from "./read-current.mjs";
import { startDeployment } from "./deploy.mjs";

const sha1 = "a".repeat(40);
const sha2 = "b".repeat(40);
const now = new Date("2026-12-24T17:00:00.000Z");

test("infra allowlist admits only workflow, release scripts and release docs", () => {
  assert.deepEqual(
    disallowedReleasePaths([
      ".github/workflows/ci.yml",
      ".github/workflows/dev-release.yml",
      "scripts/release/package-static.mjs",
      "docs/release/RUNBOOK.md",
    ]),
    [],
  );
  assert.deepEqual(
    disallowedReleasePaths(["packages/core/src/index.ts", "README.md"]),
    ["packages/core/src/index.ts", "README.md"],
  );
  assert.throws(
    () => assertReleaseAllowlist(["packages/core/src/index.ts"]),
    /disallowed paths/,
  );
});

test("public workflows never cache or upload release payloads and stay token-minimal", async () => {
  const ci = await readFile(
    new URL("../../.github/workflows/ci.yml", import.meta.url),
    "utf8",
  );
  const dev = await readFile(
    new URL("../../.github/workflows/dev-release.yml", import.meta.url),
    "utf8",
  );
  assert.match(ci, /run: pnpm verify/);
  assert.match(ci, /persist-credentials: false/);
  assert.match(ci, /path: test-results\//);
  assert.match(ci, /package-static\.mjs/);
  assert.match(ci, /Bundle SHA-256/);
  assert.doesNotMatch(ci, /actions\/cache\/(?:save|restore)/);
  assert.doesNotMatch(ci, /\.release-handoff/);
  assert.doesNotMatch(ci, /id-token:\s*write/);
  assert.doesNotMatch(ci, /aws-actions\/configure-aws-credentials/);
  assert.doesNotMatch(
    ci,
    /actions\/upload-artifact[\s\S]*?path:\s*(?:\.release|apps\/playground\/dist|.*build\.zip)/,
  );
  assert.match(ci, /path: test-results\//);
  assert.match(dev, /ref: main/);
  assert.match(dev, /workflow_dispatch/);
  assert.match(dev, /pull-requests: read/);
  assert.doesNotMatch(dev, /environment:\s*dev-preview/);
  assert.doesNotMatch(dev, /id-token:\s*write/);
  assert.doesNotMatch(dev, /aws-actions\/configure-aws-credentials/);
  assert.doesNotMatch(dev, /StartDeployment|sourceUrl|s3api/);
  assert.doesNotMatch(dev, /^\s*schedule:/m);
});

test("release version is valid SemVer while preserving milestone, date and SHA", () => {
  assert.equal(
    releaseVersion({ milestone: "M09c", date: "20261224", sha: sha1 }),
    "0.9.0-m09c-dev-20261224+aaaaaaa",
  );
  assert.throws(
    () => releaseVersion({ milestone: "M9c", date: "20261224", sha: sha1 }),
    /Invalid milestone/,
  );
  assert.throws(
    () =>
      stampBuildMetadata(
        { sha: sha1 },
        { milestone: "M09c", date: "20261224", sha: sha2 },
      ),
    /does not match/,
  );
});

test("selects newest successful next Verify on attempt one and never selects a rerun", async () => {
  const runs = [
    {
      id: 3,
      head_branch: "next",
      event: "push",
      status: "completed",
      conclusion: "success",
      run_attempt: 2,
      head_sha: sha2,
      created_at: "2026-12-24T16:00:00Z",
      html_url: "https://github.test/run/3",
    },
    {
      id: 2,
      head_branch: "next",
      event: "push",
      status: "completed",
      conclusion: "success",
      run_attempt: 1,
      head_sha: sha1,
      created_at: "2026-12-24T15:00:00Z",
      html_url: "https://github.test/run/2",
    },
    {
      id: 4,
      head_branch: "feature",
      event: "push",
      status: "completed",
      conclusion: "success",
      run_attempt: 1,
      head_sha: sha2,
      created_at: "2026-12-24T17:00:00Z",
      html_url: "https://github.test/run/4",
    },
  ];
  const fetchImpl = async () =>
    new Response(JSON.stringify({ workflow_runs: runs }), { status: 200 });
  const picked = await selectRelease({
    owner: "ourform",
    repo: "formkit",
    token: "mock",
    fetchImpl,
  });
  assert.equal(picked.status, "selected");
  assert.equal(picked.sha, sha1);
  assert.equal(picked.runAttempt, 1);
  const skipped = await selectRelease({
    owner: "ourform",
    repo: "formkit",
    token: "mock",
    deployedSha: sha1,
    fetchImpl,
  });
  assert.equal(skipped.status, "skip");
  assert.match(skipped.reason, /already deployed/);
});

test("release notes resolve merged PR titles and retain unlinked commit subjects", async () => {
  const fetchImpl = async (url) => {
    if (String(url).includes("/compare/"))
      return new Response(
        JSON.stringify({
          commits: [
            { commit: { message: "feat: sample (#12)" } },
            { commit: { message: "docs: update policy" } },
          ],
        }),
        { status: 200 },
      );
    return new Response(
      JSON.stringify({
        number: 12,
        title: "Sample release change",
        merged_at: "2026-12-24T10:00:00Z",
        base: { ref: "next" },
        html_url: "https://github.test/pull/12",
      }),
      { status: 200 },
    );
  };
  const notes = await releaseNotes({
    owner: "ourform",
    repo: "formkit",
    baseSha: sha1,
    headSha: sha2,
    token: "mock",
    fetchImpl,
  });
  assert.match(notes, /#12 Sample release change/);
  assert.match(notes, /docs: update policy/);
});

test("a new protected preview without build.json has no current deployment", async () => {
  const missing = await readCurrentBuild({
    baseUrl: "https://preview.example.test/",
    username: "mock",
    password: "mock",
    fetchImpl: async () => new Response("", { status: 404 }),
  });
  assert.equal(missing, null);
  await assert.rejects(
    () =>
      readCurrentBuild({
        baseUrl: "https://preview.example.test/",
        username: "mock",
        password: "mock",
        fetchImpl: async () => new Response("", { status: 401 }),
      }),
    /returned 401/,
  );
});

test("deployment dry run prints a plan without invoking AWS", () => {
  let called = false;
  const result = startDeployment({
    bucket: "ourform-artifacts",
    sha: sha1,
    appId: "dabc123",
    branch: "dev",
    dryRun: true,
    run: () => {
      called = true;
      throw new Error("AWS must not be called in dry-run mode");
    },
  });
  assert.equal(called, false);
  assert.equal(result.started, false);
  assert.match(result.command, /BUCKET_PREFIX/);
  assert.match(result.command, new RegExp(sha1));
});

test("static packager emits only builder dependency closure, file hashes, and a verifiable ZIP", async () => {
  const temp = await mkdtemp(join(tmpdir(), "ourform-release-test-"));
  const source = join(temp, "dist");
  const out = join(temp, "bundle");
  const secondOut = join(temp, "bundle-second-run");
  try {
    await mkdir(join(source, "assets"), { recursive: true });
    await writeFile(
      join(source, "builder.html"),
      '<script type="module" src="/assets/builder.js"></script>',
    );
    await writeFile(
      join(source, "assets/builder.js"),
      'import "./shared.js"; const icon="/assets/icon.svg";',
    );
    await writeFile(join(source, "assets/shared.js"), "export const ok=true;");
    await writeFile(join(source, "assets/icon.svg"), "<svg></svg>");
    await writeFile(
      join(source, "assets/other-demo.js"),
      "not reachable from builder",
    );
    const result = await packageStatic({
      source,
      out,
      sha: sha1,
      runUrl: "https://github.test/run/2",
      milestone: "M09c",
      now,
    });
    assert.equal(result.pathCount, 5);
    assert.equal(result.build.version, "0.9.0-m09c-dev-20261224+aaaaaaa");
    const verified = await verifyBundle(out, sha1);
    assert.equal(verified.sha256, result.manifest.buildZip.sha256);
    assert.ok(result.manifest.files.some((file) => file.path === "build.json"));
    assert.ok(
      !result.manifest.files.some(
        (file) => file.path === "assets/other-demo.js",
      ),
    );
    const reproduced = await packageStatic({
      source,
      out: secondOut,
      sha: sha1,
      runUrl: "https://github.test/run/2",
      milestone: "M09c",
      now,
    });
    assert.equal(
      reproduced.manifest.buildZip.sha256,
      result.manifest.buildZip.sha256,
    );
    await writeFile(join(out, "build.zip"), "modified");
    await assert.rejects(() => verifyBundle(out, sha1), /ZIP SHA-256/);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});

test("rollback refuses a mismatched version and targets the exact prior SHA", () => {
  assert.throws(
    () =>
      rollbackTo({
        previousSha: sha1,
        expectedVersion: "0.9.0-m09c-dev-20261224+aaaaaaa",
        build: { sha: sha2, version: "0.9.0-m09c-dev-20261224+aaaaaaa" },
        bucket: "ourform-artifacts",
        appId: "dabc123",
        branch: "dev",
        dryRun: true,
      }),
    /does not match/,
  );
  const result = rollbackTo({
    previousSha: sha1,
    expectedVersion: "0.9.0-m09c-dev-20261224+aaaaaaa",
    build: { sha: sha1, version: "0.9.0-m09c-dev-20261224+aaaaaaa" },
    bucket: "ourform-artifacts",
    appId: "dabc123",
    branch: "dev",
    dryRun: true,
  });
  assert.match(result.command, new RegExp(sha1));
  assert.equal(result.started, false);
});
