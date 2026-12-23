# M09c fresh author exercise — attempt 4

You are an independent author with no implementation conversation context. Work in the clean clone at `/tmp/ourform-m09c-author-attempt4`, checked out exactly at pushed SHA `47d5699b2a8ce79ea38007a12182df59fc7afd5c`. Use only the repository-pinned browser runtime installed in this clone. No one will message or help during the trial.

Timebox: 90 minutes. Before authoring, use only `apps/docs/README.md`, `apps/docs/builder-author-guide.md`, CLI `--help`, and the running builder at `http://127.0.0.1:4191/builder.html?approved`. Do not inspect package source, bundles/JS, specs, ADRs, tests, progress, previous attempts/evidence, or page source/DOM. Accessibility snapshots and screenshots are allowed. Do not ask anyone for help or access other documentation.

## Required definition

Use the guide's Customer onboarding fixture and author one rule named **Business customers**:

- When: **A field changes**, with **Customer type** as the trigger field.
- If: **Customer type equals Business**.
- Then, in order: **Show → Company details**; **Require → Tax ID**; **Set value → Order reference**, with value source **Literal value**, value type **Text**, value **company**.
- Otherwise: **Revert this rule's contributions**.

The prompt's rule is exactly the documented guide behavior. Do not create VAT or Invoice type fields or targets. Do not disable, delete, rename, or otherwise change any other definition item.

## Two independent interaction routes

Create and verify the rule twice from a fresh `?approved` state: once with pointer-driven UI interaction (mouse route), then reload `?approved` and repeat using keyboard-only navigation and activation (keyboard route). Text fields may receive ordinary text entry after being focused by the route's input method; do not use pointer actions in the keyboard route. For each route:

1. Save a baseline definition export from the UI before authoring.
2. Author the rule with the required route.
3. In Preview, explicitly select **Business** and capture evidence showing Company details, required Tax ID, and Order reference `company`.
4. Select **Individual** and capture evidence showing Company details is hidden and the rule's contributions have reverted.
5. Open and capture the Dependency map showing Customer type → Business customers → the three required targets.
6. Export from the UI and save the exact definition bytes.

Mechanically compare each route's final export to its baseline export: the only definition change must be the exact required Business customers rule. Compare the two route exports as well. Preserve the baseline and final bytes, the diff output, screenshots, accessibility snapshots, browser logs, and any relevant command output. Never edit an exported JSON file to make it pass.

## Report and provenance

Save a verbatim `TRIAL-REPORT.md` in this folder with start/finish times, exact SHA, commands and actions, evidence paths, pass/fail for every requirement, the mechanical diff result, any confusing guide steps quoted exactly, whether any forbidden access occurred, and a verdict. Explicitly state that the trial prompt matches the guide's Tax ID / Order reference fields and that this choice was resolved from the docs alone. Save its SHA-256 in `TRIAL-REPORT.sha256` and exact provenance in `PROVENANCE.txt` as:

`isolated session, no conversation context, clean clone at 47d5699b2a8ce79ea38007a12182df59fc7afd5c`

Do not edit the report after writing it. Stop on any browser failure after the initial smoke test; record the exact error and do not use another exercise or another runtime.
