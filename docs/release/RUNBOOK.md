# Dev preview runbook

Status: manual-only. The repository is public. Workflows do not store or publish release site
files, ZIPs or manifests and do not deploy. Do not enable the commented schedule or add deployment
credentials without a separate owner-reviewed security change.

## Two delivery lanes

### Rolling development preview

- Merge only reviewed, independently passing slices into protected `next`; do not use `next` to
  bypass a milestone PR or owner gate.
- Only an exact `next` SHA with a successful first-attempt Verify and successful bundle packaging
  evidence is eligible. The exact `verify` job must report successful
  `Measure the reproducible manual preview bundle` and `Print bundle identity only` steps, and its
  log must include a valid ZIP SHA-256. A failed first run, a run without those steps, a missing
  digest, or a rerun is skipped.
- `dev-release.yml` on `main` is a read-only candidate selector. It prints the newest eligible
  SHA, Verify URL and digest obtained from that exact Verify job's text log. It does not package,
  fetch, or deploy site files and does not use AWS.
- The owner reproduces the bundle locally from a clean checkout of that exact SHA. Use the exact
  Verify run URL and the source commit's ISO timestamp. Compare the local ZIP digest to the value
  printed in the Verify run summary. If hashes differ, stop; do not upload.
- The owner uploads the matching bytes through the separately protected manual Amplify flow,
  then runs authenticated and unauthenticated smoke checks and the N → N−1 → N rollback drill.
  Keep the previous last-known-good SHA/version available.
- The 5 pm ET schedule is disabled until the owner approves the deployed smoke and rollback
  evidence. GitHub cron is UTC; adjust for EST/EDT only with explicit review.

### Pinned milestone review

- A milestone review always names a full SHA and a dedicated review URL. It does not follow the
  rolling preview. Never replace its artifact or URL as part of the daily `next` lane.
- A milestone remains open until its own acceptance, screenshots, human review and merge gate
  are satisfied; a green rolling build is not approval.

## Daily manual flow

1. Review merged, scoped PRs and required checks on `next`; reject changes that bypass a milestone
   gate or introduce hidden production/data paths.
2. Dispatch the candidate selector from `main`. Confirm it selected a first-attempt green Verify
   run for the exact `next` SHA, or record the skip reason.
3. In the owner session, check out the exact SHA. Use Node 22.22.3 and pnpm 10.10.0; install with
   the lockfile and run `pnpm verify`. Do not change source or rebuild from another commit.
4. Package the already built playground output using the matching Verify run URL and commit time:

   ```sh
   node scripts/release/package-static.mjs \
     --source apps/playground/dist \
     --out /tmp/ourform-preview-bundle \
     --sha <full-sha> \
     --run-url <verify-run-url> \
     --built-at "$(git show -s --format=%cI <full-sha>)" \
     --milestone M09c
   ```

   Compare `manifest.json`'s `buildZip.sha256` with the Verify run summary. Never upload if they
   differ. The ZIP contains only `builder.html`, its local asset closure and build metadata.

5. The owner uploads that exact local ZIP through the approved protected manual Amplify flow.
   Keep the password in the owner's secret manager. Do not enter it in source, reports, logs or
   this runbook. No GitHub workflow reads preview credentials.
6. Smoke the protected deployment: unauthenticated `/builder.html?empty`,
   `/builder.html?approved`, `/build.json`, and a sample asset must return 401. Authenticated,
   confirm matching SHA, first render and JSON export in Chromium, Firefox and WebKit, zero
   external requests, and the required CSP/noindex/frame/security headers.
7. Perform N → N−1 → N using two already verified builds and run the full smoke after each
   switch. Do not enable the schedule until the owner reviews the evidence.
8. Report at 7 pm ET using the template below.

### Amplify manual ZIP upload path

