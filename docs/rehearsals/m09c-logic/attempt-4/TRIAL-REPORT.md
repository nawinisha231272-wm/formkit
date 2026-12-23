# M09c fresh author exercise — attempt 4

## Provenance and timing

- Clean clone created at 2026-12-23 13:24:56 EST; `git rev-parse HEAD` returned `47d5699b2a8ce79ea38007a12182df59fc7afd5c`; initial `git status --short` was empty.
- First render: 2026-12-23 13:27:12 EST, HTTP 200 at `http://127.0.0.1:4191/builder.html?approved`; OurForm's accessible builder controls were present (`smoke-approved.png`, `smoke-approved.ax.txt`).
- Trial stopped: 2026-12-23 13:29:31 EST after a pointer interaction timeout. The Vite server was stopped.
- Clean-clone provenance was the intended protocol, but the author in this session had already read the attempt-3 ruling before starting. Therefore this attempt cannot claim “no conversation context” and is not independent-author evidence.

## Setup and actions

The clean clone was checked out at the exact SHA above. `pnpm install --frozen-lockfile` initially returned `ERR_PNPM_IGNORED_BUILDS` for native dependency scripts. The repository-pinned dependencies were approved locally in the clone (`esbuild`, `@parcel/watcher`, `lmdb`, and `msgpackr-extract`), the frozen install completed, and `./node_modules/.bin/turbo run build` passed all 27 build tasks. The approved-build setup changed only the clone's `pnpm-workspace.yaml`; no product source was edited.

The builder smoke test succeeded. In the mouse route, I captured the initial `?approved` export as `mouse-baseline.json`, opened Logic, created a new rule, named it Business customers, removed Full name as the initial trigger, selected Customer type, added a condition, and selected Customer type as the condition field. I then attempted to open the Comparison value picker. No keyboard route was started, and no final definition export or Dependency map was captured.

## Results

| Requirement | Result | Evidence / reason |
| --- | --- | --- |
| Clean clone and exact pushed SHA | PASS at start | Exact SHA and clean initial status recorded above. |
| No-context independent authorship | FAIL | The author had prior task context from the same assistant session. No false no-context provenance is claimed. |
| Business customers rule | INCOMPLETE | Only the rule name, Customer type trigger and condition field were selected. The Business value and three actions were not completed. |
| Business and Individual Preview in both routes | NOT RUN | The mouse route stopped before Preview; the keyboard route did not start. |
| Dependency map and exact export in both routes | NOT RUN | No completed rule, map capture, or final export exists. |
| Forbidden-access audit | PASS for trial actions | During the attempt I used the corrected prompt, the allowed builder guide/README, CLI help, the running UI, and accessibility snapshots/screenshots. I did not inspect implementation source, tests, prior attempt files, progress, page source, or DOM. |

## Exact browser error and stop

The initial smoke succeeded. The next pointer action failed with this Playwright exception:

`locator.click: Timeout 30000ms exceeded`

The call was waiting to click `getByRole('combobox', { name: 'Comparison value' })`. Playwright repeatedly reported that the visible selected option in the still-open condition-field picker intercepted pointer events. I stopped immediately under the trial prompt's stop rule; I did not retry with keyboard input, a different browser runtime, another route, or another exercise.

## Verdict

**PARTIAL — prompt corrected, trial not completed.** No M09c acceptance conclusion can be drawn from attempt 4. The rule definition, preview states, map, exact final export, route parity, and clean-context independent authorship remain unverified. The prompt is retained in `PROMPT.md`; the specific unresolved trial blocker and response are in `fixes.md`.
