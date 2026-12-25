# Dev release lane: security and provenance

Status: manual-only. The repository is public. Actions caches and workflow artifacts are not a
private release channel, so the earlier plaintext same-run cache handoff and publisher workflow
were rejected. The active workflows do not cache or upload site files, ZIPs, or manifests and do
not receive AWS credentials or OIDC tokens. The only uploaded artifact is Playwright failure
diagnostics, not a release payload.

## Current manual baseline

1. Verify runs on the exact commit. On a successful first-attempt push to `next`, it packages the
   already built `apps/playground/dist` into a temporary runner directory and prints only the
   ZIP SHA-256 and file count in the summary. It does not upload or cache those files. The
   `build.json` timestamp is the source commit timestamp; the Verify run URL is included in the
   package metadata. ZIP entry times and permissions are normalized for reproducible packaging.
2. The owner selects a completed, successful, first-attempt Verify on `next`. From a clean local
   checkout of that exact SHA, the owner runs the pinned Node/pnpm toolchain and reproduces the
   package using the same Verify run URL and `git show -s --format=%cI <SHA>` timestamp. The local
   ZIP digest must match the digest in that run's summary before deployment.
3. The owner uploads the locally reproduced bytes through an authenticated, protected Amplify
   manual flow. The deployed app is checked for 401s without credentials, exact build SHA with
   credentials, three-browser render and export, zero external requests, CSP/noindex/security
   headers, and the N → N−1 → N rollback drill. No repository workflow deploys or receives
   preview credentials.
4. `dev-release.yml` is a read-only candidate selector on `main`. It uses GitHub's read-only token
   to inspect successful first-attempt `next` Verify jobs and selects only a run whose exact
   `verify` job completed both the bundle-measurement and bundle-identity steps successfully and
   whose job log contains the 64-character ZIP SHA-256. Candidates without that evidence are
   skipped; a green status alone is insufficient. It prints the exact digest and manual checklist.
   It has no deployment step, environment, AWS credentials or schedule. The schedule stays disabled.

The package manifest records each included file's size and SHA-256 plus the ZIP SHA-256. Packaging
follows only the `builder.html` dependency closure, rejects source maps, and does not include
unrelated app pages. The archive's digest remains outside the archive, avoiding self-reference.
The selector reads only the exact successful Verify job's plain-text logs through GitHub's job-log
API; it does not fetch an artifact or use a cache. The API redirects to a temporary plain-text
download URL, which the Actions token follows during the read.

## Future encrypted handoff, not enabled

Any future automated release must replace plaintext transfer with authenticated hybrid encryption:
the verified build job encrypts the ZIP and manifest to a publisher public key; the private key
exists only in a protected publisher environment. The trusted publisher decrypts, verifies the
outer digest and every manifest entry, rejects absolute paths, `..`, symlinks and extra files, and
deploys only the exact verified bytes. It must never restore site files from a GitHub cache or
upload them as a public workflow artifact. This design remains a local/docs prototype until an
owner-reviewed implementation and least-privilege policy are approved.

The repo was created after GitHub's 2026-07-15 immutable-subject rollout. GitHub's
[OIDC reference](https://docs.github.com/en/actions/reference/security/oidc) documents the
default subject as `repo:<owner>@<owner-id>/<repo>@<repo-id>:ref:refs/heads/<branch>` for branch
pushes and `repo:<owner>@<owner-id>/<repo>@<repo-id>:environment:<name>` for environment jobs.
The draft trust documents include repository owner ID `263082628` and repository ID `1425861031`.
No role or trust policy has been installed. The branch/environment subject and exact claim format
must be rechecked from the live repository before any future grant. The policy proposals are
docs-only; no workflow currently requests `id-token: write`.

GitHub also documents repository and owner ID claims in the OIDC payload. The branch protection,
review requirements and exact immutable subject are all part of the future trust boundary. No
GitHub settings, IAM roles, secrets or deployment credentials were changed by this work.

## Static preview headers and privacy

The local and deployed smoke uses this tested-compatible policy: no unsafe script, eval, external
connection or frame source; inline styles are allowed because the portable renderer creates style
elements at runtime.

```text
default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'
```

Also send `X-Robots-Tag: noindex, nofollow`, `X-Frame-Options: DENY`,
`X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Cache-Control: private,
no-store`, and HTTPS/HSTS at the host. No analytics, database, runtime backend or third-party
requests belong in this lane.

## Schedule and retention

The desired cadence is 5 pm America/New_York. GitHub cron is UTC and does not track DST: 22:00
UTC is 5 pm EST, 21:00 UTC is 5 pm EDT. The schedule is commented out until the owner has
completed a protected manual deployment, smoke and rollback drill.

S3 lifecycle rules operate by age/version, not by “keep the latest 14” count. No exact-count
retention role or workflow is approved or provisioned. Keep the existing last-known-good artifact;
any cleanup role needs separate least-privilege review and cost approval.