The manual ZIP path uses Amplify Hosting `CreateDeployment`, then uploads the ZIP to the
`zipUploadUrl` returned by that call, then calls `StartDeployment` with the associated `jobId`.
When `CreateDeployment` is called without `fileMap`, Amplify returns one `zipUploadUrl`; with a
`fileMap`, it returns per-file `fileUploadUrls` instead. Do not mix these response shapes.

Treat every returned upload URL as a short-lived bearer credential: use the exact URL returned for
that deployment, keep it out of shell history, logs, tickets and chat, and never reconstruct or
copy only part of it. Upload the already verified ZIP to `zipUploadUrl` using HTTPS PUT. Call
`StartDeployment` only with the `jobId` from the same `CreateDeployment` response for this ZIP
upload path. The local `scripts/release/deploy.mjs` prototype uses a separate S3 bucket-prefix
`StartDeployment` path; its `--source-url` is not the `zipUploadUrl` returned by
`CreateDeployment`.

If the URL cannot be used or the upload fails, stop and record only the deployment job ID, HTTP
status and sanitized error class. Do not print or persist the URL, create another deployment job,
or retry the upload until the exact failure and current job state have been reviewed.

References: [Amplify CreateDeployment](https://docs.aws.amazon.com/amplify/hosting/APIReference/API_CreateDeployment.html),
[Amplify StartDeployment](https://docs.aws.amazon.com/amplify/hosting/APIReference/API_StartDeployment.html),
and [Amplify ZipUpload](https://docs.aws.amazon.com/amplify/latest/APIReference/API_ZipUpload.html).

## Select/skip and last-known-good

Selection uses the Verify workflow API on branch `next`, event `push`, status `completed`,
conclusion `success`, and `run_attempt == 1`. It then inspects the exact successful `verify` job
for completed packaging and identity steps and extracts a 64-character ZIP SHA-256 from its job
log. A candidate missing any evidence is skipped, and selection can continue to an older eligible
candidate. It does not accept `workflow_dispatch`, another branch, or a successful rerun. The
workflow can skip a SHA matching the manually maintained `OURFORM_DEPLOYED_SHA` repository
variable. The deployed last-known-good SHA/version is still recorded by the owner and never
inferred from an unauthenticated endpoint.

## Rollback

The current owner path is manual: select a previous already verified ZIP/build, check its full
SHA and version, confirm its manifest and ZIP hash, then upload through the same protected
Amplify flow. Never rebuild a prior commit to roll it back. Keep the daily lane paused until the
prior version's protected smoke passes. The automatic rollback scripts are local prototypes only
and have no credentialed workflow calling them.

## Future encrypted automation

Any later automated handoff must use authenticated hybrid encryption from Verify to an
owner-approved publisher, reject unsafe ZIP paths/symlinks/extra files, verify every manifest
hash, and deploy only the verified bytes. GitHub caches and public workflow artifacts are not a
release transport. Keep `id-token: write` out of workflows until the encrypted handoff, OIDC
subject, environment and least-privilege policies have passed owner review. The current OIDC JSON
files are proposals, not applied permissions.

## Retention and cost

The proposal is to retain the newest 14 successful release prefixes and the currently deployed
last-known-good prefix, but no count-based cleanup role/workflow exists. Age-based S3 lifecycle
rules alone cannot guarantee a count of 14. The writer and deployer policy proposals grant no
delete access. Keep owner-reviewed budget monitoring in place before any future automation.

## 7 pm ET report template

```text
Dev preview: <URL / version / full SHA>
Verify: <run URL, first-attempt conclusion, bundle SHA-256 from summary>
Candidate selector: <run URL; selected or skipped reason>
Manual deploy: <owner-session job/URL and exact bundle hash>
Smoke: <URL, browser results, headers, export, external requests>
Rollback: <not needed | exact N -> N-1 -> N targets and smoke results>
Failed/skipped gates: <none or exact check and evidence>
Open items: <owner decision or permissions needed>
Next goal: <one sentence>
```
