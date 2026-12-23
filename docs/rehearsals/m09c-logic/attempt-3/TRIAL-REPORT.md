# M09c fresh author exercise — attempt 3

## Session and provenance

- Start: 2026-12-23 13:06:17 EST.
- First render observed: 2026-12-23 13:06:17 EST (HTTP 200 from `http://127.0.0.1:4190/builder.html?logic`; the OurForm builder and accessible controls were present; screenshot: `live-smoke.png`).
- Finish: 2026-12-23 13:17:38 EST.
- Exact checkout SHA: `47d5699b2a8ce79ea38007a12182df59fc7afd5c`.
- Provenance: isolated session, no conversation context, clean clone at 47d5699b2a8ce79ea38007a12182df59fc7afd5c
- Timebox: 90 minutes; elapsed 11 minutes 21 seconds.
- Browser: repository-pinned Playwright 1.56.1 Chromium against the provided local builder.

## Commands and actions

- Read `apps/docs/README.md` and `apps/docs/builder-author-guide.md` only.
- Confirmed the checkout SHA with `git rev-parse HEAD`.
- `pnpm exec playwright --help` failed before invoking the CLI with `ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY` while pnpm tried to recreate `node_modules`.
- `CI=true pnpm exec playwright --help` also failed after recreating dependencies with `ERR_PNPM_IGNORED_BUILDS` (ignored build scripts). No source files were changed.
- `./node_modules/.bin/playwright --help` succeeded and showed the Playwright CLI usage.
- `./node_modules/.bin/playwright open --browser chromium 'http://127.0.0.1:4190/builder.html?logic'` opened the local builder in Chromium. An initial unquoted URL invocation was rejected by zsh globbing (`no matches found`); quoting the URL fixed the command.
- Captured the initial builder and Logic view using the accessibility snapshot and screenshots. The `?logic` page already contained a `Business customers` rule and other rules; it was not the clean `?approved` authoring start described by the guide.
- Mouse route: in Logic, disabled `Order reference from customer` using its checkbox; changed the existing `Business customers` rule's third action to Set value → Order reference → Literal value → Text → `company`; switched to Preview, selected Individual then Business, and inspected Company details and Orders; inspected the dependency map; opened JSON and retained its displayed definition bytes.
- Keyboard route: with no pointer actions, used Enter/Space/ArrowDown/Meta+A and typed text to disable `Order reference from customer`, configure the same fields/value, toggle Individual → Business in Preview, inspect the map, and open JSON. In the field selector, the key navigation chose `Order reference`. Saved accessibility snapshots and screenshots for the resulting states.
- Export bytes came from the JSON view's accessible text. `mouse-export.json` and `keyboard-export.json` are both 3,468 bytes and have SHA-256 `e49579d8bacc542919dc56028fd1eaa59065a16d0c3a91a2275f977eb2b56edd`.
- Browser console and page-error event logs are saved as `mouse-browser.log` and `keyboard-browser.log`.

## Acceptance results

| Requirement | Result | Evidence |
| --- | --- | --- |
| Build the Business customers rule once with mouse and once with keyboard alone | **FAIL as specified; partial interaction evidence.** Both routes reconfigured the pre-existing `Business customers` rule. The provided `?logic` state already had that exact named rule, so there was no clean starting state in which to author it twice. The keyboard route itself used keyboard input only. | `mouse-route.ax.txt`, `keyboard-route.ax.txt`, screenshots, and exports |
| Preview shows Company details | **PASS.** After changing Customer type from Individual to Business, Company details appeared. | `mouse-preview.png`, `keyboard-preview.ax.txt` |
| VAT is required | **FAIL / unavailable in this fixture.** No field named VAT exists in the preview or exported definition. The guide fixture has Tax ID, and Tax ID is shown as required. | `mouse-preview.png`, `keyboard-preview.ax.txt`, `mouse-export.json` |
| Invoice type is set | **FAIL / unavailable in this fixture.** No Invoice type field exists. The guide fixture has Order reference; after changing the Customer type to Business, Order reference became `company`. | `mouse-preview-orders.ax.txt`, `keyboard-preview-orders.ax.txt`, exports |
| Open and inspect dependency map | **PASS with a warning.** The map listed Customer type → Business customers → Company details, Tax ID, and Order reference. It continued to show a potential-writers warning for Order reference after the competing rule was disabled. | `mouse-dependency-map.ax.txt`, `keyboard-route.ax.txt`, `mouse-dependency-map.png` |
| Export and retain exact definition bytes | **PASS for the available UI state.** Both exports are byte-identical, 3,468 bytes. | `mouse-export.json`, `keyboard-export.json`; SHA-256 above |
| Forbidden-file access | **PASS: none.** I did not inspect package source, bundles/JS, specs, ADRs, tests, progress.md, prior evidence, or page source/DOM. The page was operated through the running builder and accessibility snapshots only. | Session actions above |

## Confusing or contradictory instructions

The guide says:

> “For a completed example and compiled graph use `?logic`; start the exercise from `?approved` so you author the rule yourself.”

The attempt prompt restricted the running builder to `?logic`. That page already contained the named rule and other root rules, while the guide describes authoring from `?approved` with no root rules.

The guide's action table specifies:

> “Require” / “Tax ID” / “None”
>
> “Set value” / “Order reference” / “Value source: Literal value; Value type: Text; Value: company”

It then says:

> “Switch to Preview, select Business for Customer type and check Company details/Tax ID and Order reference.”

The attempt prompt instead says:

> “In Preview, check Company details is shown, VAT is required, and Invoice type is set.”

Neither VAT nor Invoice type appeared in the supplied builder fixture or its exported definition. The task therefore could not pass those two checks using the guide's onboarding fixture.

The pre-existing `Order reference from customer` rule calculated the same field that the requested Business customers action sets. I disabled that rule in the trial UI to commit and observe the guided literal assignment. The dependency map still displayed a potential-writers warning for the disabled rule.

## Verdict

**BLOCKED for a valid independent author trial / FAIL against the prompt's exact preview checks.** Chromium and the builder worked, so this was not a browser outage. The supplied `?logic` page was already prepopulated with the target rule, and the requested VAT and Invoice type fields were absent. I completed the two input-method exercises against the existing rule and retained the resulting UI exports and evidence. No alternate start URL or substituted task was used.

The report SHA-256 is saved separately in `TRIAL-REPORT.sha256`; this report was not edited after writing.
