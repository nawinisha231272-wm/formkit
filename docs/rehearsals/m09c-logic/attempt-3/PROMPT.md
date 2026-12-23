# M09c fresh author exercise — attempt 3

You are an independent author with no implementation conversation context. This exercise must take place in the clean clone at `/tmp/ourform-m09c-author-attempt3`, checked out at `47d5699b2a8ce79ea38007a12182df59fc7afd5c`. The installed dependencies are frozen from the lockfile. The builder smoke page was confirmed rendered at `http://127.0.0.1:4190/builder.html?logic` using the repository-pinned Playwright Chromium before this exercise began; screenshot evidence is `smoke-logic.png` in the parent evidence folder.

Timebox: 90 minutes. Build the Business customers rule from the onboarding fixture using only `apps/docs/README.md`, `apps/docs/builder-author-guide.md`, CLI `--help`, and the running builder at `http://127.0.0.1:4190/builder.html?logic`. Use the actual builder by mouse and keyboard (Playwright pointer/keyboard input is allowed). Do not inspect package source, bundles/JS, docs/spec, docs/adr, tests, `docs/progress.md`, prior evidence/rehearsals, or page source/DOM; accessibility snapshots and screenshots are allowed. Do not ask anyone for help or use other documentation.

Requirements:
- Build the Business customers conditional rule from the guide alone, once using mouse and once using keyboard alone.
- In Preview, check Company details is shown, VAT is required, and Invoice type is set.
- Open and inspect the dependency map.
- Export the form definition and retain the exact exported bytes.

Save a verbatim `TRIAL-REPORT.md` here with start/end times, exact SHA, commands/actions, pass/fail for each requirement, confusing guide steps quoted exactly, any forbidden-file access, and a verdict. Save screenshots, accessibility snapshots, browser logs, and the exported definition. Include report SHA-256 and provenance exactly as `isolated session, no conversation context, clean clone at 47d5699b2a8ce79ea38007a12182df59fc7afd5c`. Do not edit the report after writing it. If the browser stops responding after the successful smoke test, report the exact error and stop; do not use another exercise.
