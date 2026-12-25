# M09c single consolidation pass and retained correctness stage — 2026-12-08

**Current result: size STOP, not delivery READY.** Working tree is uncommitted, based on pushed
`5f9796207618312ec28853ca851db6c17a29d9a0`. No new source was pushed or merged. The checkpoint's
[Verify run](https://github.com/nawinisha231272-wm/formkit/actions/runs/43934916546) succeeded at
**attempt1**; that is separate evidence and does not verify this draft.

**Owner resolution (2026-12-08):** measured enabled-full 77,250 is approved for this
correctness stage. The 77,240-byte source fits. Further correctness-only headroom is
bounded at full 77,500 and Logic 11,900; no new feature may use it. The historical STOP and
failed gate below are retained as evidence. A later full pinned verify measured enabled full
77,220, passing the 77,250 gate; see progress.md.

## Owner authorization and the one pass

The owner allowed one session/pass to reuse the Settings sentence/condition controls, pickers and
primitives and share Logic/map primitives, without deferrals or removing controls, messages, ARIA or
tests. The fallback was explicitly pre-approved: measured Logic rounded up50 (maximum11,750), and
full enabled rounded up50 (maximum77,200), all other ceilings unchanged. Above either maximum STOP.

The single candidate extracted the existing field/operator sentence contract and expression-row parser
for Settings/Logic, reused labelledInput, and shared Settings/Logic/map translation machinery with
map defaults at their entry. It **grew bytes**, so the candidate was rejected wholesale. All five
previously existing editor/helper source hashes were confirmed restored to the pre-pass prototype.
This was one rejected candidate, not another probe campaign. No extra feature was deferred.

| Metric               | Before | Candidate (rejected) | Restored |
| -------------------- | -----: | -------------------: | -------: |
| Logic lazy           | 11,713 |               11,792 |   11,713 |
| Enabled initial full | 77,174 |               77,203 |   77,174 |
| Settings             |  7,927 |                8,078 |    7,927 |
| Bulk editor          |  4,704 |                4,853 |    4,704 |

The restored gate passed with the approved fallback **Logic11,750/full77,200**. The failed candidate,
restored result and all earlier size failures remain preserved. Consolidation achieved no retained
saving; do not claim the candidate's sharing shipped. Existing common picker/primitives and the
Logic/map shared helpers remain. **No standing drift allowance used; Settings8,400 permission unused.**

## Correctness work after the pass

- Fixed a real Settings defect: each property change appended another root Logic section. Retain just
  the initial section; dirty modal/Add navigation still refuses to discard its draft. Firefox's
  existing keyboard task had stopped on the newly scrollable panel; removing accumulated sections
  restores its unchanged focus assertion. No deadline/retry/keyboard assertion change.
- Cycle/refusal diagnostics now reach the dependency-map issue pane as well as the draft. Valid root
  definitions/history remain unchanged on refusal.
- Local invalid raw drafts survive New rule. External rule edits preserve invalid input and require
  explicit Reload instead of silently replacing it. Inline the one-use Reload wrapper while retaining
  its exact button/message/behavior; this is ordinary correctness integration, not a second campaign.
- Added a shared onboarding rule fixture/demo (`builder.html?logic`), public helper README/spec/
  changeset and a current guide, including explicit theme registration and the root-rule author task.
- Same-source Logic/map Retry routes, custom local assetBase, tester isolation and compiled graph
  remain; no extra deferrals, runtime dependency, public host option or form-JSON change.

## One coherent latest size report

`pnpm typecheck`:45 tasks plus test-project typecheck PASS. `pnpm build`:27 tasks PASS.
`node scripts/builder-size-gate.mjs`:**exit1**, exactly one failing gate. Pinned Node22.22.3/pnpm10.10.0,
esbuild0.25.12 production consumer + Brotli, established attribution, shared files once.

| Gate                                        |        Actual |    Ceiling | Result       |
| ------------------------------------------- | ------------: | ---------: | ------------ |
| Builder UI initial (excludes builder-core)  |        32,474 |     32,600 | PASS         |
| Builder-core marginal consumer contribution |         7,597 |      8,300 | PASS         |
| Enabled builder initial full                |    **77,240** | **77,200** | **FAIL +40** |
| Matched no-logic form                       |        29,111 |     29,200 | PASS         |
| Matched opt-in increment                    |         6,362 |      7,000 | PASS         |
| Logic / Retry                               |        11,698 |     11,750 | PASS         |
| Map / Retry                                 |         4,067 |     10,000 | PASS         |
| Settings / Retry                            |         7,857 |      8,000 | PASS         |
| Bulk editor / Retry                         | 4,704 / 4,699 |      4,750 | PASS         |
| Logic/JSON/map union                        |        16,436 |     28,000 | PASS         |
| Union including Settings                    |        24,293 |     36,000 | PASS         |

All remaining lazy gates pass. Relative to the restored prototype, UI+35, core marginal+43,
full+66, Logic−15, Settings−70. Brotli deltas are non-additive: lazy/shared export and compression
boundaries change the initial output. There is no new source edit in core/schema/renderer/validation
at this stage, and the matched form numbers are identical. No functionality was moved into initial
code to escape a lazy gate or externalized to escape the full gate. The raw report lists every asset.

## Verification and disclosed test corrections

-9 targeted unit tests PASS (8 authoring/isolation,1 component rule lookup).
-135 host/editor/task browser checks PASS across all three browsers before the final draft/map
corrections. All five themes across DOM/Element light+shadow/React/Angular21+22; script-tag and
Angular CLI use their registered Bootstrap5. Includes offline reopen, strict CSP deployment
targets, destroy/axe and unchanged mouse/keyboard task.

- Final-source targeted editor regressions **39 PASS** across Chromium/Firefox/WebKit, including
  cycle diagnostics in the map, invalid-draft retention/external conflict reload, all five themes,
  dirty Settings navigation, custom assetBase/CSP, isolated tester, map Retry and onboarding navigation. Full pinned verify, final counts/timings, visuals and fresh author trial remain
  unrun on this draft. Size STOP applies before further feature work/commit/push.

Two old placeholder expectations are openly upgraded under spec11: builder-workbench now expects
Logic enabled; builder-task keyboard traverses Logic/Data/Preview with three arrows rather than skipping
disabled Logic with two. Every other assertion/deadline stays unchanged.

Two **new test-fixture mistakes** were corrected, not established tests weakened: the Settings count
now targets the direct Add-logic button (legacy Logic metadata is a separate fieldset); recursive
FormDefinition transport through Playwright serializes to JSON to avoid TS2589, preserving the same
schema and assertions. The first host run was interrupted after repeated setup failures, retained
as failure evidence, then rerun completely after proving the cause: Vite Angular demos use JIT and
throw an unsafe-eval CSP error **before the builder mounts**. The accepted strict-CSP Angular target
is Angular CLI/AOT (spec07/M09c), which passes without unsafe-eval. Vite Angular retains full theme/
functional/offline/axe coverage without asserting a false strict-CSP bootstrap claim. DOM, Element,
React, custom assetBase, script-tag and Angular CLI retain their strict-CSP checks. Diagnostic log retained.

GitHub's expired CLI keyring token was reauthenticated by the owner; access is restored. Docker was
started for later pinned Linux recording, but no screenshots were generated/updated at this STOP.
Dev server remains at127.0.0.1:4173. No CI was rerun.

## STOP options for the owner

1. Approve **enabled full77,250** for this measured source (77,240 rounded up50); other caps stay
   unchanged. This is a measured-stage proposal, not a promise that later unmeasured fixes fit.
2. Keep77,200 and explicitly authorize narrowly scoped recovery of40 bytes with no deferral or
   removal of controls/styles/messages/ARIA/tests. No such extra pass has started.

The pre-approved maximum is77,200, so neither option is implemented automatically. Evidence:
[m09c-consolidation-evidence](m09c-consolidation-evidence/), including original red logs, candidate/
restored/current gates, source fingerprint and browser/unit results. Nothing is marked M09c complete;
do not merge or start M09d.
