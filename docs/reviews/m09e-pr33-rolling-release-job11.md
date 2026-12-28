# PR #33 rolling preview release receipt

Date: 2026-12-28

## Verified artifact

- Source commit: `5df7870e8f2263386d83515e342656079c21e362`.
- First-attempt post-merge Verify: run `52327394615` succeeded.
- CI ZIP SHA-256: `7d4044d843a1ca41e0400c0cf7ad6bdf913b4b41d2c4648817cab06c26031efc`.
- Exact ZIP: 113 files, 1,333,745 bytes; native rebuild matched the CI digest.
- Manifest/allowlist and ZIP integrity checks passed. The allowlist contains only the builder
  entry, `build.json`, and its assets. The earlier local synthetic-auth smoke passed in Chromium,
  Firefox and WebKit, with zero external requests; it is not a remote authenticated smoke.

## Deployment

- Before deployment, unstarted job 8 was cancelled as an orphan cleanup at `2026-12-28T17:30:25Z`.
  The contemporaneous handoff records job 9 (origin unknown) as a Codex cancellation with explicit
  owner approval at `2026-12-28T18:07:40Z`, and job 10 as a direct coordinator AWS-session
  cancellation with explicit owner approval at `2026-12-28T18:23:14Z`, after an invalid upload
  endpoint response, to allow direct upload. Caller roles come from the handoffs; CloudTrail
  confirms successful stop calls. No raw account identifiers, event IDs, credentials, or signed
  URLs are recorded.
- A 3:49 PM ET read-only ListJobs/GetBranch/CloudTrail review confirmed all 11 jobs were terminal,
  with no pending or active deployment. Job 11 was `SUCCEED` and the active release.
- One new deployment, job 11, received the exact CI-matched ZIP. Upload
  returned HTTP 200; `StartDeployment` was called once.
- Job 11 completed `SUCCEED` / DEPLOY+VERIFY from `2026-12-28T18:24:13.753Z` through
  `2026-12-28T18:24:26.757Z`.
- Version: `0.9.0-m09c-dev-20261228+5df7870`.
- Five anonymous GET checks returned 401: `/`, `builder.html?empty`,
  `builder.html?approved`, `build.json`, and `assets/builder-CLUTHJ38.js`.
- App/branch Basic Auth stayed enabled, auto-build stayed disabled, and the custom-header hash
  stayed `be0bacbbec91478fee2696c1f60a545c99539b19c647eca67b60289010714da8`.
- The pinned M09c review preview remained on job 1; its Basic Auth and auto-build state stayed
  unchanged and its anonymous builder route returned 401.
- No signed upload URL, credentials, authenticated remote smoke, or rollback claim is included.

## Remaining review gates

This release does not mark M09e-1 ready. Test-only PR #34 at
`d78fe85d33441d58d11368a3660694f1f037c279` merged into `next` as
`c83c0ae084c39404559a999f7273fb8fcc3783de`. Its post-merge Verify
([run 52358948101](https://github.com/nawinisha231272-wm/formkit/actions/runs/52358948101)) passed
on attempt 1 and printed bundle SHA-256
`d1c5fd10e48105575381902c838620e78d7a37c2979bf8ae284bb05ac568e9b5` (113 files). Test-only PR #36
at `fc5ba97a25eddb783a60daa943891fcee3c03a80` added and renamed Select/Radio choices through
Settings, Preview, export/import and public Node validation. Its push/PR Verify runs
`52369654412` and `52369760018`, and post-merge Verify
([run 52387439671](https://github.com/nawinisha231272-wm/formkit/actions/runs/52387439671)), passed on
attempt 1. The post-merge run printed bundle SHA-256
`268dc5f754b24997437255c27c7f8e692206c4555fb0e2cddcb56f426342e4c3` (113 files). Owner visual
approval of the private screenshot gallery remains pending. The separate M09c human-review gate
and M11 Delete deferral are unchanged.
