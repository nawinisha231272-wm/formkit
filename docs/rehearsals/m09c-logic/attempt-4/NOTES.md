# Attempt 4 follow-up — picker diagnosis

The attempt's pointer timeout was a **product bug**, not a harness limitation. The same
normal e2e sequence was added to `tests/e2e/builder-logic-editor.spec.ts` and run with real
pointer input in Chromium, Firefox and WebKit. On the pre-fix built package, each browser failed
the assertion that the condition-field picker is closed after selecting its option: it remained
`aria-expanded="true"` in all three browsers. The captured Playwright error contexts are under
`test-results/builder-logic-editor-condi-e0875-lue-by-pointer-and-keyboard-{chromium,firefox,webkit}/`.

Cause: selecting an option closes the old picker, but condition-row redraw restores focus to the
new picker input; the generic picker opens its list on every focus, so the restored input opens
the list over the Comparison value control. The fix marks programmatically restored combobox
focus to suppress that one automatic open. The regression exercises pointer selection followed by
clicking Comparison value, then keyboard selection and keyboard navigation to Comparison value.
After rebuilding `@ourform/builder`, the targeted e2e passed in all three browsers: Chromium
(993 ms), Firefox (1.6 s), and WebKit (1.4 s). The first post-edit run used stale package output
and failed the keyboard phase because the test appended `Customer type` to the existing picker
text; the test was corrected to clear the filter before typing, with no product assertion changed.

Follow-up verification on the current source ran all 45 tests in
`tests/e2e/builder-logic-editor.spec.ts` (15 each in Chromium, Firefox and WebKit), including
the picker regression in all three browsers. It passed. An interruption rehearsal then started
Playwright-owned servers on 4341–4348 and sent Ctrl+C while Chromium was running. All eight ports
closed, and the pre-existing owner demo at 4173 stayed listening. The first cleanup attempt
missed Angular CLI's `ng serve` process because its own command line omitted the repository path;
the process was identified through its new parent chain (`pnpm --filter
@ourform/angular-cli-example`) and stopped as part of its isolated process group. Cleanup now
checks new process ancestors against this run's E2E package before signalling a listener.

## Picker follow-up — 2026-12-23

The first correction did not fully fix the interaction. A new normal Playwright test tried to
click Comparison value while the condition-field list was open; Chromium, Firefox and WebKit all
timed out after 30 s because a list option intercepted the pointer. This is direct evidence that
the absolutely positioned list overlapped the next control, not a test-host failure.

The picker now renders its list in normal flow. While open, it takes a full flex row so sentence
controls move below the options rather than under them. A capture-phase outside-pointer listener
closes the list and is removed on close; selection and blur also close it. Focus restoration clears
the suppression marker in a `finally` block, including when `focus()` is a no-op and emits no focus
event. A builder-core unit regression covers the no-op focus case.

The expanded regression in `tests/e2e/builder-logic-editor.spec.ts` checks the option-list and
Comparison value rectangles do not intersect, outside pointerdown closes the list, pointer and
keyboard selection close it, Tab/focus leave closes it, and a later focus plus ArrowDown reopens it.
After rebuilding the builder package, it passed in Chromium, Firefox and WebKit (3/3). The
`logic-authoring.test.ts` suite passed 9/9, including the suppression self-clear unit check. A
the earlier correction passed 481 unit tests, 1,947 browser checks and 16/16 work-count checks,
but predates this follow-up. The final verification result is recorded below.

The final pinned `pnpm verify` after these changes passed with exit 0, including on exact code
commit `c016c6a767da71a89348734993ddb8e9587582d2`. It passed 482 unit tests,
1,947 browser tests in Chromium/Firefox/WebKit, all size gates, and 16/16 work-count checks. The
picker regression passed in all three browsers. The exact-commit run measured 500 index node
visits in 12.6215 ms, and each bulk Delete/Move/Required case used 500 child commands, one
publication, and one history entry. Full log: `.git/m09c-final-picker-cleanup-verify-6.log`.
