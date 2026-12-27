# M09e Delete diagnostic — first instrumented Linux WebKit run

Date: 2026-12-26. Source baseline: `90fc783728c8f5f6365f59de098ed8dac4507c1d`.
Runtime: Node 22.22.3, pnpm 10.10.0, Playwright 1.56.1 image
`mcr.microsoft.com/playwright@sha256:f1e7e01021efd65dd1a2c56064be399f3e4de00fd021ac561325f2bfbb2b837a`
under linux/amd64 emulation. The same existing builder test was run once with temporary
test-only event hooks; its assertion and 5-second expect timeout were unchanged.

## Result

The first run failed after 16.7 seconds. The existing `toHaveCount(0)` timed out after 5 seconds;
the Employee lookup search input remained and the selected Delete button remained in the failure
snapshot. The diagnostic stopped at this first failure, as instructed. No further repetition was
started.

The event-output excerpt retained by the tool shows a trusted primary pointer interaction at
`(937, 529)`. `elementFromPoint` at pointerdown and the event target identified the Delete button
(`data-ofb-action=delete`, field `cmp_rjzfzttm`). Pointerup and click were retargeted to the
enclosing `.of-builder-panel` section at the same point. `PointerDrag` reported no active drag,
no pointer capture and `suppressClick=false` on pointerup and click; its click guard did not
suppress the click. No `of-before-delete` or `RemoveComponent` dispatch was recorded, and state
after the failure remained selection `cmp_rjzfzttm`, history length 3, search count 1.

This is evidence of event retargeting before the Delete action, not evidence that the browser
delivered no events and not evidence of a stale drag-suppression flag. The event target changed
from the toolbar button to its enclosing panel, but the captured excerpt does not prove why. No
overlay target was observed. A DOM replacement/layout change between pointerdown and pointerup
and a WebKit/emulation retargeting behavior remain possible explanations; neither is established.
Classification: **cause unproven; no product fix justified yet**.

## Evidence limits

Playwright saved the page accessibility/error snapshot at
[`linux-webkit-first-failure-error-context.md`](linux-webkit-first-failure-error-context.md),
SHA-256 `2fffee0742a6d81961189ca7f359bd1e6c3b5f21dff4275350594c5cbfc77193`. No Playwright trace
was enabled for this one-run smoke. The diagnostic printed the event array to the command output,
but that output was truncated by the tool response limit before the full JSON could be preserved.
The excerpt above contains only the fields and events visible in the retained response; it is not
a complete raw event log. This capture limitation is recorded rather than reconstructed.

Temporary instrumentation in `packages/builder/src/pointer.ts`,
`packages/builder/src/builder.ts`, and `tests/e2e/builder.spec.ts` is diagnostic-only and must be
removed before any product PR. No assertion, deadline, or product behavior was changed.
