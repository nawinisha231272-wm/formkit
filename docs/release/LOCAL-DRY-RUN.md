# Local release dry run

Status: historical local prototype evidence only. No AWS credentials were used, no AWS request
was made, no GitHub artifact/release was created, and no site was deployed. The earlier plaintext
Actions-cache handoff and credentialed workflow described by the original prototype were rejected
and removed; the active design is manual-only as recorded in `ARCHITECTURE.md` and `RUNBOOK.md`.

## Provenance

- Release-tool branch: `infra-release`, based on `dcb7550c7990f57a789b4adc9a3563bd9059c221`
  (`origin/main` at the start of this local task).
- Static source SHA: `75434683c982f7330bbd4fc843573b1873a64e90`.
- That source has a historical first-attempt-green Verify run:
  [run 51483455831](https://github.com/nawinisha231272-wm/formkit/actions/runs/51483455831).
- The local input was extracted from the already retained/deployed preview ZIP for that SHA, not
  fetched as a newly produced artifact from the historical Actions run. This dry-run ZIP is a
  local repackaging of those exact static files; it is not represented as a CI-produced release.
- Local package time: `2026-12-24T20:49:10.691Z`.

## Bundle checks

`node scripts/release/package-static.mjs` selected the builder HTML dependency closure and wrote
`build.json`, `manifest.json`, and `build.zip`. It included 113 site files including `build.json`
and excluded the unrelated source files from the 130-file input tree. No source maps were present
in the packaged site.

| Check                                                                                                         | Result                                                             |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `node scripts/release/verify-bundle.mjs /tmp/ourform-stage1a-bundle 75434683c982f7330bbd4fc843573b1873a64e90` | PASS                                                               |
| ZIP size                                                                                                      | 1,320,813 bytes                                                    |
| ZIP SHA-256                                                                                                   | `0220003a77c16fbc5e772a928f67a2b3c676d0414dbb7f190b52a7c85957c070` |
| Release version                                                                                               | `0.9.0-m09c-dev-20261224+7543468`                                  |
| Manifest                                                                                                      | Per-file SHA-256 plus ZIP SHA-256; all archive entries matched     |

The generated files are local evidence under `/tmp/ourform-stage1a-bundle`; they are not tracked in
Git. This local repackage used the old current-time metadata path and is not the deterministic
manual-baseline reproduction. The current packager accepts `--built-at`; the Verify workflow uses
the source commit timestamp and includes the Verify run URL. The current unit test proves two
packages from identical inputs, SHA, run URL, and timestamp have identical ZIP hashes. Rebuild an
exact green `next` SHA with the current command in `RUNBOOK.md` and compare against that SHA's
Verify summary before an owner upload.

## Deployment dry-run and local HTTP smoke

`OURFORM_DRY_RUN=1 node scripts/release/deploy.mjs ...` printed an Amplify `StartDeployment`
`BUCKET_PREFIX` plan and returned `started:false`; its injected test proves the AWS runner is not
called in dry-run mode. Selection of first-attempt successful `next` runs, release-note formatting,
version stamping, rollback target validation, static packaging, and no-current-deployment handling
are covered by `node --test scripts/release/release.test.mjs` (9 passed).

The packaged files were served by the smoke script's temporary local HTTP server with the proposed
headers. Evidence:

- Four unauthenticated requests (empty route, approved route, `build.json`, sample asset) returned
  HTTP 401.
- Authenticated `build.json` matched the expected SHA and version.
- Chromium, Firefox and WebKit each rendered `builder.html?empty` and `builder.html?approved`, then
  opened JSON export. All six exports parsed; the empty form had 0 components and the approved demo
  had 2.
- No external requests or page errors were observed.
- CSP, `X-Robots-Tag: noindex, nofollow`, `X-Frame-Options: DENY`, `nosniff`, `no-referrer`,
  `private, no-store`, and HSTS headers were checked in the simulated local server. HSTS presence
  was checked as a response header; HTTPS enforcement itself is not testable on this local HTTP
  server.

This verifies the local static package and smoke logic, not Amplify's handling of private S3
prefixes or the deployed headers. Those remain unverified until an owner-approved protected test.

## Full verification

The first pinned Linux container attempt ran under linux/amd64 emulation on the arm64 host. Lint,
build and typecheck passed; Vitest reported 343 passed and 2 failed because the unchanged component
and theme scaffold tests exceeded their existing 120-second deadlines (121,513 ms and 122,504 ms).
Their inner `verify` phases measured 108,360 ms and 109,291 ms; the plugin scaffold passed at
114,568 ms. No deadline, assertion or test was changed. The failed log is retained at
`/tmp/ourform-stage1a-logs/verify.log`.

The final checkpoint was then verified in a separate native darwin-arm64 worktree at commit
`95247d0091fb60b11d38a416132fb6bff91cd8f9`, using Node 22.22.3, pnpm 10.10.0, and Playwright
1.56.1. `pnpm verify` exited 0:

- lint, build, typecheck passed;
- Vitest: 54 files, 345 tests passed;
- browser suite: 1,605 tests passed in Chromium, Firefox and WebKit;
- size gates passed: builder UI initial 31,769/31,800 bytes, builder-core 7,120/7,300 bytes,
  full initial closure 67,674/67,700 bytes;
- deterministic count suite: 9/9 passed. The 500-field report measured 12.68 ms to index
  500 nodes; bulk Delete, Move and Required each recorded 500 child commands and one publication
  and history entry (timings 57.24 ms, 297.94 ms and 147.91 ms).

The successful full log is retained at `/tmp/ourform-stage1a-logs/verify-native.log`. The
release-specific suite separately passed 9/9 with pinned Node 22.22.3; ESLint passed; the local
three-browser static smoke passed. No push or remote CI run was performed.

## Verification after removing plaintext handoff

The final safe workflow tree was full-verified locally after `pnpm install --frozen-lockfile` repaired a missing Darwin Rollup optional package in the worktree. The first attempt then stopped at the occupied 4174 preview port. Process evidence identified PID 39262 (`vite preview`, parent 39231) from the original project checkout, plus a script-tag preview on 4185 from that checkout. Both were left running.

For the passing run, a local-only uncommitted overlay applied the already reviewed M09c server-port isolation change (`4174→4274`, script-tag `4185→4285`). It changed only Playwright server/URL configuration; assertions, deadlines, product source and the final release workflow diff were unchanged. The overlay was restored after verification. Full pinned verification completed: 54 unit files / 345 tests, 1,605 browser checks across Chromium, Firefox and WebKit, all size gates, and 9/9 deterministic work-count checks. Log: `/tmp/ourform-infra-release-final-verify-port-remap.log`. This does not claim remote CI, deployment, smoke or rollback evidence.
