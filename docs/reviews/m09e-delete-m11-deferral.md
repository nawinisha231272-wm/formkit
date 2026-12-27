# M09e Delete interaction — owner-approved M11 follow-up

**Status:** Open reliability follow-up, explicitly deferred to M11 by the owner on 2026-12-27 at
08:48:34 AM ET. This records the disposition; it is not a product fix or a claim that the cause is
emulation-only.

## Observed behavior

The existing builder e2e flow clicks Delete on an Employee lookup and expects the preview's search
input to disappear. Its `toHaveCount(0)` assertion and 5-second expect timeout were not changed.

Three distinct failures were observed in pinned Linux/amd64 Playwright WebKit runs emulated on
macOS. They are separate runs and are not collapsed into one event:

1. **Original 50-repeat diagnostic:** 49 repetitions passed and one failed (the failure trace is
   under Playwright's `repeat2` result directory). The search input and selected Employee lookup
   remained after the assertion timed out. That run's first listener did not identify the
   icon-only button click, so the evidence does not establish whether the app's click handler ran.
2. **Separate pinpointed first-run diagnostic:** the test failed after 16.7 seconds. A trusted
   pointerdown at `(937, 529)` targeted Delete; pointerup and click at that point targeted the
   enclosing `.of-builder-panel`. No Delete dispatch was recorded, and the Employee lookup stayed
   selected/present. No Playwright trace was enabled, and the captured event output was truncated;
   the summary records only the visible excerpt.
3. **Separate toolbar-observer run:** repetitions 1–48 passed; repetition 49 failed and the
   `--max-failures=1` run stopped (repetitions 50–100 did not run). Trusted pointerdown targeted
   Delete at `(937, 529)`, while pointerup and click targeted `.of-builder-panel`. The Delete
   command was not dispatched; selection, history and the Employee lookup remained. The same
   Delete node was still connected, so that run did not support the node-replacement hypothesis.

The latter two instrumented failures show event retargeting before the Delete action. No field
removal, submission or data-loss event was observed. The evidence does not identify the cause.

Other bounded runs were clean: native macOS WebKit passed 50/50; a deeper Linux repeat passed
50/50; and the later Linux confirmation passed 100/100 with no retries. All three observed misses
were in emulated Linux WebKit. These clean runs do not establish that the issue is exclusive to
emulation or disprove a product defect.

The 100-run observer recorded 189 focusin-triggered `placeSelection` calls. None changed the
below/compact state or toolbar geometry. The 16 below/compact changes observed in the run came
from pointerover. Therefore the proposed deterministic reproduction setup (a focusin-triggered
placement change during a held Delete pointer) was not present in the retained evidence and zero
reproduction tests were launched. The run's forced geometry/style reads may affect timing; no trace
was produced because all 100 cases passed.

## M11 action and guardrails

Revisit this intermittent Delete interaction during M11. Use new diagnostic work only if there is
a concrete, evidence-backed hypothesis. Fix product behavior only when a cause is demonstrated;
otherwise record the evidence-backed disposition. Keep the existing assertion and timeout intact.
If CI reproduces the failure, treat that CI attempt as red and stop for triage; do not rerun it to
obtain green. No additional Delete sweep or workaround is authorized by this deferral.

## Evidence and provenance

The initial tracked summary is [the first instrumented Linux WebKit run](./m09e-delete-diagnostic/linux-webkit-first-run.md).
Raw logs and traces remain outside the repository; this draft does not add the large diagnostic
archive. Hashes below identify the retained local files.

| Evidence                                                                                                                                                            | Result / SHA-256                                                   |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Original 49/50 diagnostic: report, `/private/tmp/ourform-delete-diagnostic-90fc/DELETE-DIAGNOSTIC-REPORT.md`                                                        | `1f1a60b9ff4664a150c1a8c685b8cbea6006a7dbe475103009204d5afef26cad` |
| Original 49/50 diagnostic: run log                                                                                                                                  | `1313c2dcbc803549332d4e85e3ad1fd3f1867419d20e3f00055520987c96f3a8` |
| Original 49/50 diagnostic: failing trace, `.../diagnostic/linux/test-results/builder-registry-palette-a-42cfb-preview-patches-and-history-webkit-repeat2/trace.zip` | `065c187ea45a3d48dc4f182d6abfcc5965d2f84f9ce4011a475b930137be0071` |
| Separate 16.7-second first-run failure: tracked summary, `docs/reviews/m09e-delete-diagnostic/linux-webkit-first-run.md`                                            | `c3d96c90d95a468d26e12c2c20eaf1328d8633132c5d7517b9342d96d49f3ce7` |
| Separate 16.7-second first-run failure: accessibility/error context, `docs/reviews/m09e-delete-diagnostic/linux-webkit-first-failure-error-context.md`              | `2fffee0742a6d81961189ca7f359bd1e6c3b5f21dff4275350594c5cbfc77193` |
| Separate observer run, failure #49: `RESULT.md`                                                                                                                     | `ee621696451dcad483a1674509d6c1cbb0c2641bceee870fe2e73f684ed960a2` |
| Separate observer run, failure #49: event record `observer-webkit-49.json`                                                                                          | `a35ba95af70b9bf274894f68a1bb0c946fd31f42e7f06ef5d244f62e458b2f8b` |
| Separate observer run, failure #49: trace                                                                                                                           | `5bf563f6127de067ec479e230afa537b6fc396d715e11469acfc7837dc1dedb2` |
| Separate observer run, failure #49: run log `linux-webkit-delete-observation.log` (not the 100/100 confirmation log)                                                | `49989a46c5a73a352a6bbabf532655b138eee1b6e69799e03dd514d961e2d7fa` |
| Later 100/100 confirmation: `RUN.md`                                                                                                                                | `860786507b17576155f91fdc84948cac46f331080797ade9a605ce59b1f5fb2f` |
| Later 100/100 confirmation: observer archive (kept local, not added to Git)                                                                                         | `76492a8b856e7e7f3ebe0ed231ce3aa151be0aa4f557eecf6ee1949a5ae64d57` |
| Later 100/100 confirmation: per-file observer hash manifest                                                                                                         | `7d22755f015c04693dfc68cd73c72ee34249f2e6973731769ee9e839aba6fb0b` |

The first failure and 100-run confirmation use source baseline
`90fc783728c8f5f6365f59de098ed8dac4507c1d`. The temporary diagnostic hooks were kept outside
product changes and are not part of this handoff.
