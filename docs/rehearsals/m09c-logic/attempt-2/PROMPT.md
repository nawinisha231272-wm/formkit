# Independent M09c guide-only author trial — attempt 2

You are an independent author with no implementation context. Work only from the fresh clone at `/tmp/ourform-m09c-author-attempt2`, checked out at `7eb5f98582eb3be6174c4e17830d05cd0d3aa1fd`, and the already running builder at `http://127.0.0.1:4173/builder.html?approved`.

## Allowed

- `apps/docs/builder-author-guide.md` from the clone.
- Public package README files and CLI `--help` output.
- The running builder, operated through actual pointer and keyboard input; screenshots and accessibility snapshots are allowed.
- Your own notes and the files you create under `docs/rehearsals/m09c-logic/attempt-2/` in the primary checkout.

Do not inspect package source, built bundles or generated JavaScript; specs, ADRs, milestones, tests, progress records, prior trial reports, or evidence folders; and do not inspect page source, DOM, browser devtools or network payloads. Do not ask another person or agent for help. Do not change product code. Record any accidental prohibited access exactly; never hide it.

## Task

Starting from the existing onboarding fixture in the running builder, use only the builder guide and the builder UI to author the **Business customers** rule. Use mouse interaction for the initial rule structure/actions and keyboard interaction for at least one complete rule-editing path (including choosing a condition or action and committing it). Use normal UI controls and the guide; do not edit form JSON directly.

The rule must:

- Trigger when **Customer type** changes.
- Apply when **Customer type equals Business**.
- Show **Company details**.
- Make **Tax ID** required.
- Set **Order reference** to the literal text `company`.
- Keep the documented revert behavior when the condition becomes false.

Then verify in Preview that selecting Business shows Company details, makes Tax ID required, and sets Order reference to `company`; selecting Individual reverts the rule's state. Open the dependency map and verify its rule/read/action relationships. Export the form definition and save the exported JSON in your attempt-2 evidence directory.

## Evidence and report

Timebox: 90 minutes. Record UTC start/end and elapsed time, exact commands, every major UI action with mouse/keyboard method, pass/fail for each task requirement, confusing or missing guide steps with short exact guide quotations, and any prohibited file access (must be none). Capture screenshots of the rule editor, Preview result, dependency map, and export confirmation. Save logs and the exported definition alongside the report. Do not inspect or edit source to diagnose product behavior.

Write your report verbatim to `docs/rehearsals/m09c-logic/attempt-2/TRIAL-REPORT.md`. Include provenance exactly: `isolated session, no conversation context, clean clone at 7eb5f98582eb3be6174c4e17830d05cd0d3aa1fd`. At completion, compute and report the SHA-256 of `TRIAL-REPORT.md`. End with a clear PASS / PARTIAL / BLOCKED verdict and list the next step you would take as an author.
