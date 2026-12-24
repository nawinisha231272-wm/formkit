# M09c independent author exercise — attempt 5

Verdict: **PARTIAL**. One pointer route authored the requested rule and evidenced its behavior. The keyboard route did not complete: keyboard selection of the initial trigger remained `Full name`, and a later action-editor step timed out because the Action combobox never appeared. Per the prompt, this is the final authorized agent attempt; no further attempt was run.

## Session and environment

- Provenance: `isolated session, no conversation context, clean clone at 6bdfb9d50e339c45e557aedbeeda9007a02e337b` (see `PROVENANCE.txt`).
- Trial start: see `start-time-utc.txt` and `start-time-local.txt`.
- Trial finish: see `finish-time-utc.txt` and `finish-time-local.txt`.
- Commands: ran the built CLI `--help` using pinned Node/pnpm; launched Chromium using the clone's pinned Playwright 1.56.1 and the preinstalled browser cache; opened only `?approved` and interacted through accessible builder controls. Command and browser logs are retained beside this report.
- First render succeeded at the already-running `http://127.0.0.1:4192/builder.html?approved`.
- Elapsed time was under 90 minutes.

## Requirement results

| Requirement | Result | Evidence |
| --- | --- | --- |
| Pointer route starts from fresh `?approved`, exports baseline via UI | PASS | `pointer-baseline.json`, `pointer-baseline.png` |
| Exact rule name, field-change trigger on Customer type, condition Customer type equals Business | PASS | `pointer-map-a11y.txt`, `pointer-final.json` |
| Ordered Show Company details, Require Tax ID, Set value Order reference = literal Text `company`; revert otherwise | PASS | `pointer-map-a11y.txt`, `pointer-final.json` |
| Preview explicitly changed to Business; Company details visible and Tax ID visibly marked required | PASS | `pointer-business-profile.png`, `pointer-business-a11y.txt` |
| Order reference becomes `company` in Business state | PASS | `pointer-business-orders.png`, `pointer-business-orders-a11y.txt` |
| Preview changed to Individual; Company details hidden and contribution reverted | PASS | `pointer-individual.png`, `pointer-individual-a11y.txt` |
| Dependency map shows Customer type → Business customers → three targets | PASS | `pointer-map.png`, `pointer-map-a11y.txt` |
| Pointer baseline/final export mechanical comparison | PASS | `pointer-mechanical-diff.txt`; `components` and all other baseline keys are byte-parsed equal, only `logic` added with the requested single rule |
| Fresh keyboard route baseline/export | PARTIAL | `keyboard-baseline.json` exists |
| Keyboard route exact trigger / full rule / Preview states / dependency map / final export | FAIL | `keyboard-condition-a11y.txt` shows trigger still `Full name`; `keyboard-finish-log.txt` shows `locator.press` timed out waiting for `getByRole('combobox', { name: 'Action' })`; no keyboard final export or behavior evidence |
| Cross-route final comparison | FAIL | No keyboard final export exists |
| No extra definition changes | PASS for pointer route | `pointer-mechanical-diff.txt` |
| No VAT or Invoice type target created | PASS for pointer route | `pointer-final.json` contains the requested Tax ID and Order reference targets; diff confirms only one logic rule added |

## Input record and failures

Pointer route used Playwright locator clicks for UI activation and text entry for the rule name and value. I first changed Customer type to Individual and then Business, which was necessary to exercise the “A field changes” trigger; the resulting state showed Company details and the required marker for Tax ID. I switched to Orders to verify the set value, then back to Profile and Individual to check revert/hide. I opened the map and exported the final JSON through the JSON tab.

Keyboard route used keyboard Enter/Meta+A/type/arrow/Enter operations. The trigger picker did not replace its initial Full name choice. The condition field/value were later selected, but removing the trigger and then adding an action did not yield an Action combobox. The run stopped at the exact timeout recorded in `keyboard-finish-log.txt`. No pointer interaction was used in that route. Because the required final keyboard behavior and second export were missing, the comparison between route finals could not be performed.

Confusing allowed-guide instruction encountered (quoted): “Condition fields/operators use searchable pickers: type a label to filter, use arrows to navigate, and Enter to select.” In the keyboard route the typed trigger label did not replace the initial selection; the focused condition field displayed concatenated text until Meta+A was used. The trigger still remained Full name. This is recorded as an authoring usability failure, not resolved by hidden help.

Forbidden access: **No** package source, bundles/JS, specs, ADRs, tests, progress, other attempts/evidence, devtools, page source, DOM inspection, or hidden application state were accessed. Accessibility snapshots and screenshots were captured from the running builder; Playwright scripts used only UI roles/keyboard/pointer input and user-visible JSON export values.

## Artifact index

All artifacts are in `trial-evidence/`: prompt and provenance; timestamps; pinned CLI help; route-specific raw baseline/final JSON; screenshots and accessibility snapshots; pointer mechanical diff; and browser/command logs, including the incomplete keyboard route. `TRIAL-REPORT.sha256` is the SHA-256 of this report.
