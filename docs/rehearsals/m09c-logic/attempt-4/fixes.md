# Attempt 4 findings and follow-up

The corrected task prompt now names the guide's fixture fields (Tax ID and Order reference), requires the `?approved` authoring start, and explicitly asks for Business and Individual Preview evidence in both input routes. Attempt 4 did not complete the exercise.

| Finding | Response | Status |
| --- | --- | --- |
| After selecting Customer type in the condition-field picker, the subsequent pointer click on the Comparison value combobox timed out because a selected option in the still-open picker intercepted pointer events. | Reproduced in a normal three-browser e2e test (not a trial retry). Product cause is focus restoration reopening the replacement picker. Added one-shot suppression for programmatic combobox focus, normal-flow list placement, outside-pointer close, and a pointer + keyboard regression. | **PASS** — `condition picker closes on selection, outside pointer and focus leave in pointer and keyboard flows` passed in Chromium, Firefox and WebKit; pinned `pnpm verify` passed on exact code commit `c016c6a767da71a89348734993ddb8e9587582d2` (482 unit, 1,947 browser, 16 count checks; `.git/m09c-final-picker-cleanup-verify-6.log`). Attempt 4 remains verbatim and PARTIAL. Evidence is in `NOTES.md`. |
| The trial author had read the attempt-3 ruling in this assistant session before beginning. | Recorded the provenance limitation rather than claiming a context-free author. | Not independent-author evidence. |
| The first keyboard regression setup typed onto the existing picker label, leaving no matching option. | Clear the picker filter before sequential keyboard input. | Test setup corrected; assertion and product behavior unchanged. |
| The dependency install initially blocked native scripts; the clean clone's pinned dependency build approval and documented build command resolved setup. | Approved the listed local dependency builds and completed `turbo run build` (27/27). | Setup only; no product source changes. |
