# M09c author trial — attempt 2

## Provenance

isolated session, no conversation context, clean clone at 7eb5f98582eb3be6174c4e17830d05cd0d3aa1fd

## Timing and environment

- Start: 2026-12-23 15:26:46 UTC
- First render: 2026-12-23 15:29:03 UTC
- Finish: 2026-12-23 15:36:51 UTC
- Elapsed: 10 minutes 5 seconds
- Builder: `http://127.0.0.1:4173/builder.html?approved`
- First browser attempt: CUA listed no browser surfaces (`browsers=[]`, `apps=[]`) and returned `Browser is not available: iab` when asked to open the prepared URL. No first render occurred in that attempt.
- Recovery: a primary-session coordination message said its smoke test passed and suggested the pinned Playwright path. The clone's `pnpm exec playwright --help` route aborted with `ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY`. I then used the installed pinned Playwright 1.56.1 runtime at `/Users/dharanesh/Documents/ChatGPT/formkit-project/node_modules/.pnpm/playwright@1.56.1/node_modules/playwright` to operate the running builder. This enabled the exercise but introduced coordination context and a runtime outside the clean clone; therefore this is a **PARTIAL** protocol-conformance result.
- No conversation context or implementation advice was used to author or diagnose the rule. The coordination message only identified a possible browser runtime path.
- No product code changed.

## Commands and interaction record

The exact shell commands and chronology are recorded in `logs/trial-actions.txt`. The session read only the saved prompt and `apps/docs/builder-author-guide.md` for task instructions. It attempted `pnpm exec playwright --help` in the clean clone; pnpm aborted before the CLI ran. Playwright scripts used Chromium and accessibility-role locators against the running builder. They used pointer clicks, keyboard input, accessibility snapshots, and visible UI screenshots. They did not inspect DOM, page source, browser devtools, network payloads, product source, or built bundles.

Major interaction sequence:

1. Opened Logic and clicked New rule. Entered **Business customers**. Removed the default Full name trigger and chose **Customer type**.
2. Added a condition. Used keyboard navigation to choose **Customer type**, then entered and committed **Business** for the equals comparison. The final AX snapshot showed `Condition field: Customer type`, `Operator: equals`, `Comparison value: Business`.
3. Added the actions by mouse: **Show → Company details**, **Require → Tax ID**, and **Set value → Order reference**. Set the value source to Literal value, type to Text, and value to `company`. Kept Otherwise as **Revert this rule's contributions**.
4. In Preview, changed Customer type from Business to Individual and back to Business. Individual removed Company details; Business showed Company details and the Tax ID label as required. In Orders, Order reference showed `company` after the transition.
5. Opened Dependency map. It showed Customer type → Business customers → Show Company details, Require Tax ID, Set value Order reference, with no logic issues.
6. Opened JSON and saved the visible Form JSON textbox value as `exported-definition.json`.

A first keyboard navigation attempt left the condition on Full name. The accessibility snapshot showed the mismatch and a dependency-cycle diagnostic. I corrected the condition from the picker before proceeding. There was no remaining logic issue in the completed rule.

## Results

| Requirement | Result | Evidence |
| --- | --- | --- |
| Rule triggers when Customer type changes | PASS | AX snapshot and exported `logic[].trigger` reference `customerType` with `on: change` |
| Condition is Customer type equals Business | PASS | Rule editor screenshot and AX snapshot; exported condition references `customerType` and `business` |
| Show Company details | PASS | Preview Business screenshot and dependency map |
| Make Tax ID required | PASS | Preview Business screenshot visibly labels Tax ID `(required)`; dependency map |
| Set Order reference to literal text `company` | PASS | Orders Preview screenshot after Individual → Business transition; exported JSON contains `value: "company"` |
| Keep revert behavior when condition becomes false | PASS | Individual Preview screenshot shows Company details absent; rule editor retains “Revert this rule's contributions” |
| Mouse and keyboard authoring paths | PASS | Rule setup/actions used pointer input; condition selection and value entry used keyboard navigation/input |
| Dependency map and export | PASS | `dependency-map.png`, `export-confirmation.png`, `exported-definition.json` |

## Guide findings

- The guide says: “Pickers accept a typed filter, arrows and Enter; merely typing without selecting leaves the current choice unchanged.” This accurately described the picker once I moved focus through its open option list and pressed Enter. My first attempt did not select the condition field, and the accessible tree exposed that immediately.
- The guide says: “With no explicit trigger fields, the condition reads trigger the rule.” After selecting Customer type, the editor continued to display the paragraph “With no trigger fields selected, condition reads trigger the rule,” even though the remove-trigger button and dependency map showed Customer type. The exported definition correctly had a `customerType` trigger. This displayed guidance/state mismatch may confuse authors.
- No other missing guide steps blocked completion.

## Evidence and prohibited access

Evidence files:

- `smoke-attempt2.png`
- `logic-initial.png`
- `rule-editor-new.png`
- `rule-editor-complete.png`
- `preview-initial.png`
- `preview-business.png`
- `preview-individual.png`
- `preview-orders.png`
- `preview-orders-business.png`
- `dependency-map.png`
- `export-view.png`
- `export-confirmation.png`
- `exported-definition.json`
- `logs/browser-access.txt`
- `logs/trial-actions.txt`

Prohibited file access: **none**. No package source, built bundle, specification, ADR, milestone, tests, progress file, prior trial report, evidence folder, page source, DOM, devtools, or network payload was inspected. No form JSON was edited directly; the export was captured from the builder's accessible JSON textbox.

Protocol limitation: the Playwright package runtime was resolved from the primary checkout's installed dependencies after the clone's CLI command was unavailable. The UI remained the running builder at the specified clone server URL; no product implementation files were read.

## Verdict and next step

**PARTIAL** — the author task itself passed: the required rule was authored, exercised in Preview, mapped, and exported. The trial did not fully satisfy the isolated guide-only protocol because the initial CUA browser provider was unavailable and a primary-session coordination message plus a runtime outside the clean clone was used to recover browser access. The guide also leaves a stale “no trigger fields selected” message after a trigger field is selected.

Next step as an author: review the exported definition and report the stale trigger-status message to the builder owner, then repeat the trial in a fresh session with a working browser surface and the pinned Playwright runtime provisioned inside the clean clone.
