# M09c real Logic/map bodies — budget STOP, 2026-11-16

Uncommitted prototype on `m09c-logic-rules`, based on pushed checkpoint
`5f9796207618312ec28853ca851db6c17a29d9a0`. **Not delivered, not ready for review, not pushed.**
The first real-body measurement exceeds the Logic and full-initial gates. Feature work stopped;
no ceiling, assertion, deadline or pixel threshold was changed to pass it. This is a size STOP,
not an unfinished-work STOP. The new source still needs browser/full verification and UI completion.

## One coherent consumer measurement

Pinned Node22.22.3/pnpm10.10.0; `pnpm build` (27 tasks PASS), followed by
`node scripts/builder-size-gate.mjs` (exit1). esbuild0.25.12 production consumer + Brotli;
established attribution boundaries, shared files once. Logs and raw JSON are in
[m09c-logic-body-budget-evidence](m09c-logic-body-budget-evidence/).

| Gate / entry                               | Hook-only probe | Real bodies | Ceiling |            Gap |
| ------------------------------------------ | --------------: | ----------: | ------: | -------------: |
| Builder UI initial (excludes builder-core) |          32,450 |      32,439 |  32,600 |      161 spare |
| Builder-core initial contribution          |           7,528 |       7,554 |   8,300 |      746 spare |
| Full enabled initial closure               |          76,538 |      77,174 |  77,000 |   **174 over** |
| Matched no-logic form                      |          29,111 |      29,111 |  29,200 |       89 spare |
| Opt-in form increment                      |           6,362 |       6,362 |   7,000 |      638 spare |
| Logic (Retry same closure size)            |      150 (stub) |      11,713 |  10,000 | **1,713 over** |
| Map (Retry same closure size)              |       37 (stub) |       4,067 |  10,000 |    5,933 spare |
| Settings                                   |           7,913 |       7,927 |   8,000 |       73 spare |
| Bulk editor                                |           4,707 |       4,704 |   4,750 |       46 spare |
| Logic/JSON/map union                       |               — |      16,451 |  28,000 |   11,549 spare |
| Logic/JSON/map/Settings union              |               — |      24,378 |  36,000 |   11,622 spare |

Other existing per-feature gates pass. The full-closure increase from the hook probe is636 bytes,
although UI decreases11 and the marginal builder-core contribution rises26. These compressed
metrics are not additive: the real lazy bodies reuse initial core/schema/renderer functions and
change consumer shared chunks/exports/compression. No root core runtime source was changed in this
stage; matched no-logic and opt-in form numbers remain identical. The raw report lists every output.
The Logic/map _incremental full-consumer_ downloads are11,499/3,910; they are distinct from the
established builder-owned lazy gates above and cannot replace them to claim compliance.

No new lazy entry/deferral was introduced beyond the approved Logic/map and their same-source Retry
routes. Initial Clipboard/PointerDrag/selection/context menu/keyboard behavior remains initial.
Settings8,400 permission is unused. Bulk4,750 is the owner's explicit approval, not standing drift.
**Standing shared-bundling drift allowance uses: none.** Logic own-source growth cannot use it.

## Scope and checks, with limits

The prototype replaces measurement stubs with sentence/raw conditions, typed action controls,
command-based root edits, local invalid drafts/conflict recovery, separate post-mount map loading,
compiled graph inspection, Settings links and a service-isolated rule tester. It does not establish
finished UI, accessibility, host/CSP/offline/retry, screenshots, final performance, author trial or
full verify acceptance.

- Builder source typecheck PASS after correcting three union input/textarea `type` assignments;
  the original failed log is preserved. No test expectation changed.
- New targeted unit checks PASS:8 authoring/test-isolation tests plus1 component-rule lookup test.
  Exact test names/log retained. These cover canonical groups, OR-of-eq, adapter types/categories,
  nested sample paths, host/schema isolation, load/submit/event semantics, suppressed effect callbacks,
  validation diagnostics/disposal, unsafe input and cancellation.
- Full pinned verify/browser/visual/count/performance reruns **not run on this draft**, because the
  size STOP applies before further feature work. Existing tests asserting the old disabled Logic
  placeholder have not yet been upgraded; their final intent must be disclosed when doing so.
- No source was committed or pushed after the STOP. No CI was rerun. The pushed checkpoint's
  first-attempt CI is separate evidence, not evidence for this prototype.

## Owner decision needed

1. Retain all ceilings and authorize a focused behavior-preserving consolidation of the lazy editor
   (recover at least1,713 Logic bytes) and shared initial hooks (recover174 bytes), with no extra
   deferrals or removed controls/messages/ARIA/tests. **This is an unmeasured proposal**, not a claim
   that it fits. The owner prohibited sub200-byte compaction campaigns; do not start one implicitly.
2. Alternatively approve only these measured-stage ceilings: Logic11,750 and full77,200. These are
   the current measurements rounded up50, **not** an allowance for unmeasured remaining work.

Recommend retaining the existing limits with one focused consolidation pass, then remeasure before
continuing the outstanding browser/UI acceptance. Do not implement either option without the
owner's decision under the explicit STOP rule.
