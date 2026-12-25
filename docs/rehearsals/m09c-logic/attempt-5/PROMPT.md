# M09c independent author exercise — attempt 5

You are an independent author with no implementation conversation context. Work in this clean clone at commit `6bdfb9d50e339c45e557aedbeeda9007a02e337b`, using the already-running builder at `http://127.0.0.1:4192/builder.html?approved`. The clean-clone smoke check passed before this trial. Use only the project documentation listed below, CLI `--help`, and the running builder. Do not ask anyone for help or access other documentation. No one will message you during the trial.

Timebox: 90 minutes. You may read only `apps/docs/README.md`, `apps/docs/builder-author-guide.md`, and the output of the built CLI's `--help`. You may interact with the running builder through real Playwright pointer and keyboard input, and capture screenshots/accessibility snapshots. Do not inspect package source, bundles or JavaScript, specs, ADRs, tests, progress, prior attempts or evidence, or page source/DOM. Do not use browser devtools, evaluate scripts in the page, or inspect hidden application state. Keep trial artifacts separate under `trial-evidence/`.

## Task

Use the Customer onboarding form already loaded at the `?approved` route. Author a rule named **Business customers** with exactly these semantics, using the builder and its documentation:

- When: **A field changes**, with **Customer type** as the trigger field.
- If: **Customer type equals Business**.
- Then, in order:
  1. **Show → Company details**
  2. **Require → Tax ID**
  3. **Set value → Order reference**, value source **Literal value**, value type **Text**, value **company**
- Otherwise: **Revert this rule's contributions**.

The requirement uses the guide's **Tax ID** and **Order reference** fields. Do not create VAT or Invoice type fields/targets. Do not change, disable, delete, or rename any other definition item.

## Independent routes

Complete two routes from fresh `?approved` state. Do the first route with pointer interaction only (ordinary text entry is allowed). Then reload the page to fresh `?approved` and repeat with keyboard-only navigation and activation; no pointer actions in that route. For each route:

1. Export and preserve the baseline definition through the builder UI before authoring.
2. Create and save the exact rule described above.
3. In Preview, explicitly choose **Business** and capture a screenshot and accessibility snapshot showing Company details, required Tax ID, and Order reference = `company`.
4. Choose **Individual** and capture a screenshot/snapshot showing Company details hidden and rule contributions reverted.
5. Open the dependency map and capture a screenshot/snapshot showing Customer type → Business customers → all three targets.
6. Export and preserve the final definition through the builder UI.
7. Mechanically compare baseline and final exports, and compare the two route finals. The only schema change must be the exact Business customers rule; all other definition content must remain unchanged. Preserve raw export bytes and the diff/check output. Never edit an exported JSON file to force a pass.

## Record

Record trial start and finish times (UTC and local if available), commands, browser/input actions, pass/fail for every requirement, exact errors, paths for all artifacts, time elapsed, and every confusing step quoted from the allowed docs. Explicitly report whether you accessed any forbidden material. Include a clear verdict: PASS only if every listed criterion is evidenced, otherwise PARTIAL or BLOCKED with exact missing/failing evidence. This is the final authorized agent attempt; do not run another attempt.

Save the exact prompt text as `PROMPT.md`, the report verbatim as `TRIAL-REPORT.md`, its SHA-256 in `TRIAL-REPORT.sha256`, and provenance exactly as:
`isolated session, no conversation context, clean clone at 6bdfb9d50e339c45e557aedbeeda9007a02e337b`

Begin now. Do not send a progress update during the trial; report only when the report and artifacts are complete or the stop rule triggers.
