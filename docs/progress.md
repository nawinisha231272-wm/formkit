# Progress log

Maintained by whoever builds a milestone (human or agent). Newest entry at the top.
For each milestone: plan, what was built, acceptance criteria with PASS/FAIL + evidence,
deviations from spec, open questions.

## Current state

## M09c picker correction size use — 2026-12-23

The owner-preapproved correctness-fix allowance raises the Logic lazy ceiling from 11,750 to
11,900 for this regression fix. The new condition picker preserves focus after row replacement
without reopening its list; the necessary picker/Logic hook is included in the Logic closure.
Measured from the current consumer build: builder UI 32,452/32,600, builder-core 7,570/8,300,
full enabled closure 77,217/77,500, matched no-logic form 29,111/29,200, opt-in increment
6,362/7,000, Logic 11,784/11,900, map 3,943/10,000, Settings 7,869/8,000. This is a
correctness allowance use, not a new feature allowance. The first full run passed 481 unit and
1,947 browser tests, but stopped at the Logic 11,750 size gate; final verify must repeat after
the gate and record update. No other limit changed.

The first post-picker full pinned verify passed lint/build/typecheck, 482 unit tests, and 1,947
browser tests across Chromium/Firefox/WebKit. Its size stage found shared-bundle drift for the two
unchanged bulk-editor entry sources (SHA-256 hashes recorded in ADR-0022): 4,789 and 4,779 bytes
against 4,750. The approved unchanged-source drift rule permits a 4,800 ceiling (4,789 rounded up
to 50; +1.05%). `scripts/builder-size-gate.mjs` now enforces 4,800. That size-only failure is
retained as `.git/m09c-final-picker-cleanup-verify-4.log`.

Final pinned `pnpm verify` passed with exit 0 (`.git/m09c-final-picker-cleanup-verify-5.log`):
lint, build, typecheck, 482 unit tests, 1,947 browser tests (Chromium/Firefox/WebKit), all size
gates, and 16/16 deterministic work-count checks. Final consumer measurements: builder UI
32,462/32,600; builder-core 7,545/8,300; full enabled closure 77,208/77,500; matched no-logic
form 29,111/29,200; opt-in increment 6,362/7,000; Logic 11,809/11,900; map 4,132/10,000;
Settings 7,934/8,000; bulk editor 4,789/4,800 (retry 4,779/4,800). At 500 fields, indexing
visited 500 nodes in 12.8165 ms; bulk Delete/Move/Required each used 500 child commands, one
publication, and one history entry. Advisory timings were 57.32 ms Delete, 297.18 ms Move and
147.91 ms Required. Picker close/overlap regression passed in Chromium, Firefox, and WebKit.

The exact code checkpoint `c016c6a767da71a89348734993ddb8e9587582d2` then passed the complete
pinned verify again with exit 0 (`.git/m09c-final-picker-cleanup-verify-6.log`): 482 unit tests,
1,947 browser tests, all package/consumer size gates, and 16/16 work-count tests. Its 500-field
measurement was 500 index visits in 12.6215 ms; Delete/Move/Required each used 500 child commands,
one publication and one history entry (59.18/304.61/147.82 ms advisory). It confirmed the same
size set: UI 32,462; builder-core 7,545; full closure 77,208; no-logic 29,111; opt-in increment
6,362; Logic 11,809; map 4,132; Settings 7,934; bulk editor 4,789 (retry 4,779), under the
recorded gates. This is the full verification evidence for the code commit before push.

## M09c owner size decision — 2026-12-08

The owner approved **77,250** for the measured correctness stage (77,240), resolving the
40-byte STOP below. During remaining delivery, correctness or regression fixes alone may raise
the enabled full closure to **77,500** and lazy Logic to **11,900**, recording each rise and
its cause here. New features cannot use that margin. All other ceilings and the full pinned
verify-before-push requirement remain unchanged. After the 2026-12-23 picker regression fix,
the enforced ceilings are 77,500 full and 11,900 Logic; the new Logic allowance is used only for
that measured correctness fix. M09c
remains open pending the independent author trial, first-attempt CI and owner review.

## M09c first full delivery checkpoint — 2026-12-08

Full pinned `pnpm verify` passes on the current draft (lint, build, typecheck, unit, browser,
size and deterministic work-count gates). The final three-browser run includes 1,941 browser
checks; work-count suite is 16/16. The size gate reports UI 32,411/32,600, builder-core
7,597/8,300, enabled full 77,220/77,250, no-logic form 29,111/29,200, Logic 11,698/11,750
and all remaining lazy/aggregate ceilings pass. This uses 30 bytes of the approved measured-stage
full-closure rounding. The full log is retained in the local Git evidence directory; the exact
gate JSON is `.git/m09c-size-after-panel-fix.json`.

The run found the Data cancellation test selector also matched the hidden Logic panel. The Data
panel now has its own class and the CSS targets both panels; the test selects the visible Data
panel. The cancellation case passed in all three browsers, then full verify passed. Logic visual
baselines were added for Mac and Linux (12 each: five themes plus test panes and Bootstrap 5/
Material Settings Logic tabs). Owner visual approval, fresh author trial, current-head CI and
delivery review remain pending.

The following docs checkpoint verify attempt failed after 1,804 passes and 137 WebKit
`page.goto: Could not connect to the server` failures. The failure log is preserved at
`docs/reviews/m09c-consolidation-evidence/attempt1-checkpoint-verify-webkit-server-failure.log.gz`.
The runner had `reuseExistingServer: true` for local verification, so Playwright did not own the
4173 process; at diagnosis no 4173 listener remained. The evidence establishes an unowned local
server lifecycle, but not what external event ended that process. `pnpm verify` now opts into
Playwright-owned isolated e2e servers; the config refuses reuse in that mode. The first isolated
rerun then proved a separate collision: port 4174 was owned by a same-repository Vite preview
PID 39262 (parent 39231), started Nov 12 and still listening; port 4185 was also occupied by
the repository's script-tag preview PID 39470. Neither was stopped. E2e preview and script-tag
servers now use 4274 and 4285, with direct test URLs updated. The owner demo port remains 4173.
At the next diagnosis, `pmset` showed Low Power Mode off, idle sleep 0, and `caffeinate` holding
sleep assertions; no sleep event is evidenced for the collision rerun. The historical 4173
server termination cause remains unproven. Full verify must pass under this isolated lifecycle
before the checkpoint is pushed.

Resolution: the isolated rerun completed with exit 0: 478 unit tests, 1,941 browser checks and
16 work-count checks passed; lint, build, typecheck and all size gates passed. Playwright now
owns the 4173 test server in verify mode, and its preview/script-tag fixtures use 4274/4285 to
avoid the two live listeners above. The 4174/4185 services were left running. `pmset` at rerun
showed Low Power Mode off and `caffeinate` active. No test deadlines, retry counts or assertions
changed. This proves the fixed configuration succeeds; the historical 4173 process termination
cause remains unknown.

The first push Verify run for `135a87a77c1cc6666213893b5e4ae6b738365ea` passed on attempt 1:
[CI run 51082754300](https://github.com/nawinisha231272-wm/formkit/actions/runs/51082754300).
The standalone paired advisory benchmark passed with 15 samples. Median edit comparisons were
plain 100/500/1,000: 26.5/40.3, 79.5/99.6, 212.5/236.4 ms (main/branch); ratios
0.658/0.798/0.899. The 1,000-field compile ratio was 1.155, advisory only.

Author trial attempt 1: isolated session, no conversation context, clean clone at
`135a87a77c1cc6666213893b5e4ae6b738365ea`. It passed CLI help but was **BLOCKED before first
render** because no browser surface was available (`Browser is not available: iab`; inventory
`[]`). This is an environment blocker and gives no product verdict; the author task was not
evaluated. Verbatim prompt/report and the guide task are preserved in
[attempt-1-blocked](rehearsals/m09c-logic/attempt-1-blocked/). A fresh attempt requires a
verified browser surface before M09c can be marked READY.

## M09c latest correctness stage — full-closure STOP, 2026-12-08

After the single consolidation candidate was rejected and the pre-approved fallback applied,
retained Settings/draft/map correctness fixes measure UI**32,474/32,600**, core**7,597/8,300**,
full**77,240/77,200 (FAIL +40)**, Logic**11,698/11,750**, map4,067/10,000, Settings7,857/8,000,
bulk4,704/4,750, no-logic29,111/29,200 and opt-in6,362/7,000. All other lazy/aggregate gates pass.
STOP under the owner's explicit maximum. No second consolidation campaign, ceiling increase, commit
or push. No drift allowance or Settings8,400 allowance used. Owner decision: measured full77,250,
or explicit narrow40-byte recovery authorization. The draft remains uncommitted; no merge/M09d.

[Exact stages, source changes, test-intent disclosures, retained failures and raw evidence](reviews/m09c-consolidation-2026-12-08.md).
The 135 three-browser host/editor/task checks passed before the final draft/map corrections; nine
new units pass. Latest targeted editor regressions **39 PASS** in all three browsers; full pinned verify,
final timing/counts, images and fresh author trial still pending. Pushed5f97962's first CI succeeded
at attempt1 (43934916546); it does not verify this draft. GitHub CLI is reauthenticated. Dev4173 runs.

## Owner one-session consolidation and fallback — 2026-12-08

One shared sentence-control/input/message consolidation candidate was measured and **rejected**:
Logic11,792 (+79), full77,203 (+29), Settings8,078 (+151), bulk4,853 (+149). Existing controls,
messages, ARIA and tests were retained; no extra deferrals were introduced. The single candidate
reused Settings field/operator controls and primitives and shared translation helpers, but consumer
bundling grew. It was restored wholesale; source hashes of all five touched existing editor/helper
files exactly match the prior prototype. No further consolidation/byte-hunting pass is authorized.

The retained measurement is **UI32,439/core7,554/full77,174**, Logic11,713/map4,067,
Settings7,927/bulk4,704, no-logic29,111/opt-in6,362. Apply the owner's **pre-approved fallback**:
Logic ceiling **11,750** and full enabled ceiling **77,200** (measured rounded up50). All other
ceilings stay unchanged. No standing drift or Settings8,400 allowance used. Local evidence:
`docs/reviews/m09c-consolidation-2026-12-08.md`. The size STOP is resolved; UI/browser/host/CSP/
performance/author/visual/full verify and first-attempt CI still remain. GitHub CLI currently returns
401 Bad credentials; do not infer remote success, rerun CI or push without full verify. M09c stays
open; no merge or M09d.

## M09c real Logic/map bodies — size STOP, 2026-11-16

The approved4,750 bulk cap resolves the hook-only STOP; the repeated hook gate passes.
The first real-body production consumer measurement is UI**32,439/32,600**, builder-core
**7,554/8,300**, full**77,174/77,000**, no-logic**29,111/29,200**, opt-in**6,362/7,000**;
Logic**11,713/10,000**, map**4,067/10,000**, Settings**7,927/8,000**, bulk**4,704/4,750**.
Both aggregate lazy gates pass. STOP: full174 over and Logic1,713 over; no further feature work,
compaction campaign, commit or push. No standing drift allowance used; Settings8,400 permission
unused. The bodies remain uncommitted and incomplete, not shipped or accepted. Build27 tasks,
builder typecheck and9 new targeted units pass; final browser/full verify not run on this draft.

[Measured report, raw gate/build/typecheck/unit logs and source fingerprint](reviews/m09c-logic-body-budget.md).
Owner options: focused consolidation keeping every cap (unmeasured), or measured-stage-only
Logic11,750/full77,200. Await the explicit STOP decision; no merge/M09d. Pushed checkpoint remains
5f9796207618312ec28853ca851db6c17a29d9a0; its first-attempt CI is separate from this prototype.

## Owner lazy-budget drift rules — accepted 2026-11-16

The owner approves bulk editor **4,750** (measured4,707; its own source unchanged). This is an
explicit approval, not a use of the new standing drift allowance. All initial gates remain UI32,600,
core8,300/full77,000/no-logic29,200/increment7,000. Logic/map bodies remain10,000 each.

For the rest of M09c, an unchanged lazy chunk may receive a ceiling increase **only for shared-chunk
bundling drift**, to its measured size rounded up to50, by at most2%. Preserve source hashes and
before/after shared closure evidence; list every use and its cause in the delivery report. Do not
use this for own-source growth or silently compound the allowance. Settings may rise to at most
**8,400 specifically for the planned component Logic tab**; keep the currently enforced8,000 until
an actual measured need is recorded. Any other overage remains a STOP. No compaction campaign for
sub200-byte gaps; ordinary feature compaction is allowed.

Initial-hook size STOP is resolved. The current hook measurement is UI32,450/core7,528/full76,538,
Settings7,913 and bulk4,707. The real editor/test/map bodies are not yet measured or delivered.

## M09c initial hooks — historical lazy STOP resolved by owner, 2026-11-16

Verified Build-signals checkpoint **5f9796207618312ec28853ca851db6c17a29d9a0** is committed/pushed
with **1,077 tested non-document files matching the index**, no missing/extra/mismatched sources.
Its first Linux Verify is [43934916546](https://github.com/nawinisha231272-wm/formkit/actions/runs/43934916546),
attempt1, pending; no remote result inferred.

Remaining-hook prototype measures UI **32,450/32,600**, builder-core **7,528/8,300**, full
**76,538/77,000**, no-logic **29,111/29,200**, opt-in **6,362/7,000**; Settings **7,913/8,000**.
Only existing bulk lazy closure fails: **4,707/4,700 (+7)**; bulk source/behavior unchanged, Retry4,688.
One ordinary direct-handler simplification does not recover it; no sub200-byte campaign follows.
**12 targeted units +45 typecheck tasks PASS**. Logic150/map37 are measurement placeholders;
no new-source browser/full verification, completed editor/map or shipping pass is claimed. No prototype
commit/push. [Full measurements/retained logs/options](reviews/m09c-initial-hooks.md).
Owner decision pending: measurement-only continuation through real bodies with4,700 before push,
or approve4,750 bulk. All limits remain unchanged; dependent feature work stops.

## M09c Build-signals checkpoint — full pinned PASS, 2026-11-16

Frozen Node22.22.3/pnpm10.10.0 `caffeinate -diu pnpm verify` exits **0**: **469 units / 78 files /
1,785 browser checks / 17 package budgets / all consumer/lazy gates / 16 exact work counts**.
One coherent final measurement set: UI **32,329/32,600**, builder-core **7,418/8,300**, full
**76,316/76,400**, matched no-logic **29,111/29,200**, opt-in **6,362/7,000**. All ceilings are the
owner-approved values; no accounting move or assertion/deadline/style/ARIA/message removal.
The new15 browser cases cover root badges, inherited visibility, unchanged saved definitions,
control identity, no Logic/map UI requests and axe in all five themes × Chromium/Firefox/WebKit.
Shared fixture/demo: `builder.html?signals&theme=material`.

Source fingerprint is identical before/after: `d555867a918502e9c2b715388f007c3257bc9c5d7c271207d9cd944314655194`.
[Machine proof, complete log and final gates](reviews/m09c-build-signals-budget.md).
The optional public addition is readonly `LogicProgram.ruleReads`; graph children are deeply frozen.
All prior failed measurements remain retained. Packaging/index audit and commit/push/first CI follow;
no CI result is inferred. This is a checkpoint, not M09c READY: measure initial Logic/Settings hooks
against final full77,000 first, then real lazy Logic/test/map, parity/CSP/offline, final performance,
fresh author exercise and screenshots. No new compaction campaign for sub200-byte gaps.

## Owner final M09c initial allowance — accepted 2026-11-16

The owner approves enabled builder full **76,400** for the retained Build-signals checkpoint
(actual76,316). Enforce that cap for this checkpoint's pinned verify/commit/push and first-attempt
CI. Next, measure the remaining initial Logic activation and Settings Logic-tab hooks first against
the final **77,000 full** allowance for all remaining M09c initial work. If every gate fits, continue
without another question. UI **32,600**, builder-core **8,300**, matched no-logic **29,200**, matched
opt-in increment **7,000**, and Logic/map lazy **10,000 each** stay unchanged, as do all other
package/lazy/union, correctness, pixel, count and ≤1.10 edit-ratio gates. No accounting boundary moves.

Exceeding any maximum is a STOP with measured options. No more compaction campaigns for gaps under
200 bytes; ordinary behavior-preserving compaction during feature work remains allowed. Retain the
old failures/probes. This approval resolves the116-byte size STOP; it does not claim editor/map,
all-host/CSP/offline/author/visual/performance/full verification or delivery acceptance. Continue
through those tasks and first-attempt CI to owner review; do not merge or start M09d.

## M09c authorized summary refactor — size STOP persists, 2026-11-16

Sixteen measured, behavior-preserving probes recover **90 of 206 bytes**. Retained coherent gates:
UI **32,329/32,600**, builder-core **7,418/8,300**, full **76,316/76,200 (FAIL +116)**,
no-logic **29,111/29,200**, opt-in **6,362/7,000**. No accounting transfer, ceiling/test/deadline/style/
ARIA/message change. Reuse the existing schema child traversal and cached root-branch projections;
headless relocation and other growth probes are restored. [All measurements and retained failures](reviews/m09c-build-signals-budget.md).
Final retained source: **332 units / 38 files, 45 typecheck tasks, lint and all17 standalone budgets PASS**.
The consumer gate repeats the same numbers and fails only full. No new-source browser/full verify
pass is claimed. The owner authorized focused refactoring, not an increased cap; the hard full gate still prevents
shipping. Current-stage 76,400 is a proposal only; remaining initial Logic/Settings hooks are still
unmeasured. No commit/push, no new CI or screenshots; M09c stays open.

## Owner retains the M09c envelope — 2026-11-16

The owner selected **Option 1**, authorizing targeted behavior-preserving Build-summary refactoring
(including measured shared headless helpers) to recover the prototype's **206-byte** overage.
Every ceiling remains unchanged: UI **32,600**, builder-core **8,300**, enabled full **76,200**,
matched no-logic **29,200**, opt-in increment **7,000**. The alternative 76,500 proposal was not
accepted. Preserve every CSS rule, selector, ARIA attribute, message, behavior and assertion; disclose
moved code and all gates. Sequence: refactor and measure, targeted tests, real lazy Logic/map and
Settings links, final parity/loading/author/visual/full proof. M09c remains open.

The last pushed command checkpoint **1bfc0e79c879cf5246315abbacb3ff4e11748512** has first-attempt
[Linux Verify success, 43450039622](https://github.com/nawinisha231272-wm/formkit/actions/runs/43450039622).
This evidence applies to that SHA only, not the unpushed graph/Build draft. No CI re-run or merge.

## M09c Build signals — size STOP, 2026-11-13

New-source coherent gates: UI **32,422/32,600**, builder-core **7,393/8,300**, enabled full
**76,406/76,200 (FAIL +206)**, no-logic **29,111/29,200**, opt-in **6,362/7,000**. Root-rule
visibility fallback/priority/otherwise/inheritance crosses the full gate; metadata-only 75,827 and
count-only 76,086 pass. All other consumer/lazy/aggregate and all 17 package budgets pass. No ceiling
or accounting changed; no code moved. The new prototype is uncommitted/unpushed; implementation
stops under the owner's explicit final envelope. **182 core + nine signal units** and typecheck pass;
no new-source browser/full verify or screenshot pass is claimed. [Measured options/raw evidence](reviews/m09c-build-signals-budget.md).

Owner decision needed: retain all caps and authorize focused behavior-preserving summary refactoring/
compaction (including a measured headless helper placement, without accounting escape), or approve
76,500 full for this measured stage only. The latter is a proposal, not an applied ceiling, and
remaining Logic activation/Settings links are not measured yet. All other M09c delivery stays open.

## Property checkpoint first CI — PASS, 2026-11-13

`c7e6013c5537682b59f8015c51977a1f6f9afbfe` Linux Verify
[43443567262](https://github.com/nawinisha231272-wm/formkit/actions/runs/43443567262) is **success,
attempt 1**. Applies only to that checkpoint. The later command checkpoint `1bfc0e7` has its own
first run 43450039622 pending; M09c is not complete and no merge is authorized.

## M09c compiled authoring graph — in progress, 2026-11-13

Atomic rule commands/locks checkpoint `1bfc0e79c879cf5246315abbacb3ff4e11748512` is committed/pushed
following full pinned verify (456 units/1,770 browsers/all sizes/16 counts) and an exact **1,072-file**
non-document index audit. First Verify: [43450039622](https://github.com/nawinisha231272-wm/formkit/actions/runs/43450039622),
attempt 1, currently pending. The preceding property checkpoint's first CI43443567262 is also pending;
neither status is claimed green.

Next: expose optional frozen compiled `ruleReads` summaries for Logic/map/Build authoring, retaining
disabled-rule reads and expanded object refs without polluting data-cycle edges; freeze the root
program's graph children (the former shallow freeze left edge/dependant arrays mutable). Four new
regressions reproduce the missing summaries and mutable graph. Then Build summaries/visibility
chips and immediate Logic frame with lazy body/auto map, measuring every coherent stage against
unchanged ceilings. Private UI drafts are not applied or acceptance evidence; M09c remains open.

## M09c command/lock authoring checkpoint — full pinned PASS, 2026-11-13

Property checkpoint `c7e6013c5537682b59f8015c51977a1f6f9afbfe` is committed/pushed after full
pinned verify and an exact index audit of **1,068 non-document files**. Its first Linux Verify is
[run 43443567262](https://github.com/nawinisha231272-wm/formkit/actions/runs/43443567262), attempt 1,
currently pending; no result is inferred.

Next sequence: one immutable `UpdateLogic` rule-list command (Add/Edit/Remove/reorder/duplicate,
one `/logic` patch/history step); root-rule lock comparisons covering `all` targets/subtrees and
inherited state, allowing reads/unrelated actions; measure before UI integration; compiled graph
summaries, lazy editor/map/test pane and host/loading/visual/author proof. Commands preserve selection,
rollback on invalid references/cycles, stable command subjects and byte-identical undo/redo. New lock
regressions reproduce the missing protection (three failures/two passes) before the fix. No existing
test intent, schema format or ceiling changes.

Full frozen pinned verify now exits **0**: **456 units / 76 files / 1,770 browsers / 17 package
budgets / all consumer/lazy gates / 16 count checks**. Final UI/core/full **31,814 / 7,419 / 75,839**;
no-logic **29,111**, opt-in **6,318**, every ceiling unchanged. The **71 runtime source files** match
c7e6013, retaining its ≤1.10 production comparison. Source fingerprint is byte-identical before/after:
`c7cb385646d1c8bd64048ca9fb3724a49956ae81a2cd5650cc676ee5fd026f9f`.
[Proof and retained red/green evidence](reviews/m09c-logic-commands.md). Non-document index audit,
commit/push and new-head CI follow; no result is inferred. Rule editor/map/Build summaries, author
exercise and delivery remain open.

## State-read fix — full pinned verification and production comparison PASS, 2026-11-13

The corrected first five-pair production comparison passes all ≤1.10 edit gates: plain
100/500/1,000 ratios **1.0000/0.9935/0.9952**, legacy **0.9919/1.0051/1.0062**. Main and branch
use identical 250-edit fixtures (three warmups/nine samples), alternating order on one runner;
all processor, identity/focus and control-count checks hold. The original failed comparison is
retained separately; this follows a proven code fix, not a timing retry without a change.
Seven new exact main-derived state-read count checks and the original nine pass. Both WebKit cases
from an overlapped rebuild pass in isolation, then all 78 property browser cases pass in serial.
The failed overlap log contains disappearing dist modules/TS2307; no assertion/deadline changed.
[Complete corrected performance, counts, disclosure and full proof](reviews/m09c-property-read-fix.md).
The corrected frozen pinned run now exits **0**: **446 units / 74 files / 1,770 browsers / 17 package
budgets / all consumer/lazy gates / 16 count checks**. Its coherent UI/core/full/no-logic/increment
measurements are **31,780 / 7,188 / 75,619 / 29,111 / 6,318**, with every ceiling unchanged.
Before/after source fingerprint is identical:
`9af7d44e8a03d14fb25dfcd268ecd9b9b1ea94fe2696620db5d7efd5ea4547f1`.
Only documentation/evidence is finalized afterwards. All tested/new non-document files must match the
verified manifest in the index before commit/push; new-head CI is pending. This is a runtime
checkpoint, not M09c completion: rule authoring, dependency map, fresh author exercise and delivery
screenshots still follow.

## State-read correctness fix measurement — 2026-11-13

Reusing one state snapshot restores immutable main's exact state-read counts: plain100/500/1,000
**202/1,002/2,002**, legacy **252/1,052/2,052**, onboarding **158**, on each of 25 edits. Seven
new hard count checks and the original nine all pass. A red/green unit retains derived captions and
errors while requiring one lookup. The original failed five-pair timing experiment is preserved.

Corrected consumer sample: UI **31,780/32,600**, builder-core **7,188/8,300**, enabled full
**75,619/76,200**, no-logic **29,111/29,200**, matched increment **6,318/7,000**. The correctness
fix changes no-logic by **+50** and enabled full by **+81** relative to 29,061/75,538 within the
owner's final remaining-runtime envelope; Brotli symbol/layout changes are non-additive. It does
not move behavior or code outside accounting. All ceilings stay unchanged. Fresh paired timings
and full pinned verification remain required; nothing from this draft has been pushed.

## M09c plain-edit regression — fixing before push, 2026-11-13

The frozen pre-fix candidate passed correctness verify (444 units/1,770 browsers/all sizes/nine
counts), but its first production A/B fails plain 100/500/1,000 edit ratios **1.1639/1.2760/1.2726**.
Legacy ratios **1.0123/1.0714/1.0372** pass. The candidate is **not pushed**. [All timings/absolute ms,
proven cause and retained failure evidence](reviews/m09c-property-overlays-checkpoint.md).
fieldErrors fetched state twice for both resolved caption and errors during the live-region scan,
causing 50% extra reads. A new red/green unit verifies one snapshot; seven new browser work-count
cases use immutable main's exact plain/legacy/onboarding read budgets. The original count tests,
performance limit and every other assertion/deadline stay unchanged. Corrected timings and full
verification must pass before commit/push. Other Logic authoring/map/author exercise work remains.

## M09c property overlays — full pinned checkpoint PASS, 2026-11-12

Frozen source verification exits 0: **444 units / 1,770 browsers / all size gates / nine browser
counts**. UI/core/full **31,780 / 7,145 / 75,538**, no-logic **29,061**, opt-in **6,395**, within
the final approved runtime envelope. All 75 five-host/theme/three-browser property cases plus three
production strict-CSP/offline cases pass; no screenshot baseline changes. The SDK inventory omission
and fixture/typecheck failures are retained/disclosed; no test assertion was weakened. [Full proof,
API additions, rejected probes and remaining delivery](reviews/m09c-property-overlays-checkpoint.md).
Next: isolated production timings, index/fixture audit, verified commit/push and new-head first CI.
M09c remains open; Logic authoring/map, final performance/visuals and author exercise still follow.

## M09c pushed checkpoint CI — PASS, 2026-11-12

Checkpoint `420879478568a1717efc928badd34774040ecbab` passed Linux Verify on **attempt 1**,
[run 43293940523](https://github.com/nawinisha231272-wm/formkit/actions/runs/43293940523).
This evidence applies only to the pushed checkpoint, not the unpushed property prototype.

## Property checkpoint verification disclosure — 2026-11-12

The first full local run stopped at `SDK 0.x export inventory matches ADR-0003`: the additive
`LogicPropertyPath` type was exported/documented but missing from docs/api/sdk-0.x.json. **443 other
unit tests passed**. Add exactly that type to the inventory under ADR-0003's additive-API policy;
no test source, assertion, runtime export, threshold or deadline changes. The failed log is retained.
Focused fixture failures also remain recorded: Node Playwright needs explicit JSON loading; the
DOM fixture needed layout registration; React needed one stable engine plus explicit controlled
initial data. Corrected fixture setup only; all 75 host/theme/three-browser property checks and
three production CSP/offline checks pass. Full verification restarts on the corrected inventory.

## Property-overlay hardening measurement — 2026-11-12

Coherent consumer build: UI **31,780/32,600**, builder-core **7,145/8,300**, enabled full
**75,538/76,200**, matched no-logic **29,061/29,200**, opt-in **6,395/7,000**. Relative to the
owner-reviewed prototype 75,493/6,300, full rises **45** and opt-in **95** for property-only
processor invalidation, repeated scalar/pattern parsing reuse and preservation of static submission
constraints under display-only rules. No-logic/UI remain unchanged; marginal compression deltas are
not additive. All protected behavior and package/lazy ceilings stay unchanged. Three added
100/500/1,000-field property-rule work checks retain the original state-rule assertions and expect
one property expression, bounded indexed work and zero unrelated rules. A regression proves no
reprocessing of unchanged legacy value dependants. Invalid-property recovery, safe config/metadata
isolation and stale async validator cancellation have targeted tests; complete verification follows.

## Owner final M09c runtime envelope — accepted 2026-11-12

The owner accepted the property prototype's measured feature costs: matched no-logic **29,061**
(+164 from 28,897), opt-in increment **6,300** (+924 from the preceding 5,376 sample), enabled
builder full **75,493** (+968), UI **31,780**, builder-core **7,167**. Brotli deltas are not additive.
The root FormSession validation path must read an optional resolved compiled entry, and the generic
renderer shell/error-label path must read optional `FieldState.resolvedNode`, so the same renderer
supports legacy and logic-enabled sessions. Trusted built-in capability declarations are retained.
No-logic consumers still contain no root-rule execution or rule meta-schema; only bounded optional
dispatch and trusted model metadata remain. Four rejected compaction probes remain recorded.

Final preapproved **remaining-runtime** envelope: matched no-logic **29,200**, matched opt-in
increment **7,000**, logic-enabled builder full **76,200**, builder UI **32,600**, builder-core
**8,300**. These cover remaining setProperty/effects/async-call/Node timeout/cancellation work,
superseding the earlier feature/correctness-only caps below. Record each actual rise and cause;
above any maximum STOP with measured options. Package/lazy limits, no-logic full 68,500 and all
correctness, deterministic work-count and ≤1.10 plain/legacy edit-ratio gates remain unchanged.
The equality/+1-byte policy tests retain their intent and now test these explicit owner limits.
This approval resolves the size STOP; browser/CSP/performance/full verification and delivery remain
pending. No unverified feature source has been pushed, and M09c remains open.

## Historical M09c property prototype — resolved size STOP, 2026-11-12 (uncommitted)

This historical request is resolved by the owner approval above; its original STOP wording remains
for audit, not as an outstanding blocker.

The coherent draft passes **225 targeted unit/conformance tests**, including the new property
security, immutable/revert/priority, unrelated-work and browser-session/Node-validation tests.
No existing assertion was changed. Rating initially exceeded its authoring-line check; shared
explicit capability metadata plus local config destructuring restore **29** meaningful lines and
preserve its controls, messages/ARIA and unchanged test. No feature source has been pushed.

Best measured UI/core/full **31,780 / 7,167 / 75,493** pass 32,600 / 8,300 / 75,700. Matched
no-logic **29,061/28,897** is **+164** over; opt-in increment **6,300/6,000** is **+300** over.
This is a new feature, so it cannot use the correctness-only reserve, and it is also above the
owner's 29,000 maximum. Four measured normal compactions grew no-logic or enabled bytes and were
restored; no CSS, selector, ARIA, message, test or behavior was removed. No ceiling changed.
[Concrete proposal, all deltas and rejected probes](reviews/m09c-property-budget-question.md).

STOP for owner decision: approve the measured new-feature ceilings 29,061 and 6,300 (all other
ceilings unchanged), or keep existing limits and review a deeper opt-in capability/bridge redesign
before implementation. The latter has not been prototyped or assigned invented byte figures.
The draft still needs additional metadata/browser/CSP/performance and full verification; no M09c
READY or PR/merge approval is claimed. Last pushed verified checkpoint remains `4208794`.

## M09c property overlay prototype — plan, 2026-11-12

Next ordered work: optional trusted model/config logicSettable metadata and safe canonical property
bindings → indexed immutable per-session property contributions/revert/error retention → shared
browser/Node validation and renderer/native resolved configuration → exact work/identity/security
regressions and consumer measurement before delivery. Reuse existing wire actions/Expr; no form JSON
change, structural/prototype writes, executable metadata, implicit network or model mutation.

The new feature must fit no-logic **28,897** (cannot use correctness-only margin), opt-in **6,000**,
UI **32,600**, builder-core **8,300**, enabled full **75,700**, and unchanged package/lazy ceilings.
Current actuals are 31,780 / 7,168 / 74,525; matched no-logic 28,897, opt-in 5,376. Measure a coherent
prototype, compact normally if needed, and stop with measured options if the contract cannot fit.
Pushed correctness/lifecycle checkpoint is `420879478568a1717efc928badd34774040ecbab`; its first CI
[run 43293940523](https://github.com/nawinisha231272-wm/formkit/actions/runs/43293940523) is pending.
This plan makes no implementation PASS claim. No additional feature is pushed without pinned verify.

## M09c correctness/lifecycle checkpoint — full pinned PASS, 2026-11-12

Frozen `pnpm verify` exits0: **414 units / 1,692 browsers / all size gates / nine counts**.
UI/core/enabled full **31,780 / 7,168 / 74,525**; no-logic **28,897**, opt-in **5,376**.
No ceiling, baseline, assertion intent or deadline changed. Persistent calculation-error regressions
and all-host effects lifecycle now pass; [full proof/disclosed failures/timings](reviews/m09c-calculation-errors-checkpoint.md).
The old25-edit exceedances and longer250-edit diagnostic remain retained separately; final-source
performance delivery still pending. Package/index audit and first new-head CI follow before any
completion claim. Next: property overlays, commands/locks, real lazy Logic/map and final delivery.

## M09c framework effect lifecycle — focused PASS, 2026-11-12

Plan: use the same effects fixture through real React/Angular form adapters; assert current callback,
Angular provider/output parity, after-update focus, retained input, immutable invocation data and
destroy cancellation in all five themes/all three browsers. Preserve ordinary example behavior.
**30 focused browser checks PASS**, including React StrictMode/latest-callback and Angular output.
New tests and self-hosted `?effects&theme=<name>` example paths; no new public API or baseline change.
The shared fixture is example-only and excluded from the consumer gates. Typecheck PASS (45 tasks).
The earlier strict-number demo spread and new heterogeneous registration loop exposed TypeScript
errors, corrected without changing assertions; the first full run stopped at typecheck and is not
claimed green. Full frozen verification follows the combined correctness/lifecycle source.

Effects checkpoint `4c0964cbd41139f5af146201a1cbda9d9fd77b6c`: Linux push Verify **success,
attempt 1**, [run 43246771450](https://github.com/nawinisha231272-wm/formkit/actions/runs/43246771450).
This result applies only to that pushed SHA; the current correctness/lifecycle draft is unpushed.

Fresh five-pair production edit timing on the calculation-error source retains all original results:
plain 100/500/1,000 ratios **1.0000 / 1.1121 / 1.0139**, legacy **1.1049 / 1.0079 / 1.0175**.
The two above 1.10 are **not a performance PASS**. No assertions, processor counts or deadline changed.
An extended 250-edit batch comparison is investigating the short-sample observations; final performance
acceptance remains open, separate from correctness CI. No prior measurement is relabeled current green.
Extended 250-edit comparison completed: plain 100/500/1,000 paired median ratios
**0.9958 / 1.0027 / 0.9861**; legacy **1.0901 / 0.9982 / 0.9850**. All are ≤1.10 on the
same frozen runtime, without a product change between experiments. This longer-batch diagnostic
reduces short-sample sensitivity; it does not erase the two original exceedances or establish their
cause. Preserve absolute times and every pair; final M09c delivery timing must be refreshed again.

## M09c persistent calculation errors — correctness checkpoint, 2026-11-12

Plan: retain invalid active calculation diagnostics per target/session, clear only on recovery,
inactive contribution, allowed explicit override or reset; prove zero unrelated evaluation and
protected-value browser/Node rejection. Then resume property overlays and authoring. The strict
numeric-adapter reproduction fails on exact pushed 0ac and effects head, without changing an adapter
contract. An unrelated edit previously erased the error and allowed browser submission.

The fix stays entirely inside opt-in core/logic. Four new unit regressions pass; all 173 targeted
core/validation tests pass. The new browser test initially assumed Node could infer the absence of a
prior client override. That **new assertion was wrong** under the accepted allowOverride policy:
Node accepts supplied canonical overrideable values, while the browser retains its known failed
calculation until an actual override/recovery. Corrected only that new Node assertion to the accepted
policy; retained protected-value rejection, browser failure, input identity and all recovery checks.
Original failed logs are retained. No existing test assertion, threshold or deadline changed.

Current measured consumer set: UI **31,780/32,600**, builder-core **7,168/8,300**, enabled full
**74,525/75,700**, matched no-logic **28,897/28,897**, opt-in **5,376/6,000**. Versus effects head:
UI +0, core +39, full +88, no-logic +0, opt-in -20 (marginal Brotli figures are not additive).
The **74,525** full measurement first uses the owner's preapproved remaining-runtime allowance above
74,500, for persistent calculation diagnostics/recovery; no ceiling was changed. The unused no-logic
correctness margin remains unused. Targeted/full verification and commit evidence follow; this entry
claims no completed M09c or delivery approval. No visual baseline changed.

## M09c effects checkpoint — full pinned PASS, 2026-11-12

Frozen-source `pnpm verify` exits **0**: **410 units / 1,656 browser / 17 package and all consumer/lazy
size gates / nine runtime counts**. Source fingerprint unchanged before/after. Current consumer
UI/core/enabled full **31,780 / 7,129 / 74,437**; matched no-logic **28,897**, opt-in **5,396**.
All approved gates pass, with correctness-only unused maximum 29,000 reserved from new features.
[Complete checkpoint/proof](reviews/m09c-effects-checkpoint.md); failed/interrupted local runs and
all rejected probes remain preserved. No baseline changed. Commit packaging audit and push/first
new-head CI follow; this is not completed M09c or a PR/delivery/merge approval.

Next correctness fix is already reproduced on exact pushed 0ac and current source: invalid
continuous-calculation diagnostics disappear after an unrelated edit, allowing browser submit while
Node rejects. Keep that error until recovery/inactive calculation/allowed override, with per-target
cached state and no unrelated rule work. Then property overlays and all authoring/map work remain.
Dedicated React/Angular effect lifecycle and fresh effects-source edit A/B timing remain pending.

## M09c compatibility gate resolved; final effects proof — 2026-11-12

Owner approved matched no-logic **28,897** (+45 for the empty custom Button regression). Enforce
that measured ceiling. Standing permission permits correctness/regression fixes only to raise it
as needed up to **29,000** (main +768), recording every cause; **new features cannot use this
margin**. Above 29,000 stop with measured options. All other gates stay unchanged, including
75,700 full for remaining runtime and ≤1.10 edit ratios.

Current final sample: UI/core/enabled full **31,780 / 7,129 / 74,437**; no-logic **28,897**;
opt-in **5,396**. The guard is +45 no-logic/+6 full versus the approved effects sample; no enabled
full growth above the former 74,500 has yet been used. Final focused proof PASS: **171 units / 51
browser checks** (all three browsers; includes the preserved empty-event behavior). The policy
constant and equality/+1 rejection test track the owner's exact 28,897 limit, retaining every
assertion. Full pinned verification begins afresh on the frozen source before commit/push.

## M09c legacy empty-Button compatibility — 2026-11-12 (historical size stop, resolved above)

The owner-approved 28,852/75,700 limits are enforced, with the one-byte policy-test guard retained.
The restarted full proof passed **410 units** before an independently identified compatibility bug
caused a deliberate interruption (273 browser passes, one interrupted, exit 130). A valid custom
Button event may be empty; the new bridge threw before legacy of-action delivery. A new three-browser
reproduction failed identically with "Logic event requires a nonempty name"; the corrected bridge
skips only the empty name and retains the public API's strict guard. No wire/expectation changed.

Best corrected measurement: UI **31,780/32,600**, builder-core **7,129/8,300**, enabled full
**74,437/75,700**, no-logic **28,897/28,852** (+45), opt-in **5,396/6,000**. Full +6 versus the approved
effects sample is the compatibility guard (all marginal Brotli figures, not additive). All other
measured gates pass. Rejected compactions (node alias, submit capture, context reuse, opt-in Button
routing and opt-in event snapshot) are restored and retained in the evidence. No failing source was
committed/pushed, no CI rerun or M09c completion is claimed. Final targeted compatibility proof is
being collected; the exact no-logic decision is pending below. Do not increase any ceiling implicitly.

## M09c effects gate resolved by owner — 2026-11-12

Owner approved matched no-logic **28,852** (+20), and preapproved enabled builder full growth up to
**75,700** for remaining M09c runtime. Enforce both; UI **32,600**, builder-core **8,300**, matched
opt-in **6,000**, package/lazy/count/correctness and edit ratios stay unchanged. Current actual full
**74,431** remains under the former 74,500; its +1,210 versus pushed 73,221 comes from effects,
immutable snapshots, async/Node timeout/cancellation, messages and host delivery. Future actual rises
and causes will be recorded, with a stop above 75,700. See ADR-0022; historical failed probes remain.

Disclosed policy-test correction: the first full local proof passed 409 checks but failed the limit
constant assertion because it still expected 28,832. Update only owner-approved equality to 28,852
and one-byte rejection to 28,853; the one-byte regression/implementation-leak assertions remain.
The failed local log is retained; no push or CI rerun. Full verification starts afresh after this fix.

Continue: full pinned verify the coherent effects checkpoint → include every tested source/fixture
in the commit and push → property overlays and remaining runtime → commands/locks and lazy authoring/map
→ all-host/performance/author/visual delivery. The size stop below is historical and resolved by this
explicit owner decision. M09c remains open; no implementation PR/merge/M09d claim.

## M09c effects consumer-size stop — 2026-11-12 (unpushed draft)

**BLOCKED at the matched no-logic gate:** final proven consumer set is UI **31,780/32,600**,
builder-core **7,180/8,300**, enabled builder full **74,431/74,500**, matched no-logic
**28,852/28,832** (+20), opt-in increment **5,284/6,000**. No ceiling changed. Kept normal
compactions share expression bindings, move event bookkeeping into opt-in runtime, place DOM events
in Element and cache child traversal; all size-growing probes were discarded. Complete ledger and
[measured stop/evidence](reviews/m09c-effects-size-stop.md) include rejected probes and failed test logs.

The effects draft implements immutable batches, trusted async calls after publication, default/custom
Node timeouts, reset/dispose cancellation, typed host delivery and Button events. Final targeted checks
PASS: 169 core/validation units, 48 three-browser effects/parity checks, 27 build/45 typecheck tasks,
lint and 17 package budgets. DOM five-theme and Element light/shadow lifecycle are tested; dedicated
React/Angular effects lifecycle, property overlays and authoring/map remain pending. No full pinned
verify, draft commit/push/CI, delivery or screenshot PASS is claimed. Pushed checkpoint 0ac0241 remains
green on first-attempt Linux Verify. Await the size decision below before further implementation.

## M09c effects/lifecycle — 2026-11-12 (plan and implementation in progress)

Prior runtime checkpoint **0ac02419b086089c79b096f52c22d1fbe17c66de** is green on Linux,
[Verify 43103737774](https://github.com/nawinisha231272-wm/formkit/actions/runs/43103737774),
**attempt 1**, success. The incomplete 561050f run remains cancelled, not a success/rerun.

Next ordered tasks: typed effect batches and trusted function dispatch; defer invocation until state
publication; immutable invocation data/args/event payload; reset/dispose cancellation; Node-only
availability and default 5 s timeout with diagnostics; host focus/emit/refresh delivery and browser
regressions. Then property overlays, commands/locks/history and lazy Logic/map authoring. Measure
matched no-logic and opt-in/full closures after the coherent effect prototype before shipping.
No ceilings, existing assertions, form JSON, pure expression calling convention or legacy path change.
Full pinned verify precedes each push; compare all tested files with the index before committing.

## M09c scheduling and owner-corrected replay — 2026-11-11 (working checkpoint)

**Push packaging correction:** checkpoint 561050f accidentally omitted four new JSON fixtures that
were present during the successful native proof. The post-push untracked-file check caught this;
[push run 43099911940](https://github.com/nawinisha231272-wm/formkit/actions/runs/43099911940) was
cancelled, not passed or rerun. The fixture-only corrective commit includes all four files and is
verified again with full pinned PASS: **398 unit / 1,632 browser / all size gates / nine counts**.
The tested source fingerprint is unchanged throughout the corrective run. Future pre-push checks compare the complete tested
source manifest with the staged/committed tree so untracked implementation/test fixtures cannot be
omitted. No CI success or completed delivery is inferred for the incomplete head.

Focused current-draft proof: **43 targeted unit / 158 core+validation / 27 three-browser** checks pass.
Consumer UI/core/enabled full **31,780 / 7,161 / 73,221**; matched no-logic **28,812** and opt-in
**4,217**, all within unchanged gates. Five isolated alternating runtime A/B pairs pass all six
plain/legacy 100/500/1,000 fixtures; worst paired ratio **1.0283** (500 legacy). Exact processors,
focus/identity and leak checks pass. [Checkpoint and evidence](reviews/m09c-runtime-replay.md).
**Full pinned verify PASS, exit 0: 398 unit / 1,632 browser / all 17 package and every consumer/lazy
gate / nine exact runtime counts**. Source fingerprint identical before/after; no baseline changed.
[Full proof](reviews/m09c-runtime-replay-evidence/verification.json). First-attempt new-head push CI
remains pending; this is a verified runtime checkpoint, not completed M09c delivery.

Implemented the owner's replay correction in spec 11/ADR-0022 and related specs/READMEs. Load values
initialize once and remain editable; Node replays state, continuous calculations and submit writes,
without rerunning load values or effects. Protected calculated targets reject setValue/clear at
compile, including otherwise lists/all triggers; explicit allowed overrides remain editable and
validate their submitted constraints. Replay policy is entirely in the opt-in program capability,
with a private per-validation session; no new host option, form JSON or legacy no-logic policy.

Additional scheduling checks preserve later wire-writer priority despite dependency evaluation order
and keep per-action reads from creating false cycles across a sequential action list. Conflict
warnings now distinguish the written property and include competing value writers. The same value
normalization, hidden clearing, single settled patch and indexed work guards remain. A follow-up
regression proved that reverting an inactive higher writer must not reserve priority over an active
lower writer. Fixed for both edge assignments and continuous calculations, with one resulting patch.
The initial full proof was deliberately interrupted after this clear product repro; its partial
results are preserved, not claimed as a full pass. Further action-order regressions proved that legacy calculations must settle between sequential
value actions and root dependency changes must expire allowed user overrides, matching public
setValue semantics. Both now pass with one published patch. Added overrideInvalidations=0 to the
existing indexed state fixtures; no prior metric increased. A second full proof was deliberately
interrupted after those independent reproductions (390 units passed, browser partial). No partial
run is counted as a full PASS. Both replay/calculation contract questions are now resolved by the
owner; the final full proof follows the combined-calculation implementation below.

Disclosed test changes: the Node prototype's old authoritative targets `invoice/receipt/total` now
check only `receipt/total`, with an explicit assertion accepting the editable invoice initializer.
The schema projection test switches its server-filled writer from load to submit. These changes
implement the owner's explicit reversal, not a relaxed forgery check. The old core normalization
regression is renamed from authoritative normalization to failed load initialization; all its error
assertions remain. New replay/conflict cases cover the original A→B mismatch, explicit override
constraints, clear initializers, original-program isolation and all four trigger kinds. Browser
parity cases now pass on the current draft in Chromium, Firefox and WebKit: **27/27** via
`playwright test tests/e2e/logic-prototype.spec.ts`. Focused owner replay/scheduling/calculation and
count-baseline tests pass **43/43**. These are focused checks, not a full verify. Full pinned verification now passes for this runtime checkpoint; commit/push and first-attempt new-head CI follow.
Calculation precedence now follows the owner's position-zero decision: the field formula is the
fallback; active root formulas fold in wire order; allowOverride governs the combined value in the
browser and Node. The four requested parity cases pass (active 3, inactive 2, accepted editable 99,
rejected forged protected 99), including submitted override validation. New tests also cover invalid
root results, sequential root-calculated dependencies, no-formula revert/none, and restoring a
hidden field's default when its root formula is inactive. Both original question reproductions and
rejected recommendations remain preserved; no extra client canonicalization was added.

Disclosed new-test correction: the action-order browser test subscribed before moving focus from
Derived to Source, so its one-edit count included a blur patch (18 passed / 3 failed). It now focuses
Source before subscribing. The exact one-patch assertion is unchanged; the final 27-case three-browser
run passes. Original failing log is retained with the other interrupted proof logs.

No M09c delivery or M09d claim; effects/property overlays/async, authoring and map remain ahead.

## M09c enabled budget approved; pay-for-use tightening — 2026-11-11

**Foundation Linux push Verify PASS**, first attempt, at **2eb031278bc9473638cf9564d474b4345f37bdf3**:
[run 43048423537](https://github.com/nawinisha231272-wm/formkit/actions/runs/43048423537), completed
2026-11-11 16:06:14 UTC. **373 unit / 1,608 browser / all size gates / nine runtime counts**.
No rerun. This correctness run covers the pushed foundation, not newer local scheduling/schema
changes. No PR/advisory run or final M09c delivery approval is inferred. The replay question is now resolved by the owner below; runtime implementation continues. No merge/M09d.

Foundation committed/pushed as **2eb031278bc9473638cf9564d474b4345f37bdf3** after full pinned PASS;
[push Verify](https://github.com/nawinisha231272-wm/formkit/actions/runs/43048423537) passed attempt 1 (link/evidence above). No rerun, merge or completed M09c claim. Subsequent local scheduling/
annotation work is uncommitted and is not covered by that CI run.

Next runtime checkpoint: topological rule scheduling settles legacy calculations between rules;
actual-value filtering prevents unchanged legacy results/cleared hidden writes from firing edges.
Added generated-composite reference coverage, dynamic submission-schema annotations and hard rule
count evolution checks. The temporary prototype interleave guard test is explicitly upgraded:
**before** compile false + `unsupported-logic-interleave`; **after** compile true + exact resulting
data and one StatePatch in both rule orders. No legacy expectation changed. Added sourceChecks=1 and
valueChecks=0 to the existing indexed state fixtures, without increasing any prior metric. Full
verification of this next checkpoint remains pending; effects/property overlays/async and authoring
remain open.

**Foundation full pinned verification PASS**, exit 0: **373 unit / 1,608 browser / 17 package
budgets plus every consumer/lazy gate / nine existing runtime counts**. All three browsers and
native visual comparisons pass; no baseline changed. Before/after source fingerprint is identical
(`9b577b4e986ea42634eab0bf2946c19aa8adb5c07ea3a9796ffae35e3607e380`), Node 22.22.3 /
pnpm 10.10.0 / frozen install, Low Power Mode 0 and command-lifetime caffeinate. Root count fixtures
are included in unit tests. Canonical bytes remain 31,780 / 7,217 / 71,509; matched no-logic 28,804,
opt-in 2,767. [Proof](reviews/m09c-pay-for-use-evidence/verification.json). Commit/push and first-attempt
foundation CI follow; **M09c remains open**, with runtime and all authoring/map delivery work ahead.

Owner approved **74,500 logic-enabled builder full / 32,600 builder UI / 8,300 builder-core**.
Implement these alongside two hard matched-form gates: **28,832 no-logic** (main 28,232 +600)
and **6,000 opt-in increment**. Keep no-logic full 68,500, all runtime/lazy ceilings, correctness
and ≤1.10 edit acceptance. The prototype review below is historical; its pending decision is resolved.

Pay-for-use extraction checkpoint (unpublished): canonical UI/core/enabled full **31,780 / 7,217 /
71,509**; matched no-logic **28,804** (+572 versus immutable main), enabled **31,571**, increment
**2,767**. All accepted consumer/lazy gates pass. Wire metadata and execution are absent from the
no-logic output; enabled output includes both. No accounting boundary changed. Kept: pure full-schema
factory, separate structural compiler primitives, opt-in store/provenance/error bridge, direct rank
access and opt-in cycle descriptions. Discarded shared validation-result collection: it grew no-logic
28,853→28,905 (+52). Exact candidates remain in local evidence. Runtime A/B after extraction: all six
median paired edit ratios ≤1.10; worst **1.091** (100-field plain fixture), five alternating pairs,
absolute timings recorded. This is a local checkpoint, not full verify or CI PASS.

The unchanged **30,000 core package** file budget now counts both published root and opt-in logic
assets together; it does not give each asset a separate 30,000 allowance. No new runtime dependency,
test expectation, threshold or deadline change. The full pinned foundation proof above now passes.

Ordered work: split full rule metadata/validation from structural compiler primitives and move
rule-only store/provenance/diagnostic handling into the opt-in capability → verify actual no-logic
bytes and fail-closed guards → complete indexed scheduling/state/effects/async Node lifecycle →
commands/locks/history, initial Build summaries, lazy Logic/test and post-interactive map →
host/theme/CSP/offline/assetBase/onboarding and fresh author exercise → targeted visuals, full pinned
verify, push and first-attempt CI. No merge or M09d. Risk: no-logic schema/session overhead; if the
28,832 target cannot be met without violating contracts/performance, stop with measured options.

## M09c prototype budget review — 2026-11-10

**STOP at the planned numeric enabled-closure owner gate; no implementation push.** The uncommitted
`m09c-logic-rules` prototype now has safe schema/migration, opt-in registration, indexed state/value
rules, representative browser/Node replay and deterministic counts. Final consumer **UI 31,780 /
builder-core 7,212 / enabled full 71,036**. Accepted M09c UI/core maxima are 32,600/8,300; the actual
builder always registers logic, so its full closure needs the still-unapproved enabled ceiling.
The unchanged historical gate exits 1 solely at 71,036 > 67,700. Propose **74,500 enabled full**,
retaining 68,500 no-logic full, all package/lazy caps and distinct matched-consumer accounting.
This is a request, not a granted cap or final implementation forecast.

Matched form consumers: immutable main 28,232 → draft no-logic 29,395 (+1,163); same draft with
registration 31,306 (+1,911 opt-in). The execution body is absent from no-logic builds. Runtime
edit timing against immutable M09b+ main passes ≤1.10 at 100/500/1,000 fields for both no-logic
and legacy-condition fixtures: worst median paired ratio **1.022**, five alternating pairs.
Three new exact indexed-rule fixtures prove zero unrelated candidate/condition/writer work and
one affected rule, alongside all nine unchanged processor/DOM/CSP count checks.

Final-source build/typecheck, **369 unit checks**, three-browser prototype parity/identity/axe and
all **17 standalone package budgets** pass. Existing tests, expression evaluator, shared Expr
meta-schema, thresholds and deadlines are unchanged. Full pinned verify/Linux/implementation CI
remain pending this owner gate; no prototype commit/push/PR, M09c completion or M09d work.
Effects/setProperty and interleaved root→legacy calculation→root scheduling explicitly fail closed
in this partial runtime. Complete them, annotations, host delivery/async lifecycle, authoring/map,
five-theme proof and final delivery after the budget decision.

[Measured proposal, timings, work, API additions and remaining scope](reviews/m09c-runtime-prototype.md);
[raw evidence and reproduction](reviews/m09c-prototype-evidence/README.md).

## M09c prototype started after amended plan merge — 2026-11-10

[PR #18](https://github.com/nawinisha231272-wm/formkit/pull/18) merged at **2026-11-10 19:22:34 UTC**
as `dcb7550c7990f57a789b4adc9a3563bd9059c221`, from verified head
`391338d74d51081850659383587be7e102417cb6`. Immediately before merge, head and clean mergeability
matched; [PR Verify](https://github.com/nawinisha231272-wm/formkit/actions/runs/42876499383),
[push Verify](https://github.com/nawinisha231272-wm/formkit/actions/runs/42876492548) and separate
[advisory timings](https://github.com/nawinisha231272-wm/formkit/actions/runs/42876499586) all succeeded
on **attempt 1**. No rerun. Full pinned native proof PASS: **345 unit / 1,605 browser / 36 size / nine
runtime count checks**. UI/core/full **31,769 / 7,120 / 67,674**, unchanged; power snapshot OFF,
unchanged WebKit keyboard task 15.7 s. Controlled isolated comparison: on 16.3 s/off 13.9 s; not causal
proof. [Evidence and preflight](reviews/m09c-local-power-preflight.md).

Implementation branch: `m09c-logic-rules`. Ordered prototype work: safe root wire/meta-schema and
fail-closed missing-logic → opt-in registration/compiler/session hooks with legacy path unchanged →
representative indexed execution/Node parity and deterministic work → matched consumer/builder sizes
and isolated paired timings → **owner gate for numeric enabled-closure ceiling before shipping**.
Then complete remaining runtime/effects, authoring/map and delivery only after that gate. Risks remain
root-entry byte cost, Node replay/async lifecycle and legacy performance. No prototype acceptance,
new size measurement, root-rule count or timing PASS is claimed yet; no M09d work.

## M09c plan accepted with amendments — 2026-11-10

Local verification follow-up (owner authorized, 2026-11-10): add a read-only macOS power preflight
before browser runs, recording active Low Power Mode, display/idle sleep, source and prevention
assertions in the verify log; warn without changing settings/deadlines/retries. Tests cover macOS
on/off/unknown and non-macOS behavior. The first amended native proof failed the unchanged WebKit
keyboard author task at 30 seconds (341 unit and 1,604 browser checks passed); its isolated diagnostic
passed in 16.3 seconds with the same assertions/deadline. Runtime and test sources then matched main
exactly. Both power profiles reported Low Power Mode on, so reduced power is a hypothesis, not a
proven cause. Owner requested an off-state controlled comparison then full pinned verify. The owner then disabled Low Power Mode on the active AC profile: `pmset -g` reports 0. The same
isolated DEBUG task passed in 13.9 seconds versus 16.3 with power saving on; this single, unrandomized
comparison does not establish causation. Preflight tests (four), typecheck and lint pass. Preserve the
failed proof and do not push until full verification passes. See the [power evidence and proof protocol](reviews/m09c-local-power-preflight.md).

Owner accepted ADR-0022/PR #18 with amendments. Update ADR/specs 01/02/03/04/07/11 and milestone,
verify pinned/frozen, push, then merge **only on first-attempt green CI at the amended head**. The old
c85e67a PR/push Verify runs (42722192954 / 42722184210) and advisory 42722192996 succeeded attempt 1;
those old-head results do not approve the next commit. Plan PR adds only the owner-requested local power preflight alongside the plan; size gate scripts still
use M09b+ limits until the approved implementation introduces the new consumer fixtures/gates.

Accepted: preserve legacy root-core execution; opt-in **@ourform/core/logic** at createEngine and in
customer Node; **missing-logic** if root logic lacks registration; builder always registers. Root
runtime (edge actions, otherwise/revert/cascade/effects/events/provenance) must not enter no-logic apps.
Map auto-fetches separately **after interactive Logic mount**, with pane loading/Retry; idle import
never fetches it. State always enforced server-side; calculations/load/submit assignments authoritative;
change/event assignments editable/not forgery. Typed StatePatch effects/session event API accepted;
Node call timeout configurable/default 5 s with diagnostics, dispose/destroy cancels pending work.
All Form.io import moves to post-1.0 backlog, including the proposed narrow helper.

Accepted maximums: **UI 32,600 / builder-core 8,300 / no-logic full 68,500** (≤+826 against historical
67,674 full baseline). **Logic-enabled ceiling pending measured prototype/owner approval**, expected
≤6,000 over matched no-logic. Report actual builder as enabled, genuine matched form consumers and
historical measurements distinctly; no relabeling/externalizing required code. Logic/map 10,000 each,
all aggregate/other lazy/runtime-package caps unchanged. The original unconditional 75,700 full
proposal is superseded, not approved. ≤1.10 edits applies to both no-logic and legacy-condition fixtures
at 100/500/1,000 fields with deterministic actual rule-work counts and isolated paired timings.

After plan merge: opt-in runtime prototype/hooks → measured consumer/package/loading/work/timing
report → **STOP for enabled-closure budget approval before shipping** → complete runtime/parity and
hosts/commands → lazy Logic/map → five-theme/author/verify/CI → **owner delivery gate**. No M09d.
Risk: preserve comparable consumer accounting as builder becomes always logic-enabled; maintain
legacy performance and async timeout/cancellation without contaminating the root entry.

## Historical M09b+ merge and original M09c proposal — 2026-11-09

**M09b+ APPROVED and MERGED.** The owner explicitly approved screenshots and delivery at
`a9899587bd9369589e2cc9729dbc73238c33e7df`. Immediately before merge, PR #16 still had that head,
was clean/mergeable, and both correctness runs were green on **attempt 1**. Merged at
2026-11-09 22:56:59 UTC as `cd6d0b679027da328da9f5e4f63480437d6c765b`:
[PR #16](https://github.com/nawinisha231272-wm/formkit/pull/16),
[PR Verify](https://github.com/nawinisha231272-wm/formkit/actions/runs/42708009167),
[push Verify](https://github.com/nawinisha231272-wm/formkit/actions/runs/42707997025).
[Advisory timings](https://github.com/nawinisha231272-wm/formkit/actions/runs/42708009735) also
succeeded on attempt 1; timings are separate from correctness. No workflow was re-run to get green.
The merged baseline is **31,769 / 7,120 / 67,674** against **31,800 / 7,300 / 67,700**;
341 unit / 1,605 browser / 36 size / nine runtime count checks passed locally and on Verify.
Historical pending/no-merge entries below describe earlier checkpoints and are superseded by this approval.

**M09c PLAN ONLY**, branch `m09c-logic-plan`. Implementation, changed budgets and M09d are not
started. [Milestone plan](milestones/M09c.md),
[proposed ADR-0022](adr/0022-logic-engine-and-authoring-plan.md).

Ordered work after owner plan approval: settle wire/edge-replay/effect/import contracts → schema and
indexed headless execution → browser/Node parity and host effects → atomic rule commands/initial
Build badges → lazy Logic authoring/test panel → separately opened compiled dependency map → consumer
size/loading and runtime performance/count checks → five-theme axe/visuals, fresh author trial,
full verify/first-attempt CI → owner delivery gate. Risks: editable edge values versus authoritative
Node replay, async effects, rule priority/revert/cascades, minimal initial headroom and map loading.

Allowance proposal (unmeasured new code, **not approved/enforced**): UI **32,600** (+800 ceiling),
builder-core **8,300** (+1,000), full initial **75,700** (+8,000). Maximum growth from the measured
baseline: +800/+1,000/+8,000; no change to core's existing 30,000-byte package ceiling or other runtime
package budgets. Logic/map retain 10,000 each, JSON 8,000, union 28,000, Settings 8,000 and union
with Settings 36,000. All other lazy limits remain. ADR-0022 contains attribution and measurement
scope; present code/scripts retain all M09b+ ceilings.

Runtime acceptance: form edits ≤1.10× immutable merged main at 100/500/1,000 fields, with absolute ms,
paired isolated-runner production measurements and unchanged advisory CI policy. Extend exact hard
work counts for indexed rule conditions/actions/writers/edges/effects/cascades, including zero unrelated
work; preserve old processor/DOM/patch/render expectations. No new implementation count/timing PASS
is claimed. Stop at the plan PR for owner review before any M09c code.

- **2026-11-09 final local owner-follow-up proof PASS:** pinned frozen install/verify exits 0: **341 unit / 1,605 browser / 36 size / nine runtime count checks**. Final UI/core/full **31,769 / 7,120 / 67,674**, fixed ceilings **31,800 / 7,300 / 67,700**, native/Linux identical; delta from cc05111 **+36 / −48 / +17**. Kept focus compaction **+39 / −103 / −52**; growing request-object probe discarded. Linux 15 focused + 50 menu/selection visual + nine completed-loading checks PASS. Only requested 43 host PNGs changed; 429 unchanged. 500-field index 13.900 ms advisory/500 visits/cached; bulk Delete/Move/Required 500/one publication/one history. Three old stale-Loading expectations explicitly corrected for the owner's new behavior; ordinary expiry tests retained. [Canonical proof and review](reviews/m09b-plus-owner-followup.md). Current-head first-attempt CI is linked in PR #16/final report after push. No merge; owner re-review required.

- **Historical 2026-11-09 approved-compaction checkpoint:** shared the identical theme success/failure focus-restoration callback, removing no behavior, CSS, selector, ARIA, message or test. UI/core/full **31,769 / 7,120 / 67,674**, fixed ceilings **31,800 / 7,300 / 67,700**. Delta from blocked candidate **+39 / −103 / −52**; rejected unique-request-object probe grew **+47 / +104 / +50** and was discarded. Full verification/new-head first-attempt CI and owner review remain pending. [Ledger and review](reviews/m09b-plus-owner-followup.md).

- **Historical 2026-11-09 size STOP, resolved by approved compaction below:** complete loading cleanup (including lazy themes) measures **31,730 / 7,223 / 67,726** against **31,800 / 7,300 / 67,700**; full is **26 bytes over**. Fifteen focused native browser cases pass; no push/new CI. Owner authorization for targeted announcement/theme bookkeeping compaction is pending under the standing no-more-byte-hunting rule. Full verify was interrupted for the discovered theme path after 341 unit/131 browser passes (exit130); it is not PASS.

- **Historical pre-theme follow-up checkpoint:** focused context/loading browser matrix PASS (9 native + 9 pinned Linux); runtime counts PASS (9 on each platform); same-workload production A/B edit ratios within 10% of main (native worst 1.008×, emulated Linux worst 1.063×). Form-runtime CSS writes caused the prior advisory slowdown; unchanged declarations now write zero times per edit. Only the requested 43 host images re-recorded with pointer parked; 429 unchanged. UI/core/full **31,746 / 7,209 / 67,699**, fixed ceilings **31,800 / 7,300 / 67,700**. Full pinned verify/new-head CI pending; do not merge. [Focused owner review](reviews/m09b-plus-owner-followup.md).

Owner follow-up (2026-11-09), cc05111 not approved to merge: preserve context-click multi-selection, identify and eliminate the form-runtime edit slowdown with CSS work counts, clear completed lazy loading announcements, park the capture pointer and audit only the 43 host images. Then full pinned verify, push and first-attempt CI; no merge. Risks: CSP CSS invalidation, focus/selection, fixed size gates and platform-specific pixels. Prior cc05111 PR/push Verify passed attempt 1; that evidence does not approve the next head.

- **Historical cc05111 proof PASS (2026-11-07); PR Verify 42395643343 and push Verify 42395637565 passed on attempt 1. Owner follow-up remains open.** Full pinned verify: **341 unit / 1,596 browser / 36 size gates / five runtime count fixtures**, exit 0. Consumer UI/core/full **31,733 / 7,168 / 67,657**, within fixed **31,800 / 7,300 / 67,700**; native and fresh pinned Linux measurements match. The stylesheet fix skips redundant writes and preserves changed dimensions; owner-authorized compaction stayed inside the same helper. Linux: six regression/CSP checks and 41 unchanged visual comparisons PASS. [Final evidence](reviews/m09b-plus-linux-task-evidence/final-verification.json), [diagnosis](reviews/m09b-plus-linux-task-diagnosis.md). Old failed CI attempts retained; no reruns or merge.

- **Historical initial Linux fix budget STOP (2026-11-07), now resolved by owner-authorized compaction.** Both first-attempt Verify runs at `3bdf034` failed only the two unchanged 30-second WebKit author tasks; no reruns. Owner-authorized profiling identifies redundant CSP stylesheet writes; the candidate regression passes in all three Linux browsers, but consumer UI/core/full **31,760 / 7,266 / 67,714** exceeds the fixed full ceiling by **14 bytes**. No commit/push or candidate full-verify claim. See [Linux diagnosis and exact evidence](reviews/m09b-plus-linux-task-diagnosis.md). M09b+ remains open; do not merge.

- **Historical pushed-head local proof PASS (2026-11-06).** 341 unit / 1,593 browser checks, all 36 size gates and five runtime count fixtures. UI/core/full **31,784 / 7,190 / 67,651** within fixed **31,800 / 7,300 / 67,700**. See [current proof](reviews/m09b-plus-owner-fixes.md), [display diagnosis](reviews/m09b-plus-webkit-diagnosis.md), and [phase measurements](reviews/m09b-plus-scaffold-phases.md). PR #16 stays unmerged; M09c/M09d not started.

- Starting point: `ourform-phase0` starter kit (5 packages, relative imports, 3 Node tests passing
  with TypeScript 5.8). See the "Starter kit review" in the build specification for the nine known issues.
- **M00 complete** — clean installation and full verification pass.
- **M01 complete** — frozen install and full verification pass.
- **M02 complete** — frozen install and full verification pass (documented starter-test exception below).
- **M03–M08 complete** — local and Linux evidence is recorded below. **M08 accepted by the owner under the amended author criterion** — SDK 0.x freeze accepted; closure PR #6 merged on first-run green CI. Human guide usability is required in M11; the owner approved the 24 new Yes/No screenshots. M09 is authorized after the separate plan-amendment PR.
- **M09 complete** — declarative slots, nested builder/commands, Tabs and wrappers; PR #10 merged on first-attempt green CI. M09a is merged (PR #11). **M09b approved and merged**: the owner approved PR #15 screenshots at `79e69f688b1779696449465fbe34869460018cd0`; merge `0b3b452c46096e852248ca11872f9697888c621e` on 2026-10-23. M09b+ is approved/merged above; M09c's amended plan and budget are approved; its pay-for-use foundation passes full pinned verification and runtime/authoring implementation continues. M09d/M10a/M10b implementation is not started.
- Planned order: **M09b+ → M09c → M09d → M10a → M10b → M11 → M12**. The owner approved M09d's
  plan with six amendments (ADR-0019 accepted). M09c remains open;
  continue its remaining runtime, authoring and owner delivery gates.
- `main` includes the reviewed M07 housekeeping bootstrap (PR #1); all milestone branches and
  m00-done…m07-done tags are preserved at their original heads.
- Housekeeping delivery: [PR #1](https://github.com/nawinisha231272-wm/formkit/pull/1) and
  [ci-linux-baseline PR #2](https://github.com/nawinisha231272-wm/formkit/pull/2). M08 delivery PR #5 is merged; the gate closure is recorded below under the revised owner decision.

## Open questions

- Resolved 2026-11-16: owner approves bulk4,750, standing ≤2% rounded50 shared-bundling drift only for unchanged lazy sources, and Settings≤8,400 for its planned component Logic tab; every use must be reported. Logic/map10,000 unchanged. [Original hook measurement](reviews/m09c-initial-hooks.md).

- Resolved 2026-11-16: owner approves retained Build-signals full76,400 and final remaining M09c initial77,000; all other gates unchanged. Measure remaining hooks first; no further sub200-byte compaction campaigns. [Original failures retained](reviews/m09c-build-signals-budget.md).

**Resolved M09c property budget — owner approval, 2026-11-12.** Accept measured feature costs
29,061 no-logic / 6,300 opt-in. Final remaining-runtime envelope 29,200 / 7,000 / 76,200;
UI32,600/core8,300 unchanged. Record each rise/cause; correctness and performance unchanged.
[Historical measured proposal](reviews/m09c-property-budget-question.md).

**Resolved M09c empty-Button compatibility size — owner approval, 2026-11-12.** The necessary legacy
compatibility guard leaves a proven corrected candidate at no-logic 28,897, +45 over the newly
approved 28,852. The owner approved 28,897 and a correctness-only measured maximum of 29,000; new features cannot
use this margin. Enabled full 74,437 is below the preapproved 75,700; UI/core/opt-in also pass. Do not
reuse the pre-fix 28,852 measurement to approve the corrected source. No other ceiling changed.

**Resolved M09c effects consumer size — owner approval, 2026-11-12.** Current proven draft is
28,852 matched no-logic bytes, +620 over immutable main and 20 over the approved 28,832 limit.
The owner approved 28,852 and preapproved enabled builder full up to 75,700 for remaining runtime. UI/core/opt-in and performance gates remain unchanged. Historical other gates passed at 74,431 full. See the exact
[measurements/options](reviews/m09c-effects-size-stop.md): a measured +20 ceiling amendment, or
retain the ceiling and use a further unmeasured internal bridge refactor. The subsequent explicit approval above resolves this question; no lower-bound claim, test/deadline/behavior relaxation or failing push is inferred.

**Resolved M09c competing calculations — owner, 2026-11-11.** Keep the field calculate at position
zero; active root formulas fold over it in rule order and fall back to it when inactive. Revert must
not clear while a preceding writer exists. Field allowOverride governs the combined result: false
is enforced, true allows user override and Node must validate that actual submitted value. Without a
field formula preserve existing otherwise/revert semantics. The prior recommendation to reject the
second formula was rejected; the original failure evidence is preserved. Implementation and the four
requested parity checks pass in unit and three-browser runs, including the full pinned verify.
New-head CI and remaining M09c delivery work are still open.
No extra client canonicalization or format change.
[Original reproduction/accepted answer](reviews/m09c-calculation-conflict-question.md).

**Resolved M09c replay contract — owner decision, 2026-11-11.** Load setValue/clear are one-time
editable initializers and are not replayed/enforced by Node. Node still recomputes all state actions
from final data, including load-derived state. Non-overridable continuous calculations and submit
assignments remain authoritative. Browser submit applies submit rules before payload capture; no
extra canonicalization/effect replay. Reject setValue/clear to non-overridable calculated targets
at compile with a diagnostic naming rule and field; allowOverride:true writes remain editable.
This reverses the earlier load-authority decision in ADR-0022. The original failures remain in
[question evidence](reviews/m09c-authoritative-replay-question.md); the recommended client replay
was **not accepted** and is not implemented. Implementation and parity verification continue;
no question remains pending on this contract. No claim that the local draft is fully verified/CI green.

**Resolved M09c expression question — owner, 2026-11-10:** the literal-array example in spec 11
was the owner's drafting error. Corrected to OR-of-eq; the Logic editor's is one of picker uses that
same representation. Expr format/evaluator/in semantics stay unchanged. Any future literal-list
representation needs a separate explicitly approved spec 03 change, outside M09c. ADR-0022 records
this decision; the original compiler rejection is preserved in local diagnostic evidence.

**Resolved M09c enabled budget — owner, 2026-11-11:** enabled builder 74,500, UI 32,600,
builder-core 8,300; matched no-logic 28,832 (+600), opt-in increment 6,000. These are enforced;
foundation proof passes at 71,509 / 31,780 / 7,217 and matched no-logic 28,804 / increment 2,767.
No further budget decision is pending. Remaining runtime/authoring work continues; no completed
M09c or final delivery CI/owner approval is claimed.

**M09c original plan questions resolved by owner on 2026-11-10:** pay-for-use runtime, authoritative
versus editable-edge replay, typed effects/events with Node timeout/default 5 s/destroy cancellation,
auto-map after Logic interactivity, and importer fully deferred post-1.0. ADR-0022/specs record them.
The next required owner decision is the **measured logic-enabled consumer closure ceiling** at the
prototype gate; no enabled ceiling is inferred from the expected ≤6,000 increment. No implementation
PASS claimed by the docs-only plan. Original 75,700 proposal and manual map gate are historical.

**Owner decision — compaction (2026-11-09):** targeted announcement/theme-request compaction is approved, and behavior-preserving compaction may continue for the rest of M09b+ without asking. Remove no CSS rule, selector, ARIA attribute, message or test; retain every ceiling and pass the full browser suite plus menu/selection baselines. Report each compaction and its UI/core/full byte delta. Implemented: the request-object probe was discarded, the shared-focus helper fits, and final full verification plus Linux menu/selection checks pass. Immutable first-attempt CI is recorded in PR #16 after push; no merge.

**Resolved 2026-11-09 size STOP:** the owner authorized targeted and standing behavior-preserving compaction, with all ceilings unchanged. Prior stopped measurement: Current native UI/core/full **31,730 / 7,223 / 67,726**; full is 26 bytes over. Decision received: a shared-focus helper now fits at **31,769 / 7,120 / 67,674**; verification and CI remain pending, with no merge approval.

**Resolved Linux fix budget STOP (owner, 2026-11-07):** narrowly scoped compaction is authorized, keeping every ceiling unchanged. The helper-only compaction measures **31,733 / 7,168 / 67,657**, all gates passing. Retained initial rejected candidate: Candidate UI/core/full: **31,760 / 7,266 / 67,714**, ceilings **31,800 / 7,300 / 67,700**. The full closure is 14 bytes over. No ceiling increase requested, no byte-hunting beyond the measured candidate, no changed tests/deadlines, no CI reruns. See the [Linux diagnosis](reviews/m09b-plus-linux-task-diagnosis.md).

Resolved scaffold-granularity decision (owner, 2026-10-30): separate proofs are approved,
with every export/asset/install/offline/browser assertion retained. First measure pack, install,
offline reinstall, build and browser phases against verified main. Each per-scaffold deadline is
2 × measured branch time, rounded up to 10 seconds and capped at 120 seconds; report their sum
beside the former collective 180 seconds. Diagnose package-caused slowdown and propose a fix
instead of absorbing it. Five native WebKit navigation failures must be explained before push;
no retry, deadline increase or WebKit skip. Measurements and the controlled diagnosis are complete; full pinned local verification passes.
No further approval is needed for this formula. Current-head remote CI and owner delivery review remain pending.

Resolved owner-review size STOP (2026-10-30): final UI **31,800** and full initial **67,700**
are explicitly approved. Cause: `9c7f0f4` removed Menu CSS while switching to `ofb-action-menu`;
restoring initial menu CSS/positioning and requested polish accounts for the growth. Builder-core
stays **7,300**, standalone builder **31,600**, and all lazy limits stay unchanged. ADR-0018/0020
record the amendment. The final build's size JSON will populate every current measurement table;
retained intermediate logs are historical. Full pinned verify must pass before committing/pushing.

Historical reset (the two UI/full ceilings below are superseded by the owner decision above):

Resolved M09b+ size STOP (owner decision 2026-10-28): additional lazy bulk planning and Data bodies
are approved. Their first completed boundary measurement is UI/core/full **31,069 / 7,196 / 66,818**.
The one-time reset enforces **31,600 / 7,300 / 67,400**, standalone builder **31,600**. New lazy
ceilings are planning **1,750**, Data **300**; both default to idle preload with independent opt-outs.
No further byte-hunting probes; polish must fit. Future milestones propose their own allowances for
owner approval before implementation. M09b+ remains open until full verification/CI and owner review.

No open questions from the pre-M08 housekeeping review. The two decisions are recorded below.

Historical M09b+ sizing order (superseded by the 2026-10-28 reset above): finish the combined command-bar/multi-select prototype,
including the lazy bulk editor and 500-field work-count/timing probes, then measure all three gates
against **28,857 / 6,675 / 63,623**. Only then compact toward the measured gaps, discarding variants
that grow bytes. Headless selection may move into builder-core only within **7,050**. The owner
pre-approved one final UI increase to the measured value rounded up to 50, at most **29,500**, only
while full initial stays at most **64,613**. New lazy ceilings use measured bytes plus 10%, rounded up
to 50 and at most **5,000**. The measured bulk-editor ceiling is 4,700 under rule 4; no initial ceiling has changed, and no unmeasured chunk ships.
All reports retain UI/core/full accounting and list code moved on both sides. Protected immediate
behaviors remain initial; History/diff remains unshipped. Final pinned verify must pass before any push.

M09d's plan/ADR-0019 is accepted with the owner amendments below. The separate optional kit-entry
budget needs a measured numeric ceiling and owner approval before M09d ships, following ADR-0018's
consumer-build accounting. No automatic budget increase or unbounded kit allowance is authorized.

Historical M09b+ accounting decision, before the 2026-10-28 reset: builder UI initial (excludes builder-core) code/styles
≤29 kB after consumer build, including Neutral chrome and selected builder recipes; shared runtime stays under existing budgets and is fully reported;
full initial transitive closure ≤64,613 Brotli bytes, no growth. ADR-0020 is accepted. The command-bar closure budget is approved at 4,500 bytes with lazy indexing; History/diff still needs a
measured budget and owner approval before shipping.

Resolved implementation question (2026-10-25): the owner approved generated Settings UI/styles as
a lazy entry, with frame/focus/loading/error, commands, locks, schema/draft/Add semantics and
validation initial; PointerDrag stays initial. Settings defaults to idle preload through a separate
policy, with host opt-out. ADR-0018/0020 record the exact failure/Retry/Add-with-defaults contract.

Resolved measured boundary decision (2026-10-26): adopt explicit opt-in themes and option B. The
probe measured Bootstrap 5 at 27,937 builder-owned / 61,189 full-initial Brotli bytes with Settings
lazy and context menu/More/Issues/clipboard initial. Neutral-only was 26,549 / 58,987; Bootstrap 5
with both Settings and secondary tools lazy was rejected because the context menu would not be
immediate. The previous all-theme snapshot was 26,049 / 61,622. The owner raised builder-owned from
26,000 to 29,000 for the approximately 1.4 kB accounting move plus about 1 kB M09b+ headroom; the
64,613 full-closure no-growth gate and all deferred budgets remain unchanged. Implement no
secondary-tools chunk.

## M09b+ — Final local verification and owner review candidate — 2026-10-29

Full pinned verify **PASS (exit 0)**: 339 unit tests, **1,485 browser checks**, 17 package budgets,
all consumer/lazy gates and five runtime count fixtures. Final UI/core/full: **31,379 / 7,209 /
67,317**, against fixed **31,600 / 7,300 / 67,400** ceilings. New lazy bodies: bulk editor
4,640/4,700, planning 1,547/1,750, Data 269/300.
Owned deferred union **38,966** includes Retry copies; per-feature/aggregate gates pass.
500-field browser indexing **13.800 ms** advisory, 500 visits/cached reopen;
Delete/Move/Required each 500 child commands, one publication and one history entry.

Linux pinned-image generation and comparison pass; native baselines compare in the full verify.
Screenshots: 295 changed, 38 new, 109 byte-identical; owner approval pending.
See [delivery report](reviews/m09b-plus-size-reset.md), [review page](reviews/m09b-plus-owner-review.html)
and [milestone checklist](milestones/M09b-plus.md) for exact tests, all measurements, failed-run history
and source/image fingerprints. Protected immediate behavior remains initial. The separate Actions
housekeeping commit pins Node-24 action runtimes; the app toolchain remains Node 22.22.3/pnpm 10.10.0.

Current-head first-attempt CI is checked after pushing PR #16; prior failed CI is retained, never
re-run for green. No merge. M09b+ remains at its owner delivery gate; M09c/M09d are not started.

## M09b+ — Owner-approved lazy bodies and ceiling reset — 2026-10-28

Plan: (1) lazy bulk Move/Wrap/Duplicate/Paste preparation and Data body, default idle policies and
shared accessible loading/error/Retry/focus/cancellation; (2) record the one-time measured reset;
(3) prove immediate clipboard/Delete/Required and schema/selection/history preservation in all three
browsers; (4) owner polish and affected platform screenshots; (5) full pinned verify before every
push, separate Actions housekeeping commit, final first-attempt PR CI, no merge. Risks: cold action
cancellation, schema changes while planning and narrow budget headroom. No new byte-hunting probes.

Implemented the approved boundaries. First measurement before remaining polish: UI **31,069**,
core contribution **7,196**, full initial **66,818**. Compared with the previous retained build,
UI −882, core +23 (marginal compression, original core source unchanged), full −810. Reset ceilings:
UI/standalone **31,600** (`ceil((31069+500)/100)*100`), core **7,300**, full **67,400**
(`ceil((66818+500)/100)*100`), all below owner maxima. Bulk planner/Retry is 1,547 each → **1,750**;
Data/Retry 269 each → **300**, under rule 4. Prior lazy/aggregate budgets are unchanged.
Deferred union is **36,532** with the two new bodies; the owner explicitly accepted independent-entry
union growth 15,399 → 32,900. Rejected probes and failed runs remain preserved in the combined report.

Protected initial code remains: clipboard handlers/buffer/system reads/writes, Delete key, bulk
Delete/Required, selection and Shift+arrows, immediate command-bar frame, context menu and PointerDrag.
A planning dialog snapshots schema, refuses stale preparation and applies one command only after
success; Cancel/destroy never applies late work. Data navigation cancels pending mounts. New preload
options are documented in the README/spec/changeset and ADR amendments. The existing Settings-only
preload browser fixture now explicitly opts out of planning/Data, retaining its exact Settings/no-mount/
no-history assertions. A new test covers the owner-approved three-feature idle default. No old
expected values or correctness thresholds are relaxed. An initially misnamed destroy handle in the
new test was corrected to the existing `nestedBuilder` controller; its failure is retained.

Owner polish implemented for verification: dialog caption plus distinct type chip; content-fit live
preview; inline Show/Disabled-when conjunction sentence; header full-name title and available-space
truncation; bracketed-box Fieldset icon; Bootstrap 4/5 descriptions below controls; single errors use
plain text and several a list. Preview duplication, settings-only header menu, conditional chips and
outside-content hover labels are retained. Fresh browser/size/screenshot/full-verify results follow;
no passing result, new commit/push or CI status is inferred from implementation alone.

## M09b+ — Retained compaction and size STOP — earlier 2026-10-28 checkpoint

Historical result: the owner resolved this STOP with the lazy-body and ceiling-reset decision above.

Independent builds of the already-lazy entries, private callback/member compaction, shared document-order
indexing and static CSS minification reduce the complete combined prototype to **31,951 UI / 7,173
builder-core / 67,628 full initial**. The three enforced gates still fail; no increase or new deferral
is applied. Builder-core source is restored unchanged after measured, rejected placement/refactor
probes. Full accounting and all intermediate measurements are in the combined report linked above.

Command-bar closure now passes at **2,880 / 4,500**; bulk editor is **3,895 / 4,700** (Retry 3,882).
Settings is 7,325 / 8,000; Logic/JSON/map/Settings is 8,070 / 36,000. Independent entry helpers cost
more deferred bytes: union **32,900**, previously 15,399, counting shared files once and including Retry
copies. This trade-off is explicit, with no extra initial behavior deferred.

The final compacted build passes **114/114** existing/new loading, authoring, multi-selection and
bulk cases across Chromium/Firefox/WebKit, including all five themes' bulk-editor axe checks.
Another **15/15** all-theme geometry cases prove quick-add no longer intercepts caption double-clicks;
the marker is placed in the start gutter, and the failing earlier six-case log is preserved.
No pixel baseline or assertion threshold changes. The size STOP above is now the owner decision;
polish, screenshots, final full verify, commits/push and first-attempt current-head PR CI remain open.
M09c/M09d are not started. No claim of milestone completion or passing current CI is made.

Final local checks: pinned lint and complete typecheck pass. An initial complete unit run alongside
typecheck times out three checks (335/338 pass); the unchanged isolated command then passes **338/338
in 53 files**, including the packed-scaffold proofs, with core 91.11% / validation 99.25% line coverage.
The failed log is retained; no deadline, retry policy or expectation changes. The standalone builder
package also exceeds its unchanged 30,000-byte limit at **30,305** (other 16 package budgets pass).
This reinforces the size STOP; no full verification or current-head CI success is claimed.

## M09b+ — Combined prototype and rejected size probes — earlier 2026-10-28 checkpoint

Ordered atomic bulk Move/Wrap/Duplicate/Paste, captured Cut sources, synchronous multi-Copy, exact
Required/property edits, selection undo/redo, cancellable bulk Delete and the generated lazy bulk
editor are wired to canvas/outline shortcuts and command search. Search Retry uses a distinct entry.
The combined all-three-browser suite passes **66/66**, including five-theme editor axe, named lock
recovery and exact ancestor/descendant property edits. Full pinned unit/coverage passes **337 tests
in 52 files**: all three reported push-CI unit failures are fixed without changing their expectations;
the three packed scaffold installs and generated full verification proofs pass. Pinned lint, test-project
typecheck and diff checks also pass. The additional count
baseline safeguard and existing CI policy tests pass **7/7**. This is local evidence, not green CI.

Earlier complete prototype, before the retained compaction above: **32,899 / 29,000 UI initial**, **7,243 / 7,050 builder-core**,
**68,480 / 64,613 full initial**. Gaps are 3,899 / 193 / 3,867 bytes. Every tested growing compaction
variant was discarded. Moving SelectionSet into headless core measured 32,763 / 7,495 / 68,475 and
was rejected: core exceeds its fixed ceiling. Both that temporary export and source were removed.
The pre-approved 29,500 fallback cannot apply while full initial is over budget. No extra behavior
was deferred and no initial ceiling increased. Gap-directed compaction remains required.

The lazy bulk editor is 4,266 bytes; Retry 4,252. Rule 4 sets and enforces its ceiling at **4,700**
(measured +10%, rounded up to 50). Command search is 4,504 against unchanged 4,500 and remains
unshipped. All deferred closures' union is 15,399 bytes, with shared chunks counted once. Exact
measurement methods, rejected variants, moved-code accounting and verification are in
[the combined report](reviews/m09b-plus-combined-prototype-measurement.md).

500-field deterministic checks record 500 index visits and, per bulk Delete/Move/Required, 500 child
applications, one publication and one history step. Baseline increases/missing metrics/workload
changes are refused against the base SHA. An isolated Chromium index measurement is **13.8 ms**
(advisory ≤50 ms), with cached reopening. Timing remains outside verify; exact counts run in unit
verification. No screenshot baseline changed in this checkpoint. Full pinned verify, a separate
Actions housekeeping commit, any push and PR CI remain pending; do not ship or merge over budget.

## M09b+ — Push-CI repair checkpoint — 2026-10-27

Priority is the three reported push-CI failures before further feature implementation. The opt-in
appearance change resolved themes before validating SSR controls; restore the established
`No portable view` diagnostic first without importing an implicit theme. SDK expectations are unchanged.
The packed author kit omitted the aggregate themes package: include it and builder, register all preview
themes explicitly in generated harnesses, and check every exported target and emitted distribution file
inside the tarballs. The existing three-scaffold install/frozen-offline-install/verify proof is retained.
Inline-label font weight now uses `--ofb-font-weight-bold`; existing theme expectations are unchanged.

The pinned full run passed lint/build/typecheck and **325 unit tests (48 files)**, then exposed further
prototype regressions in browser checks. The interrupted failing log remains at
`/tmp/ourform-ci-fixes-verify.log`; it is not a successful verification. Repairs retain canvas selection
ARIA through valid tree/treeitem semantics, explicit themes in the authoring demo, host-specified toolbar
actions, a single Wrap control, and keyboard context-menu semantics. Focused Chromium checks pass
**51/51** (appearance/axe, actions, options, Unwrap and multi-selection); the hover-open case passes
separately. Full final verification remains required; nothing is pushed while it fails.

One test locator was wrong for its context-menu and keyboard routes: `builder-actions.spec.ts` looked
for a button although these routes expose menuitems. It now selects the route's correct accessible role;
all schema, one-history-step, Undo and Redo assertions remain byte-for-byte unchanged. The toolbar route
continues targeting its visible Wrap button. No expected values or thresholds changed.

Further repair evidence: the final targeted matrix passes **60/60** across Chromium, Firefox and
WebKit, including all five half-column label geometries, React native-host correctness and React
visual conformance. Missing layout/tab CSS in standalone Bootstrap 4/5 and Tailwind descriptors was
previously masked by implicit Base installation; restoring it also restores real half-width columns.
No new Base registration is required by these themes. The React example now keeps registry arrays
stable so schema echoes preserve its builder instance/history. CSP dynamic declarations regain inline
specificity and reattach their unique class after renderer/class refreshes; normal toolbars retain
eight actions and compact ones retain five. Quick-add markers no longer change field flow/height.
The interrupted complete run remains **not green**, and its failures are retained at
`/tmp/ourform-ci-fixes-final-verify.log`; snapshots and final size/count stages remain pending.

Separate housekeeping change: pin checkout/setup-node/upload/download and pnpm setup to verified
Node-24-action commit SHAs. The application toolchain remains Node 22.22.3 / pnpm 10.10.0. Keep this in
its own commit and require complete pinned `pnpm verify` before every push, including housekeeping.

## M09b+ — Inline labels and precise quick-add checkpoint — 2026-10-27

Implemented the first two authoring features after the loading split. Literal labels edit in place
by double-click or Shift+F2 as one `UpdateProperty` command; Escape cancels and keys remain stable.
An explicit `labelKey` opens generated Settings and renders through the normal translation catalog
with the literal label as fallback. Hover/focus insertion markers load a searchable quick-add menu,
filter registered components through `canDrop`, and preserve the exact parent/slot/index. Loading,
failure/Retry and focus/selection preservation use the shared lazy-feature contract.

Browser evidence PASS: `builder-loading.spec.ts` plus `builder-authoring-shortcuts.spec.ts` pass
**42/42** in Chromium, Firefox and WebKit. The Firefox selection-chrome double-click path also passes
**9/9** repeated checks across all three engines. Focused schema/renderer/feature-loader tests pass
**25/25**. The final consumer gate is **28,767 / 29,000** builder UI initial (excludes builder-core) and
**63,487 / 64,613** full initial. This checkpoint adds 1,283 and 2,438 Brotli bytes respectively
over the loading-split baseline. The quick-add closure is 3,403 bytes including a 2,901-byte shared
initial primitive chunk; its feature-specific loaded cost is 502 bytes (602 including the distinct
Retry entry). All emitted deferred entries total 12,019 bytes. Exact files, commands and budget
results are in `docs/reviews/m09b-plus-authoring-checkpoint.md`.

Pinned `pnpm lint`, all **45/45** package typecheck tasks plus the test TypeScript project, and
`git diff --check` pass on the checkpoint files.

Command search remains unshipped. Its numeric lazy-chunk budget still requires a measured proposal
and owner approval; multi-select follows it in the approved milestone order. Full pinned milestone
verification and owner delivery review remain pending.

## M09b+ — Lazy bulk-editor prototype

Generated bulk settings reuse the existing property editor renderer, with the intersection of visible
compatible metadata, mixed-value indicators and host-hidden property rules. Property selection remains
exact, including ancestors/descendants; key locks disable the shared key control. Save publishes one
AtomicCommand; Cancel/Escape discard the draft and preserve selection/history. The immediate frame,
loading feedback and Retry remain initial; the editor and shared generated controls load on demand.
Settings translations are shared with its existing lazy editor. The command index cache is now keyed
by the stable builder instance while modal listeners use their activation's abort signal.

Focused evidence: builder typecheck and 39 unit assertions pass (SDK, theme tokens, feature loading
and metadata intersection). The initial bulk/multi-select matrix passes **18/18** across Chromium,
Firefox and WebKit (shared-property Save/Undo, exact Cancel, immediate slow loading, selection and command
activation). Expanded all-theme axe/Retry acceptance and the new chunk's measured ceiling remain in progress;
remaining bulk commands, combined sizing/counts, owner polish/screenshots and full verification remain
open. No chunk or over-budget build is shipped by this prototype checkpoint.

## M09b+ — Atomic bulk checkpoint

Added the ADR-0021 AtomicCommand boundary and wired command-bar multi-delete/duplicate plus the
Required mutation path through it. Locked members are named with a Deselect locked components
action. Selection snapshots are restored with undo/redo without schema properties or extra history.
Unit evidence: 7 focused tests including atomic publication, exact schema undo/redo, child failure
and host-lock refusal. Browser evidence: multi-delete restores both selected members as one history
step in Chromium, Firefox and WebKit (3/3). Local development caught frozen-child index reversal,
atomic dangling-reference handling and modal focus restoration collapsing the selection; each
was corrected in product code. Bulk editor, remaining commands, performance/size measurements,
polish and full milestone acceptance remain pending.

## M09b+ — Combined prototype in progress

The selection draft is now wired to the immediate canvas/outline presentation and Shift+arrow
range navigation. The command bar opens its initial dialog frame before lazy download; a lazy
instance-keyed index caches by immutable schema identity, yields every 50 nodes and preserves
frozen child arrays. Its 500-field unit workload visits exactly 500 nodes; reopening returns the
same promise and a changed schema rebuilds. Focused evidence: 5 unit tests and 6 browser checks
across Chromium, Firefox and WebKit. Bulk actions/editor, selection history restoration, remaining
keyboard/modifier acceptance and full measurement are still in progress; this is a prototype
checkpoint, not milestone delivery or size acceptance. No compaction or placement change is applied.

## M09b+ — Layout caption decision — 2026-10-27

Owner resolved the layout-caption question: Panel and Fieldset continue using `node.label`, with no
wire migration. Optional builder caption metadata defaults to `label` and supports `false`; only
visibly rendered captions offer inline editing. The owner corrected the earlier title/legend wording.

Implementation evidence: `builder-authoring-shortcuts.spec.ts` passes 15/15 in Chromium, Firefox
and WebKit, including Panel, Fieldset, explicitly declared SDK card, headingless Columns, blur,
empty and Escape. `packages/sdk/tests/layout.test.ts` passes 4/4; lint and all 45 typecheck tasks
pass. The first fixture run failed because the demo was not registered and Save replaced the error
toast; the fixture now enables demos and clicks the palette search field. A subsequent broad run
overlapped typecheck's clean rebuild and encountered unavailable package outputs; the sequential
final browser run passed. No old blur-cancel assertion was changed. Consumer size is 28,857 / 29,000
builder UI initial (excludes builder-core) and 63,623 / 64,613 full initial, deltas +90 and +136 Brotli bytes from
`c9457cd`. Full milestone verification and combined multi-selection measurement remain pending.

## M09b+ — Owner acceptance of ADR-0021 — 2026-10-27

The owner accepted ADR-0021 with amendments covering structural-only normalization, anchor/primary
behavior, selection restoration on undo/redo, atomic multi-copy/paste, whole-selection command-bar
actions, declared caption editing, accessibility, named locked-member recovery and deterministic
500-selection bulk work counts. Quick-add has a 3,750-byte consumer closure ceiling enforced for
both entry and Retry. Combined command-bar/multi-select and bulk-editor measurements remain pending.

## M09b+ — Owner decision on command-bar budget — 2026-10-27

The owner approved a 4,500-byte command closure with lazy indexing. The 29,000 builder-owned and
64,613 full-initial ceilings remain fixed; target 28,800 builder-owned. Before shipping the command
bar or multi-select, measure both together, including the initial selection model, keyboard handling,
rendering and announcements; report the separate lazy bulk-editor size and propose its ceiling. If
the combined initial exceeds 29,000, present measured compaction or shared headless selection options.
First activation displays an immediate accessible frame; 500-field indexing has an advisory 50 ms
target and deterministic work-count gate. Indexing must not block typing; cache until schema changes.
No protected initial behavior moves and no additional feature is deferred without owner approval.
History/diff remains unbudgeted and unshipped.

## M09b+ — Command-bar measurement proposal — 2026-10-27

Production code remains unchanged from checkpoint `c9457cd`. A temporary consumer-build probe measured
two complete Ctrl/Cmd+K designs, then was removed. Building palette/jump/action items in initial code
measured **29,102** builder UI initial (excludes builder-core), **63,830** full initial and a **3,512** command closure;
it exceeds the fixed builder gate by 102 bytes. Moving indexing into the lazy command module measured
**29,044** builder UI initial (excludes builder-core), **63,753** full initial, **4,218** for the command closure and
**13,299** across all emitted deferred entries; it exceeds the builder gate by 44 bytes while the
primary full-closure gate retains 860 bytes of headroom.

Proposal for owner decision: use lazy indexing, approve a **4,500-byte command-bar closure ceiling**,
and require at least 45 bytes of normal initial-code compaction before shipping. A safer implementation
target is 28,800 initial or lower so the later multi-select core is not left with zero headroom. Keep
the 29,000 and 64,613 ceilings unchanged. The alternative is initial indexing with a 3,750-byte
command ceiling and at least 103 bytes of compaction; it leaves less room for M09b+ and is not
recommended. Exact files and accounting are in
`docs/reviews/m09b-plus-command-bar-measurement.md`. Work stops here for the required numeric-budget
and trade-off decision; History/diff remains separately unresolved and unshipped.

## M09b+ — Opt-in themes and Settings split implemented — 2026-10-26

Implemented the accepted option-B split: the root builder owns Neutral chrome; form themes and
matching recipes are explicit per-instance subpath registrations; host-owned extra themes may load
on selection with accessible progress/Retry/focus preservation. Material registers Base. Generated
Settings is a separate lazy entry, idle-preloaded by default with a `none` opt-out. PointerDrag,
context/More, Issues and all clipboard behavior remain initial; no secondary-tools chunk ships.
Compatibility theme entries remain and form JSON is unchanged.

Canonical production-consumer measurements PASS: **27,484 / 29,000** builder UI initial (excludes builder-core),
**61,049 / 64,613** full minimal initial, **7,391 / 8,000** Settings, **745 / 28,000**
Logic/JSON/map, and **8,136 / 36,000** including Settings. All currently emitted deferred entries
total 8,524 Brotli bytes. Vite vanilla/React, Angular CLI and every per-theme/all-theme script-tag
closure are recorded in `docs/reviews/m09b-plus-loading-split.md` and its JSON manifest. Focused
loading coverage passes **51 tests** across Chromium, Firefox and WebKit, including strict CSP,
offline/custom assetBase, Settings slow/fail/retry/Add-with-defaults/cancel and lazy-theme failure/
retry. Full milestone verification remains pending while M09b+ authoring features are built.

## M09b+ — Selection and command contract — 2026-10-26

ADR-0021 records the owner-approved selection semantics before shortcut implementation: primary
focus selection plus an instance-local ordered set, ancestor normalization, Shift range/Cmd-Ctrl
toggle, exact atomic refusal for locks and cross-scope operations, shared builder-core command paths,
and byte-identical bounded undo. Inline labels preserve keys and defer translation-key labels to
Settings. Precise quick-add uses exact slot/index filtering. The lazy command bar reuses palette,
jump and action metadata and remains unshipped until its measured numeric chunk ceiling is approved.

## M09b+ — Accepted loading split implementation plan — 2026-10-23

Continue on `m09b-plus-authoring` / PR #16. The owner accepted ADR-0020 and authorized the split.
Update both ADR budget tables first; then extract JSON/history/feature boundaries, add the per-instance
loader with static imports plus CDN assetBase and none/idle policies, and thread options through hosts.
Add consumer production-build/no-growth accounting and browser lifecycle/CSP/offline checks; measure
History/command-search budgets before shipping. Preserve compact settings expressions and all existing
commands/state. Logic/map UI remains M09c, persistent history remains deferred. Run focused checks as
modules move, then pinned full verify and targeted baseline comparison. Risks: async focus/draft
preservation, consumer shared-chunk accounting and strict-CSP asset ownership. No new ceiling is raised.

## M09b+ — Step 0 and split ADR ready for review — 2026-10-23

Branch `m09b-plus-authoring`, from approved/merged PR #15. Product source is unchanged. The carried-over
step 0 passes **69 focused checks** in Chromium, Firefox and WebKit, including the new exact Unwrap
feedback/undo/redo regression. Existing round-4/5 assertions are unchanged. Evidence, commands,
before-size probe, screenshots and the zero-change baseline manifest are in
[the review report](reviews/m09b-plus-split-plan.md). All 404 PNGs remain byte-identical to merged
main (202 per platform); no pixel/count/size threshold, deadline or retry changed.
Pinned `pnpm lint`, `tsc --noEmit -p tsconfig.tests.json` and ESLint of the new regression test pass. Local checks
resolve all 24 links/anchors in the changed documentation. No product implementation is changed.

The first local run passed the 66 existing cases but failed three copies of the new test's incorrect
expected label/Copy message. Corrected that new fixture expectation, retaining exact text assertions;
the complete final 69-test run passes. Both logs are retained in the report. This was local test
development, not a rerun of GitHub CI. Full M09b+ verify and feature acceptance are not claimed.

Proposed ADR-0020 records module ownership, consumer/load evidence, fixed budgets, host lifecycle,
offline/CSP acceptance and the size-accounting question above. Per the owner's latest instruction,
report when this split ADR is ready and stop for review before implementation. Selection/command
contract ADR and deterministic replay/keyboard tests follow the split before new commands are coded.
Keep one milestone branch/PR, with the plan first; M09c/M09d remain behind their owner gates.

## Owner decisions — M09b closure and M09b+ start — 2026-10-23

Owner explicitly approved all M09b PR #15 screenshots at full head
`79e69f688b1779696449465fbe34869460018cd0`. Immediately before merging, GitHub still reported that
head, mergeable/clean, and both correctness runs completed successfully with **run_attempt 1**:
[PR Verify](https://github.com/nawinisha231272-wm/formkit/actions/runs/39952512034) and
[push Verify](https://github.com/nawinisha231272-wm/formkit/actions/runs/39952507392).
Every current-head check was green; advisory timings remained separate from correctness.
Merged [PR #15](https://github.com/nawinisha231272-wm/formkit/pull/15) without rerunning CI,
guarding the merge request with the exact approved SHA. Confirmed merge commit
`0b3b452c46096e852248ca11872f9697888c621e`, timestamp `2026-10-23T20:25:30Z`.
Full native verification and the baseline manifest remain in the round-5 evidence below.

Next branch/PR: `m09b-plus-authoring`, one PR for this milestone. First audit the carried-over
round-5 tag/announcement/Build/heading-visible screenshot checks, adding Unwrap coverage if needed;
then implement ADR-0018 loading split with consumer-build accounting → record selection/command
contracts ADR and replay/keyboard tests → inline labels → exact slot quick-add → shared command bar
→ atomic multi-select/bulk actions → owner polish, targeted baselines and full pinned verification.
Open the milestone PR with the plan/ADR before implementation; do not merge before exact-head
first-attempt green CI and explicit owner approval. Command-bar/History numeric budgets require a
measured proposal before shipping. Risks: asynchronous focus/lifecycle preservation, shared-chunk
accounting, consumer/CSP/offline loaders, bulk lock/scope atomicity and unchanged correctness gates.
Future M09c/M09d instructions are a roadmap, not permission to skip the intervening owner gates.

The initial owner-decisions attachment ended mid-sentence in M09d's kit author guide item. The
owner supplied the complete ending: start kit releases at 1.0.0, retain the three acceptance demos
and fresh author evidence, and stop for owner delivery review. These are recorded in the M09d plan.
The owner explicitly requested a report when the M09b+ split ADR is ready, or earlier if blocked.

## M09d — Owner plan amendments — 2026-10-23

Docs-only scope on `m09d-extension-plan`: update milestone/specs/ADR, check cross-document consistency,
then report this amendment diff for sign-off. No source, export, package, schema artifact or baseline
changes; M09d starts only after M09c and PR #15 approval is separate.

ADR-0019 is **accepted with owner amendments**, retaining the eight-edge bound and JSON hard limits:

1. Standard trusted `ourform.builtins`, stable id and version matching core, supplies all shipped
   built-in fields/layouts explicitly. The acceptance kit no longer needs an app-written wrapper.
2. Kits may declare complete string/number/boolean/select/options/json property metadata. The
   acceptance US-phone preset adds `properties.reportColumn`, a data-only string with generated
   editing and expression/host access, without implicit control/validation behavior.
3. Locks still accumulate without unlock. Hides are presentation: explicit host rules can reveal
   inherited/kit hides; kit-to-kit reveals require a dependency. Spec 07 defines false-valued hide
   maps alongside compatible hide-only arrays and the planned reveal/lock regression matrix.
4. Builder save emits caret kit requirements (`1.0.0` → `^1.0.0`). Kit author documentation must
   require a major bump for canonical-value, validation or composite-structure changes. Compatible
   patch/minor upgrades and incompatible majors get explicit future acceptance checks.
5. Loader/meta-schema validation moves to an opt-in `@ourform/core/kits` entry, with no kit code or
   schema cost in no-kit apps. Add a separate measured/approved size budget; preserve the ≤29 kB
   builder UI initial (excludes builder-core), existing route/aggregate ceilings and shared-chunk accounting.
6. Plan `ourform create-kit`, `ourform kit validate <file>` with engine-identical diagnostics/JSON
   Pointers, and published schema autocomplete. Future Save as reusable component writes this preset
   format; its UI/gallery/storage remain deferred after M10a.

Amendment validation: **PASS** — pinned Node 22.22.3/pnpm 10.10.0 Prettier check of all 11 Markdown
files, all 12 relative links/anchors, parsed JSON fixture with `ourform.builtins`/`reportColumn`,
accepted ADR status, six-amendment consistency, unchecked future acceptance, milestone order/dependencies
and `git diff --check`. Pre-M09d spec sections and the 19-line Currency sketch remain unchanged.
No runtime verification or M09d implementation acceptance is claimed by this planning edit.

## M09d — Extension and configuration plan — 2026-10-23

Docs-only planning branch `m09d-extension-plan`, based on the verified M09b review head `79e69f6`.
Keep PR #15 and its reviewed code unchanged. No implementation, API export, package dependency,
meta-schema artifact or baseline changed in that initial draft; ADR-0019 was **proposed** at that
point. The owner-amendment entry above supersedes its status, hide precedence and saved-version rule.

Planned delivery: immutable `extendField`/`extendLayout` and typed value-replacement guard → explicit
per-host `overrideView` → bounded/versioned JSON kit schema and shared headless lowering → form kit
requirements and diagnostics → generated inherited editors and centrally enforced policies → docs,
five-theme/Node-browser/conformance/axe verification → fresh guide-only Codex author evidence.
M10a/M10b now depend on M09d; M10b additionally retains M10a. M09c explicitly follows M09b+.

The plan defines property/validator/default/view merges, maximum ancestry, plugin/version compatibility,
runtime versus authoring defaults, host-lock precedence, unknown/conflicting/cyclic inputs and
transactional failures. It includes a JSON-only US-phone/Address example using trusted named
registrations, palette hides and a locked property. No executable JSON or implicit fetching is allowed.
Core cannot import SDK; shared headless lowering and explicit host view assembly preserve the layers.

Risks for owner review: limits must reject hostile storage without partial installation; field and
layout reuse must retain canonical adapter/slot semantics; editor policy cannot bypass host locks;
versioned kit provenance must remain reproducible in Node/browser without breaking plugin-only forms;
additional builder metadata must stay within ADR-0018's consumer-build budgets. Currency <25 lines,
JSON kit parity, React Select without JSON edits and the fresh author exercise are **future acceptance
checks**, not completed work. M11's separate human usability pass remains required.

Planning validation: **PASS** — pinned Node 22.22.3/pnpm 10.10.0 `pnpm exec prettier --check`
on all 11 changed Markdown files; `git diff --check`; local Python checks for all 12 relative
links/anchors, parseable kit JSON/required fixture features, proposed ADR status, unchecked acceptance
and milestone order/dependencies. The illustrative Currency sketch is 19 meaningful lines including
imports, not an implemented or conformance-tested field. Changes are confined to docs. Runtime
`pnpm verify` was not run for this documentation-only task; no M09d implementation or gate has run.

## M09b owner review fixes — 2026-10-22

Branch `m09b-owner-review`, from merged PR #13 (`f1b9ac7`). M09b stays open for screenshot approval.
Owner review replaces the initial UI contracts where stated: sentence-first synchronized expression
editing, searchable keyboard pickers, one-row desktop header, persisted Builder look, palette icons/order,
layout titles, quieter summary, supported Display metadata/header path, destinations in More, filled
Material read-only fields, focus-following selection and host-confirmed saving. Select additions receive
two editable options; Issues flags empty Select/Radio options. Preserve the trial report verbatim and
record product changes separately in fixes.md. Update only affected platform screenshots, run full pinned
verify, and send images for approval. Propose M09b+ in spec 10; do not implement it or start M09c.

Order: shared picker/expression editor → save/focus/options contracts → header/palette/dialog/styles →
regressions and scoped visual generation → full pinned verify and owner review. Risks: preserving
arbitrary expressions without lossy row conversion, atomic draft history, stale save acknowledgements,
focus on rerender and the unchanged 30 kB builder budget.

## M09b — implementation in progress

Branch m09b-builder-ux, from plan PR #12 merged as 485c7db. Its exact tested tree passed both
[PR verify](https://github.com/nawinisha231272-wm/formkit/actions/runs/39650317868) and
[push verify](https://github.com/nawinisha231272-wm/formkit/actions/runs/39650306645), attempt 1;
268 unit / 711 browser / 16 size / 5 deterministic count checks. Advisory A/B run
[39650318003](https://github.com/nawinisha231272-wm/formkit/actions/runs/39650318003) passed too.
No implementation source was changed before that merge. Local CI log: /tmp/m09b-plan-ci-39650317868.log.

Ordered work: primitives and safe --ofb-\* contracts → Neutral → Material form → matching/pinned/custom
builder themes → screens 1/2/5, commands/draft editor/Pointer Events → browser/host/contrast/visual/drag
checks → fresh guide-only author exercise → full pinned verify and owner screenshot sign-off.
Risks: atomic drawer history, native preview ownership, cached drag geometry, scope changes and locks.
Foundation evidence: initial workspace build/typecheck and seven safe-descriptor/Neutral contrast/API
checks pass (/tmp/m09b-foundation-\*.log). This does not pass browser or milestone acceptance yet. M09c/root logic remains out of scope.

Owner clarification (2026-10-21): `locked` matches component id or key with key/structure/all levels.
readOnlyKeys remains shorthand for structure. Enforce locks in builder-core, including JSON imports,
and show lock icons, explanatory disabled actions and protected properties in the dialog. Structure
permits same-scope moves and ordinary property edits; all permits only read-only JSON inspection.

Owner clarification (2026-10-21): modal additions are private drafts until Save; component and settings
commit as one Add command (for example “Add Email”). Cancel/Escape/Close discard without history or
schema events, restoring pre-drop selection and focus. Drawer additions commit on drop, with later
live edits as separate steps. openOnAdd:false commits defaults without an editor. Paste, Duplicate
and Wrap each commit once and never open settings. Acceptance checks are in progress.

### Editing and workbench checks (work continues)

Modal Add semantics are recorded in spec 10/ADR-0016 and implemented with a prepared Add command.
94 focused command/theme/message checks passed after building package exports
(/tmp/m09b-add-unit-2.log). The nine settings tests passed in Chromium, Firefox and WebKit (27 checks;
/tmp/m09b-add-browser.log, /tmp/m09b-add-browser-other.log). New workbench modes, active design tabs,
clipboard toolbar/context/shortcut routes and React native draft-context isolation passed 15 Chromium
checks (/tmp/m09b-workbench-browser-2.log). The native probe writes through useForm and confirms
that no main schema event/history entry is published. Build/Logic metadata, palette/mini-palette and
pointer refinements are still being checked; these focused results do not establish M09b completion.

Retained development failures: /tmp/m09b-add-typecheck.log and /tmp/m09b-add-unit.log used stale
built package exports before the prepared Add API was rebuilt; rebuilt exports pass. The first
workbench build still referenced the removed inline inspector renderer (fixed in build-2).
/tmp/m09b-workbench-browser.log passed 13 checks but its theme-select test used an exact wrapped-label
lookup; corrected to the actual accessible combobox name without changing its assertions. The
comparison then passed. /tmp/m09b-editors-native-unit.log caught the expected new Logic group missing
from an existing metadata-group assertion (107 passed / 1 failed); the assertion now includes Logic
while retaining the original groups and all property checks. No timeouts, thresholds or budgets changed.

A further 108 focused unit checks passed after adding Logic metadata and native-controller binding
(/tmp/m09b-checkpoint-unit.log). Full workspace typecheck passes (41 tasks plus the test project;
/tmp/m09b-checkpoint-typecheck-2.log). The first attempt caught missing Vite CSS-module declarations for
the self-hosted font imports; the browser entry now declares Vite client types explicitly.

The combined all-browser pointer/settings/workbench run passed 52/54 checks
(/tmp/m09b-pointer-browser.log). Both failures caught a real cancellation bug: mouse-up could fire a
palette click after Escape. The pointer controller now suppresses that follow-up click; its regression
checks pass in all three browsers (9 checks, /tmp/m09b-pointer-browser-2.log). The budget check also caught the builder at 30.47 kB against the unchanged 30 kB
limit (/tmp/m09b-checkpoint-size.log). Production output is now minified with source maps, and its size
and behavior are checked below. No limits or correctness assertions were relaxed.

Checkpoint: workspace lint passes (/tmp/m09b-checkpoint-lint.log); 109 focused unit tests pass
(/tmp/m09b-checkpoint-unit-2.log); all 17 package size budgets pass with the minified builder at
25.42 kB against the original 30 kB budget (/tmp/m09b-checkpoint-size-2.log). The minified build's
all-browser regression passes all 54 tests (/tmp/m09b-checkpoint-browser.log). Full pinned verify has not yet
passed this implementation. Existing builder acceptance tests still need their flows updated for the
new modal/mode UI while retaining every prior assertion's intent. Remaining M09b work includes the
outline/selected-component panel, complete keyboard slots/actions/host option coverage, the 12-field
nested task, theme/density and visual QA, the 500-field trace, fresh-author evidence and owner sign-off.

### Nested workbench follow-up (work continues)

The sidebar now provides Outline/Issues/History and compiled selected-component details. Virtual tab
and column rows expose every declared slot to keyboard paste, including inactive tabs. The approved
playground fixture has exactly 12 value fields and an SDK-only Customer reference registration.
A public `createBuilder(element, definition, options)` convenience factory is documented/tested;
phone widths use a real read-only preview and retain data/schema/history across resize.

Evidence: 63 pointer/settings/workbench checks passed in all three browsers
(/tmp/m09b-demo-outline-browser.log). Six retained builder acceptance flows and nine workbench checks
passed in Chromium (/tmp/m09b-legacy-builder-browser.log). All seven nested-builder flows passed
(/tmp/m09b-nested-browser-2.log), including mouse and keyboard four-level construction, illegal slots,
JSON/expression atomicity, descendant refusal and per-column paste/undo/redo. The existing DOM runtime
visuals pass in all four original themes with their unchanged baseline bytes and 2% threshold
(/tmp/m09b-host-dom-visual-5.log); captures retain the original runtime viewport/font/hover geometry.
Native host tests now expect one Add event for initial settings, as the owner explicitly required;
all patch replay, context, accessibility, lifecycle and focus assertions remain. Material joins the
six-host interaction/accessibility matrix. The full host matrix has not passed yet.

The twelve-field task is constructed from empty by actual pointer drops and keyboard input, without
command injection. Mouse passed in all three engines in /tmp/m09b-task-options-nested-matrix.log;
keyboard then passed in all three in /tmp/m09b-task-keyboard-matrix-3.log. Tests include six fields per
column, the exact stable-id conditional expression, custom component, 15 atomic Adds and live Preview.
Host palette/toolbar/editor/message/icon and all three lock levels passed in all browsers in the first
matrix (30 PASS / 3 keyboard task test-author failures). The keyboard test now uses native select
label typeahead rather than assuming identical native popup arrow behavior across engines.

All 20 Chromium theme/mode/density combinations pass axe with dialogs both open and closed, and
active pointer capture/drop survives appearance changes (/tmp/m09b-appearance-task-chromium.log,
22 PASS / 1 old keyboard-select test failure). Further coverage and full pinned verification remain.
The guide is apps/docs/builder-author-guide.md. `pnpm benchmark:builder` records an isolated 500-field
Chromium timeline outside verify; its actual 50ms acceptance evidence is still pending.

Retained failures: /tmp/m09b-nested-browser.log found Enter on an empty column opened its parent's
settings (fixed), a hidden/unselected handle test setup and the wrong draft error selector (fixed).
/tmp/m09b-task-options-browser.log caught Enter on toolbar buttons bubbling into Edit (fixed), plus
incorrect single-slot test selectors and expression key/id confusion. The -2 task log and keyboard
matrix -2 retained incorrect native-select assumptions; -3 passes after choosing the visible label.
Visual diagnostics /tmp/m09b-host-dom-browser.log and -visual-2/3/4 retain crop/font/hover differences;
-visual-5 compares successfully without baseline or threshold changes. A code inspection caught
repeated signal/lock decorations on restyle (removed before each decorate) and synthetic read-only
appearance on inert design controls (now schema state only). New regressions still need verification.
M09b is not complete: full verify, remaining host/visual/drag checks, independent author evidence and
owner implementation-screenshot sign-off remain. M09c has not started.

### Expanded verification and source comparison (work continues)

Frozen install, complete typecheck and lint pass (/tmp/m09b-final-install.log,
/tmp/m09b-final-typecheck.log, /tmp/m09b-final-lint.log). The full unit run passes **298 tests in 42 files**;
core coverage is **91.04%** and validation **99.25%** (/tmp/m09b-current-unit.log). All 95 Chromium
host/workbench checks pass, including original preview PNGs, Material host interactions/axe, protected
state, active tabs, phone resize and rounded/elevated Material cards (/tmp/m09b-host-workbench-chromium.log).
Each of eight actions is exercised through toolbar, context menu and shortcut, with exact undo/redo:
24 Chromium checks pass (/tmp/m09b-actions-chromium.log). These results do not replace full pinned verify.

The 500-field trace now includes pickup and existing-field movement. Initial 127.921ms palette pickup
was a real full-tree style invalidation; changing inherited selection/cursor styles is removed.
An expanded workload found a 53.985ms existing-field task; unchanged selection attributes are no longer
rewritten, roots are cached and hidden toolbars take no layout work. Final largest overlapping tasks:
**47.981ms palette, 15.856ms existing field**, including actual edge auto-scroll (80 moves each).
Retained traces, hashes, commands and interpretation are in docs/performance/m09b-builder-drag.md.
The command remains separate from verify/CI deterministic count gates; Linux calibration is untouched.

Visual inspection caught and fixed the demo's outer-page scroll, artificial read-only appearance in
inert controls, repeated signal/lock decorations, rounded Material card specificity and a design-only
wrapper that broke filled submit-button selectors. The direct button root is now inert without changing
theme DOM. Dialogs align with the source's top inset. Error preview validates only the selected subtree
and cannot call the host submission callback. Virtual slots can collapse/expand by keyboard and cannot
accidentally run their owner's Delete/context actions. Their caret icons use the same Lucide library.

New workbench images cover screens 1/2/5 at the source viewports; the screen-5 page renders one definition
in Bootstrap 4, Bootstrap 5 and Material plus a dark compact builder. Initial missing-image captures and
intermediate, unreviewed images are retained in visual-results; only these new uncommitted captures
have been replaced during design iteration. No original baseline byte or threshold changes.
Seven final macOS captures passed generation (/tmp/m09b-workbench-visual-record-final.log); they still
need the final icon capture, Linux generation/comparison and owner approval. Source-vs-implementation
comparisons are being recorded in design-qa.md. The earlier -record.log intentionally retained six
missing-image failures; -record-2/3 record explicit new-only revisions. A new inert assertion initially
expected the empty-string serialization; the corrected check asserts the actual inert DOM property.

Owner authorization for the independent trial: start an isolated sub-agent only after the verified
M09b branch is pushed, clone GitHub at a recorded SHA, provide no conversation/implementation context
or local files, and permit only builder docs, CLI help and the running builder. Forbid package sources,
specs, ADRs, tests and progress.md. Timebox 90 minutes; retain TRIAL-REPORT.md verbatim with the exact
prompt in docs/rehearsals/m09b-builder/; responses belong in fixes.md. Record provenance exactly as
“isolated sub-agent, no conversation context, clean clone at <SHA>”. Fix all gaps, re-verify and merge
before stopping for owner review. The trial has **not started** and M09b remains open.

### Final visual checkpoint and pinned verification (work continues)

All seven new macOS workbench captures are recorded. Linux generation and immediate comparison both
pass **7/7** inside the official digest-pinned Playwright 1.56.1 image
(`/tmp/m09b-linux-workbench.log`, retained `visual-results/generation.log` and `themes.log`). The
existing 338 committed screenshots are unchanged; seven platform-specific workbench images were added
on each platform. Root `design-qa.md` records full-view/focused source comparisons, fixed findings,
intentional metadata/runtime-theme differences and pending owner implementation-image approval.
The gallery's compact builder fits completely within 1440×1000 (bottom 994.90px), has no horizontal
overflow and no browser console errors. Its heading styles no longer leak into SDK content. Material
submit buttons retain content-width pills. New image generation is not owner screenshot sign-off.

Full pinned local verify is running with CI=true and fresh owned servers
(`/tmp/m09b-full-pinned-verify.log`). No verified implementation branch has been pushed yet; the
isolated author exercise remains pending until that prerequisite passes. No M09c work has begun.

### Verified checkpoint before independent author trial

**PASS — full pinned verify, exit 0**, with fresh servers and CI=true:
`npx --offline --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm verify`.
Log: `/tmp/m09b-full-pinned-verify.log`. Lint/build/typecheck, **298 unit tests (42 files)**,
**1,017 browser tests** across Chromium/Firefox/WebKit, **17 size budgets** and **five deterministic
count checks** all pass. Core line coverage 91.04%; validation 99.25%. Builder is **27.83 kB** against
the unchanged 30 kB budget; Material is 1.20 kB against its 10 kB budget. No correctness, coverage,
visual, count, timing or size threshold was relaxed. Earlier failures remain recorded above.

The task script passes both actual pointer-only and keyboard-only routes in all three browsers.
`builder-actions.spec.ts` checks all eight toolbar/context/shortcut routes and exact history replay;
`builder-appearance.spec.ts` covers all five themes × two modes × two densities with open/closed axe,
focus/history/dialog identity and active-drag switching. `builder-hosts.spec.ts` covers six real hosts,
all five themes, native context/events/focus/teardown and original platform PNGs. Pointer/gesture,
settings, locks/options, sidebar/slots/phone and custom-component checks pass in the same full matrix.
`packages/builder/tests/theme.test.ts` checks tokens-only chrome and all-theme contrast; SDK safe-theme
and Material conformance/visual checks pass. The separate 500-field trace result remains as recorded.

This checkpoint is eligible to push for the owner's isolated guide-only trial. It is **not** M09b
closure: the trial, any resulting fixes, first-attempt current-head PR CI/merge and owner screenshot
review remain outstanding. The verbatim trial report is excluded from automatic formatting only to
honour the owner's preservation requirement. M09c has not started.

### Pushed checkpoint and native Linux CI

The complete verified tree is pushed as **90f99dd64aa58fd2b6df83d371ce2d90148ead64**. Native Linux
[Verify 39714060389](https://github.com/nawinisha231272-wm/formkit/actions/runs/39714060389) passes on
**attempt 1**: 298 unit, 1,017 browser, 17 size and five deterministic count checks. Log retained at
`/tmp/m09b-linux-ci-39714060389.log`. Existing Linux screenshots compare successfully; no baseline or
correctness threshold changed.

Retained packaging failure: the first implementation push `89fc1c7` accidentally omitted three fixture
files that were present during local verify. Post-push git-status auditing caught this before the trial.
Commit `90f99dd` adds those exact verified fixtures. The incomplete push's
[run 39714029970](https://github.com/nawinisha231272-wm/formkit/actions/runs/39714029970) failed attempt 1
on the missing customer-onboarding JSON import; it was not re-run. Failure log:
`/tmp/m09b-incomplete-push-ci-39714029970.log`. This was a staging error, not a relaxed check or a flake.

The first isolated author-agent invocation ended at the account usage limit before producing a trial
report. It supplies **no acceptance evidence**. Following the owner's continuation request, a new
no-context sub-agent starts the same exact prompt and clean GitHub SHA protocol; the saved prompt is
`docs/rehearsals/m09b-builder/prompt.txt`. Provenance for the active trial:
**isolated sub-agent, no conversation context, clean clone at 90f99dd64aa58fd2b6df83d371ce2d90148ead64**.
The report and findings/fixes are pending. M09b remains open; M09c is untouched.

### Final Material coverage review (verification pending)

A final implementation review found legacy four-theme lists in the shared Tier 1 conformance helper,
Tabs/SDK-native matrices, six-host preview visuals and three playground selectors, despite the test
kit already exporting five theme names. Material now joins those lists; current author guides and
support specifications say five themes consistently. This is required M09b theme coverage, not M09c.
The earlier green 90f99dd checkpoint and its evidence remain; an expanded full verification is now
required before merge. New Material-only screenshots will be recorded separately on macOS and inside
the pinned Linux image. Original baseline files and every threshold remain unchanged.

The author trial continues on its original immutable SHA, independently of these local changes.

### Independent author trial and responses — 2026-10-22

**PASS, with disclosed limitations — isolated sub-agent, no conversation context, clean clone at
90f99dd64aa58fd2b6df83d371ce2d90148ead64**. Author `/root/m09b_author_trial_retry` used only the
builder docs, executable help and running builder. Trial ran 11:22:56–12:14:03 UTC (51m 7s), first
visible render at 11:24:19 UTC. Both mouse-only and keyboard-only routes exported the exact 12-field
Tabs > Panel > Columns form, six fields per column, one custom component and stable-id conditional.
The verbatim report, exact prompt, original exports, screenshots and logs are in
`docs/rehearsals/m09b-builder/`; report SHA-256
`ff3238c58bba1c4f0b78a4d53c9258ef79b1bba3bc8d127493e3d46d1426923d`.

`fixes.md` separately answers every finding. Guide fixes cover the actual CLI executable, evidence
outside the checkout, native select typeahead, selection/action targets, Copy/Paste/history, Preview
readiness, Select options, pane screenshots and dev-server reload, and fetching origin/main after a
single-branch clone. A new regression checks End/Up selection before Copy/Duplicate in all browsers;
a second checks the documented Select options editor and live/saved Material preview. No product
focus failure was reproduced. The browser visibility detour was a tooling limitation.

The author preserved two local setup failures: untracked export formatting, then missing origin/main
from an added single-branch flag. At the same SHA, after moving exports and fetching main, full verify
passed (298 unit / 1,017 browser / 17 size / five count checks). These are not CI re-runs. The report
discloses an accidental BODY observation containing inline CSS (unused; no forbidden repository file
opened), partial supplementary screenshots and four dragged additions followed by palette clicks.
No hidden implementation assistance was supplied. Human SDK and builder guide usability remain M11
requirements. The trial does not approve implementation images; owner screenshot sign-off is pending.
Expanded final verification and current-head first-attempt PR CI/merge remain required below.

### Expanded focused checks and retained wrapper failure

The two trial-follow-up regressions pass all three engines: End/Up selection before Copy/Duplicate
(`/tmp/m09b-material-additions-mac-record.log`) and generated Select options/live Material preview,
saved selection and exact undo (`/tmp/m09b-select-options-browser.log`). macOS Material-only generation
passes 30 selected checks. Linux new-only generation and immediate comparison pass all 15 selected
cases each, adding 18 images per platform without modifying the 314 baselines on main.
The overwrite guard refuses a second record before invoking Docker (exit 2).

Retained orchestration failure: `/tmp/m09b-linux-material-additions.log` ends with shell exit 127 after
all container checks and image copying succeeded. The implementation agent edited the running wrapper
on disk, shifting its shell read position; the stable file passes `sh -n`. A fresh comparison-only run
of the unchanged script is required before claiming the complete command passes. No image is regenerated
and no assertion or deadline changes. Raw passed image logs are archived in
`visual-results/m09b-material-generation-passed/`. Final full pinned verify remains required.

Stable-script confirmation: `sh scripts/linux-visuals.sh check material-additions` now **PASS, exit 0**
(`/tmp/m09b-linux-material-check.log`): three Tabs, three SDK composite/native and six host cases.
The baseline inventory adds 37 PNGs per platform (Material and workbench combined). All 314 existing
main baseline files, including directory keep files, remain byte-identical. This does not grant owner
implementation-image approval. The full expanded local verification follows.

### Final expanded pinned verification — PASS

`CI=true npx --offline --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm verify` exits **0**.
Log `/tmp/m09b-expanded-full-verify.log`: lint/format, all builds/types, **298 unit tests in 42 files**,
**1,050 browser cases**, **17 size budgets**, **five deterministic count checks** pass. Core 91.04%
and validation 99.25% line coverage; builder 27.83 kB/30 kB and Material 1.20 kB/10 kB. The expanded
Material matrix and both trial regression cases pass in all three browsers. All original baseline
files and thresholds remain unchanged. The immutable report/artifact hashes match provenance.json.

Independent author criterion: PASS with the original report's disclosed limits. Findings fixed or
clarified with evidence in `docs/rehearsals/m09b-builder/fixes.md`. Human guide usability stays M11.
The M09b implementation PR will carry these fixes and this record, with current-head first-attempt
check URLs recorded in its description and merge report. Merge only on
green first-attempt CI. No failed workflow is re-run to obtain green. Owner implementation-image
approval remains pending, so the combined visual acceptance checkbox is intentionally open.
Stop for owner review after merge. M09c is not started.

### Foundation checks (work continues)

Safe descriptor/Neutral checks passed initially (7 tests); expanded command/theme/lock/edit-session
checks passed (102 tests, /tmp/m09b-editing-unit.log). Workspace build and public typecheck pass
(/tmp/m09b-editing-build.log, /tmp/m09b-public-typecheck.log). Material browser conformance/axe/read-only
and 12 newly recorded macOS images pass in all three browsers (18 tests); comparison-only run also
passes (/tmp/m09b-material-record.log, /tmp/m09b-material-check.log). Existing committed PNGs are unchanged.
New images remain unapproved. Linux Material generation and comparison passed (12 + 12 tests,
/tmp/m09b-linux-material.log); screens 1/2/5 implementation sign-off remains pending.

Retained failures: /tmp/m09b-themes-build.log recorded a readonly-array type narrowing error in lock
options (fixed without casts to any); /tmp/m09b-material-browser.log used an over-anchored grep and
found no tests; /tmp/m09b-material-browser-2.log records missing new snapshots. All behavioral/axe
assertions reached before those missing snapshots passed. Visual inspection found help text above
the outlined input; the CSS order was fixed before recording. The unapproved first captures are kept
in visual-results/m09b-material-before-layout-fix, separate from committed baselines. No thresholds changed.

## Approved UX plan — 2026-10-21

The owner approved the builder UX designs on **2026-10-21**. Builder themes are required, not optional.
Specs 10/11 and the unchanged exported mockups are saved under docs/spec and docs/design respectively.
The reference HTML is visual evidence, not implementation code. M09a is merged as PR #11 (ef3edfd),
with final head 337999b passing first-attempt CI and full pinned verify (268 unit / 711 browser).

Plan-only PR first, merged only on first-run green CI. Then M09b order: builder primitives/--ofb-\* →
Neutral builder theme → Material form theme → other builder themes and match-form → screens 1/2/5.
M09c owns screen 3 and the root logic-rule engine; M10a adds Table and screen 4 grid/edit-grid authoring.
Existing compact expressions remain available in M09b; future unregistered palette components are not
simulated. Preserve correctness thresholds, platform baselines and the complete existing test intent.

Risks and evidence: accessible pointer/keyboard parity, atomic dialog/drawer undo behavior, theme/focus/
DOM preservation, contrast in all themes/modes/densities, no >50 ms drag task at 500 fields, independent
fresh-session author exercise and owner implementation-screenshot approval. The approved designs are
not approval of future generated baselines. No M09c implementation begins before owner review.

## M09a — Column storage and palette contract (locally verified)

Branch: m09a-columns, from merged M09 (PR #10, 5e1a5f2). Plan: introduce canonical per-column
wire storage and shared traversal; migrate legacy flat width spans without mutating input; route
compile, structural commands and submission schema through column children; filter palette by explicit
builder titles and hide demo registrations by default; add focused migration/drop/move/paste/history
and JSON Schema tests, then full pinned verify and first-attempt current-head CI before PR merge.
No M09b interaction implementation or visual polish belongs to this change.

The current builder UI is a **harness**. Spec 10 (M09b) replaces it with Pointer Events dragging,
drop indicators only while dragging, selection by click, only the active tab on the canvas, and a
tabbed edit dialog. Its existing controls remain here only to exercise engine/schema behavior.

Migration must also handle legacy multi-row grids in onboarding. Preserve field IDs, data scopes,
expressions, widths and reading order; pack old spans into rows and represent multiple mixed-width
rows as nested transparent Columns. Empty trailing space becomes an empty column. Canonical column
widths are integers 1..12 summing to 12. ADR-0015 records the wire/slot and migration decisions.

### Implementation and development checks

Canonical storage is consumed by schema migration/validation, compiled parent-slot metadata,
composite expansion, structural commands, runtime attachment and the existing authoring harness.
Ordinary layouts/Tabs retain components plus optional child slot. All column descendants remain
transparent to data scope; keyed Containers still introduce object paths. JSON Patch points at actual
columns/<index>/components arrays. The default playground excludes employeeObject, SDK card and
Root section registrations; ?demos explicitly restores the existing demo tests. A registered model
without a nonblank builder.title remains usable by the engine but is absent from the palette.

Focused evidence: `packages/schema/tests/columns.test.ts` covers legacy migration, multiple rows,
malformed/mixed storage and immutable/idempotent traversal; `packages/builder-core/tests/columns.test.ts`
covers drops, cross-column moves, exact patches/history, subtree commands, scoped uniqueness,
canonical import, submission JSON Schema and explicit palette titles. Core slots and SDK layout tests
cover effective slots and namespaced composite IDs/references inside columns. The real keyboard paste
case is `column keyboard paste uses the selected collection, replays changes and restores history`.
The existing 50 seeded command sequences now also traverse canonical columns.

Development failure records: `/tmp/m09a-columns-unit.log` (a new test collided with the built-in
hidden type), `/tmp/m09a-columns-integration.log` (a test used an ID where setValue takes a data path),
and `/tmp/m09a-browser-focused.log` (two old flat-fixture/default-demo assumptions, an off-screen
Firefox drag destination and WebKit flex-wrapper intrinsic sizing). Tests use the canonical path and
explicit ?demos; the mouse viewport accommodates both endpoints while retaining the visibility
assertion. Grid column wrappers fix the WebKit extra space, diagnosed in
`/tmp/m09a-column-sizing.log` and `/tmp/m09a-column-sizing2.log`. No screenshot baseline, timeout,
pixel tolerance, size budget or work-count expectation is changed. The interrupted
`/tmp/m09a-browser-fixed.log` exposed one remaining old Contents indicator selector; it now names
Column 1 and retains the same cycle/root-only/atomicity assertions. The corrected focused browser run
passes all 51 cases (`/tmp/m09a-browser-fixed2.log`).

### Acceptance and final local verification — PASS

| Criterion                                                                        | Status / evidence                                                                                                                                                                                                                 |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Canonical per-column storage, valid width sum and immutable/idempotent migration | PASS — schema columns tests: legacy single/multiple rows, gaps/ID collisions, mixed/malformed storage and shared traversal                                                                                                        |
| Drop and move target the selected column                                         | PASS — builder-core `column drops and cross-column moves patch actual collections and undo/redo every byte`; browser `mouse drag builds four levels in declared slots with zero container-specific builder code`                  |
| Keyboard paste and exact history                                                 | PASS — browser `column keyboard paste uses the selected collection, replays changes and restores history`, all three browsers; 50 seeded command sequences include column descendants                                             |
| Submission JSON Schema and composite traversal                                   | PASS — builder-core `submission JSON Schema is transparent across columns including nested object scopes`; SDK `composite column templates migrate and namespace nested ids and references per instance`                          |
| Explicit palette title and hidden default demos                                  | PASS — builder-core `palette requires an explicit nonblank builder title independently of renderer title`; browser `default harness palette hides demos and opt-in restores their engine checks`                                  |
| Contract documentation and M09b boundary                                         | PASS — ADR-0015, specs 01/04/07/10, package READMEs and changeset; harness replacement requirements recorded above                                                                                                                |
| Full pinned verify locally (initial implementation 174663f)                      | PASS — `CI=true caffeinate -i npx --offline --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm verify`, exit 0, `/tmp/m09a-verify.log`: 267 unit tests, 711 browser tests, 16 size budgets and 5 deterministic count checks |

Core line coverage is 91.01%; validation is 99.25%, above the unchanged 90% requirement. All 312
committed macOS/Linux PNGs are unchanged. Local visual comparisons use darwin-arm64 only; the native
Linux CI checks linux-x64 against its own baselines in the pinned official Playwright image. Wall-clock
benchmarks remain isolated advisory CI jobs. Final documentation formatting/lint is checked after
these evidence notes. The PR delivery record holds the exact current-head CI URLs and merge evidence;
merge is permitted only after first-attempt green CI, without reruns to obtain green. M09b is not started.

### Advisory timing follow-up

Initial head 174663f passed all three workflows on attempt 1:
[PR Verify](https://github.com/nawinisha231272-wm/formkit/actions/runs/39637930580),
[push Verify](https://github.com/nawinisha231272-wm/formkit/actions/runs/39637909414), and the advisory
run below. The follow-up head must independently pass before merge; these runs are never rerun.

The first implementation's [isolated Linux A/B run](https://github.com/nawinisha231272-wm/formkit/actions/runs/39637930385)
passed on attempt 1, but reported compile ratios of 1.400/1.547/1.719 for 100/500/1,000 fields. Mount,
edit and theme ratios remained approximately 1.0. This is advisory evidence, not a failed hard gate;
all baselines and this record are retained. Profiling identified repeated column-only schema
condition checks on ordinary fields. The follow-up skips those provably inapplicable conditions,
avoids a JSON copy when no legacy Columns exists, and avoids allocating intermediate collections for
ordinary child traversal. Published-schema parity tests protect the discriminator shortcut; column
shape, width and semantic checks remain intact. All 86 focused tests pass (`/tmp/m09a-fast-unit.log`). The final full unit run also
passes all 268 tests with core line coverage 91.01%; final browser/CI outcomes are in the PR delivery record.
A same-host Node 22.22.3 diagnostic with identical profiling flags measured 16.08 ms before and 11.50 ms
after for 1,000 ordinary fields (`/tmp/m09a-compile-profile.log`, `/tmp/m09a-compile-fast-profile.log`).
These diagnostic samples do not replace any stored platform baseline. The revised source gets a new
commit and first-attempt CI, never a workflow rerun. Final full local verification is logged in
`/tmp/m09a-verify-final.log`; the PR delivery record records its outcome and the final CI URLs.

## M09 — Builder with nested drag and drop

Prerequisites merged on first-run green CI: [M08 approval PR #8](https://github.com/nawinisha231272-wm/formkit/pull/8)
(2976f54) and [plan amendment PR #9](https://github.com/nawinisha231272-wm/formkit/pull/9) (ee57b3e).
Implementation branch: m09-builder. Follow ADR-0014 and the amended M09 acceptance checklist.
Plan: shared slot contracts/validation; nested commands, scoped keys and bounded history; Tabs and
renderer design mode; reusable builder UI and wrappers; automated mouse/keyboard/host/theme evidence;
full pinned verify and initial-green CI. Preserve old images/counts and stop after M09.

### Implementation and focused evidence

Shared ComponentSlot/resolveSlots and optional child slot placement are consumed by compile, commands,
renderer and UI. Slots validate names/kinds/types/capacity/root-only placement; default old layouts keep
omitted wire slots. Optional slot labelKey preserves M08 literal-by-default captions with an English fallback.
Tabs uses configurable stable option values; all panels remain mounted at runtime
and visible in design mode. The UI has generic nested indicators/palette, generated property and
expression-row editors, editable JSON, live preview, outline and mouse/keyboard authoring. The new
@ourform/builder package has only internal runtime dependencies. DOM, light/shadow custom-element,
React and Angular22/21 wrappers preserve owner context/DI and publish nonempty schema patches only.

Focused evidence (final full verification follows below):

- Headless slots, commands and runtime: `/tmp/m09-runtime-node.log`, 76 passing cases, including
  50 seeded sequences with 50 operations each, independent patch replay and byte-identical undo/redo.
- Mouse and keyboard four-level authoring, atomic generic SDK field-only slot rejection and
  authoring-button identity: `tests/e2e/nested-builder.spec.ts`; expression JSON/row regression
  `/tmp/m09-expression-fixed.log` passes. No builder code recognizes built-in container types.
- Tabs runtime: `/tmp/m09-mac-tabs-record.log`, 18 passing cases (three browsers, four themes plus
  read-only/disabled cases). Error summary links reveal hidden targets; API writes stay available.
- Native builder hosts: all 24 Chromium host/theme cases passed during baseline recording. Final
  host matrix also independently replays every emitted patch and checks controlled echoes/context,
  native generated editors, focus/caret, teardown and zero serious/critical axe violations.
- Public contracts/readmes/specs and additive SDK inventory are updated; ADR-0014 implements the
  accepted plan. Starter review row8 is closed by full commands plus command-only production UI.

Development failures are retained in `/tmp/m09-*.log`. Initial new-test assumptions used diagnostic
codes where drag preflight shows an English reason, an implicit select label instead of role/name,
and automatic field focus/initial-data reset instead of the existing summary-focus/empty-reset contract.
Corrected tests preserve those contracts. Angular's new fixture initially used untransformed decorator
syntax; it now follows the existing examples' explicit Component registration. Shared form/data fixtures
now live together under forms/nested-tabs, matching the onboarding convention; 34 affected Node cases
pass in `/tmp/m09-fixture-fixed.log`. A concurrent initial unit run hit the existing 180-second CLI proof
deadline while recording browser images; final verify runs alone. No timeout, pixel tolerance,
correctness assertion, old baseline or deterministic count is relaxed. The initial pinned Linux image
run stopped before test discovery because the new host test directly imported JSON without Node's
required import attribute (`/tmp/m09-linux-new-visuals.log`). It now reads the shared fixture with
readFileSync/JSON.parse, matching existing browser tests; the corrected run has its own log. A newly added theme
assertion then selected a descendant .of-root instead of the preview mount itself; corrected that test
selector. The interrupted diagnostic log is `/tmp/m09-linux-theme-selector-failure.log`; the final
record/comparison run is `/tmp/m09-linux-visuals-split-hosts.log`. Existing assertions are unchanged. The combined React/Tailwind host scenario
then exceeded its unchanged 30-second deadline during axe under x64 emulation. The new host suite now
separates authoring/lifecycle from accessibility, retaining every assertion and timeout; native/chrome
axe coverage still spans every host/theme/browser. A later emulated Angular bootstrap5 case observed
Base while the initial controlled-theme update was pending; the fixture's builderTheme helper now
awaits Angular ApplicationRef.whenStable before and after its signal update, rather than treating
visible child DOM as completed host initialization. `/tmp/m09-linux-angular-theme-readiness.log`
retains that failure. No timeout was extended. Ten fresh native Chromium mounts across Angular22/21
then pass in `/tmp/m09-angular-controlled-theme-repetition.log`; the emulated run must also pass. The next
emulated React case consumed its deadline after snapshot capture, before native authoring began
(`/tmp/m09-linux-host-image-authoring-timeout.log`). Dedicated image cases now preserve those same
captures, while separate full-matrix authoring/lifecycle and accessibility cases retain the original
checks and 30-second deadline. The Linux image helper runs only screenshot cases: runtime Tabs in
three browsers plus all host/theme previews in Chromium, matching the documented image matrix.
Full pnpm verify still runs all three groups for every host/theme/browser. The final image log is
`/tmp/m09-linux-visuals-only.log`. Runtime Tabs also completed both images before an
emulated WebKit case hit its deadline in a later caret assertion (`/tmp/m09-linux-tabs-combined-timeout.log`).
Tabs image capture is now its own case too; every keyboard/validation/caret/reset/axe assertion remains
in the functional matrix with the unchanged timeout. Final image evidence will be recorded from
`/tmp/m09-linux-visuals-separated.log`. Original log: `/tmp/m09-linux-host-combined-timeout.log`.

### Final verification and interaction corrections

The first full pinned verify reached 257 passing unit cases (core 92.11%, validation 99.25% line coverage)
and 698/705 passing browser cases. Its seven failures were confined to the new nested-builder
interaction tests; the original cases and every new screenshot comparison passed. Preserve the log:
`/tmp/m09-full-pinned-verify-nested-failures.log`. A preceding strict-type failure caused by Playwright's
recursive FormDefinition argument serialization was fixed by transporting the fixture as JSON text
(`/tmp/m09-full-pinned-verify-type-failure.log`). No public type was weakened.

The interaction fixes target the actual causes. The cycle test now clicks the selected tree item's own
caption, instead of its descendant-containing LI center. On macOS WebKit, keyboard-only traversal uses
Safari's native Option+Tab (Shift+Option+Tab backwards); other platforms use Tab. After a canvas paste,
Shift+Tab returns to the preceding outline without leaving the document into browser chrome. No mouse
or focus API substitutes for the keyboard-only authoring exercise.

Firefox's pinned engine starts a button drag from inner content but ignores empty button space,
matching [Mozilla bug 568313](https://bugzilla.mozilla.org/show_bug.cgi?id=568313#c23).
An invisible, aria-hidden inner span covers palette buttons and selection handles, retaining their
semantic buttons, in-flow captions, size and appearance. Real mouse gestures now start from the full
hit area, not just the text. No synthetic DragEvent or injected DataTransfer is used. Diagnostic logs
`/tmp/m09-firefox-*.log` retain the unsuccessful threshold, viewport, CSS and ancestor experiments.
The corrected nested suite passes all 15 cases across Chromium, Firefox and WebKit:
`/tmp/m09-nested-native-drag-surface.log`. No user Safari preferences were changed.

Linux visuals were generated and compared successfully in the exact official Playwright 1.56.1 image
recorded by scripts/linux-visuals.sh; final log `/tmp/m09-linux-visuals-separated.log`.
The new 96 images comprise 48 darwin-arm64 and 48 linux-x64 captures: Tabs' two panels in all four themes
and three browsers, plus six builder host modes in four themes in Chromium. AI inspection found no
clipping; this does not claim owner approval of M09 images. All 216 historical PNGs remain byte-identical
and performance baselines are unchanged (`/tmp/m09-baseline-integrity.json`).

### First CI submission and Linux drag-coordinate correction

The initial M09 head 0a446bf passed full pinned macOS verify but failed both Linux submissions on
attempt 1: [PR verify 39620569962](https://github.com/nawinisha231272-wm/formkit/actions/runs/39620569962)
and [push verify 39620546736](https://github.com/nawinisha231272-wm/formkit/actions/runs/39620546736).
Each ran 257 unit cases and 704/705 passing browser cases; the only failure was Firefox's first Tabs
palette drag. Neither run was retried. Original logs are `/tmp/m09-ci-pr-first-failure.log` and
`/tmp/m09-ci-push-first-failure.log`; GitHub retains their complete logs and error-context artifacts.
The advisory [five-pair A/B run 39620570579](https://github.com/nawinisha231272-wm/formkit/actions/runs/39620570579)
passed on attempt 1 (median PR/main ratios 0.974×–1.071×; advisory only).

Reproduced the failure in the exact pinned Linux Playwright image. The source's hover action scrolled
the long palette into view and moved the destination above the viewport (target y≈−133). Native
dragstart fired, but no drop could occur at that off-screen coordinate. The same four-level test
passes after using the existing palette search before each drag and a normal 1600×900 viewport.
The mouse helper now asserts that both bounding boxes remain fully on screen after hover, before
pressing the mouse. This preserves real gestures, every acceptance assertion and every deadline;
there is no synthetic drag, retry loop, pixel change or production-code change in this correction.

Reproduction log `/tmp/m09-linux-drag-diagnosis.log` preserves both the failing original and passing
filtered case, including geometry and native event traces. Diagnostics copied the same portable built
JavaScript into the official image and installed Linux dependencies from the frozen lockfile; they are
interaction evidence, not a new clean-build claim. The corrected complete nested suite's pinned Linux
result is PASS (15/15) in `/tmp/m09-linux-visible-endpoints.log`; the same 15/15 macOS cases pass
in `/tmp/m09-mac-visible-endpoints.log`. Lint and strict test types pass. Current-head full clean Linux build/verify
and final local verification must pass before merge; their links/results belong in the M09 PR evidence.

### Acceptance evidence — M09

| Criterion                                                               | Result | Evidence                                                                                                                                                                                                                                                                       |
| ----------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Shared slots and legacy default-slot JSON                               | PASS   | core `headless static slots are snapshotted; default legacy slots do not alter JSON`; derived-slot/schema-shape tests.                                                                                                                                                         |
| Registry-only Rating/native palette and generated properties            | PASS   | `builder.spec.ts`; every builder-host authoring case edits native generated properties without builder extension code.                                                                                                                                                         |
| Four-level mouse and independent keyboard construction                  | PASS   | `mouse drag builds four levels in declared slots with zero container-specific builder code`; `keyboard alone adds, configures, cuts into a slot, reparents, deletes and undoes`, all three browsers.                                                                           |
| Atomic visible drop refusals and SDK field-only slots                   | PASS   | core `compile validates accepts, capacity, missing slots, root placement and children of fields`; builder-core `declarative named slots build four levels; refused cycles/kinds/capacity/root-only drops preserve redo`; nested-browser generic-slot/cycle/root-only tests.    |
| All commands, scoped keys, stale paths and stable refs                  | PASS   | `cross-scope moves and ChangeKey re-check conflicts, warn stale paths and preserve ref ids`; subtree-duplicate and slot-local wrap/unwrap patch tests.                                                                                                                         |
| 50 random sequences, independent patch replay and byte-exact history    | PASS   | `seed %i: nested commands replay patches and undo/redo every JSON byte`, seeds 1–50 with 50 operations each; `bounded history and atomic JSON import retain exact snapshots and reject malformed drafts`.                                                                      |
| Accessible outline, keyboard move/delete and undo                       | PASS   | nested-builder keyboard and cycle tests use real keys; outline disclosure/selection and toolbar alternatives are covered.                                                                                                                                                      |
| Tabs conformance and visuals in all four themes/hosts                   | PASS   | `Tabs <theme>: keyboard, retained state, error reveal, reset and accessibility`; protected-write/API tests; Node validation/SSR tests; `builder-hosts.spec.ts` six host modes × four themes × three browsers.                                                                  |
| Wrappers, context/DI, replayable schema events, JSON/expression editors | PASS   | builder-host `Tabs, generated native editors, schema events, context, focus and teardown`; nested JSON/expression-row case and existing builder regression. Response edits and controlled echoes emit no schema changes.                                                       |
| Builder axe                                                             | PASS   | `native and chrome accessibility` for every host/theme/browser plus independent four-level builder axe. No serious/critical violations.                                                                                                                                        |
| Preserved baselines and deterministic budgets                           | PASS   | `/tmp/m09-baseline-integrity.json`: 216 old PNGs byte-identical, 96 new PNGs; existing count/size limits unchanged.                                                                                                                                                            |
| Full pinned verify                                                      | PASS   | `CI=true pnpm verify` with Node 22.22.3/pnpm 10.10.0 exits 0: lint, 23 builds, 39 typecheck tasks, 257 unit tests, 705 browser cases, 16 size budgets and five unchanged count cases. Core 92.11% and validation 99.25% line coverage. Log: `/tmp/m09-full-pinned-verify.log`. |

Runtime scope is explicit: schema edits recreate transient session/view state while retaining answers
for surviving field IDs; undo does not restore removed response data. Fixed composites remain
model-owned. There are no M10a/M10b features or external runtime dependencies. M11 retains the human
guide-usability pass. Delivery must pass current-head Linux verify on attempt 1 before merge; exact
remote run links are recorded in the M09 PR verification section. No workflow rerun is used for green.

## M09 plan amendment — implementation not started

The owner authorizes nested drag and drop after the M08 approval docs PR. Plan-only changes rename
M09, add the shared ComponentModel slot contract and optional child slot wire placement (ADR-0014),
move Tabs into M09, split M10 into M10a data structures and M10b advanced inputs, and retain M11/M12
numbering and human guide usability. Original M09 requirements (all commands, expression/property
editors, JSON/preview, DOM/custom-element/React/Angular wrappers, accessibility) remain in scope.

Implementation order after this plan PR merges: shared slot/schema contracts and invariants; nested
commands and bounded history; Tabs/runtime design support; reusable canvas/outline/property/JSON UI
and wrappers; mouse/keyboard/host/theme tests and new visuals; full pinned verify and first-run CI.
Risks: preserving old default-slot layouts/images, data-scope uniqueness/stale paths, subtree identity/
ref rebasing, and focus/native bridge cleanup. Mitigations are explicit tests and independent JSON
Patch replay over 50 random nested sequences. No performance/correctness/pixel thresholds change.
No M10 implementation is authorized by this milestone. Stop when M09 is complete.

## M08 owner gate and baseline approval

Owner reviewed the 24 Yes/No baseline images: approved.

The owner approved the M08 gate. The Full pinned verify checklist now cites the exit-zero log
`/tmp/m08-close-full-pinned-verify.log` and [closure PR #6 CI, attempt 1](https://github.com/nawinisha231272-wm/formkit/actions/runs/39523437523)
directly. This docs-only change records that decision; the M11 human guide-usability task remains.
The next authorized work is a separate plan-amendment PR, followed by M09 implementation.

## M08 record correction and closure checks

Corrected the gate report's stale Full pinned verify cell from Pending to PASS, matching the
existing exit-zero local run (194 unit, 444 browser, 15 size budgets, five count cases).
[Closure PR #6](https://github.com/nawinisha231272-wm/formkit/pull/6) is merged as c8d8254;
[verify](https://github.com/nawinisha231272-wm/formkit/actions/runs/39523437523) passed on
attempt 1 at its final head cb88763. GitHub also confirms the push workflow passed on attempt 1.

Codex opened all 24 added Yes/No PNGs individually (two platforms, three browsers, four themes),
and verified their bytes against the GitHub PR file blob SHAs. All labels/errors are readable;
Base/Tailwind place the No caption below the checkbox, while Bootstrap 4/5 place it beside the
checkbox. Platform typography/native controls differ. This is AI inspection only; human visual
approval was still outstanding at that checkpoint; the subsequent owner approval is recorded above. No baseline or threshold changed. The owner accepts M08 closure;
no M09 plan changes or implementation are authorized by this record correction.

## M08 accepted author trial and gate closure — 2026-10-20 (GO)

Owner decision: a fresh Codex session with no implementation context can meet the author criterion;
the owner additionally accepts this specific Yes/No continued-session trial despite its failed
fresh-session condition. Preserve the provenance correction and original No usability verdict.
A human guide-usability pass moves to M11. This supersedes earlier human-only gate restrictions.
Plan: document the complete value-adapter/shell/caption contracts, ship a nullable boolean adapter
with explicit required semantics, fix CLI help status, test Node/browser/JSON Schema parity and all
four themes, then re-verify and recommend GO/NO-GO before freezing ADR-0003. Record author/times,
original failures and fixes. Open a closure PR, merge only on initial green CI, stop for review.
M09 and M10 roadmap implementation/changes are deferred to the user's separate future prompt.

### Gate result and accepted evidence

**GO recommended. ADR-0003 accepted for the SDK 0.x freeze.** Owner acceptance of this specific
continued-session trial satisfies the amended author criterion; the original fresh-session condition
remains FAIL. Human guide usability is not claimed and remains an M11 task/acceptance criterion.

Author: Codex trial agent in “Build Slider via author guide”, with prior Slider context still present.
Clean f9587cb checkout; first command 19:38:24.920671 EDT, first toggle 19:42:30.615 EDT (reported
4m 05s); total 17m 12s. Original 34-line control passed 3 Node/24 browser tests and four-theme native/
Linux comparisons. Original No comfort verdict, failed adapter/help experiments, allowed-file audit,
source/report commits and hashes are preserved in docs/rehearsals/yes-no/. The owner explicitly
accepted the provenance exception; this is not a claim that a fresh session or human trial happened.

| M08 criterion / correction                   | Result and evidence                                                                                                                                                                                          |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| SDK scenarios A–F                            | PASS — tests/sdk-scenarios.test.ts and tests/e2e/sdk-extensions.spec.ts in full verify.                                                                                                                      |
| Three unedited scaffolds                     | PASS — built CLI, packed SDK, fresh install/frozen-offline reinstall and generated verify (including 48 nested browser cases).                                                                               |
| Accepted author evidence                     | PASS by explicit owner exception, ADR-0013/M08.md; fresh-session condition FAIL remains recorded.                                                                                                            |
| Nullable/tri-state adapter and full contract | PASS — public nullableBooleanValue({requiredTrue?}); seven Node adapter/caption/schema tests, canonical rejection, session/Node/Ajv parity including object-valued adapters.                                 |
| Shell and caption guide                      | PASS — exact compiled inline example, all five shell references, literal caption defaults plus opt-in message keys/fallback. All four actual editors change the preview.                                     |
| Help status                                  | PASS — built --help/-h exit 0 and leave an empty target untouched; invalid generation arguments still fail.                                                                                                  |
| New conformance/visuals                      | PASS — 12 browser cases, four themes/three browsers. Native and pinned Linux each pass recording/comparison; 24 new PNGs. Existing 192 PNG bytes unchanged.                                                  |
| Full pinned verify                           | PASS — Node 22.22.3/pnpm 10.10.0 CI=true pnpm verify exits zero: lint, 22 builds, 37 typechecks, 194 unit tests, 444 browser cases, 15 size budgets, five count cases. Core lines 95.15%; validation 99.25%. |
| Freeze inventory                             | PASS — exact SDK TypeScript/runtime exports, including nullableBooleanValue, match docs/api/sdk-0.x.json; ADR-0003 accepted.                                                                                 |

Complete gate report: [docs/m08-gate-report.md](m08-gate-report.md). Corrective full log:
/tmp/m08-close-full-pinned-verify.log. No runtime dependency or correctness/pixel/size/coverage/count
threshold changed. Original timing baselines and failed-run history remain intact. The closure PR
records current-head initial CI and merge evidence; no failed CI workflow is re-run for green.

Limits: the trial author has not reevaluated comfort after fixes; human usability moves to M11.
Native checkbox null/false share unchecked appearance, explicitly documented with reset and alternative
three-choice guidance. Prepublication kit/initial visual-review requirements remain documented.
No M09/M10 plan change or implementation is included. Stop for owner review after the closure merge.

## M08 author rehearsal corrections — 2026-10-20 (implementation verified; human gate pending)

The Slider exercise is AI-assisted rehearsal only, never independent M08 gate evidence.
Plan: restore protected controls through a core refresh patch without data/processor changes; test
core and every host; simplify the Slider; complete provisioning, numeric/i18n examples, typed fixtures,
scaffolded browser/axe/visual checks and a metadata-driven mini builder/editor assertion helper.
Commit/push every deliverable, prove the guide from a fresh clone of the pushed branch, then rehearse
with a different component and record remaining gaps. Run full pinned verification and initial CI.
The user explicitly authorizes merging the delivery PR after green CI while keeping M08 open for the
independent human report; this supersedes the earlier draft-only delivery restriction. Do not mark
ADR-0003 accepted, tag m08-done, claim the gate passed or begin M09.

### Correction checkpoint before fresh-clone proof

- PASS — core protected-write tests cover disabled/read-only/hidden user writes: stored data and
  state identity are unchanged, no processors run, and a target-only refresh patch restores the
  control. API writes still work. Direct DOM, vanilla, React, Angular 21/22 and Web Component
  light/shadow hosts are covered by `protected-writes.spec.ts` and `authoring.spec.ts` (48 cases).
- PASS — full Quantity example is compiled and its exact guide snippet is checked by
  `tests/author-guide.test.ts`, including typed English fallback and translated output.
- PASS — new Slider/Quantity images: 12 darwin-arm64 and 12 linux-x64, all four themes and all
  three browsers. Linux recording and comparison ran in the official digest-pinned Playwright
  1.56.1 image; existing 168 PNG files are unchanged. No pixel threshold changed.
- Slider source: original 51 physical / 50 nonblank lines; simplified 46 physical / 45 nonblank.
  Excluding imports, comments, blanks and punctuation-only lines: 35 → 28 meaningful lines.
  Original source/report are retained in `docs/rehearsals/`; the new source is
  `apps/docs/examples/slider.ts`. Native range still displays its minimum while the model is null;
  key/pointer handlers retain the first-interaction commit, and reset clears the model.
- Initial focused browser run: 42 passed, six React fixture cases failed because controlled
  `data={}` correctly overrode the schema default with empty data. The protected fixture now
  supplies explicit stored initial data, and tests assert it before mutation. All 48 cases then
  pass. No production behavior or threshold was changed to hide this fixture error.

Fresh clone of pushed `5c78ddf` passed all ten guide steps with an unedited generated project
(build/typecheck, one Node test, 15 browser cases) and a clean SDK tree. The Color rehearsal then
found a real generated-Linux-command failure: pnpm relativizes local-kit tarball paths in its lockfile;
copying the project to /project changed that relationship (ENOENT /ourform-sdk-kit). The correction
preserves the original project/kit absolute directory relationship inside the disposable container,
with read-only source/kit mounts and fresh Linux node_modules. This failure is retained; the pushed
checkout proof and Linux command will be repeated after the fix.

### Pushed guide proof and different-component rehearsal

PASS — final implementation `53402c0f6ee7e2f24015e5cc5d570c1cfc160542` was cloned from GitHub
without overlays, and the exact guide was followed from step 1. All ten commands succeeded, the
SDK clone stayed clean, and hashes proved generated source/config files were unedited. The generated
project passed build/typecheck, one Node test and 15 browser cases. Both initial and corrected clean
clone records are in `docs/rehearsals/fresh-clone-*-proof.json` / `fresh-clone-proof.json`.

PASS — the Color rehearsal used a separately generated project from the corrected pushed kit.
Its portable control has 24 physical lines, placeholder/showSwatch properties and typed translation fallback;
required/pattern rules live in the host fixture, with no protected-state wrapper. Native verification
passed two Node and 15 browser cases. Explicit native and generated Linux recording each passed
15 recording plus 15 update-disabled comparison cases, four themes and three browsers, with 12 PNGs
per platform. The exact generated `pnpm visual:linux:record` succeeded in the pinned official image.
The source, tests, command outcomes, hashes, standalone commit and remaining limitations are in
[the correction report](rehearsals/author-rehearsal-corrections.md), which maps all eight findings to
PASS evidence. The initial style-object author error and Linux kit-path failure are retained there.

PASS — native Linux full pinned `pnpm verify` at `53402c0`:
[push Verify, attempt 1](https://github.com/nawinisha231272-wm/formkit/actions/runs/39509468196)
passes lint, build/typecheck, 187 unit tests, 432 browser cases, all 15 size budgets and five count-gate
cases. Core line coverage is 95.15%; validation 99.25%. CLI integration includes three unedited projects
and 48 nested browser cases. No count baseline, timing baseline, existing PNG or correctness threshold
was relaxed. The earlier `5c78ddf` implementation also passed its initial
[PR Verify](https://github.com/nawinisha231272-wm/formkit/actions/runs/39508959364).

The [isolated A/B at 53402c0](https://github.com/nawinisha231272-wm/formkit/actions/runs/39509473241)
is attempt 1, status=measured, five alternating pairs. At 500 fields compile/mount/edit/theme median
paired ratios are 1.132/0.981/1.004/1.029, advisory. Final local full verification and the final delivery
head's initial CI checks are recorded in [PR #5](https://github.com/nawinisha231272-wm/formkit/pull/5).
No failed run is retried to get green; historical failures remain above/below and in the rehearsal log.

**M08 gate remains NO-GO pending the user's independent human author report and human review.**
The user separately authorizes implementation delivery to merge after green CI. ADR-0003 remains
proposed, no m08-done tag is created, and M09 is not started. AI rehearsals never substitute for human evidence.

## Pre-M08 CI redesign and decisions — 2026-10-20

User decisions (supersede the earlier open questions and wall-clock PR hard gate):

- validateSubmission supports `unknownKeys: 'reject' | 'strip'`, default `'reject'`. Strip removes
  unknown scope keys before validation/provider invocation, without mutating caller data; malformed
  known scopes, unsafe JSON, invalid canonical values and forged calculations still fail.
- Bootstrap 4 remains fully supported for 1.0, alongside base, Bootstrap 5 and Tailwind. Every new
  component must pass conformance and visual checks in all four themes.
- PR correctness hard-gates deterministic work counts. Wall-clock A/B timing is advisory in its own
  job; nightly main timing opens/updates an issue only after three consecutive >20% nights.

Plan: implement and test scope filtering; instrument real per-edit processor/DOM/render counts for
100/500/1,000 fields and onboarding; store exact expected counts; separate timing into isolated A/B
and nightly jobs; test ratio/streak/issue behavior; update standards/ADR/READMEs while preserving all
historical baselines and failures. Run full pinned verify before opening one PR. Its initial CI run
must pass; do not re-run failures for green. Fix causes with reviewed code when needed. After merge,
report this checkpoint and start M08 using its normal milestone process.

### Pre-PR verification evidence

- PASS — full pinned `CI=true pnpm verify` (Node 22.22.3/pnpm 10.10.0): lint, build/typecheck,
  167 unit tests, 357 Chromium/Firefox/WebKit browser cases (including existing visual/a11y checks),
  14 size budgets and five deterministic count-gate browser cases. Core line coverage remains 98.57%;
  validation 99.25%. An initial full run before the final playground demo also passed (354 browser cases).
- PASS — exact work expectations: 25 edits each for 100/500/1,000 fields (26 processors and renders,
  one patch, zero DOM creation/replacement), onboarding (one processor/render/patch, zero DOM work).
  `tests/work-counts/counts.spec.ts` also detects implicit/transient/detached allocations and restores hooks.
- PASS — `tests/ci-performance.test.ts`: increases and decreases, median paired ratios (not ratio of
  medians), exact 20% boundary, three consecutive nights, missing nights/recovery/new-baseline resets,
  duplicate dates, individual-metric streaks, cross-platform state rejection and managed issue updates.
- PASS — real local main-vs-candidate production-build A/B smoke: five alternating pairs, all three
  sizes, 15 samples each; measured JSON/median-ratio summary emitted. This is a harness smoke check,
  not a replacement CI baseline. CI timing runs use their own runners, with builds prepared elsewhere.
- PASS — Node unknown-key tests: default/explicit reject, nested strip, provider-visible filtered
  data, input immutability, opaque adapter objects/arrays, unsafe/malformed/type/required/calculated
  rejection. Browser/Node parity and the playground reject/strip demo pass in all three browsers.
- PASS — original timing workload, both timing baseline JSON files and all existing PNG bytes remain
  unchanged. No correctness, coverage, pixel or size threshold was relaxed. The former 20% PR timing
  rule is explicitly superseded by ADR-0010; all failed-run records below remain intact.

- PASS — release verification includes `scripts/work-count-baseline.mjs`, tested against the immutable
  PR main/base revision. Raising any expected count, removing an existing fixture or changing the
  workload format fails; reviewed decreases are allowed and still must match every measured edit.
  Final full pinned verify exits zero with this guard. The strengthened demo readiness test also passes
  all three browsers separately. No remote CI has been retried or triggered before this final commit.

Remote initial CI is now recorded in the merged checkpoint below. Actual scheduled-night observations
are not claimed before they occur. No CI re-runs were used for green.

### Merged CI checkpoint

[PR #3](https://github.com/nawinisha231272-wm/formkit/pull/3) merged as
`201b6095e3f9407e3734ac80e749a45203575ee6` after all initial checks passed, each on attempt 1:
[PR Verify](https://github.com/nawinisha231272-wm/formkit/actions/runs/39486249662),
[push Verify](https://github.com/nawinisha231272-wm/formkit/actions/runs/39486224605), and
[isolated advisory A/B](https://github.com/nawinisha231272-wm/formkit/actions/runs/39486249733).
Native Linux verified 167 unit tests, 357 browser cases, 14 size budgets and five count-gate cases.
The A/B artifact has status=measured, five alternating main/candidate pairs and all 12 metric ratios;
500-field compile/mount/edit/theme ratios were 1.053/1.008/0.970/0.991. No workflow was re-run for green.
The post-merge main Verify run is [39488293769](https://github.com/nawinisha231272-wm/formkit/actions/runs/39488293769).

PASS — the user changed the default branch to main, verified through the repository API. The nightly
workflow is registered and its first manual diagnostic is [39490884430](https://github.com/nawinisha231272-wm/formkit/actions/runs/39490884430).
Manual diagnostics do not advance nightly streaks or write issues. The post-merge main Verify run
above completed successfully on attempt 1. Actual three-night observations remain prospective.
Repository ruleset 25504006 now requires PRs and the actual GitHub Actions `verify` check, with
non-fast-forward updates prohibited; verified through the branch rules API after the user corrected
the required-check name. No administrative bypass was used.

## M08 — SDK completion (in progress)

Plan: complete typed presets and declarative composites, then plugin packaging/engine installation
with semver, conflicts and requirements; add the component test kit; add verifiable CLI component,
theme and plugin scaffolds; publish author guides and an extension playground; automate scenarios A–F
and four-theme conformance/visuals. Run pinned verify, prepare the ADR-0003 export inventory and PR,
then stop for the M08 gate review. The external developer exercise requires a named independent
human and remains pending until actual guide-only evidence is supplied. Do not start M09.

Risks: expanded child ids/references and object scopes must remain stable; plugin installation must
preserve the headless/model-view boundary and per-engine isolation; generated projects must use the
pinned toolchain without relying on unpublished registry packages. Existing correctness checks and
count baselines remain enforced. Contract details will be recorded in the spec and ADR before freeze.

### M08 implementation checkpoint

Implemented presets (typed portable metadata and native-view preservation), fixed-template Address
composites with stable ids/internal references, bounded headless expansion, and per-engine plugin
installation/semver/conflicts/requirements. Added component value/validation/builder/render helpers,
CLI component/theme/plugin generators and author guides. The CLI proof packs the public packages,
installs all three fresh projects and runs each unedited pnpm verify, with a frozen/offline reinstall
proof after their initial dependency resolution. The package README,
spec 04, proposed ADR-0003, export inventory and changeset document contracts. semver 7.8.5 is the
sole new runtime dependency, to support full npm ranges rather than inventing a partial grammar.

Intermediate evidence: focused SDK/core/test-kit checks pass; the built CLI proof passes all three
scaffolds. SDK scenarios A/B/D source/unit tests pass (Rating is 29 meaningful non-import lines), and
24 browser cases passed across Chromium/Firefox/WebKit after fixing outside-submit blur coordination.
The matrix is being extended with native-component visuals in every theme before final verification.
The initial broad unit run under contention hit existing deadlines; compiler diagnostics for a
composite with no expansion also exposed a compatibility requirement, now preserved as
unsupported-component. The expensive SDK export check now parses declared names and verifies actual
runtime exports directly, preserving the inventory assertion without loading a full compiler graph.
Unit/browser concurrency is bounded; all original deadlines, tests, images and thresholds remain.
These intermediate issues are resolved by the final evidence below; the independent human exercise
and gate review remain pending, so this is not a milestone completion claim.

The user is arranging the independent author exercise and explicitly requires the gate remain pending
until their report. Gate recommendation remains **NO-GO pending that report and human review**.
The nightly diagnostic correction [PR #4](https://github.com/nawinisha231272-wm/formkit/pull/4)
merged as `e20fe437895eafb5cd4a0d938f80791aba813547` after current head
`a05c15e6e82f8672aed1ae8c707938097e724834` passed all checks on attempt 1:
[PR Verify](https://github.com/nawinisha231272-wm/formkit/actions/runs/39495383732),
[push Verify](https://github.com/nawinisha231272-wm/formkit/actions/runs/39495358280),
[advisory A/B](https://github.com/nawinisha231272-wm/formkit/actions/runs/39495383915), and
[manual nightly diagnostic](https://github.com/nawinisha231272-wm/formkit/actions/runs/39495395088).
The native diagnostic measured all three sizes and 12 comparisons; the advisory measured five pairs.
Neither timing artifact reports unavailable/error. Local full pinned verify passed 168 unit tests,
357 browser cases, 14 size budgets and five count checks. Native Linux correctness passed too.
The initial failed diagnostic 39490884430 and local contention failures remain recorded below.
No CI re-runs were used. The user corrected the required check to `verify`; the live rules API now
confirms it, required PRs and prohibited non-fast-forward pushes. Post-merge main CI
[39498170756](https://github.com/nawinisha231272-wm/formkit/actions/runs/39498170756) also passed on
attempt 1. The prerequisite correction is complete.

### M08 acceptance and gate report

| Criterion                                           | Status                     | Evidence                                                                                                                                                                                                                                                                                                             |
| --------------------------------------------------- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Scenarios A–F automated                             | PASS                       | `tests/sdk-scenarios.test.ts`: Rating <30 meaningful lines, one-statement conventional registration, generated palette/max editing/undo/redo. `tests/e2e/sdk-extensions.spec.ts`: real React mappings, four-theme identity/validation/reset, actual Angular portable Rating; 27 cases pass on macOS.                 |
| Component/theme/plugin scaffolds work without edits | PASS                       | `all three unedited CLI scaffolds install from packed workspace packages and pass pinned verify`: built CLI, fresh projects, packed SDK dependencies, initial resolution and frozen/offline reinstall, build/typecheck/value/canonical-validation/generated-palette/undo/redo tests.                                 |
| Independent developer uses guide alone              | PENDING — gate cannot pass | User is arranging the exercise. Record actual name, commands/results and confusing steps after their report; no simulated or implementing-agent evidence substitutes for it.                                                                                                                                         |
| ADR-0003 freezes SDK 0.x export list                | PENDING human gate review  | `docs/adr/0003-sdk-0x-api-freeze.md` and exact `docs/api/sdk-0.x.json`; `SDK 0.x export inventory matches ADR-0003` checks declared and built runtime exports. Proposed until independent exercise/review.                                                                                                           |
| Full pinned verify                                  | PASS                       | `CI=true pnpm verify`, Node 22.22.3 / pnpm 10.10.0: lint, 22 builds, 37 typecheck tasks, 183 unit tests, 384 browser cases, all size budgets and five deterministic count cases. Core lines 95.14%; validation 99.25%. CLI budget includes every emitted JS chunk; its final tightened size check is recorded below. |

Gate recommendation: **NO-GO** until actual independent author evidence and human review. The later author-rehearsal correction request explicitly authorizes merging tested M08 implementation delivery; it does not pass the gate, accept ADR-0003 or authorize M09.

Final automated evidence — full pinned verify exits zero (`/tmp/m08-full-pinned-verify.log`). All
183 unit tests include the actual built CLI/fresh scaffold proof; all 384 browser cases include 27 SDK
cases and existing regressions. Native pinned Node imports core/SDK, installs a semver-checked plugin
and compiles its required form without DOM globals. `sh scripts/linux-visuals.sh record sdk` uses the
exact image in scripts/playwright-container.json, records 24 new Linux SDK PNGs and passes all 12
comparison-only cases. 24 Mac SDK images pass too; representative images were inspected. The existing
120 PNGs, timing workload and platform baselines remain byte-identical. CLI's new 30 kB budget covers
all emitted JS files, including its shared chunk; the follow-up pinned `pnpm size` passes all 15
budgets (CLI 3.07 kB brotlied), and `pnpm lint` passes. All prior budgets are unchanged.

Mac baseline recording with `--update-snapshots=missing` wrote the 12 new native screenshots and
reported them as missing (the pinned Playwright behavior). The subsequent update-disabled comparison
passed all 27 SDK browser cases; no existing screenshot was replaced. Linux recording is restricted
to an empty selected suite before `--update-snapshots=all`, then compared with updates disabled.

Existing 120 PNG bytes, both timing baseline JSON files and the original timing workload are verified
unchanged against main. New SDK visuals are separate platform-specific additions, with existing pixel
thresholds retained. No later-milestone builder commands or repeater/data-source UI are implemented.

### M08 initial native CI failure and scaffold setup correction

At `0ca164db10f4d9e87a1cdb26c31f8673dec4840e`, initial attempt-1
[PR Verify](https://github.com/nawinisha231272-wm/formkit/actions/runs/39501212521) and
[push Verify](https://github.com/nawinisha231272-wm/formkit/actions/runs/39501195234) failed the new
scaffold integration test: `ERR_PNPM_NO_OFFLINE_META` for @types/node@22.15.29. Both pass lint,
build/typecheck and 182 other unit tests; browser/size/count stages were not reached in these runs.
The previous local full verify had passed with an existing registry metadata cache. No CI job is rerun.

Cause: a frozen workspace installation downloads package contents without necessarily storing the
registry metadata needed for a brand-new project's initial dependency resolution. The new proof now
runs the guide's normal initial install with an isolated, initially empty metadata cache, removes
each generated node_modules, then requires `pnpm install --offline --frozen-lockfile` before the same
unedited build/typecheck/value/validation/palette/undo/redo assertions. The generator still performs no
network calls. All existing assertions and deadlines are retained; the offline reinstall is stronger
with a frozen lockfile. The focused corrected proof passes both tests in 30.7 seconds locally.
Final full local/native verification of this correction is pending before claiming remote PASS.

The initial [isolated A/B](https://github.com/nawinisha231272-wm/formkit/actions/runs/39501212559)
completed on attempt 1 with status=measured, five pairs and all 12 Linux ratios. At 500 fields,
compile/mount/edit/theme ratios were 1.173/1.013/0.994/1.009; these remain advisory.
Both failed native runs are retained as evidence; the M08 gate stays NO-GO.

## Linux calibration follow-up — 2026-10-20

[Housekeeping PR #1](https://github.com/nawinisha231272-wm/formkit/pull/1) merged only after both
[PR CI](https://github.com/nawinisha231272-wm/formkit/actions/runs/39469856409) and
[push CI](https://github.com/nawinisha231272-wm/formkit/actions/runs/39469846896) were green at cbddf40:
159 unit tests, all 351 browser cases (60 Linux visual comparisons), all 14 size budgets, lint,
build/type checks and benchmark correctness assertions. Both used the pinned official image and
ubuntu-24.04. Pending Linux performance was explicitly record-only and logged
`linux baseline missing: not enforced`; no performance regression verdict was claimed.

Three successful workflow_dispatch runs measured unchanged main commit
`e89eb62176932a9d35f08b484b9ac3fd2d855381` on ubuntu-24.04:

1. https://github.com/nawinisha231272-wm/formkit/actions/runs/39471823710
2. https://github.com/nawinisha231272-wm/formkit/actions/runs/39471831492
3. https://github.com/nawinisha231272-wm/formkit/actions/runs/39471839601

PASS — no intervening code changes on main; every report identifies a clean checkout of that exact
commit and linux-x64/Chromium. The CLI `scripts/aggregate-ci-baseline.mjs` verifies successful main
run metadata and ubuntu-24.04 job labels through the GitHub API. Each run passes full pinned verify,
including all 159 unit tests, 351 browser cases, 60 Linux comparisons and 14 size budgets. The automatic
main push run also passed but is not one of the three selected calibration reports.

Per-metric medians of the three run medians (milliseconds; JSON retains full precision):

| Fields | Compile | Mount  | 25 edits | Theme changes |
| ------ | ------- | ------ | -------- | ------------- |
| 100    | 2.40    | 11.10  | 57.10    | 16.90         |
| 500    | 5.90    | 52.30  | 136.20   | 91.30         |
| 1000   | 11.00   | 104.10 | 292.70   | 175.70        |

`docs/performance/baselines/linux-x64.json` stores these medians and all three run URLs.
`scripts/performance-policy.json` now sets linuxBaselineRequired=true: the bootstrap exception is
closed. The 500-field gate fails at more than 20% over its Linux baseline; exact ceilings are
7.08/62.76/163.44/109.56 ms for compile/mount/edit/theme. Mac continues enforcing its unchanged artifact.
[ci-linux-baseline PR #2](https://github.com/nawinisha231272-wm/formkit/pull/2) stores the medians and
requires its own full Linux CI to pass against this baseline before merging. After merge, stop;
M08 requires the user's explicit confirmation.
No M08 or undecided product-policy changes are included.

### Initial required-enforcement CI results

The first enforcing [PR run](https://github.com/nawinisha231272-wm/formkit/actions/runs/39474015036/attempts/1)
and [push run](https://github.com/nawinisha231272-wm/formkit/actions/runs/39474008325/attempts/1) at
68e4ee5 pass every correctness check (159 unit tests, 351 browser cases/all 60 visual comparisons,
14 size budgets, lint/build/types), then **FAIL the unchanged Linux performance budget**.
500-field compile/mount/edit/theme: PR 8.40/78.80/194.10/140.80 ms; push
9.90/90.60/214.00/154.30 ms. Both log `linux-x64 performance baseline enforced: fail above 20%`.

No runtime, benchmark workload or harness source differs from the calibration commit; PR #2 changes
only the baseline, required policy and audit documentation. The PR's 1,000-field results remain near
the calibration medians (10.50/107.70/286.80/180.00 ms), while its 500-field phase spikes. This suggests
measurement variability but does not establish a cause. A bounded full-CI retry retains all checks,
original medians and the 20% threshold. These initial failures remain recorded; no green result or
permission to merge is claimed until required enforcement passes.

Latest local full pinned `CI=true pnpm verify` at cbddf40 passes all correctness stages above but
**fails the unchanged Mac timing gate**: compile/mount/edit/theme 6.20/49.50/128.40/86.00 ms versus
ceilings 5.40/44.64/119.52/75.48 ms. A separate pinned `CI=true pnpm benchmark:check` passes at
4.50/36.50/98.70/62.90 ms. These are separate results; the latest combined command is not claimed green.
All 60 Mac PNG bytes and every original Mac timing value remain unchanged. No runtime benchmark
workload, threshold, retry setting or user application was changed to obtain the isolated pass.

## Repository housekeeping — 2026-10-20 (CI/calibration pending)

Scope authorized by the user: platform-select visual/performance baselines, generate Linux-x64 visuals
in the matching official Playwright Docker image, verify the supplied nine starter-kit findings, record
the two open questions, run pinned local verification and push housekeeping. Preserve the M00–M07
branches/tags. No M08 features or changes to either undecided product policy. Linux performance numbers
must remain explicitly pending until three clean CI measurements are available; never borrow macOS
numbers. GitHub CLI repository/Actions access now works (the connector still returns 404). Test
thresholds remain unchanged.

Main's push did trigger [Verify run 39430723757](https://github.com/nawinisha231272-wm/formkit/actions/runs/39430723757)
at cd6517e. It failed with 302 browser cases passing and 49 theme cases failing (Linux compared to Mac
images, plus native dark Submit contrast). This is the original M07 CI result, not a green result or
performance measurement for housekeeping.

Calibration sequencing was resolved by the user's explicit Option 1 approval on 2026-10-20:
merge PR #1 only after all Linux correctness checks pass, with the pending Linux performance stage
record-only and a visible "linux baseline missing: not enforced" line. Mac retains enforcement.
Then collect three successful clean main runs at one unchanged commit on ubuntu-24.04. A second PR,
`ci-linux-baseline`, stores per-metric medians and enables required Linux enforcement (>20%). Merge
it only after its own CI passes, record all three runs/medians/both PRs, and stop before M08.
This supersedes the earlier fail-closed pending-Linux policy and the historical blockers below.

Built: exact platform visual paths; digest/version-pinned official Linux Playwright container and
reproduction wrapper; unchanged Mac baselines; exact-platform performance selection with a pending
Linux artifact; explicit calibration reports and a three-run median aggregator that verifies main
run provenance through the API. The theme conformance page now gives its host-owned Submit button
a light native color scheme and matching ButtonText system color: Linux WebKit's native dark button
otherwise reports 1.81:1 contrast. Explicit background colors were rejected after local verification
showed they change Mac WebKit's native height by three pixels. The final rule retains native geometry.
No runtime SDK source, pixel/timing threshold or existing test assertion is weakened.

The supplied nine findings are audited in docs/starter-kit-review.md: eight PASS, builder commands
PARTIAL until M09.

### Local verification evidence

- PASS — frozen install with Node 22.22.3/pnpm 10.10.0.
- PASS — official pinned linux/amd64 Docker generation: all 60 visual cases with one worker (10.7m).
  Initial emulated two-worker attempts timed out; serialization retains the existing test timeouts.
  PNGs were copied for review after generation; their manifest leaves the independent comparison
  explicitly pending native CI. The wrapper reproduces generation followed by comparison serially.
- PASS — all 60 original Mac PNGs are byte-identical to M07 after relocation; every original Mac
  baseline value is unchanged. No pixel or performance threshold is changed.
- PASS — final native-button fix: all 20 Mac WebKit visual cases pass against existing images.
  A pinned Linux WebKit probe confirms unchanged button geometry and no serious/critical axe issues,
  including inherited Bootstrap-like text styles. Full Linux comparison remains CI evidence.
- PASS — full pinned `CI=true pnpm verify` reaches and passes lint, all builds/typechecks, 158 unit
  tests, 351 browser cases and all 14 size budgets. Core line coverage is 98.57%, validation 99.15%.
- RETRY/PASS — that combined run's Mac benchmark stage initially exceeded the unchanged ceilings
  (500-field compile/mount/edit/theme: 6.40/46.90/126.80/81.40 ms). A separate pinned
  `CI=true pnpm benchmark:check` passes at 4.50/37.60/98.70/63.00 ms after other checks finish.
  The full command's first result is not claimed green; the isolated retry is recorded separately.
  No runtime/workload code or stored timings were changed to obtain the passing check.
- PASS — a final complete pinned `CI=true pnpm verify` on committed 2e2c8e4 exits successfully in one
  run: all stages above plus the Mac performance gate at 4.40/36.70/99.60/63.30 ms. This rerun had no
  Docker work alongside it. The earlier failure/retry remains documented rather than omitted.
- PASS — platform selection/pending-baseline rejection, strict 20% boundary, API-provenanced three-run
  median aggregation and official container/package version alignment pass in the unit suite.

Remote PR, no-update Linux visual comparison and three clean main CI performance runs remain pending.
Under the now-authorized bootstrap, pending Linux verification is record-only; this is not a green
performance regression verdict. Main advances only after all correctness checks pass. M08 is not started.

### Native CI follow-up

[PR #1](https://github.com/nawinisha231272-wm/formkit/pull/1) is open as a draft from housekeeping to main.
The first [push run](https://github.com/nawinisha231272-wm/formkit/actions/runs/39460791176) and
[PR run](https://github.com/nawinisha231272-wm/formkit/actions/runs/39460822825) each pass 234 Chromium/WebKit
cases, including all 40 of their Linux visual comparisons. All 117 Firefox cases fail before launch:
Actions provides a home owned by pwuser while the official container runs as root. The workflow now
matches that disposable directory's ownership to the actual container user; HOME, sandbox flags,
baselines and assertions remain unchanged. A controlled pinned-image probe reproduces the failure
with mismatched ownership and successfully launches Firefox after ownership is restored.

The corrected [PR run 39462700675](https://github.com/nawinisha231272-wm/formkit/actions/runs/39462700675)
passes all 158 unit tests, **351 browser cases (all 60 Linux visual comparisons)** and 14 size budgets.
The screenshot manifest now records the no-update comparison as PASS at 6c71f05. The workflow then
fails reading Git provenance because the host-owned checkout needs an explicit safe.directory entry
in the container user's Git configuration. Only the actual GITHUB_WORKSPACE is trusted; an early
rev-parse/clean-status check is added. No wildcard trust, HOME reassignment, test/threshold change or
baseline timing update is used. The final native rerun is pending.

At 00c1dbf, [push run 39464178487](https://github.com/nawinisha231272-wm/formkit/actions/runs/39464178487)
passes 158 unit tests, all 351 browser cases and 14 size budgets, emits clean linux-x64 provenance,
then fails only on the explicit pending Linux budget. Its report is not eligible for calibration.
The parallel [PR run](https://github.com/nawinisha231272-wm/formkit/actions/runs/39464185762) has one
intermittent Firefox React failure: the flow did not wait for the email provider to finish and remove
an error above the later pointer target. The shared development conformance helper now asserts email aria-busy=false
and aria-invalid=false before proceeding. The original checkbox check and every other assertion remain;
no retry, timeout, pixel allowance or runtime behavior changes. All ten focused Firefox repetitions
pass (`tests/e2e/tier1.spec.ts`, react shared-conformance case, --repeat-each=10).

Final local verification on 354585e again passes lint, builds/types, all 158 unit tests, all 351 browser
cases and 14 size budgets. Its Mac benchmark fails only compile (5.60 ms versus the unchanged 5.40 ms
ceiling); mount/edit/theme pass at 42.90/114.70/73.40 ms. A separate pinned benchmark retry passes at
4.50/36.80/99.80/64.20 ms. The latest combined command is therefore **not claimed green**, although a
complete earlier combined run on 2e2c8e4 passes and both isolated checks pass. Runtime benchmark source
and baseline values are unchanged. Timing variability after the full suite remains explicit.

Native verification of the strengthened readiness assertions passes in both
[push run 39467103066](https://github.com/nawinisha231272-wm/formkit/actions/runs/39467103066) and
[PR run 39467110555](https://github.com/nawinisha231272-wm/formkit/actions/runs/39467110555) at 354585e:
158 unit tests, all 351 browser cases (all 60 Linux comparisons), 14 size budgets and clean linux-x64
provenance. **Both workflows fail only on the explicit pending Linux baseline.** Their housekeeping
timings are not used as calibration evidence: zero of the three required successful main runs exist.
The screenshot manifest records the latest comparison evidence; Mac bytes/timings remain unchanged.

### Authorized bootstrap implementation

The pending-Linux exception is restricted to the exact platform and an explicit
scripts/performance-policy.json switch. Measured Linux and Mac enforce their own baseline. Closing
the switch in PR #2 makes pending Linux fail again. There is no generic measurement bypass.
Unit evidence: `bootstrap records only pending Linux; Mac and measured Linux enforce and calibration
can be closed`; the aggregation test also rejects a different runner type using API job labels.
The workflow retains the pinned image, all correctness checks and benchmark artifact uploads.

PR #1 and the three required main runs are being completed under the approved sequence. No M08 or
product-policy implementation is included. Historical CI failures above remain documented.

## Log

M00 completed on `m00-workspace`; M01 builds directly on that verified commit.

## M00 plan — 2026-10-19

1. Separate schema, headless models and SDK views; preserve starter behavior.
2. Add pinned pnpm, Turbo, strict package builds, boundaries and tests.
3. Move playground to Vite; add fixture, browser smoke checks and CI.
4. Verify from a clean install and record evidence.

Risks: starter renderer accessibility and required Rating remain later-milestone work. The referenced nine-issue review is absent from the supplied kit.

## M00 — Workspace foundation

Implemented six ESM packages with exports and declarations, pnpm 10.10.0 lockfile, Turbo dependency ordering,
strict TypeScript, tsup, Vitest projects, Playwright/axe, ESLint import boundaries, Prettier, size-limit,
Changesets and GitHub Actions. Playground runs through Vite and shares the feedback fixture with tests.
Core now consumes headless models; SDK definitions pair models with portable views. No external runtime
dependencies were added. Package READMEs and ADR-0001 document the transitional API.

### Acceptance evidence

- PASS — original three behaviors: `tests/starter.test.ts` (registry/defaults/validation/subscriptions,
  duplicate type, duplicate key), all three tests passing.
- PASS — core has no DOM lib or SDK dependency: package tsconfig, `pnpm build`, `pnpm typecheck`.
  Additional headless lifecycle tests run in Node; core line coverage is 100% (required minimum 90%).
- PASS — relative cross-package and forbidden direction imports rejected by ESLint:
  `tests/boundaries.test.ts`, two deliberate probes against the real flat config.
- PASS — Vite smoke flow: Text, Rating, theme data preservation, validation and generated property changes
  pass in Chromium, Firefox and WebKit. axe reports zero serious/critical violations in this flow.
- PASS — all six initial packages are below their ADR-recorded 30 kB Brotli budgets: `pnpm size`.
- PASS — `git check-ignore` confirms root and nested dist, dependencies, coverage, Turbo and test output are ignored.
- PASS — full `pnpm verify` (lint, build, typecheck including tests/configs, six unit tests, three browser cases, size).
- PASS — removed every workspace node_modules/dist/.turbo directory and coverage; `CI=true npx pnpm@10.10.0 install --frozen-lockfile` followed by `npx pnpm@10.10.0 verify` succeeds (six unit tests, 100% core lines, three browser cases, six size budgets). This proves a clean local installation; remote-clone CI has not run yet.

### Deviations and limits

- Added keyboard access to the playground's scrollable JSON/output panels after Firefox axe found a serious violation.
- Vitest uses `projects`, its supported workspace configuration, rather than a deprecated workspace file.
- The shell-provided pnpm wrapper runs a different version; checks use `npx pnpm@10.10.0` and local pinned tools.
- Full renderer accessibility and reconciliation are still M02/M03 work; the smoke scan is not full conformance.
- Required Rating retains the starter's zero-empty behavior until M02 as required by M00's behavior-preservation scope.
- Supplied documentation references a nine-issue review and commercial open decisions that are absent from the archives.
- No milestone beyond M00 has been implemented.
- GitHub connector returns 404; GitHub CLI has no authenticated account. A PR cannot currently be opened.

### Review summary — M00: Workspace foundation

This change replaces global-tool starter setup with a reproducible monorepo and preserves the existing demo.
Use `pnpm install --frozen-lockfile`, install Playwright browsers, then `pnpm verify` and `pnpm dev`.
The acceptance checklist above serves as the PR summary while authenticated GitHub access is unavailable.

## M01 plan — 2026-10-19

1. Add full schema types, JSON meta-schema, safe definition diagnostics and migration harness.
2. Implement indexed compilation, object paths, bounded expressions and dependency ordering.
3. Implement immutable session snapshots, affected-field processing and synchronous built-in rules behind the Promise validation API.
4. Port the existing tests/demo to compilation and per-field state; add 20 shared fixtures and targeted regression/security tests.
5. Run coverage and complete verification, document API semantics and push M01.

Risks/clarifications: M00 is the only remote branch and there is no main branch yet, so M01 starts from its verified commit. Arrays, custom/async validators and plugins remain later milestones; definitions requesting unsupported execution capabilities will receive explicit diagnostics. Expression arity/type semantics and calculation overrides will be recorded in an ADR before implementation.

## M01 — Schema and core engine

### Built

- Full 1.0 definition/expression/validation types, Draft 2020-12 meta-schema, safe JSON checks,
  stable structural/semantic diagnostics and the migration harness.
- Per-engine registry and diagnostic-only compilation, frozen definition/model snapshots,
  object scopes, id/path indexes, topological ordering and strongly connected cycle reports.
- Bounded typed expression evaluation with short-circuiting, registered host functions,
  dependency extraction and strict JSONLogic-subset conversion.
- Copy-on-write session snapshots, per-field state, affected-only processing, timing-aware built-in
  validation, touch/validate/submit/reset/dispose, one StatePatch per mutation and processor counters.
- Twenty new shared fixtures (21 including feedback). Renderer reads FieldState and handles
  patches by id; playground compiles definitions and preserves its working form on invalid edits.
- Package docs, spec implementation notes, ADR-0004 and a changeset. Ajv 8.17.1 is dev-only for
  independent meta-schema checks. No external runtime dependencies were added.

### Acceptance evidence

- PASS — all core/schema tests run in Vitest's `headless` Node project without DOM environment;
  strict package builds/typechecks omit DOM libs for schema/core/builder-core.
- PASS — `one change in the 200-field fixture processes only transitive dependents`:
  only f0/f1/f2 counters change and exactly one patch names those fields/paths.
- PASS — `calculation cycles name all and only actual cycle members` reports both a and b,
  excluding the downstream node; self cycles are also diagnosed.
- PASS — `hidden fields clear, skip validation and restore defaults; preserve opts out` plus
  ancestor-state and explicit-null tests verify hide/reappear behavior.
- PASS — `repository executable sources contain no eval, Function construction or with statements`
  parses executable source ASTs, excluding generated output.
- PASS — `prototype-polluting keys and expression paths are compile diagnostics` covers
  **proto**/constructor/prototype object keys and paths and checks no prototype was modified.
- PASS — final unit run: 83 tests; core line coverage 98.59% (minimum 90%), including standalone
  validation/migration of nested scopes. `pnpm install --frozen-lockfile` also passes.
- PASS — six Playwright cases across Chromium/Firefox/WebKit cover feedback, theme switching,
  generated properties, zero serious/critical axe findings in the smoke flow, and invalid-edit recovery.
- PASS — all six size budgets: schema about 2.79 kB and core about 6.63 kB Brotli, below 30 kB each.
- PASS — `CI=true npx pnpm@10.10.0 verify`: lint/format, builds, typechecks including tests,
  Node unit/security tests, browser tests and sizes, rerun successfully on the final implementation.

### Clarifications and limitations

ADR-0004 records expression arities/type behavior, override expiry, object-only paths, snapshot ownership
and submission consistency. Submitting while later edits occur returns the validated invocation snapshot.
Standalone schema validation defers unknown nested scope semantics to the registry-aware compile pass.
M01 diagnoses unsupported arrays, composites, plugins and custom validators instead of executing them.
Existing tests were ported to compile diagnostics, Promise validation and parsed paths; their original
behavioral assertions remain. A renderer guard prevents blur-triggered reentry during theme redraw.
Full control reconciliation, IME handling, shells and accessibility conformance remain M02/M03.

M00 was the only remote branch and main did not exist, so this branch starts from the M00 commit.
GitHub CLI is unauthenticated and the connector still returns 404 for this repository, so a PR
cannot be opened. Git transport remains available for publishing the milestone branch.
No M02 implementation is included.

### Review summary — M01: Schema and core engine

Form definitions now compile safely before session creation. Sessions update only affected fields,
keep immutable nested data snapshots and expose validation/state independently of rendering.
Use `pnpm install --frozen-lockfile`, `pnpm verify`, then `pnpm dev`. The checklist above is the
review summary if PR creation remains unavailable.

## M02 plan — 2026-10-19

1. Complete typed metadata, config/default validation, value helpers and shared control props.
2. Build equivalent Text/Rating VNode and DOM-factory spikes; measure 500-field mount/update/theme,
   authoring size, SSR and real React/Angular embedding before selecting a representation.
3. Record ADR-0002 with raw measurements and reproduction instructions; remove the losing spike.
4. Port four controls, add lifecycle/IME/focus/SSR/type/config tests, keep the playground working.
5. Run pnpm verify and publish the M02 branch only.

Clarification: the M01 starter test hard-codes Rating's buggy default of zero. M02 expressly requires null,
so that single expected value must change; core/schema regression tests remain untouched and a required
unset-Rating test will replace the old accidental acceptance with the specified behavior. No M03 shells,
theme packages or M04 adapter APIs will be implemented. React/Angular work is limited to measured probes.

## M02 — SDK contracts and renderer decision

### Built

- Typed FieldControlProps, ConfigOf, consistent string/nullable-number/boolean value helpers,
  seven property helpers and frozen config resolution from shared metadata validation.
- defineField returns a frozen headless model, builder metadata, properties, shell metadata and
  portable view. Group metadata stays separate from control authoring; no handwritten Rating editor.
- Two actual candidate implementations measured in Chromium: 500 mixed Text/Rating controls,
  focused updates, all-control theme switches, source/bundle size, SSR and real React/Angular probes.
  ADR-0002 selects VNodes with the full tradeoff table and reproduction checkpoint `0f00f17`.
  Both comparison spikes are removed from the final working tree; history retains reproducible source.
- Text, Number, Checkbox and nullable Rating use h() controls. Rating supports max/allowHalf metadata
  and required validation fails for unset/null. Its complete definition is 29 meaningful lines.
- Keyed in-place DOM updates, focus/caret retention, current event callbacks, ref/listener cleanup,
  composition buffering, static escaped SSR and per-field patch updates without render-time validation.
- Playground SDK demo (`/?sdk`) adds Number/Checkbox; development host/lifecycle page checks production
  controls inside React 19.2 and Angular 20.3. Those frameworks/compiler and esbuild are dev dependencies
  for probes/measurement. No external runtime dependencies or public native bridge APIs were added.

### Acceptance evidence

- PASS — Rating <30 meaningful lines: `Rating stays under thirty meaningful authoring lines` counts 29;
  ADR-0002 documents the exact counting method and includes metadata/control without hidden Rating helpers.
- PASS — required Rating with no selection: `required unset Rating fails validation and typed metadata drives defaults`.
- PASS — ADR-0002 contains measured mount/update/theme, authoring, React/Angular effort, SSR and bundle results,
  raw samples and a clear selection. Both hosts verify value updates, callback delivery and cleanup.
- PASS — `expectTypeOf<ConfigOf<typeof ratingField.properties>>()` proves `{ max: number; allowHalf: boolean }`.
- PASS — parameterized invalid-property tests cover wrong number/boolean kinds, min/max bounds and unknown keys;
  all metadata helper kinds/defaults/override copying are also checked.
- DEVIATION — the literal “all M1 tests unchanged” conflicts with M02's required null-empty Rating fix.
  `git diff 378e063 -- packages/core/tests packages/schema/tests` is empty. All 83 existing regression cases
  still pass; the sole starter default assertion changes zero to null. A new required-unset test verifies
  the corrected contract. No test was skipped/deleted or weakened to preserve the old bug.
- PASS — `CI=true npx pnpm@10.10.0 verify`: strict builds/typechecks, lint/format, 95 Node unit tests,
  98.59% core line coverage, 27 browser cases across Chromium/Firefox/WebKit, all six size budgets.
- PASS — browser cases prove stable focused/unrelated controls, caret-preserving themes/keyed reorder,
  composition input handling, form/control cleanup, real host mounting and zero serious/critical axe
  findings in both feedback and the four-control probe. Rendering never calls session.validate().
- PASS — size-limit: schema 3.04 kB, core 6.63 kB, SDK 2.25 kB, components 828 B,
  renderer-dom 3.21 kB, builder-core 459 B Brotli (30 kB budget each).

### Decisions and limitations

ADR-0002 records the representation and the original microbenchmark's scope/limits. DOM factories had
faster isolated props updates/SSR; VNodes reduced author code and theme work with comparable mount cost.
The production patcher adds safety/lifecycle handling beyond the measured minimal spikes; final sizes
are recorded above. Framework single-run cold/warm timings are descriptive and are not scored.

The four-control axe scan exposed aria-required=true on a group role. controlAttributes' group mode now
omits the unsupported attribute, keeping required in control state/core validation. Full required
announcements, group/inline/cell shells, keyboard conformance and real theme packages remain M03.
Synthetic composition events pass in all browsers; this is not a claim of exhaustive real OS IME coverage.

M02 starts from the verified M01 branch because the repository still has no main branch. PR creation
remains unavailable through the unauthenticated GitHub CLI / connector; Git transport publishes the branch.
M03 has not been started.

### Review summary — M02: SDK contracts and renderer decision

Field authors now return typed VNodes, with metadata driving config validation and property editors.
Four controls share the same contract, update in place and support static SSR. Rating's required bug is fixed.
Run `pnpm install --frozen-lockfile`, `pnpm verify`, then `pnpm dev`; use the SDK demo link for all controls.
The acceptance checklist above is the review summary if an authenticated PR cannot be created.

## M03 plan — shells, accessibility and themes

1. Add theme contracts and three compiled presets; document explicit per-mount view/theme registration.
2. Share shell output between DOM/SSR; wire accessible names, descriptions, errors, focus and submit summary.
3. Add scoped token/class resolution and modes without replacing controls, plus playground controls.
4. Add the testing package, state/keyboard/axe/visual checks and run full verification.

Risks: nested control focus, cross-form CSS isolation and screenshot portability. M04 bridges and future
wizard/repeater behavior stay outside this milestone. M02 is published but not merged: this branch stacks
on the verified M02 branch, as before.

## M03 — FieldShell, accessibility and themes

### Built

- Shared DOM/SSR shell generation for field, group (fieldset/legend), inline, cell and none.
  Description, help, prefix/suffix, required, errors and host-provided cell names use common anatomy.
- Scoped ids, labels, described-by/invalid/required/busy/read-only attributes, group required description,
  a single polite live region, failed-submit summary and focus links through focusRef/group fallback.
  `mount` verifies engine ownership; `view.submit`, native submit, setMode and unmount are available.
- Explicit per-mount view/theme registries and base → inherited preset → application → form → component
  resolution. Tokens, classes and dark/high-contrast modes update in place; ids and CSS are isolated by mount.
- Three compiled preset packages with no external production dependency or host CSS scanner requirement.
  Bootstrap 5 fallback includes coexistence rules for checkbox layout and visible error messages.
- `@ourform/testing` supplies browser fixtures/matrices plus a separate `/playwright` assertion entry point.
  Playwright and axe are optional pinned development peers. Bootstrap 5.3.8 is development-only and used
  to test its actual stylesheet; its JavaScript is not imported into the product.
- Playground theme, appearance, direction and submit controls; conformance route at `/theme-probe.html`.
  SDK/renderer READMEs, normative contracts, ADR-0005 and changeset document the public API.

### Decisions and limitations

ADR-0005 records explicit view registration alongside the headless engine and the narrow renderer →
shipped-presets import allowance (preset → SDK types only, no runtime cycle). Legacy renderForm retains
raw ids and its theme names; new mounts generate isolated ids. Static SSR needs a distinct idPrefix per
form on a shared page. Themes are trusted host CSS scoped with `.of-root`, not executable schema data.

Theme appearance uses `themeMode`; native adapter selection and renderer design mode remain with their
own milestones. Multi-value, grids, wizards and async work have no implementations to exercise yet.
Tests preserve every current FieldState and data snapshot, including dirty/touched/errors/pending flags;
this is not a claim about future wizard/row/async implementations. Real OS IME coverage remains broader
than the synthetic regression checks. The browser suite uses Safari's native Option-Tab on macOS for
keyboard traversal, as documented in [Apple's keyboard shortcuts](https://support.apple.com/guide/safari/keyboard-shortcuts-and-gestures-cpsh003/mac).

The 39 PNG baselines cover three themes/modes, read-only states and the actual Bootstrap stylesheet in
three browsers. They were generated/reviewed on macOS with a 2% pixel tolerance for font rasterization;
Linux CI results still require the remote run. DOM/axe/state assertions run independently of pixel checks.
Core/schema and Rating source remain unchanged from M02. No native bridges or builder canvas were added.

M03 stacks on verified M02, since there is still no merged main branch. GitHub CLI authentication is
unavailable (`gh auth status`); the acceptance checklist below serves as the PR review summary.

### Acceptance evidence

- PASS — all three themes/light+dark have zero serious/critical axe violations in the playground:
  `base|bootstrap5|tailwind light|dark: playground axe and unchanged Rating` in all three browsers.
  The package's `checkThemeConformance` also scans the invalid/disabled/focused/hovered fixture in
  light, dark and high-contrast/RTL modes.
- PASS — typing continues at the retained caret after switching through all themes:
  `theme switches preserve typing, focus, caret, field identity and all current session state` checks
  stable DOM identity, focus, selection, data and every FieldState, then types `abcXd` at position 3.
  Existing composition/unrelated-control/cleanup regressions continue to pass.
- PASS — Rating has a fieldset/legend accessible name and a required/error description:
  `checkThemeConformance` asserts name `Rating`, description `Rating is required (required)`, and
  focus navigation to its first enabled button. Axe scans the same DOM. `git diff b12f7f3 --
packages/components/src/rating.ts` is empty; its original 29-line SDK definition remains unchanged.
- PASS — unchanged Rating renders/selects correctly in all presets; the shared fixture's nine
  theme/mode scenarios plus read-only scenarios compare reviewed PNGs in Chromium/Firefox/WebKit.
  `Bootstrap preset works with the real Bootstrap 5 stylesheet installed` additionally checks actual
  Bootstrap CSS, visible errors, a working checkbox and its position within the shell.
- PASS — `keyboard-only feedback completion and submission` traverses the real document keyboard
  order, enters a name, selects four stars, and submits successfully in all three browsers.
- PASS — `failed native submission focuses summary; its links focus through focusRef`, plus the
  two-mount isolation and M02 compatibility/unmount cases, verify navigation and cleanup.
- PASS — `CI=true npx pnpm@10.10.0 verify`: lint/format, builds, strict typechecks, 103 Node tests,
  98.59% core line coverage, 102 browser cases, 39 PNG comparisons and all nine size budgets.
  `npx pnpm@10.10.0 install --frozen-lockfile` also passes. No test was skipped/deleted and no
  threshold was relaxed. The read-only fixture now explicitly blurs and waits for invalid state
  before photographing it; hover checks wait for Bootstrap's real CSS transition to finish.
- PASS — Brotli sizes: schema 3.04 kB, core 6.63 kB, SDK 2.47 kB, components 828 B,
  renderer-dom 5.42 kB, builder-core 459 B (30 kB each); base 989 B, Bootstrap 5 1.17 kB,
  Tailwind 1.07 kB (new 10 kB preset budgets). Existing budgets remain unchanged.

### Review summary — M03: FieldShell, accessibility and themes

Field authors now receive accessible shells and theme parts automatically. Three compiled themes
support scoped, state-preserving theme/mode switching; failed submissions link errors to focus targets.
The development conformance package supplies reusable assertions and fixtures, with the acceptance
checks above as the PR checklist. Run frozen install and `pnpm verify`; `pnpm dev` opens the updated
playground. Static SSR, registration/override rules and compatibility are documented in ADR-0005.
M03 is complete. M04 native bridges and host adapters are next and have not been started.

## M04 plan — native bridges and host adapters

1. Add native descriptors, conventional mappings, safe primitive inference and renderer-owned control slots.
2. Add shared host lifecycle/controlled-data synchronization, then vanilla/Web Component and React adapters.
3. Build the Angular standalone adapter with ng-packagr, host DI and conventional/CVA control support.
4. Add one shared fixture and three real example apps, including native id/object EmployeeLookup controls.
5. Verify cross-host data/errors, context/DI, state, cleanup and all existing checks; publish this milestone only.

Risks: portal ownership/StrictMode cleanup, Angular version/toolchain compatibility and controlled echo loops.
Angular 22 is current and 21 previous (official release/compatibility references checked). The Angular package
uses its supported compiler/TypeScript toolchain; Node 22.22.3 is the reproducible verification runtime.
React 19 is the supported target; React 18 is not claimed without a separate compatibility run.
This branch stacks on verified M03 (still unmerged), matching the existing milestone branch workflow.

## M04 — Native bridges and host adapters

### Built

- Framework-neutral native descriptors, conventional/override prop mappings, explicit runtime primitive
  choices, complex-value adapters and type checks. No implicit global model/view registry exists.
- Opaque native control slots share M03 shells, ARIA/error/focus handling and in-place themes. Native →
  pack → portable resolution is fixed at mount, with type/adapter names in missing-view errors.
- Shared host compilation/session/subscription lifecycle and controlled changed-leaf synchronization.
  Native and imperative submits share the result callback; identical controlled echoes do no work.
- `@ourform/element`: vanilla helper, native property/CustomEvent bridge, explicit configurable custom tag,
  light/Shadow DOM, ready/change/submit events, imperative methods and data-preserving reconnect.
- `@ourform/react`: Form/provider/hooks, actual React portals (with stable field keys), host context,
  controlled/uncontrolled modes and React 19 StrictMode lifecycle. Inputs accept current callbacks.
- `@ourform/angular`: standalone OnPush wrapper, signal-backed readiness, multi-provider registration,
  host element/environment injectors, setInput/output metadata and CVA callbacks with changed-value writes.
  ng-packagr emits partial-compiled FESM/declarations. All examples bootstrap without zone.js.
- Shared native fixture and vanilla/React/Angular examples, plus an Angular 21 compatibility example.
  Each has native EmployeeLookup id and object variants; Angular's object widget exercises CVA.
  `checkHostConformance` compares complete results/errors and normalized accessible control semantics.
- Root toolchain updated to Angular 22.2.3, ng-packagr 22.2.4, TypeScript 6.0.2 and compatible ESLint
  TypeScript parser. Angular 21.2.25 also has its own TypeScript 5.9.3 check. CI pins Node 22.22.3.

### Decisions and limitations

ADR-0006 documents descriptor registration, host-owned registries, opaque control slots and lifetimes.
React/Angular types reject object controls without an adapter. JavaScript cannot inspect erased prop
shapes: string is the runtime default, and non-string inference choices are explicit (number/boolean/
primitive-array). Object emissions without a value adapter fail with a clear message. A native view can
augment a portable type by sharing its model; conflicting models/duplicate adapter views throw.

Angular 22/21 are the current/previous majors in the official release table checked during this milestone:
[releases](https://angular.dev/reference/releases), [toolchain compatibility](https://angular.dev/reference/versions).
Both actual runtime versions are asserted in browser tests. ng-packagr builds the Angular library; the
plain Vite examples intentionally import JIT for their example components. The production library does
not import the compiler. Example JIT bundles produce Vite's size advisory; library budgets are separate.
Angular's only added non-framework production runtime dependency is tslib 2.8.1 for compiler helpers.
React/Angular/RxJS are peers. Angular tooling and compatibility/example frameworks are development tools.

React 19 is tested; React 18 is not claimed. `useForm()` is nullable before readiness; `useForm(ref)` reads
its current imperative handle without subscribing to ref mutations (prefer onReady/context for readiness).
Native fields are client-rendered; native SSR/hydration, plugin resolution and builder UI remain deferred.
Native controls own their internal ARIA/state implementation. CVA read-only falls back to disabled when
no readOnly input exists; the supplied examples implement state forwarding. Framework Shadow DOM control
internals beyond the documented focus/ARIA conventions are not an exhaustive certification claim.

The shared fixture is under fixtures/forms/native because core-only fixture tests do not register native
models. Those original fixtures/tests and Rating source remain unchanged. M03's 39 visual baselines and
pixel thresholds remain unchanged. Verification here is local macOS; remote Linux CI remains a separate run.
This branch stacks on verified M03 (no merged main yet). Git transport works, while `gh auth status` is
unauthenticated; the acceptance/review summary below substitutes for a PR. M05 has not been started.

### Acceptance evidence

- PASS — `all hosts return identical data/errors and equivalent accessible field semantics` compares
  full submissions, full initial error sets and normalized native input semantics in vanilla, React,
  Angular 22 and Angular 21. Each host's `same fixture, errors, native id/object values and submitted
data` also selects id/object employees, rates feedback, asserts exact data and runs axe with zero
  serious/critical violations. The Angular pages assert the actual 22.x/21.x runtime version.
- PASS — per-host `native change/blur, disabled state, context and stable controlled updates` checks
  touched state, disabled propagation, external value updates, stable focus and hook state. `readOnly
props prevent native changes` checks both conventional and object-valued controls. The Angular object
  control exercises CVA; its changed-value writes preserve search input during blur updates.
- PASS — conventional registrations are single statements in all examples: registerElementField,
  registerReactField and provideFormField for employee; only the object variants add a value adapter.
  SDK mapping tests also cover unusual event signatures/prop names and complex-value runtime guards.
- PASS — `primitive models normalize values and enforce the complex-value adapter boundary`, plus
  React/Angular @ts-expect-error checks and the working object examples. Typed non-string registrations
  require explicit valueType/value choices. Unsafe native property mappings are also rejected.
- PASS — React's native Lookup reads `React host context` through a real createPortal. The per-host
  state/context test asserts it; the example runs inside StrictMode and exercises useForm/useField.
- PASS — both Angular versions' native Lookup reads `Angular host context` from a component-local
  provider, proving host element DI alongside the EnvironmentInjector. Both examples are zoneless.
- PASS — all four hosts' `native typing and caret survive theme changes`; all four unmount cases;
  custom-element light/shadow property/event/method/reconnect cases. Existing M03 IME/focus/lifecycle
  regressions remain unchanged and pass. View precedence, model sharing/duplicate rejection, controlled
  echo no-ops and Node-safe element import have unit coverage.
- PASS — exact reproducible command:
  `CI=true npx --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm verify`.
  Lint/format, all builds (including ng-packagr), strict checks (including TS 5.9 Angular 21), 112 Node
  tests, 98.59% core line coverage, 171 browser cases in three browsers and all 12 size budgets pass.
  Frozen-lockfile installation also passes. No test was skipped/deleted, core regression was changed,
  visual baseline was regenerated or threshold was relaxed during this milestone.
- PASS — Brotli sizes: schema 3.04 kB, core 6.63 kB, SDK 3.3 kB, components 828 B,
  renderer-dom 6.58 kB, builder-core 459 B; element 1.5 kB, React 1.4 kB, Angular 2.38 kB
  (30 kB each). Presets remain base 989 B, Bootstrap 1.17 kB, Tailwind 1.07 kB (10 kB each).

### Review summary — M04: Native bridges and host adapters

Native controls now share the existing shells/session while retaining React context and Angular host DI.
The three adapters and examples support controlled updates, state forwarding, submission and cleanup.
The checklist above is the PR acceptance summary. Build with Node 22.22.3/pnpm 10.10.0, run verify, then
start an example on ports 4181–4184; the playground links to the primary examples. ADR-0006 and package
READMEs describe registration/inference, framework support and client-rendering limits. M04 is complete.
M05 mini builder and Phase 0 gate is next; it has not been started and requires human review when built.

## M05 — Mini builder and Phase 0 gate (implementation complete; review pending)

Plan: implement immutable headless AddComponent/UpdateProperty/RemoveComponent commands, inverses,
JSON patches and undo/redo; discover the palette and generated property panels from engine metadata.
Add a simple list-based playground builder with Rating and the existing native EmployeeLookup,
live preview and JSON. Add Bootstrap 4 alongside Bootstrap 5 at the user's explicit request, with
compiled fallback and real framework stylesheet checks. Run the complete Phase 0 acceptance suite,
offline build/runtime checks and size measurements; write the gate report and stop before M06.
Risks: command rejection must not corrupt history, builder edits must preserve valid schema, existing
native/framework regressions and visual baselines must remain valid, and the phase gate requires review.
This branch stacks on verified M04 because the earlier milestone branches have not been merged.

### Built

- Headless createBuilder with immutable snapshots, selection, AddComponent/UpdateProperty/RemoveComponent,
  inverses, undo/redo, diagnostic rejection, registry-discovered palettes and generated grouped panels.
- RFC 6902 definition patches: component add/remove/replace and root replace for exact history replay.
  Seeded randomized command sequences independently replay patches and verify every undo/redo snapshot.
  Key generation accounts for transparent layouts/object scopes even in unresolved-reference drafts.
- Mini builder at /builder.html: grouped palette, selectable list, generated generic editors, live native
  preview, JSON and latest patch, undo/redo/removal, responsive chrome and all four theme choices.
- Existing native EmployeeLookup extracted from the vanilla example into a shared module. It and Rating
  register through normal field descriptors/metadata; no component-specific builder UI exists. The native
  searchPlaceholder property demonstrates automatically generated editing with an observable preview change.
- New Bootstrap 4 preset beside Bootstrap 5, base and Tailwind. Both Bootstrap presets include compiled
  fallback CSS and are checked against real, independently loaded framework stylesheets (4.6.2/5.3.8).
  No framework JS is loaded or added to library runtime dependencies. Bootstrap's npm package auto-installs
  jQuery/Popper peers for the development stylesheet dependency only; these are not imported by the preset.
- New optional ariaLabel wire property keeps meta uninterpreted; shared shells preserve visible labels and
  forward accessible overrides to portable/native controls. Standard placeholder is forwarded through SDK
  control props. Neither change rewrites Rating. SDK defaults cover generated base property labels.
- macOS OS-enforced offline build proof, including an explicit outbound TCP denial check. All 19 package
  scripts run without Turbo caching; browser tests separately go offline and exercise native editing,
  theme switching, client validation and submission.

### Decisions, findings and limits

ADR-0007 and the updated specs document the M05 contract. Hidden aliases visibleWhen=false; clearing it
removes that expression. Custom editor ids are metadata only, expressions/options use generic JSON text,
layout width is stored for later layout rendering. Full builder UI/drag-drop/other commands remain M09.
History stores unbounded before/after snapshots for this proof; production memory bounds belong to M09.
Schema edits recreate preview sessions with current data, resetting transient touched/errors; theme/mode
changes retain session and DOM state. Unresolved-reference drafts cannot preview until repaired or undone.
The compiler reports reference problems before deeper graph diagnostics; repair references to expose any
additional compile issues. This remains a strict engine boundary, with no rendering of invalid drafts.

The first axe run found an ARIA label on the empty preview output pre without a region role; roles were
added rather than suppressing the rule. Explicit null JSON property values are retained in generated
editors. Clearing absent nested properties is a history no-op. Duplicate/reserved keys, bad expression
input and invalid metadata edits remain rejected. No core or Rating source or existing PNG was changed.
The 21 new Bootstrap 4 PNGs were reviewed across all three browsers; the existing 39 remain unchanged.

Turbo could not spawn jobs under macOS's deny-network policy. The offline proof therefore runs every
package's same build script directly using pnpm's dependency order, bypassing Turbo/cache; ordinary verify
still exercises Turbo. Dependency installation requires cached/local packages for the offline proof.
No licensing service exists in Phase 0. This verifies independence from network licensing, not production
commercial licensing functionality. Remote Linux CI and branch merges remain separate from local checks.

### Acceptance evidence

- PASS — same JSON renders in vanilla, React and Angular: hosts.spec.ts test `all hosts return identical
data/errors and equivalent accessible field semantics` compares full data/error sets and normalized
  accessible controls across vanilla, React 19, Angular 22 and Angular 21. Each host also submits the shared
  fixture with conventional and object native controls. Existing host tests remain unchanged.
- PASS — composition-only custom Rating: SDK test `Rating stays under thirty meaningful authoring lines`
  counts 29 lines, and Rating's source remains unchanged from the earlier proof.
- PASS — native React receives value/blur/disabled state: its `native change/blur, disabled state, context
and stable controlled updates` case plus readOnly/caret/unmount cases, under real portals/StrictMode.
- PASS — native Angular equivalent: the same host tests exercise actual Angular 22/21 runtimes, component
  DI, outputs and the object ControlValueAccessor. The framework examples and their assertions are retained.
- PASS — automatic palette: unit `palette and property groups discover arbitrary native metadata, options
and visibility without global registration`; browser `registry palette and generated Rating/native editors
drive JSON, preview, patches and history` discovers Rating and EmployeeLookup.
- PASS — automatic custom property editors: those tests edit Rating's max and native searchPlaceholder,
  assert native value/touched/disabled and exact preview changes. No field-specific builder editor exists.
  `generated JSON editors retain explicit null values rather than substituting defaults` covers null JSON.
- PASS — base/Bootstrap 4/Bootstrap 5/Tailwind with unchanged Rating: four-theme conformance/axe/snapshot
  matrix, real Bootstrap 4 CSS in light/dark/high-contrast, and retained real Bootstrap 5 CSS case.
  The new 21 PNGs were deliberately created/reviewed; no existing PNG or pixel threshold was changed.
- PASS — themes preserve state: `theme switches preserve typing, focus, caret, field identity and all
current session state` includes Bootstrap 4; builder `all preview themes preserve focused native typing,
caret and complete session state` includes both Bootstrap versions; native host caret regressions pass.
- PASS — backend-free client validation: `offline runtime: native builder editing and client validation/
submission need no backend or licensing endpoint` exercises required failure and successful submission
  with native data while offline. All three browsers pass. `base placeholder, required validation and
hidden editors affect the shared preview` covers base authoring controls.
- PASS — offline build/runtime: `sh scripts/verify-offline.sh` returns success, logs outbound TCP blocked
  (EPERM) and builds all 19 package scripts with all network operations denied. The browser offline test
  additionally rejects external requests and asserts no external request attempt occurred.
- PASS — pinned full verification:
  `CI=true npx --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm verify`.
  Lint/format, all 19 builds, strict checks (including Angular 21's TS 5.9 check), 123 unit tests,
  98.59% core line coverage, 216 browser cases and 13 size budgets pass. Frozen-lockfile install passes.
  Randomized command testing uses 25 seeds × 50 commands with independent JSON Patch replay and exact
  undo/redo comparisons. Invalid/rejected edits preserve history and subscriptions. New draft-key/no-op
  regressions cover the final API review fixes. No test was weakened, skipped or deleted.
- PASS — current Brotli sizes (limits unchanged): schema 3.06 kB, core 6.63 kB, SDK 3.54 kB,
  components 828 B, renderer 6.68 kB, builder-core 4 kB, element 1.5 kB, React 1.4 kB, Angular 2.38 kB
  (30 kB budgets); base 989 B, Bootstrap 4 1.19 kB, Bootstrap 5 1.17 kB, Tailwind 1.07 kB (10 kB each).

### Review summary — M05: Mini builder and Phase 0 gate

The mini builder proves model discovery, generated panels, native preview, commands and exact history.
Bootstrap 4 is now an independent shipped theme alongside Bootstrap 5. Open /builder.html after starting
pnpm dev, add/edit Rating and EmployeeLookup, switch themes and inspect JSON/patches. ADR-0007, package
READMEs and the changeset describe the public contracts and proof boundaries. Git transport works;
`gh auth status` reports no authenticated host, so this summary substitutes for a PR.

M05 implementation and verification are complete. docs/phase0-report.md recommends GO to Phase 1 after
human review. No architectural blocker remains for that proof, with the documented memory/preview/draft
limits. **Stop here: AGENTS.md and M05 explicitly require human sign-off before M06.** M06 has not begun.

## M06 — Validation package and Tier 1 fields

The user's instruction to proceed after the M05 report authorizes Phase 1. Plan: add a headless
validation facade and submission JSON Schema, shared custom/async validators with cancellation and
pending state, localization, then the Tier 1 controls and reusable cross-host conformance coverage.
Add fixtures and a playground demo, retain all four themes including Bootstrap 4/5, run complete
verification with per-package core/validation coverage, and document API decisions/evidence.
Risks: async races must never publish stale errors; server validation must reject malformed payloads;
schema generation must retain annotations for runtime-only conditions and custom rules; Content must
use an allow-list without writing untrusted HTML. This branch stacks on verified M05 (671e5e5), as prior
milestone branches are still unmerged. No layouts/arrays or other later-milestone features are planned.

### Built

- Headless @ourform/validation with compileForm and validateSubmission, sharing the session's exact
  rules in customer Node and browsers. Untrusted payloads are checked before host validators: unsafe
  JSON, extra keys, malformed scopes, coercions, missing required defaults and forged calculations fail.
  Custom serialized values, including null, retain their normalize/serialize round-trip contract.
- Draft 2020-12 toSubmissionSchema with scoped objects, adapter hints, static required/bounds/patterns,
  email/options and Unicode code-point lengths. Every valid legacy definition has explicit good/bad
  submission companions, alongside the new Tier 1 registration fixture.
- Per-engine custom validator registry alongside existing host functions; compiled argument dependencies,
  actual AbortSignal, pending state, cancellation and stale-result protection. Reset, disposal, hiding,
  newer validation and dependency changes abort obsolete runs, even if the provider ignores its signal.
  Superseded async submissions fail closed. Host failures become stable validation errors.
- Localization provider and shared English message catalog, retaining existing renderer translations.
  Textarea, Email, Password, Radio, Select, Hidden, Content and Button join Text, Number and Checkbox.
  Content renders a bounded allow-list to safe VNodes; submit/reset/custom buttons reuse host/session
  behavior. Non-value controls require no dummy data keys. All adapters share the built-in registry,
  which also makes the builder discover the new control metadata automatically.
- Reusable component conformance kit and /tier1.html demo with actual DOM, React and Angular hosts,
  host-provided async email validation, Spanish overrides, JSON Schema/submission output, and all four
  themes. Bootstrap 4 and Bootstrap 5 remain independent themes alongside base and Tailwind.

### Decisions, findings and limits

ADR-0008 and the package READMEs/specs define the new contracts. There is no new external runtime
dependency; Ajv remains development-only. Core/validation still compile without the DOM library and
import no Node runtime module. Development Node types describe the shared AbortSignal globals.
Dynamic visibility/validation, calculations and custom rules remain explicit x-ourform-\* annotations;
bare Ajv does not execute them. Arbitrary custom adapter emptiness/domain semantics require appropriate
adapter schema hints and model validators. Content supports the documented markup subset; it is not
a general HTML5 parser or an HTML-string sanitizer for other sinks. Host providers own I/O and timeouts.

Real radio clicks exposed blur validation removing error rows between pointer down and activation.
The renderer now defers pointer-driven touches until activation ends, retains immediate keyboard blur,
and cleans up its listeners/timers. Reset clears queued touches, preserving freshly reset field state;
the cross-host conformance test resets directly from a focused input and checks every touched flag.
Select values are installed after their options. Theme action-button
styling applies only to direct action controls, so transparent containers cannot recolor nested Rating
buttons. Tests retain real clicks and existing assertions. Rating remains unchanged at 29 authoring
lines. No existing visual baseline, test assertion or pixel threshold was relaxed or regenerated.
Schema review also caught an Email field's explicit host pattern being overwritten by the built-in
email constraint. Both now remain in the schema; a regression compares Ajv/runtime results for a valid
address, another domain and malformed syntax. The previous successful full run was repeated after
these final fixes; an intermediate run was deliberately interrupted to rebuild the corrected schema.

### Acceptance evidence

- PASS — browser/Node parity for every fixture: tier1.spec.ts `all shared fixtures yield byte-equivalent
validation results in browser and customer Node` compares complete compile diagnostics and validation
  results across legacy definitions/default data, all explicit legacy good/bad companions, and Tier 1
  samples. All three browsers pass. Headless `every legacy fixture compiles/diagnoses consistently;
canonical data yields identical session/submission results` separately compares session/facade results.
- PASS — generated JSON Schema: `explicit good/bad data companions for every legacy fixture pass/fail
both SDK and Ajv` covers all 16 valid legacy definitions; `Tier 1 generated schema accepts all good samples
and rejects every bad sample in Ajv and runtime` covers registration. Ajv uses Draft 2020-12. Nested
  required scopes, optional empties, Unicode lengths, isolated schema snapshots, custom serialization,
  null empties and combined explicit/email patterns have independent regressions.
- PASS — all Tier 1 fields in all three hosts: shared checkComponentConformance executes unchanged in
  actual DOM, React and Angular under `every Tier 1 field passes shared conformance, actions and reset`.
  It fills/submits every value type, checks Hidden/Content, validation summary/focus, custom action and
  reset, including untouched state after resetting a focused control. axe runs in base, Bootstrap 4,
  Bootstrap 5 and Tailwind. Separate per-host tests cover read-only/disabled controls, pending async
  results, stale signals, unmount/listener cleanup and theme identity/focus/caret preservation.
- PASS — safe Content: components unit `Content uses a bounded allow-list of tags and anchor attributes,
never raw HTML` covers the attack corpus; `Content strips executable markup and unsafe URLs in the real
DOM` checks each host for absent executable nodes/events/javascript URLs, retained safe links and no
  executed script flag, in all three browsers.
- PASS — custom/async registries, cancellation and localization: 12 core async-validation tests cover
  pending, superseded submit, ignored signals, reset/dispose/hiding, compiled argument dependencies,
  host failures/malformed results, registry isolation/diagnostics, localization and safe catalog lookup.
  Existing host-function expression tests remain unchanged. Browser Spanish-provider and cross-host
  async tests verify rendered behavior; customer Node providers are covered by validation tests.
- PASS — validation line coverage 99.15%; core 98.57%. Each package independently enforces at least 90%
  through Vitest coverage thresholds. No threshold was lowered and no test was weakened/skipped/deleted.
- PASS — full pinned verification:
  `CI=true npx --offline --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm verify` exits 0.
  Lint/format, all 20 builds, strict checks including Angular 21's TypeScript 5.9 check, 150 unit tests,
  267 browser cases and all 14 size budgets pass. The 60 existing PNG baselines remain unchanged.
  Frozen-lockfile installation also passes. This is local macOS evidence, not a remote Linux CI claim.
- PASS — Brotli sizes: schema 4.18 kB, core 8.9 kB, SDK 3.16 kB, components 2.81 kB, renderer 7.23 kB,
  builder-core 4 kB, element 1.47 kB, React 1.39 kB, Angular 2.36 kB, validation 1.05 kB (30 kB each);
  base 1.08 kB, Bootstrap 4 1.27 kB, Bootstrap 5 1.26 kB, Tailwind 1.17 kB (10 kB each).

### Review summary — M06: Validation package and Tier 1 fields

Customer Node and browser validation now share canonical submission checks and cancellable validators.
Static submission schemas and the complete Tier 1 field set are available through public packages,
with localization, safe Content, portable actions and all four themes. /tier1.html demonstrates actual
DOM/React/Angular hosts and host-provided async validation without backend calls. Package READMEs,
updated specs, ADR-0008 and the changeset describe the public contracts and static-schema/Content limits.
The acceptance checklist above is the review body. Git transport works, but `gh auth status` reports no
authenticated host, so this summary substitutes for a PR. The branch remains stacked on unmerged M05.

M06 is complete. No open contract question remains for this scope. M07 — Layouts and production adapters
has not begun; its Phase 1 gate will require a separate report and human review.

## M07 — Layouts and production adapters

Plan: add SDK-composed Panel/Columns/Fieldset/Container layouts with semantic DOM/SSR and 12-column
widths; strengthen controlled/uncontrolled adapter and element attribute/property synchronization;
share a realistic 40-value customer onboarding fixture across examples; exercise read-only, summary,
reset and static SSR/client remount; add the 100/500/1,000-field benchmark app and a measured 500-field
baseline with a strict 20% CI regression check. Retain all four themes and existing visual baselines.
Run full verification and the offline sample-app proof, document APIs/decisions and the Phase 1 gate,
then stop for review. Risks: layout refresh must retain child DOM/focus, controlled echoes must not
overwrite rapid typing, attributes must not reenter setters, and timing measurements need repeatable
sampling with explicit platform limits. This branch stacks on verified M06 (2bd5755); prior branches
remain unmerged. No wizard/tabs/arrays or later-milestone work is included.

### Built

- Public composition-based defineLayout plus Panel, Columns, Fieldset and object-scoped Container.
  Independent child units survive parent/theme updates; semantic section/legend/group headings share
  escaped DOM/SSR generation. A 12-track responsive grid consumes node.layout.width and stacks at 640px.
  Base layout CSS is inherited by Bootstrap 4, Bootstrap 5 and Tailwind. builtinFields remains compatible;
  builtinLayouts/builtinComponents provide explicit expanded registries for hosts and the builder.
- Shared realistic customer onboarding: 40 value controls across contact/company/address/preferences,
  nested object data, static options, required rules, numeric bounds, Hidden defaults and action buttons.
  Vanilla, React, Angular 22 and Angular 21 examples expose ?onboarding, uncontrolled and read-only modes.
- Renderer-aware public reset clears summary/submitted state and deferred blur touches. Element attributes
  observe schema/data JSON, theme and read-only; property reflection preserves editing on theme changes.
  Invalid schema/appearance input retains the last valid property and emits of-error; schema removal
  clears the controller, with data retained for a later mount. Disconnect/reconnect retains data.
- Static portable SSR in the built playground onboarding HTML, followed by an explicit fresh client
  mount. Production preview checks JS-disabled readability, duplicate-free remount and offline editing,
  validation, both Bootstrap themes, submission and reset. Native control SSR/hydration remains deferred.
- Separate benchmarks app with 100/500/1,000 real controls, 25 dependent calculations and forced layout.
  Recorded 15-sample medians after three warm-ups. A separate one-worker Chromium gate checks every
  500-field metric against baseline ×1.20; verify/CI includes it and uploads benchmark reports.

### Findings and decisions

ADR-0009 documents APIs and proof limits. SSR initially appended child markup only for div/fieldset;
semantic section roots now retain all children, with a 54-unit/40-value fixture regression and a real
JS-disabled production-page check. Named div layouts use role=group for a valid accessible name.
Host compatibility checks kind/dataScope as well as normalization identity, preventing conflicting
non-value layout registrations. Invalid attribute updates are transactional for schema/appearance;
later read-only changes and remount remain usable after a rejected input.

An initial randomized builder timeout occurred while builds/browser/unit checks ran concurrently;
verification was sequenced without changing its timeout or assertions. A development-server import
error during package rebuild was likewise removed by sequencing builds before browser checks. Final
review corrections interrupted intermediate verification; the complete suite is rerun on the final tree.
No external runtime dependency was added. Existing visual baselines and test thresholds are retained.
The first full browser matrix passed 313/315 cases; two new Firefox cases exceeded the default test
time while performing four complete 40-field axe scans. These theme cases are now parameterized into
separate tests, retaining every state/data/focus/caret/axe assertion and the original time limits.
No axe rule, timeout, assertion or visual baseline was relaxed to resolve it.

### Acceptance evidence

- PASS — 40-field fixture filled/validated/submitted in all hosts: onboarding.spec.ts cases
  `<host> <mode>: 40-field onboarding, rapid typing, scoped submit and public reset` run in vanilla,
  React, Angular 22 and Angular 21, in all three browsers. Exact submitted nested data matches the shared
  customer.data.json. They verify failed-submit summary focus, successful submit and public reset state.
  The vanilla host is imperative; controlled/uncontrolled ownership is exercised in React/Angular.
- PASS — controlled data without lost keystrokes: those cases type with delay 0, assert the complete
  typed value, then submit the full fixture. Both React/Angular ownership modes pass. Each host/theme's
  separate read-only case preserves data, focused input identity and caret and runs axe with no serious
  or critical violation. Existing native controlled/portal/DI/CVA/IME tests remain unchanged.
- PASS — layouts: `40-field onboarding uses transparent layouts, an object container and consistent
escaped semantic SSR` asserts 40 value nodes, all 54 rendered component units, four object keys and
  customer Node validation. `defineLayout composes frozen per-definition metadata without a value
adapter`, conflicting-scope registration and escaped named-group tests cover the public API. Browser
  `responsive columns retain document order and child identity on resize and theme updates` checks
  12-column placement, mobile stacking, focused DOM identity, retained value and no horizontal overflow.
- PASS — element property/attribute sync: `custom element attributes/properties sync data, theme and
read-only without losing reconnect state` covers initial JSON/appearance attributes, rapid editing,
  incoming data, reflected theme/readOnly, caret, reconnect, JSON/compile/theme rejection without
  poisoning the valid properties, continued use after rejection, reset, schema removal and remount.
- PASS — SSR/remount: `built static SSR is readable without JS and client remount replaces it without
duplicate controls` loads the actual production HTML with JS disabled, checks labels/legend, then
  checks a fresh interactive mount with one control per id and one form live region. Node SSR tests
  retain the section/fieldset hierarchy, escaped labels and every child. Native-view SSR is not claimed.
- PASS — recorded 500-field baseline and >20% CI rejection: docs/performance/m07-baseline.json records
  actual 100/500/1,000-control medians (3 warm-ups, 15 samples each). `performance budget accepts the
20% boundary and rejects each metric beyond it` tests the exact boundary, each over-budget metric and
  non-finite input. The one-worker `measured 100/500/1000-field baseline and strict 500-field performance
budget` gate passes, including 650 affected processors, count, focus/identity and cleanup assertions.
  pnpm verify/CI runs the gate; the workflow uploads benchmark JSON. Check never rewrites the baseline.
- PASS — offline production sample gate: `Phase 1 gate: built onboarding edits, themes, validates,
submits and resets with networking disabled` loads built package/app output, disables networking,
  checks failed validation/focus, fills all 40 values, switches Bootstrap 4 → 5, submits exact nested
  data and resets, without an external request. All three browsers pass. `sh scripts/verify-offline.sh`
  separately logs outbound TCP denied by OS policy (EPERM), bypasses Turbo caches and successfully
  builds every one of the 21 package/app scripts under macOS network denial.
- PASS — full pinned verification:
  `CI=true npx --offline --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm verify` exits 0.
  Lint/format, 21 builds, strict checks including Angular 21's TypeScript 5.9 check, 155 unit tests,
  core 98.57% / validation 99.15% line coverage, 351 browser cases, 14 size budgets and the separate
  performance gate pass. Frozen-lockfile offline installation passes. All 60 prior PNGs and their
  thresholds remain unchanged. No original test was deleted, skipped or weakened; Rating is unchanged.
- PASS — API documentation: package READMEs provide runnable layout/SSR/host examples, with playground
  and benchmark commands. ADR-0009, specs 04/05/06/09 and the changeset document the final contracts.

### Phase 1 gate report — M07

Recommendation: **GO to M08 after human review.** M07 implementation and local verification are complete.
The shared form runs end to end in vanilla, React and Angular with only customer-owned code/data. It
retains accessible validation/focus/reset behavior, nested object scopes, read-only controls and all four
themes. Production HTML supports static portable SSR and a fresh client mount; the built sample runs
offline. No external runtime dependency, telemetry, backend or network licensing path was introduced.

Measured Chromium medians on darwin-arm64, milliseconds:

| 500-field workload              | Stored baseline | Final verify | 20% ceiling |
| ------------------------------- | --------------: | -----------: | ----------: |
| Compile                         |            4.50 |         4.40 |        5.40 |
| Mount + layout                  |           37.20 |        36.40 |       44.64 |
| 25 edits + layout               |           99.60 |        99.50 |      119.52 |
| Two appearance changes + layout |           62.90 |        62.50 |       75.48 |

Each edit reaches exactly 26 fields, for 650 processors per batch, at all three measured sizes. The
stored 100/1,000-field numbers and complete measurement method are in docs/performance and ADR-0009.
Absolute timing depends on hardware/OS/browser/load/power. The initial baseline is local macOS evidence;
remote Linux CI results are not claimed. No baseline was inflated or regenerated after check failure.

Scope limits remain explicit: experimental 0.x packages, React 19 with Angular 22/21, portable-only
static SSR and client remount (no native SSR/hydration), no wizard/tabs/repeaters, no commercial licensing
implementation and no production release claim. Those limits belong to later milestones. Branches remain
stacked and unmerged. No open contract question or architectural blocker remains within M07's scope.

Brotli sizes: schema 4.18 kB, core 8.9 kB, SDK 3.28 kB, components 2.96 kB, renderer 7.49 kB,
builder-core 4 kB, element 1.9 kB, React 1.39 kB, Angular 2.36 kB, validation 1.05 kB (30 kB limits);
base 1.23 kB, Bootstrap 4 1.27 kB, Bootstrap 5 1.26 kB, Tailwind 1.17 kB (10 kB limits).

### Review summary — M07: Layouts and production adapters

Semantic, responsive layouts and consistent adapter behavior now support the complete 40-value
onboarding flow. Review /onboarding.html and each host's ?onboarding/ownership/read-only variants,
then the benchmark report and acceptance checklist above. The checklist is the review body; public
contracts and boundaries are in ADR-0009, package READMEs/specs and the changeset. Git transport works,
but `gh auth status` still reports no authenticated host, so this summary substitutes for a PR.

**Stop for human review, as AGENTS.md and M07 require. M08 has not begun.**

### Nightly diagnostic correction — 2026-10-20

After main became the default branch, the first manual diagnostic
[39490884430](https://github.com/nawinisha231272-wm/formkit/actions/runs/39490884430) failed on attempt 1:
Vite readiness timed out, so no timing verdict or nightly streak was produced. Do not re-run that run.
Reproduced using its built runtime artifact inside the exact pinned Playwright image: Vite responds
HTTP 200 to curl, while Node fetch reports `fetch failed`; the original harness consequently times out.
The direct node:http loopback probe returns {ok:true,status:200} in the same environment.

Fix: use the direct loopback HTTP client with bounded requests; retain the Vite log in uploaded
benchmark-results and include its tail and the last probe in readiness errors. Spawn failures are
handled explicitly. Manual branch diagnostics are allowed; scheduled runs and issue/streak updates
remain limited to main. The 120-second startup deadline and every performance/correctness threshold
are unchanged. Regression test `nightly probes real loopback when fetch is unavailable; rejects HTTP
errors, closed ports and timeouts` passes. The corrected full local pinned-image diagnostic completes,
records all three sizes and 12 comparisons, and confirms manual runs do not modify streaks or issues.
Those emulated local timings are harness evidence only, never Linux runner calibration values.

Final evidence: local full pinned verify passed (168 unit / 357 browser / 14 size / five count checks).
The corrected current head passed native PR/push Verify, A/B and manual nightly diagnostics on
attempt 1; PR #4 is merged. Exact run links and merge commit are recorded above.
This correction contains no M08 features. PR #3's original first-attempt green checks remain recorded.
The first local combined verify passed lint/build/types and 168 unit tests, but its browser matrix
hit existing test deadlines while multiple framework/axe workers competed with other verification.
Browser file concurrency is now explicitly one in CI (including pinned local verify), at most two
for interactive local runs, and the reporter names each case. Deadlines,
assertions and baseline bytes are unchanged; final isolated verification is required before claiming PASS.

The completed initial local matrix was 350 PASS / 7 FAIL, all existing browser deadlines (Chromium
tailwind-dark; Firefox builder native themes, Angular 21 read-only, vanilla onboarding Bootstrap 5
read-only, Bootstrap 4 default/real CSS, and DOM Tier 1 conformance). Original images and assertions are
retained. Final isolated verification uses the committed worker policy, without concurrent M08 checks.

### Proposed M09c loading split — owner direction, 2026-10-22

ADR-0018 proposes retaining the 30 kB core builder ceiling and independently budgeting lazy Logic
(10 kB), JSON editor (8 kB) and dependency map (10 kB), with a 28 kB aggregate deferred ceiling and
explicit shared-chunk accounting. Record initial and first-open network/byte closures in M09c.
Implement at the start of M09c; no split is implemented in this M09b review. Final sentence-control
regression and full pinned verify must run after the last locator correction, followed by first-attempt
current-head PR CI. Owner screenshot approval remains outstanding.

ADR-0018 accepted with owner amendments (2026-10-22): M09c starts with the lazy split after M09b
approval; target core ≤26 kB. Deferred views include Logic, JSON, dependency map, History/diff and
the command bar when added by M09b+. Measure consumer production outputs with shared chunks counted
once, across Vite/React, Angular CLI, vanilla and script-tag/assetBase; test offline strict CSP.
Add preload none/idle (default none); only idle prefetches Logic/JSON, with explicit no-request tests
for none. Command bar and History numeric chunk budgets need a proposal before those features ship.
No loading implementation or current M09b budget change is included in this documentation decision.

### Final M09b review verification — PASS

Pinned Node 22.22.3 / pnpm 10.10.0, final corrected sentence-control path: all 18 cases pass in
Chromium, Firefox and WebKit. Full `CI=true pnpm verify` exits 0: lint/build/typecheck, 306 unit
checks (43 files), 1,122 browser checks, 17 size budgets and five deterministic count checks.
Logs are archived under docs/reviews/m09b-owner-review-evidence, including the original failures.
Builder passes the unchanged 30 kB ceiling (current size-limit display rounds to 30 kB); 29.92 kB
was an earlier focused measurement, not the final measurement. No budget was raised.
Scoped pinned-image Linux generation/comparison passes. The manifest records 20 changed baseline
files, six new images and 368 unchanged files. All 32 original trial artifacts remain unchanged.
Current-head remote first-attempt CI, PR merge and owner image approval remain pending.

## M09b live review follow-up — in progress

Branch m09b-live-review from merged PR14. Fix real destination move counts, tooltip layout/placement,
and expiring/replaced announcements with explicit Undo/Redo messages; assert exact move text for
same-slot, slot-to-slot and column moves. Only changed drag images are regenerated. Full pinned verify
and first-attempt current-head PR CI precede merge; owner screenshot approval remains pending.
M09b+ approved with amendments: ADR-0018 split first, core ≤26 kB, then authoring shortcuts and the
owner polish list. M09c remains later. Risks: source/destination indexing, shared history routes,
timer cleanup and the unchanged current size ceiling.

Toast owner amendment: plain notices five seconds; action notices eight seconds with remaining-time
pause while hovered/focused; Alt+Z reaches Undo; ordinary history survives toast dismissal. Visible
expiry is independent of the polite live region. Implementation and clock-driven cross-browser tests
are being verified; no PASS claimed yet. The initial test launch found the task-owned preview port
occupied; stopped that preview before the build/test run. Other live-review fixes remain in progress.

Toast focused verification PASS: six Chromium/Firefox/WebKit checks cover hover/focus remaining-time
pause, Alt+Z focus on Undo, expiry without clearing the independent live-region text, and Ctrl/Cmd+Z
restoring the deleted field after expiry. Build passed 24 tasks. Logs: /tmp/m09b-live-build.log and
/tmp/m09b-toast-tests-3.log. The earlier timer test used an advancing clock at a one-millisecond
boundary; freezing the clock makes remaining-time assertions deterministic without changing durations.
Full verification, unchanged size ceiling, action-replacement coverage and remaining live-review fixes
still need completion before merge. No final milestone PASS is claimed.

## M09b live review round 3 — in progress

Owner requires single-line viewport-clamped toolbar tooltips in all five themes, command-derived
Undo/Redo messages (including empty history), no stale toast replay, one visible toast plus an
independent SR-only repeatable live region, 1280px selection tag/toolbar collision handling and
Material/Bootstrap 5 baselines. Replace Alt+Z with F6 region cycling to preserve text input. Fix before
recording images; full verify and first-attempt PR CI required. Do not merge before owner approval.
Prior live-review verification failed (16 browser failures); preserve the log. Most Delete failures
are ambiguous global Undo locators now that the action toast has its own Undo; scope the toolbar tests
without removing their assertions. Other failures need individual inspection. No completion claimed.

Round-3 focused verification: workspace build passes (24 tasks); headless history-label regression
passes after correcting its form metadata and same-slot insertion index. Cross-browser round-3 tests
cover single-line/clamped tooltips in five themes, shared undo/redo/empty messages, expired-toast theme
replay prevention, SR-only region geometry, F6 cycling and non-interception of Option+Z input; toast
pause/keyboard regression included. Logs /tmp/m09b-round3-browser-4.log and
/tmp/m09b-round3-label-tests-3.log. Record final suite result only after completion. Prior failed logs
are retained. Remaining work: exact move-message cases, selection/tag visual assertions at 1280px,
changed platform baselines, full verify and owner approval; do not merge. New toast Undo ambiguity is
addressed by scoping existing toolbar assertions, preserving their intent and assertion values.

## M09b live review round 4 — in progress

Owner accepted round-3 items 1–4 in live review. Remaining selection chrome stays outside content,
left tag/right toolbar on one edge, starts text at its first character, truncates with full title/ARIA,
and flips both below when scrollport lacks space; reserve below space to avoid the next heading.
Add six 1280×800 Material/Bootstrap 5 states and geometry assertions. Undo/Redo keep focus with
aria-disabled/no-op click; one-builder body shortcuts announce empty history. F6 remains the region
shortcut, preserving Option+Z text input. Reduce current builder size (30.83 kB prior measurement)
below unchanged 30 kB; report actual final size. No screenshots approved or merge authorized yet.

Round-4 size checkpoint PASS: builder 29.99 kB against unchanged 30 kB (before: 30.83 kB at the
round-3 checkpoint). All 17 package budgets pass; log /tmp/m09b-round4-size-5.log. Build-only Terser
5.44.1 uses tsup's supported minifier with three safe compression passes; no runtime dependency or
feature-loading boundary changed. Consolidated command label use and removed unused harness messages
and redundant styles. Earlier size failures remain in /tmp/m09b-round4-size{,-2,-3,-4}.log. This is
not full verification; final consumer behavior and snapshots still require the browser suite.

Round-4 regression checkpoint: 195 expanded browser cases pass across Chromium/Firefox/WebKit;
the final 48 tooltip/history/geometry/toast cases pass after removing tooltip-only width declarations
accidentally copied into the SVG icon rule. That defect made WebKit header icons 300px wide; an
explicit 16px icon-width assertion now guards it. All six previously failing WebKit routes pass.
The failed full run (six failures) is retained; the other five navigation/teardown stalls passed in
isolation, without claiming that the icon defect caused them. No deadline or assertion was relaxed.
Pinned Linux generation and comparison pass (17 workbench/control states plus three Material
read-only checks each). Current size is 29.95 kB; final full-run size remains to be recorded.

Coverage audit found the exact destination-count cases had not yet been committed. Added
`builder-move-announcements.spec.ts`: within a slot, between slots and between columns, exact
pickup/drop position and count, stored sibling order, byte-identical undo and command-derived
undo/redo text. All nine cases pass across the three browsers. Interrupted the in-progress full run
after 203 browser passes to include these additions in a fresh complete run; that interrupted log is
retained separately and is not a verification result. The final full run and owner approval remain
pending. These are local development runs, not CI re-runs.

The subsequent complete run exits 1: 307 unit checks pass, 1,171 browser cases pass and eight
WebKit cases time out (navigation, page setup/evaluate or context teardown). Retained as
`m09b-round4-final-verify.log.gz`. Power evidence records idle sleep at 19:47:35 EDT followed by
repeated sleep/dark-wake cycles through 20:17:20 during the 19:25:43–20:18:06 run; one nominal
30-second failure lasted 3.2 minutes. Sleep is a concrete environmental cause to remove, not a
reason to mark the run green. Retry the unchanged tests with command-lifetime `caffeinate -diu`
assertions; no permanent power settings, timeouts, retries or correctness checks change. That
complete local run is in progress. Size/count stages were not reached in the failed full run.

### Final round-4 local verification — PASS

The unchanged final code and tests pass full pinned `pnpm verify`, exit 0, with command-lifetime
`caffeinate -diu` on macOS arm64: lint/build/typecheck, **307 unit tests (44 files), 1,179 browser
tests across Chromium/Firefox/WebKit, 17 size budgets and five exact work-count checks**. Browser
tests use the normal local two-worker configuration; retries and deadlines are unchanged. The
successful run records no sleep/wake transitions. Its complete log, command, times and hash are
archived in `docs/reviews/m09b-round4-evidence/`; prior failed and interrupted logs remain intact.

Builder: **30.83 kB before → 29.95 kB final**, against the unchanged **30 kB** Brotli ceiling.
Only a pinned build-time minifier was added; no runtime dependency or lazy-loading split is shipped.
ADR-0018's accepted split begins M09b+ after M09b approval, superseding the older M09c placement.
Six new requested states per platform are linked in `docs/reviews/m09b-live-review-round4.md`.
Manifest: 16 existing PNGs changed, 12 new PNGs, 376 existing PNGs byte-identical to PR14.
All 32 original trial artifacts still match their provenance hashes.

The playground dev server is restarted at `http://127.0.0.1:4173/builder.html?approved` and left running.
M09b remains open: owner approval of these images and first-attempt current-head PR CI are required
before merge. No owner approval is inferred from automated geometry or visual comparisons.

## M09b live review round 5 — plan

Keep the verified round-4 focus, overlap, shortcut and 30 kB contracts. First reserve the full name
in half-width columns and collapse secondary toolbar actions into More, using the same placement
function for selection and hover. Then announce every successful command centrally, preserving
delete Undo timing and detailed move counts. Assert initial desktop Build without mode persistence;
recapture the first-panel flip with its heading visible. Add all-theme geometry and per-command
browser regressions, update only affected platform baselines, run full pinned verify and push a new
PR15 head. Risks: narrow-label geometry, duplicate announcements and the unchanged size ceiling.
Owner image approval and first-attempt green CI on the final head remain required before merge.

Round-5 checkpoints: all 66 expanded geometry/command cases pass in Chromium, Firefox and WebKit.
Five themes cover Email, Full name and a 16-character wide label on selection/hover; six command
cases plus unchanged Save/public API dispatch assert exact fresh feedback. The first-panel screenshot
now includes its heading; the old clipped-scroll geometry remains an additional regression. A local
Firefox hover race was fixed by scheduling positioning after hover state settles, with loaded fonts
and an explicit flipped-placement assertion before the unchanged overlap assertions. An unintended
line-height change in CSS consolidation was caught by the screenshot audit and corrected before the
final Linux/full runs; the interrupted container output is retained as incomplete.

Previous head `554348eda96c08b403bc2f8dbdc015dea80af8d1`: PR Verify 39879600917 and push Verify
39879553666 both failed on attempt 1 (two Linux WebKit first-panel geometry cases; 1,177 browser
passes). Advisory timings 39879600980 succeeded on attempt 1 and do not satisfy correctness. No
workflow was re-run. Final-head correctness and owner screenshot approval are still required.

Linux generation/comparison tests pass 88 checks, including the previous failing WebKit geometry.
The wrapper exits 2 after completion because a comment edit changed the file offset while its shell
was waiting for Docker. Saved script syntax is valid; a clean comparison with the script untouched
is required before recording the Linux command PASS. Earlier logs remain intact. This is local
verification; neither failed GitHub workflow was re-run.

Final Linux comparison command PASS, exit 0: `sh scripts/linux-visuals.sh check owner-review`
inside the pinned Playwright 1.56.1 image. It compares 19 Chromium workbench/geometry states,
then passes 22 WebKit geometry/command cases and three Material read-only browser checks.
The prior generation/comparison also passed those cases before the wrapper's source-offset error;
that failed wrapper log remains separately retained. Builder bytes match across platforms: 29,982
against the unchanged 30,000-byte ceiling. Round-5 baseline manifest: 30 affected images changed,
374 byte-identical, no new PNGs; phone images remain unchanged. Full pinned native verify is next.

### Final round-5 local verification — PASS

Pinned `pnpm verify` exits 0 on final source under command-lifetime `caffeinate -diu`: lint/build/
typecheck, **307 unit checks (44 files), 1,224 browser checks in Chromium/Firefox/WebKit, 17 size
budgets and five exact work-count checks**. Product source and baseline hashes are unchanged during
that complete run. Logs, times, command and source hashes are in `docs/reviews/m09b-round5-evidence/`.

Acceptance PASS: whole labels through 16 wide characters in half-columns across five themes on
selection/hover; compact toolbar with secondary actions and unchanged shortcuts; fresh exact messages
for each requested command, unchanged settings Save and public dispatch; fresh desktop Build/reload;
heading-visible first-panel flip plus retained clipped-scroll geometry. Existing move-count, toast
pause/keyboard, tooltip, F6 and sentence-control regressions remain in the full three-browser suite.

Linux clean comparison exits 0 with 44 checks after generation/comparison's 88 test passes and the
separately retained wrapper error. Builder **29.95 kB before → 29.982 kB final**, below unchanged
30 kB. Mac/Linux bytes match. Baseline scope: 30 affected changed, 374 byte-identical, no new PNGs;
phone views unchanged. All 32 original trial artifacts retain their hashes.

The review server is restarted at `http://127.0.0.1:4173/builder.html?approved` and left running.
See `docs/reviews/m09b-live-review-round5.md` for all six states on both platforms. M09b remains open
until owner approval and first-attempt green final-head PR CI; do not merge, start M09b+ or M09c yet.

## Owner decision — builder-core consumer accounting

Keep the established builder UI boundary, now named **builder UI initial (excludes builder-core)**,
and the full initial closure boundary. Report builder-core separately as the marginal Brotli difference
between the full consumer build and the otherwise identical build with `@ourform/builder-core`
externalized; static shared output is counted once in each closure. Compression and chunk changes
mean this is a marginal contribution, not a sum of independently compressed source files. At the
the baseline measures **6,675 bytes**. The owner confirmed the **7,050-byte** ceiling (105%,
rounded up to 50), and the third gate is enforced. Every combined-feature
report must show all three measurements and moved-code attribution. Headless selection may move to
builder-core only within the confirmed ceiling; full closure remains at most 64,613 bytes. Compact
first, then measure headless placement, then propose at most a one-time 29,500 UI ceiling if needed.

## M09b+ approved form-host registry completion — 2026-10-29

Owner approved optional `OurFormElement.themes` and necessary additive host options for the
accepted opt-in theme migration. Plan: add atomic `FormView.setThemes(registry, selectedTheme?)`,
update Element/React/Angular registries in place, test light/shadow/reconnect and state/focus/error
preservation, then finish the example migration and final pinned verification. Unknown names
report `unknown-theme` without fallback. The previous complete native run failed 169 browser
cases (1,286 passed); its evidence remains retained. No failed verification was pushed.

M09b+ registry/keyboard checkpoint: all 15 form-registry cases passed across Chromium/Firefox/WebKit;
all 24 unchanged keyboard-task/paste/wrapper and new quick-add focus/cancellation regressions now pass
(`final-keyboard-regressions.log.gz`). Current consumer UI/core/full **31,359 / 7,287 / 67,341**,
under the fixed **31,600 / 7,300 / 67,400** ceilings. Full pinned verification and screenshot
comparison are still pending on this final source; no commit/push or CI approval is claimed.

M09b+ final-head CI 80b4dfa: first-attempt PR/push Verify failed only the new wall-clock capture
waits for Loading Settings (3/2 failures; 1,482/1,483 browser passes; all 339 units pass). Advisory
timings passed. Both CI logs are preserved in the delivery evidence. The two capture setups now
install/advance Playwright time before their unchanged assertions; exact toast-expiry regressions
already passed in every CI browser. Full pinned verification is pending again before any push;
no workflow rerun, no runtime/timing/threshold/baseline change, no merge.

M09b+ capture-clock correction: new full pinned verify **PASS**, 339 unit/1,485 browser checks,
36 size gates, five runtime counts and exact 500-field authoring counts. Pinned Linux compares
all six corrected capture/browser cases against unchanged images. All 442 baseline hashes and
runtime packages/apps/scripts match 80b4dfa; byte delta **0/0/0** (UI/core/full: 31,379/7,209/67,317).
Latest isolated index 15.300 ms/500 visits/cached; bulk counts 500/1/1 each.
The failed 80b4dfa first attempts remain recorded; the correction's new first CI attempt must
pass before delivery. Do not rerun failed workflows or merge; owner review remains pending.

M09c test-author correction: the new action-order browser counter originally subscribed before moving
focus from Derived to Source, so it counted Derived blur plus the edit (2 patches). Focus Source before
subscribing; the assertion remains exactly one patch for one edit. No expected count or product behavior
was relaxed. The earlier 18-pass/3-fail log is retained. Combined calculation tests additionally cover
the owner's active/inactive/override/forgery cases in Node and the three browsers.

## M09c local server lifecycle and author exercise — 2026-12-23

The pushed checkpoint `7eb5f98582eb3be6174c4e17830d05cd0d3aa1fd` is under first-attempt CI:
[Verify run 51367755972](https://github.com/nawinisha231272-wm/formkit/actions/runs/51367755972), attempt 1.
The prior full pinned verification on that checkpoint passed 478 unit tests, 1,941 browser checks
across Chromium/Firefox/WebKit, size gates and 16 deterministic work-count checks (log:
`.git/m09c-isolated-server-verify-2.log`).

The historical WebKit `page.goto` failures happened after the Playwright config had reused the
manually running 4173 server, so Playwright did not own its lifecycle. The later evidence proves
only that the server was absent when the failure occurred; it does **not** prove why it stopped.
The controlled rerun used Playwright-owned, isolated servers and passed. A separate preflight
reproduction on this Mac found the owner demo listening on 4173 as `node` PID 37099. It was left
running. No evidence ties that process to the historical failure, and no unrelated process was
stopped.

The follow-up centralizes test ports in `scripts/e2e-ports.mjs` with `OURFORM_E2E_PORT_*` overrides;
Playwright config and E2E files read the same values. Isolated/CI preflight now fails before launch
when a test port is occupied, reports the `lsof`/`ss` process details, rejects duplicate assignments,
and never stops the process. Local reuse mode warns and permits reuse. An interrupted run exposed
that Playwright's nested web-server processes outlived its runner; `scripts/run-e2e.mjs` now forwards
signals and closes only server commands on preflight-verified project ports. The generated CLI
scaffold browser harness accepts `OURFORM_AUTHOR_PORT`; the three scaffold proofs run sequentially
on 4175/4176/4177 to prevent collisions. Their checks remain unchanged.

Full pinned verify passes on this worktree: 481 unit tests, 1,944 Chromium/Firefox/WebKit browser
checks, package/consumer size gates and 16/16 deterministic count checks. The consumer report is
UI initial 32,485/32,600, builder-core 7,593/8,300, no-logic 29,111/29,200, opt-in increment
6,362/7,000, enabled full closure 77,254/77,500, Logic 11,504/11,750, map 3,910/10,000 and
Settings 7,857/8,000. The enabled full closure is 4 bytes above the former 77,250 stage gate due
to the trigger-helper correctness fix described above; it fits the owner-approved correctness-fix
ceiling. The 500-field count is 500 index visits; indexing was 11.46 ms, and bulk Delete/Move/
Required were 59/323/155 ms (advisory). Full log: `.git/m09c-final-verify.log`.

Changed visual captures are three Logic test-pane images on each platform (6 changed total); all
other Logic/root/Settings images are unchanged. The before/after/diff gallery and audit are at
`docs/reviews/m09c-logic-gallery/index.html`; no unexplained image changes and no thresholds changed.

M09c author attempt 2 is preserved under `docs/rehearsals/m09c-logic/attempt-2/`. Its report hash is
`dd4b855b2036bc4df8330e5c87226dbfbe9aadf2b2145b8329fa90874c71a400`. The task exercise passed,
but the report is **PARTIAL** because the isolated author initially had no CUA browser surface and
then received a coordination message and resolved Playwright from the primary checkout. It is not
independent-author gate evidence. Attempt 2 found stale trigger helper text; the editor now hides
that helper whenever explicit trigger fields are set. The regression passed in Chromium, Firefox
and WebKit. A fresh no-context author attempt remains open, using a clean clone whose pinned
Playwright CLI is verified before handoff.

A first local verify invocation stopped at Prettier because the author’s raw export was not formatted.
The original export is retained byte-for-byte as `exported-definition.raw.json.txt`; a formatted copy
is available as `exported-definition.json`. The report itself remains byte-identical and is
excluded from Prettier, matching the existing M09b verbatim-report exception.

## M09c attempt 3 acceptance ruling and attempt 4

Attempt 3 is recorded as **PARTIAL (prompt defect)**, not as full independent-author evidence. Its report documents the VAT / Invoice type wording conflict with the guide, but it does not state explicitly that the author resolved the conflict from the docs alone. The final export contains the documented Show Company details / Require Tax ID / Set Order reference to `company` rule, but the author began at the already-populated `?logic` example and disabled the existing `Order reference from customer` rule (`order-caption.enabled: false`). The rest-unchanged condition therefore is not demonstrated. Mouse and keyboard artifacts show the Business state, map and export; the report says it selected Individual but there is no retained per-route Individual Preview artifact. See `docs/rehearsals/m09c-logic/attempt-3/NOTES.md` for the gate-by-gate ruling. The attempt-3 `PROMPT.md` and `TRIAL-REPORT.md` were preserved byte-for-byte; report SHA-256 is `46aed12f62dc8cde85064f9383b8424d18ec445106771b44eba0b21a324801e5`.

The prompt defect was caused by **reviewer handoff wording**: it requested VAT and Invoice type although the guide fixture documents Tax ID and Order reference, and it directed the author to `?logic` instead of the `?approved` authoring start. Attempt 4 has a corrected prompt naming the guide fields and values, requiring fresh mouse and keyboard routes, and requiring Business and Individual Preview evidence, map and export for each route. It is to run in a clean clone at pushed SHA `47d5699b2a8ce79ea38007a12182df59fc7afd5c` with no trial-time messages.

CI for `47d5699` first attempt is confirmed: GitHub Actions run `51401526764` (attempt 1, Verify) failed in `Verify correctness, accessibility, size and deterministic work counts` during preflight because it could not identify the process on TCP port 4173. The build-preparation job and separate advisory timing job passed; neither changes the Verify failure result.

Attempt 4 ran from a clean clone at the same SHA and passed the initial builder smoke render. It stopped under the prompt's required stop rule when the pointer click on the Comparison value combobox timed out because the still-open condition-field option intercepted pointer events. No keyboard route or alternate runtime was attempted. Attempt 4 is **PARTIAL**; it cannot provide definition or route acceptance. Its report, exact blocker, and finding response are in `docs/rehearsals/m09c-logic/attempt-4/`. The author had prior attempt-3 context in this assistant session, so the report does not claim context-free independence.

The first full verify after the preflight fallback change stopped before count tests because the isolated author smoke server I started for attempt 4 still owned port 4190, which `playwright.counts.config.ts` uses. The server was the known clean-clone Vite process in this session (PID 14720); I stopped only that process and verified the port refused connections. This is a confirmed local port collision, not evidence for the older 4173 outage; that historical cause remains unproven. The failed log is preserved at `.git/m09c-final-verify-port-collision.log`.

After excluding raw rehearsal evidence from Prettier and freeing the owned 4190 server, full pinned `pnpm verify` passed on this working tree: build, typecheck, lint, 481 unit tests, 1,944 browser checks in Chromium/Firefox/WebKit, size gates, and 16/16 deterministic work-count checks. Final measured values remain UI 32,485/32,600; builder-core 7,593/8,300; matched no-logic 29,111/29,200; opt-in increment 6,362/7,000; full enabled closure 77,254/77,500; Logic 11,504/11,750; map 3,910/10,000; Settings 7,857/8,000. Full run log: `.git/m09c-final-verify.log`. The earlier first-attempt Verify failure on `47d5699` remains recorded above and was fixed by probing a port with Node when both `lsof` and `ss` are unavailable; no deadlines, assertions, or retries changed.

Attempt 4's picker timeout is confirmed as a product bug. The normal e2e sequence in Chromium, Firefox and WebKit on the pre-fix built package reproduced the open overlay: the condition-field combobox remained `aria-expanded="true"` after selecting Customer type. The cause is redraw focus restoration firing the picker's open-on-focus handler on the replacement control. A one-shot suppression flag was added for programmatic combobox focus; the regression covers pointer selection followed by clicking Comparison value and keyboard selection/navigation to that value. After rebuilding `@ourform/builder`, the targeted test passed in Chromium (993 ms), Firefox (1.6 s), and WebKit (1.4 s). The first post-edit test run used stale package output; the following run used the rebuilt package. Attempt-4 diagnosis and evidence are recorded separately in `docs/rehearsals/m09c-logic/attempt-4/NOTES.md`; its trial report remains untouched.

To prevent another smoke-server/count-gate collision, benchmark (4190), count (4191) and isolated author-trial (4192) ports are now named in the shared port configuration. Playwright count/benchmark configs and timing startup use the shared values; the E2E preflight checks every configured port. The first interruption cleanup assumption was disproved: webServer children can outlive Playwright in their own process groups. Cleanup now signals the Playwright group, then checks listeners only on the eight configured E2E host ports and stops a new listener only when its process/ancestor command identifies this checkout or the matching `@ourform/<example>` package. A controlled interruption run on 4341–4348 closed every test port; `4173` remained serving. Full test details are in `docs/rehearsals/m09c-logic/attempt-4/NOTES.md`. The owner demo is separate and remains running.

The current picker regression and lifecycle changes are not yet in the pushed checkpoint. The full `builder-logic-editor.spec.ts` passed all 45 tests (15 per browser) in Chromium, Firefox and WebKit; the picker field-to-comparison regression passed in each browser. A controlled Ctrl+C rehearsal also proved all eight isolated ports close while the owner demo at 4173 remains available.

## M09c final picker checkpoint and author attempt 5 — 2026-12-23/24

The final picker code checkpoint is `6bdfb9d50e339c45e557aedbeeda9007a02e337b`, pushed to the
existing M09c PR #19. Its first-attempt CI is green on that exact SHA: [push Verify run
51465244070](https://github.com/nawinisha231272-wm/formkit/actions/runs/51465244070), [PR Verify
run 51465251692](https://github.com/nawinisha231272-wm/formkit/actions/runs/51465251692), and
[Advisory timings run 51465252047](https://github.com/nawinisha231272-wm/formkit/actions/runs/51465252047),
all `run_attempt: 1`. The two correctness Verify workflows and the advisory workflow concluded
success. PR #19 remains open; no merge is claimed.

Full pinned `pnpm verify` passed locally on the code checkpoint: lint, build, typecheck, 482 unit
tests, 1,947 browser tests across Chromium/Firefox/WebKit, size gates, and 16/16 deterministic
work-count checks. The picker field-to-comparison regression passed in all three browsers, and the
no-op focus-restoration unit regression passed. Consumer measurements: builder UI 32,462/32,600;
builder-core 7,545/8,300; full enabled closure 77,208/77,500; no-logic 29,111/29,200; opt-in
increment 6,362/7,000; Logic 11,809/11,900; map 4,132/10,000; Settings 7,934/8,000; bulk editor
4,789/4,800 (retry 4,779/4,800). 500-field indexing was 12.6215 ms for 500 visits. Delete, Move,
and Required each measured 500 child commands, one publication, and one history entry; timings
were advisory. Exact full log: `.git/m09c-final-picker-cleanup-verify-6.log`.

The last authorized independent author attempt is preserved under
`docs/rehearsals/m09c-logic/attempt-5/`. It ran in an isolated session with no conversation context,
from a clean clone at `6bdfb9d50e339c45e557aedbeeda9007a02e337b`. Pinned install/build and the
pre-handoff Chromium smoke render passed on port 4192; the owner demo on 4173 stayed available.
The attempt ran 2026-12-24 00:50:37–01:00:10 UTC (9m 33s). Report SHA-256:
`1f39c37bc8ea6f7ffc875d6660ff14d46ff58fa33905633b3e95116ac3d42e13`.

Attempt 5 is **PARTIAL**. Its pointer route authored the exact Business customers rule, verified
Business and Individual previews, showed the dependency map, and mechanically proved only `logic`
was added to the baseline definition. Its keyboard route did not complete: Customer type remained
unselected as the trigger (the default Full name remained), then the Action combobox did not appear
and the author timed out after 30 seconds. There is no keyboard final export or cross-route
comparison. The report states no forbidden access and no further attempt was run. This is not
independent-author PASS evidence. The exact failure, screenshots, snapshots, logs, exports, prompt,
and report hash are retained verbatim. `HUMAN-FALLBACK.md` provides the owner review checklist;
this failure is not classified as a product bug without additional evidence. M09c remains open for
owner review. Do not start M09d or merge PR #19.

After copying the exact trial evidence, the first docs verify stopped at ESLint because raw `.cjs`
interaction scripts in the new evidence folder were treated as repository source (`require`,
`console`, and `process` globals). The evidence files were left byte-for-byte unchanged; ESLint's
flat config now ignores only `docs/rehearsals/m09c-logic/attempt-*/**`, matching the existing
Prettier evidence exclusion. Full pinned `pnpm verify` then passed with the documented isolated
port overrides (4510–4520; owner demo 4173 preserved): 80 unit test files / 482 tests, 1,947
browser tests across Chromium/Firefox/WebKit, size gates, and 16/16 work-count checks. The 500-field
count remained 500 index visits; indexing was 12.790416 ms, and Delete/Move/Required each performed
500 child commands, one publication and one history entry. Log: `.git/m09c-attempt5-docs-final-verify-2.log`.
The only project-code change after the previously green exact-head CI was this lint exclusion for
verbatim evidence. This documentation/evidence checkpoint has not yet been committed, pushed, or
checked by CI.

Additional review found that the open condition-field options physically covered the next Comparison value control. This was reproduced in a regular three-browser e2e test: `locator.click` reported the option intercepting pointer events and timed out at the unchanged 30 s deadline in Chromium, Firefox and WebKit. Picker options now stay in normal flow and reserve a full flex row; a geometry assertion verifies there is no intersection. Outside pointerdown closes the list; selection, Tab/focus leave close it too. Focus restoration now clears its one-shot suppression in `finally`, with a no-op `focus()` unit regression. The targeted e2e passes 3/3 browsers and the builder logic-authoring unit file passes 9/9. The prior complete pinned verify passed 481 unit, 1,947 browser, and 16/16 work-count checks before this follow-up; it is not final evidence. The source changes remain unpushed pending a new full verify.

# M09e-0 field-authoring read-only checkpoint — 2026-12-24

**M09e-0 measurements; M09e-1 is now owner-approved.** The pinned product build remains
75434683c982f7330bbd4fc843573b1873a64e90 and M09c owner review remains open. M09e-1 implementation
is owner-approved with order M09c → M09e → M09d → M10a → M10b → M11 → M12. The milestone is
[M09e-1.md](milestones/M09e-1.md); [ADR-0023](adr/0023-field-aware-editors-and-lazy-retry.md) is
accepted for this scope. No size cap was added; checkpoint 1 stops on any current-gate failure.

Size method verified from `scripts/builder-size-gate.mjs`: esbuild 0.25.12 minified production
consumer bundle; `node:zlib.brotliCompressSync`; shared chunks counted once per closure. The gate
reports Settings main **7,934 Brotli bytes**, Retry **7,934**, each as a unique single-chunk owned
closure. In the same established probe, the full consumer incremental Settings closure is **7,919**
for main and **7,919** for Retry; the corresponding full transitive closures are **42,727** each
because they include shared consumer dependencies. The owner’s gate uses the builder-owned number.

The **7,934 vs 7,942** discrepancy is not a compression-method mismatch: both use Brotli. The gate
builds an esbuild consumer asset (**26,234 raw / 7,934 Brotli**); the prior Node check compressed the
Vite app asset (**26,241 raw / 7,942 Brotli**). Raw inputs differ by seven bytes because the build
artifacts differ. Keep the canonical gate/tooling unchanged.

The canonical probe reports deferred union **72,795 builder-owned Brotli bytes**, **115,398 full
consumer closure Brotli bytes** and **71,517 full-consumer incremental Brotli bytes**; these include
separately named Retry assets and are report-only unions, not new aggregate ceilings. The standard
aggregate gates remain unchanged.

Duplicate Retry request diagnosis is confirmed in the pinned local Vite build. On idle `?empty`
startup, the trace received both `settings-CJN1qv4e.js` and `settings-retry-CJN1qv4e.js`, plus both
planning and Data main/Retry pairs. The two Settings response bodies are each 26,241 raw bytes and
have identical SHA-256 `a37fcf0e8c821da59c4e5e6c8d4bc9ea50114b8ef1ba837aa7ed64de7cf21ff3`; the local
static server did not negotiate Brotli, so **15,884 Brotli bytes is a compression estimate, not
captured CDN transfer**. Source `feature-loader.ts` selects a Retry importer only after attempt 0
fails. The emitted Vite feature loader nevertheless passes Retry assets in the primary import’s
`__vite__mapDeps` list for Settings, Logic, map, command bar, bulk editor, quick-add, planning and
Data. Its module-preload helper requests those dependencies before importing the selected primary
entry. Proposed fix: isolate Retry imports so the primary preload graph cannot include them; verify
all eight successful and failure/Retry flows in a response-level trace. Do not change any ceiling.

The Settings-only M09e-1 growth estimate is **+2.5–5 kB Brotli**, based on structured rows/paste,
Tabs/Columns controls, typed Number/default controls, validation messages and help/metadata. This
is a planning estimate, not a prototype measurement or budget. A later owner review must receive a
real consumer-build measurement before accepting an allowance.

Local measurement/plan commit `773c6e7` was cherry-picked onto branch `m09e-field-authoring`, based
on the pinned SHA in a separate worktree at `/tmp/ourform-m09e-field-authoring`. The owner has
approved the exact delivery scope, ordering and checkpoint sequence. No pinned M09c worktree,
remote branch, PR or deployed preview has changed.

## M09e-1 implementation checkpoint — 2026-12-24

Plan/ADR approval is committed in the M09e documentation history. This isolated S1 branch changes
only lazy Retry loading and its request tests. It does not contain the later Radio starter-option
change or structured editors. `feature-loader.test.ts` passes 11/11; the existing injection seam
continues to exercise first-load failure followed by explicit Retry. The
structured Select/Radio, Tabs and Columns editors remain isolated on local branch
`m09e-structured-editors-held` pending a size decision.

Retry isolation evidence is recorded on this branch: request matching includes primary and Retry
asset names for all lazy features; normal/idle tests found no Retry request, while deliberate
failure tests cover Settings, Logic, map, command bar, bulk editor, quick-add, planning and Data.
The command and Logic tests assert the primary request is the only request before failure and
that Retry is requested only after explicit Retry. Targeted tests are
`builder-loading.spec.ts`, `builder-logic-editor.spec.ts`, `builder-planning-data.spec.ts` and
`builder-bulk-editor.spec.ts`, 150/150 across Chromium, Firefox and WebKit. The source branch's
measured gates were UI 32,442/32,600, builder-core 7,623/8,300, full initial 77,262/77,500,
matched no-logic 29,111/29,200, opt-in increment 6,362/7,000, Settings 7,934/8,000 and bulk
4,789/4,800; canonical measurements on this isolated branch remain pending. Full pinned
verification and push are pending.

The separately prepared Select/Radio e2e case has not yet been re-run on this isolated S1 branch.
The owner-required empty-options behavior remains a prerequisite before any slice ships; do not
claim it complete based only on S1 coverage.

#### Rejected field-editor split prototype

The one field-editor lazy split prototype is preserved outside this repository at
`/private/tmp/m09e-checkpoint1-preserved/` as `field-editor-split.patch`, `measurement.json` and
`measurement-errors.txt`. The prior relative link to a README is unavailable in this checkout; the
archive is local evidence and is not included in this PR. It is rejected under the current gates: UI 32,627/32,600, full initial 77,755/77,500,
Settings 8,515/8,000, bulk 5,158/4,800, and Select transfer 10,982 versus 10,479 unsplit. No cap
changed. The split is not on this branch; the structured-editor base is preserved on local branch
`m09e-structured-editors-held` while clean independent slices continue from `75434683`.

### M09e-1 S1 local verification checkpoint

Pinned local verification on `ffab73e` completed without product or test failures: 80 unit test
files / 482 tests, 1,953 Playwright browser checks across Chromium, Firefox and WebKit, all size
gates, and 16/16 deterministic work-count checks. The verify log is `/tmp/ourform-m09e-s1-verify.log`.
The command wrapper reported a shell error only after `pnpm verify` had completed: zsh rejected the
wrapper variable named `status` as read-only. The final verify stage itself reported 16/16 passed;
a later final-head run will use a nonreserved wrapper variable.

Canonical measurements on this isolated S1 commit: builder UI initial 32,442/32,600; builder-core
7,566/8,300; full initial 77,205/77,500; matched no-logic form 29,111/29,200; opt-in increment
6,362/7,000; Settings and Settings Retry each 7,934/8,000; bulk 4,789/4,800. No gate increased.
The isolated branch has not yet been pushed or checked by CI.

### M09e-1 S2 — choice drafts and blank-palette cleanup

This isolated branch starts at the pinned M09c candidate `75434683` and adds the approved
two-option Radio Add defaults. `options: []` remains valid draft data; the builder displays the
existing Issues warning and permits Save. Incomplete choices and duplicate values remain blocked
with direct diagnostics. The blank `?empty` playground hides Employee lookup and Customer
reference; `?demos` exposes them again.

Evidence: `packages/schema/tests/schema.test.ts` plus
`packages/builder/tests/review.test.ts`, 8/8; targeted Playwright tests
`Select additions have editable choices and empty Select/Radio options appear in Issues`,
`choice Settings explains duplicate values and incomplete choices`, and
`default workbench palette hides demos and opt-in restores their engine checks`, 9/9 across
Chromium, Firefox and WebKit. The full pinned verify and size gates remain pending.

The earlier progress note describing `Invalid property: options` and disabled Save was not
reproduced. On the Radio-starter branch, the existing e2e case instead reached its final Issues
button lookup with one warning, because Radio now correctly starts with two choices. The test
keeps its issue-count and warning assertions and now explicitly clears Radio too; it also asserts
Save stays enabled after clearing either field. This preserves the original empty-choice warning
intent while matching the approved Radio starter behavior.

The first correctly pinned full run on `c72d0d1` (Node 22.22.3, pnpm 10.10.0) completed with
1,941 browser checks passing and 9 failing. All failures were caused by an over-broad palette
override: default `?empty` correctly hid demo entries, but the same suppression leaked into the
explicit `?host-options` fixture, and the independent M09c twelve-field task needed to opt into
demo components. The run's full log is `/tmp/ourform-m09e-s2-failed-verify-c72d0d1.log` (SHA-256
`90ca94b73fef66da1d32b027ec1b6e8ab4e748fb7d3294b5aee1c9db42c8edd3`). The fix leaves default
blank-palette hiding intact, removes the extra suppression from `?host-options` and `?filtered`,
and changes only the task fixture URL to `?empty&demos` so that it explicitly requests its demo
custom component. The original assertions remain. Targeted verification of `builder-options`,
`builder-task`, `builder-review`, and `nested-builder` now passes 75/75 across Chromium, Firefox,
and WebKit. Full pinned verification on corrected code `b4c620f` passed: 80 unit files / 483 tests, 1,950 browser checks across Chromium, Firefox, and WebKit, all size gates, and 16/16 deterministic work-count checks. Exact log: `/tmp/ourform-m09e-s2-final-verify-b4c620f.log` (Node 22.22.3, pnpm 10.10.0, `CI=true`, ports 4810–4820).

Measured gates on `b4c620f`: builder UI 32,462/32,600 bytes; builder-core 7,663/8,300; full initial closure 77,312/77,500; matched no-logic form consumer 29,127/29,200; opt-in logic increment 6,400/7,000; Settings and Settings Retry 7,934/8,000; bulk 4,789/4,800. The 500-field fixture measured 500 index visits and 12.698666 ms indexing; bulk Delete, Move, and Required each used 500 child commands, one publication, and one history entry. Timings are advisory.

The `?host-options` palette correction and task fixture opt-in are disclosed changes; they preserve those fixtures' original intent. The failed `c72d0d1` run remains preserved at the path and hash above. No thresholds or deadlines changed. A docs-only update after the verified code head is being recorded separately; the exact pushed head still requires first-attempt CI.

### M09e-1 S5a — Select/Radio Settings editor, provisional local checkpoint

This isolated slice is based on `66be6cb6677d3799d43c548f308d7dd3684c0fc9` and implements only
the Select/Radio structured options editor. Tabs, Columns, typed Number defaults, S3 and S4 are
not included. Settings and Settings Retry each render the editor; Bulk keeps its generic property
editor. Source-map inspection confirms `choice-editor.ts` is present in `settings.js.map` and
`settings-retry.js.map`, and absent from both `bulk-editor.js.map` and
`bulk-editor-retry.js.map`.

The choice editor preserves the `{ value, label }[]` definition shape, supports pointer and
keyboard add/remove/reorder, auto-fills values from labels with an Advanced editable value,
selects defaults from existing options, accepts one-per-line, `Label | value`, and tab-separated
paste, and gives plain-language malformed/duplicate feedback. Empty `[]` remains a valid draft
with the existing Issues warning. Removing the chosen default clears it. The generic Bulk editor
and its prior behavior remain unchanged.

Targeted E2E: 51/51 across Chromium, Firefox and WebKit, including all five themes and axe,
keyboard/pointer option editing, paste, duplicate and malformed drafts, default removal, and the
Bulk boundary. The first full pinned verify attempt had six failures, all because the old task
test's generic `Label` locator became ambiguous after adding choice-label inputs; its assertions
were unchanged. The locator now targets the declared `label` property via
`[data-property="label"]`. The final pinned verify passed: 80 unit files / 483 tests, 1,983
browser tests across Chromium, Firefox and WebKit, all size gates, and 16/16 deterministic work
counts. Log: `/tmp/m09e-s5a-choices-verify-final2.log` (Node 22.22.3, pnpm 10.10.0). No test
assertions, thresholds, deadlines or test intent were relaxed.

Final consumer-build measurements (Brotli; established consumer-gate method): builder UI initial
32,439/32,600 bytes; builder-core 7,602/8,300; full initial closure 77,276/77,500; matched
no-logic consumer 29,127/29,200; opt-in Logic increment 6,400/7,000; Settings 9,506/11,050;
Settings Retry 9,506/11,050; Bulk 4,789/4,800; Bulk Retry 4,779/4,800. All current ceilings
pass; none changed in this slice. The 500-field diagnostic measured 500 index visits in
12.618417 ms; Delete, Move and Required each used 500 child commands, one publication and one
history entry (timings advisory).

This is a local provisional checkpoint only: not pushed, no PR or CI claim, and awaiting Claude
cross-review before any push. The full M09e-1 acceptance/gallery and the remaining S5 work are
still open.

### M09e-1 S1 — Retry isolation

S1 is committed as `357ac4c20a16bb31b1acdbbf303cfa3f3da78af4` and PR #20 was merged into `next` as `b5e178d3cd232708e0b398e127f264165be603bf`. The push Verify and PR Verify both passed on attempt 1: [push run 51682242049](https://github.com/nawinisha231272-wm/formkit/actions/runs/51682242049) and [PR run 51682282028](https://github.com/nawinisha231272-wm/formkit/actions/runs/51682282028). The merge-to-next Verify run [51688905431](https://github.com/nawinisha231272-wm/formkit/actions/runs/51688905431) is still in progress at the time of this note; its result is not claimed. S1's targeted checks passed 150/150 across Chromium, Firefox, and WebKit. Full pinned verify passed 80 unit files / 482 tests, 1,953 browser checks, all size/count gates; log `/tmp/ourform-m09e-s1-final-verify-357ac4.log`.

### M09e-1 S5a.1 — Choice editor accessible names and focus

Based on merged S5a PR #25 at merge commit `9d917c68ed0e8f2e144e748f2a9928ebd9614d3e`, this
follow-up changes choice-row accessible names and focus restoration. Each row is a named group
(`Choice N`); its label/value text inputs and move/remove buttons have contextual accessible
names. The existing default select stays in place; no separate default action was added. Move
buttons at a list boundary use `aria-disabled` with no-op actions so they remain focusable after
a reorder that moves the row to that boundary.

Targeted E2E passed 21/21 across Chromium, Firefox and WebKit on Node 22.22.3 / pnpm 10.10.0.
All five builder themes ran axe and accessible-tree name checks; focus checks cover add,
remove-next, remove-last, remove-to-empty, reorder at a boundary and paste. The initial new test
run had three failures because its own expectation treated two remaining choices as an empty
list; it was corrected to assert focus on the remaining row before removing the final choice. No
existing assertion or test intent changed. The final full pinned verify log below includes the
focused checks.

The canonical size gate passed on the final source. Measurements: builder UI 32,454/32,600;
builder-core 7,638/8,300; full initial closure 77,318/77,500; matched no-logic consumer
29,127/29,200; Logic increment 6,400/7,000; Settings and Retry 9,733/11,050 each; Bulk
4,789/4,800 and Retry 4,779/4,800. No ceiling changed. After a successful clean frozen install
with Node 22.22.3 / pnpm 10.10.0, full pinned verify passed with exit 0: lint, build, typecheck,
80 unit files / 483 tests, 1,986 browser checks across Chromium, Firefox and WebKit, size gate,
and all 16 work-count checks. Install log: `/tmp/m09e-s5a1-pinned-install.log`; verify log:
`/tmp/m09e-s5a1-pinned-verify.log` (28.5 min).

S5a merge Verify run [51808955629](https://github.com/nawinisha231272-wm/formkit/actions/runs/51808955629)
passed on attempt 1 for merge SHA `9d917c68ed0e8f2e144e748f2a9928ebd9614d3e`.

PR #26 opened at head `1922899071a875f0c7821a8e429e7565aee12d66`. Its push Verify [51822025548](https://github.com/nawinisha231272-wm/formkit/actions/runs/51822025548) passed on attempt 1; its first PR Verify [51822145668](https://github.com/nawinisha231272-wm/formkit/actions/runs/51822145668) failed in WebKit. PR #28's four-stage keyboard test split passed first-attempt push and PR Verify and merged into `next` as `68a3c1277df3e86474cf86a30924fe581acfe5f2`. The merge Verify [51878933078](https://github.com/nawinisha231272-wm/formkit/actions/runs/51878933078) passed on attempt 1 for that exact SHA; both named bundle identity steps passed and printed 113 files with SHA-256 `49963e9ccdca55247d7cc8f13568c98e7138606a145d30463c176e071fbba074`.

PR #26 was rebased onto `68a3c1277df3e86474cf86a30924fe581acfe5f2`, producing local head `60e3b1b1ef32bb492893df3578363f28fc9cfdb8`. Full pinned verification on that exact tree passed on Node 22.22.3 / pnpm 10.10.0: 80 unit files / 483 tests, 1,995 browser checks, all size gates, and 16 deterministic work-count checks; log `/tmp/ourform-pr26-rebased-full-verify.log`. Measurements were builder UI 32,454/32,600; builder-core 7,638/8,300; full closure 77,318/77,500; no-logic 29,127/29,200; logic increment 6,400/7,000; Settings/Retry 9,733 each/11,050; Bulk 4,789 and Retry 4,779/4,800. Fresh first-attempt push and PR Verify runs are still required for the rebased head.

The S5a.1 conditional boundary assertions are now added without changing product code or any
existing expectation: Enter and Space leave the unavailable Move button focused; a real pointer
click leaves choice order unchanged and focus within the open Settings dialog. WebKit natively
places focus on the modal dialog after pointer activation, while Chromium and Firefox retain the
button; none loses focus outside Settings. The disabled state is also asserted in the accessibility
tree and against the `--ofb-text-muted` / `--ofb-surface-raised` theme tokens in all five themes.
Targeted Playwright passed 21/21 across Chromium, Firefox and WebKit at
`/tmp/m09e-s5a1-boundary-final-targeted-r3.log`. The initial PR #26 push Verify and PR Verify results are recorded above; both checks must be rerun on the rebased head before merge.

### PR #26 WebKit follow-up — keyboard task split and Delete investigation

PR #26 head `1922899071a875f0c7821a8e429e7565aee12d66` had a first-attempt PR Verify failure in
WebKit: the 12-field keyboard route exceeded its existing 30-second deadline, and
`tests/e2e/builder.spec.ts:116` timed out after 5 seconds because the Employee lookup search input
remained after clicking Delete. The downloaded GitHub artifact contains the error snapshots but
not the Playwright trace. The Delete snapshot shows the Delete button focused, the Employee lookup
still selected, and the prior “Saved settings for Employee lookup” status. The assertion already
uses Playwright's retrying `toHaveCount(0)`; it was not changed.

The keyboard route is split into four serial stages that share one worker page, so the authoring
flow remains continuous. The original keyboard actions and final assertions are preserved. In the
pinned Playwright 1.56.1 Linux/amd64 image with Node 22.22.3 and pnpm 10.10.0, the four stages
measured 11.8 s, 6.7 s, 5.0 s, and 6.5 s at their slowest browser. Each stage uses the existing
default 30-second Playwright test deadline. The targeted pointer and keyboard task checks passed
15/15 across Chromium, Firefox and WebKit. The pointer-only WebKit task took 28.3 s within its
existing 30-second test deadline.

Delete event diagnosis is not resolved. An earlier uninstrumented pinned WebKit repeat passed
19/20; the one failure again left the search input present through the 5-second assertion. A later
event-instrumented repeat passed 20/20. Its passing cases delivered pointerdown, pointerup and
click, dispatched `RemoveComponent`, and removed the input with no diagnostics. A further
uninstrumented repeat with `trace: "retain-on-failure"` passed 20/20; the test already uses the
auto-waiting `toHaveCount(0)` assertion, and no trace was produced because no case failed. The new
pass is consistent with an intermittent failure, but does not identify its cause; the original CI
failure and earlier 19/20 run remain unexplained. No product fix or assertion change is claimed.

The full pinned native `pnpm verify` then passed on this split worktree: lint, build, typecheck,
80 unit files / 483 tests, 1,992 browser checks across Chromium, Firefox and WebKit, size gates,
and all 16 deterministic work-count checks (exit 0). Log: `/tmp/ourform-pr26-test-split-native-full-verify.log`.
The same browser assertions passed with the shorter per-stage deadlines before changing the
split stages to the existing default 30-second deadline; no browser assertion or action changed.
After that deadline-only change, the targeted pointer/keyboard cases passed 15/15 across the
three browsers on the native pinned toolchain.

### Owner-scoped M09e allowances — 2026-12-26

The owner approved the `semver` 7.8.6 security patch with scoped ceilings of 78,150 bytes for the
full enabled initial consumer closure and 30,000 bytes for the matched no-logic consumer. The
single canonical measurement before changing the gate was 78,138 full and 29,972 no-logic; the
builder UI (32,454/32,600), builder-core (7,655/8,300) and Logic increment (6,400/7,000) remain
under their unchanged gates. This allowance is for the security patch only. Existing deep imports
for `valid`, `validRange`, and `satisfies` were confirmed before this update, so no import-path
code change is needed.

The owner separately approved Settings and Settings Retry at 12,500 Brotli bytes for the S5b
Tabs/Columns slice only, measured at 12,459 each. This security patch does not apply that Settings
allowance. Bulk and Bulk Retry remain 4,800, and no other ceiling changed. These approvals are
recorded in [ADR-0023](adr/0023-field-aware-editors-and-lazy-retry.md); gate tests assert equality
passes and a one-byte overage fails.

**Owner amendment — S5b full closure (2026-12-27 08:48:34 AM ET):** the owner approved a
78,200-byte full initial closure ceiling for S5b only, based on the measured 78,151 bytes. The
canonical gate and its equality/one-byte-over policy test now use 78,200. All other budgets
remain unchanged, including matched no-logic 30,000, builder UI 32,600, builder-core 8,300,
Settings/Retry 12,500 for S5b only, and Bulk/Retry 4,800. This allowance does not apply to other
work.

**S5b final local verification (2026-12-27):** after applying the S5b-only full-closure ceiling,
pinned `CI=true pnpm verify` passed (exit 0) with Node 22.22.3 and pnpm 10.10.0: lint, build,
typecheck, 81 unit files / 484 tests, 2,025 browser checks across Chromium, Firefox and WebKit,
all size gates, and 16/16 deterministic work-count checks. The exact log is
`/tmp/ourform-m09e-s5b-final-verify-3.log` (SHA-256
`3909d624bd24f867365c0843e2dba9d2123767e526d30caef1a1909952d69a52`). Measurements: builder
UI 32,472/32,600; builder-core 7,675/8,300; full initial closure 78,151/78,200; matched
no-logic 29,954/30,000; logic-enabled form 36,328; opt-in increment 6,374/7,000; Settings and
Retry 12,459/12,500 each; Logic 11,809/11,900; JSON 671/8,000; map 4,132/10,000; Logic/JSON/map
16,612/28,000; Logic/JSON/map/Settings 29,071/36,000; command bar 3,586/4,500; quick-add
1,869/3,750; Bulk and Retry 4,789/4,800 and 4,779/4,800; planning and Retry 1,547/1,750 each;
Data and Retry 269/300 each. The policy test verifies equality passes and one byte over fails.
Two earlier full-verify attempts stopped at formatting and a missing `.mjs` declaration; both
were corrected before this successful run without changing assertions or ceilings. Push and
first-attempt CI are pending.

Post-verification `pnpm lint` passed after recording the result. `pnpm audit --prod` reported
“No known vulnerabilities found” (log: `/tmp/ourform-m09e-s5b-production-audit.log`). The prior
one-byte STOP and its disposition are preserved in
[the S5b size review](reviews/m09e-s5b-size-stop.md).

The newly authorized Delete diagnostic stopped at its first instrumented pinned Linux WebKit
failure. A trusted pointerdown targeted the Delete button, while pointerup/click targeted the
enclosing canvas panel; the drag click-suppression flag was false, no RemoveComponent dispatch
occurred, and the lookup remained. The failure does not establish why the event target changed.
The captured error snapshot and diagnostic record, including its output-capture limitation, are
in [the M09e Delete diagnostic](reviews/m09e-delete-diagnostic/linux-webkit-first-run.md). The
temporary hook was removed and no product change or test assertion change is claimed. Cause
remains unproven and requires reviewer/owner disposition before M09e-1 READY.

The first full verify on the security candidate stopped in lint because Prettier attempted to
rewrite the retained Playwright error snapshot. The evidence file is now explicitly excluded
from formatting so it remains byte-identical; no product code, test assertions or thresholds were
changed by this correction.

Final pinned verification passed on 2026-12-26 with Node 22.22.3 and pnpm 10.10.0, exit 0:
lint, build, typecheck, 80 unit files / 483 tests, 1,995 browser checks across Chromium,
Firefox and WebKit, all size gates, and 16/16 deterministic work-count checks. The exact log is
`/tmp/ourform-npm-semver-786/m09e-semver-security-full-verify.log` (SHA-256
`9fa470d87339d7f0f80ba3d37c05355054da31487c91a599cb11338e7661a4c8`). Measured values:
builder UI 32,454/32,600; builder-core 7,655/8,300; full initial closure 78,138/78,150;
matched no-logic consumer 29,972/30,000; Logic increment 6,400/7,000; Settings and Retry
9,684/11,050 each; Bulk 4,786/4,800 and Retry 4,766/4,800. No other ceiling changed. The
verification used isolated E2E ports 43273–43280 and left the owner demo untouched.

### M09e S5b pre-rebase verification (historical)

At commit 43ba2926ecbf850ce098f15c1ab988936a52f298, a full pinned verify passed with 80 unit
files / 483 tests, 2,013 browser checks, all size gates, and 16/16 count checks. Historical
measurements were builder UI 32,466/32,600; builder-core 7,669/8,300; full closure
77,319/77,500; no-logic 29,133/29,200; Logic increment 6,358/7,000; Settings/Retry
12,226/12,300; Bulk 4,789/4,800; Bulk Retry 4,779/4,800; Logic 11,809/11,900; map
4,132/10,000. Indexing counted 500 visits in 12.687667 ms; bulk Delete, Move and Required
each counted 500 child commands, one publication and one history entry. These are historical
pre-rebase values and are not current gate evidence. The owner later approved 12,500 bytes for
S5b Settings and Settings Retry only, based on the 12,459 measurement; the merged security
patch separately set full/no-logic ceilings to 78,150/30,000. Rebased measurements are pending.

PR #27's first push Verify failed on the unsplit 12-field WebKit keyboard task; its PR Verify
passed. PR #28 merged the four-stage test split as 68a3c1277df3e86474cf86a30924fe581acfe5f2,
and PR #26 S5a.1 merged as 90fc783728c8f5f6365f59de098ed8dac4507c1d with first-attempt
Verify green. The security patch then merged as b8474b2b9a5601f98f4a87fc34bff072eec6c6b0.

### Owner disposition — M09e intermittent Delete interaction deferred to M11 (2026-12-27)

The owner accepted deferring the unresolved intermittent WebKit Delete miss to M11. Three
distinct failures were observed in emulated Linux WebKit: the original 50-repeat diagnostic had
49 passes and one failure; a separate pinpointed first-run failed after 16.7 seconds; and a
separate toolbar-observer run failed at repetition 49 after 48 passes (repetitions 50–100 did not
run). Native macOS WebKit passed 50/50, a deeper Linux repeat passed 50/50, and a later Linux
confirmation passed 100/100. These results do not establish an emulation-only cause. The two
later instrumented failures recorded pointerdown on Delete and pointerup/click retargeted to the
canvas panel; no Delete dispatch or data-loss event was observed, and the field remained selected
and present. The mechanism remains unproven. The proposed focusin-placement reproducer was
unsupported by the retained 100-run evidence (189 focusin placements, zero placement/geometry
changes; zero reproduction tests launched). Assertions and timeouts are unchanged. Any CI
recurrence stays red and stops for triage; no rerun-to-green or extra sweep. See [the M11 follow-up
and evidence hashes](reviews/m09e-delete-m11-deferral.md).

### M09e S3a + S3b — owner-approved size ceilings (2026-12-27)

The owner approved S3a + S3b-only ceilings at 05:45:12 PM ET, based on the one canonical
post-S5b consumer measurement on exact `next` base
`653bfd504eba3c8568bb305230d5b3d7f6f95928`. No other budget is changed. The measurement used
esbuild 0.25.12 production consumer builds and Node Brotli, counting shared outputs once. The log
is `/tmp/ourform-s3-final-composite-size.log` (SHA-256
`e22f2a0ca55a2fec8cb2a2de18bc82bff32db964b8c9816c6d5f68a37f96fb17`).

| Gate                                | Measured | Approved S3 ceiling | Status at approval |
| ----------------------------------- | -------: | ------------------: | ------------------ |
| Builder UI initial                  |   32,481 |  32,600 (unchanged) | Pass               |
| Builder-core contribution           |    7,851 |   8,300 (unchanged) | Pass               |
| Full initial closure                |   79,270 |              79,300 | Owner-approved     |
| Matched no-logic form consumer      |   31,253 |              31,300 | Owner-approved     |
| Opt-in Logic increment              |    6,321 |   7,000 (unchanged) | Pass               |
| Settings                            |   12,653 |              12,700 | Owner-approved     |
| Settings Retry                      |   12,653 |              12,700 | Owner-approved     |
| Bulk editor                         |    4,811 |               4,850 | Owner-approved     |
| Bulk editor Retry                   |    4,798 |   4,800 (unchanged) | Pass               |
| Logic / JSON / map union            |   16,612 |  28,000 (unchanged) | Pass               |
| Logic / JSON / map / Settings union |   29,265 |  36,000 (unchanged) | Pass               |

The Bulk attribution compared baseline `d2f88e2` with S3a + S3b. The only input module in each
feature closure was `packages/builder/dist/features/bulk-editor.js` (13,867 → 13,908 input bytes)
and its Retry counterpart (13,866 → 13,907). The corresponding Brotli output grew 4,789 → 4,811
and 4,779 → 4,798. This is the required per-field-only custom-message exclusion in the existing
generic Bulk editor, not a Settings editor import. Bulk Retry remains under its unchanged ceiling.

The S3a + S3b source was rebased without conflicts onto the docs-only PR #30 merge. Prior focused
evidence on the unchanged S3 source: lint, build (27 tasks), typecheck (45 tasks), 50/50 targeted
unit tests, and 18/18 Chromium/Firefox/WebKit browser checks across five themes. `git diff --check`
passes after rebase. The post-merge base Verify passed on attempt 1 (run 52169194017). The final
pinned `pnpm verify` with the newly approved gates then passed (exit 0): 82 unit files / 491 tests,
2,043 browser checks in Chromium, Firefox and WebKit, all canonical size gates, and 16/16
deterministic work-count checks. Full log: `/tmp/ourform-s3-approved-full-verify-final.log`,
SHA-256 `a27b55bac5d38c66f6479013fed7b408964ba5733edc720d88ee0aba663ded8b`.

The final canonical consumer measurement in that verify is: builder UI 32,481/32,600;
builder-core 7,851/8,300; full enabled closure 79,270/79,300; matched no-logic consumer
31,253/31,300; opt-in Logic increment 6,321/7,000; Settings and Settings Retry 12,653/12,700
each; Bulk 4,811/4,850; Bulk Retry 4,798/4,800; Logic/JSON/map union 16,612/28,000; and
Logic/JSON/map/Settings union 29,265/36,000. Per-feature Logic, JSON, map, command bar, quick-add,
planning and Data gates also passed. Standalone builder package was 30.93/31.6 kB Brotli.

The final 500-field work-count test measured 500 index-node visits (11.498 ms on darwin-arm64);
the cached index retained the same 500 visits. Bulk Delete, Move and Required each ran 500 child
commands, published once and created one history entry. Their advisory local times were 57.365,
302.054 and 152.825 ms respectively. These timings are environment-specific; deterministic counts
are the acceptance gate. No assertion or deadline changed. S3a + S3b merged into `next` through PR #31 as `b5da958bafd6d7a6eea002da65f0e072b30c5a5e`. Post-merge Verify [52197600226](https://github.com/nawinisha231272-wm/formkit/actions/runs/52197600226) passed on attempt 1 for that exact SHA; it printed bundle SHA-256 `7b93cdfd6e64285fd55c6f64a8e50e05ab14148e0a65b57f8924f8fd8653e229` (113 files). The clean native release ZIP matched that digest. Rolling preview job 7 then completed DEPLOY and VERIFY successfully; its five anonymous route checks returned 401. The pinned M09c review preview was unchanged. No authenticated remote smoke or rollback drill is claimed.

### M09e required-message omission fix — in progress (2026-12-28)

Plan: reproduce omitted required-field message loss on exact current `next`; preserve the existing
custom-message resolution order and error order; keep `null` and invalid `undefined` submission
semantics; add Node and three-browser regressions; run full pinned verification and the canonical
size gate before pushing a separate product-fix PR. No API, form JSON, size gate or test deadline
changes are authorized.

On baseline `ac54049b83f3b94c50ae08f1f388ec60d21eb35c`, public Node `validateSubmission` returned a
resolved literal/translation for `{amount: null}` but omitted the configured message for `{}`.
Focused baseline evidence: the Node validation file had 16 passing tests and the new omission
regression failed; the focused browser regression suite had 3 passing and 18 failing cases across
Chromium, Firefox and WebKit. `FieldError.message` remains optional for default step/decimal errors;
those are formatted from the public message key, parameters and label, not treated as this bug.

The candidate fix replaces an existing pre-added diagnostic in place only when shared session
validation supplies a resolved message, preserving error order. The Node matrix and the browser
bundle matrix pass for omitted keys, `null`, invalid JSON `undefined`, neither/literal/key/both
message settings, resolved-key precedence, literal fallback, hidden/nonrequired omission and
multiple-field ordering. The browser regression exercises the public validation entry in Chromium,
Firefox and WebKit. Targeted results: 17/17 validation tests and 21/21 browser checks.

Full pinned verification passed on the candidate worktree: 492 unit tests, 2,064 browser checks
across Chromium/Firefox/WebKit, and 16 deterministic work-count checks. The full browser run took
29.4 minutes. No test intent, deadline or gate changed. Canonical esbuild 0.25.12 + Node Brotli
measurements from that run:

| Gate                               |            Measured |             Ceiling |
| ---------------------------------- | ------------------: | ------------------: |
| Builder UI initial                 |            32,481 B |            32,600 B |
| Builder-core contribution          |             7,851 B |             8,300 B |
| Full initial closure               |            79,270 B |            79,300 B |
| Matched no-logic form consumer     |            31,253 B |            31,300 B |
| Opt-in logic increment             |             6,321 B |             7,000 B |
| Settings / Settings Retry          | 12,653 B / 12,653 B |       12,700 B each |
| Bulk / Bulk Retry                  |   4,811 B / 4,798 B |   4,850 B / 4,800 B |
| Logic / map                        |  11,809 B / 4,132 B | 11,900 B / 10,000 B |
| Logic + JSON + map / plus Settings | 16,612 B / 29,265 B | 28,000 B / 36,000 B |
| Standalone builder package         |            30,930 B |            31,600 B |

The candidate is within every measured ceiling. The broader 17-built-in
Settings→Preview→download→re-import→public Node chain is covered by test-only PR #34 at
`d78fe85d33441d58d11368a3660694f1f037c279`. Its exact-head push Verify
[52340624196](https://github.com/nawinisha231272-wm/formkit/actions/runs/52340624196) and PR Verify
[52340704454](https://github.com/nawinisha231272-wm/formkit/actions/runs/52340704454) passed on
attempt 1. PR #34 merged into `next` as `c83c0ae084c39404559a999f7273fb8fcc3783de`; post-merge
Verify [52358948101](https://github.com/nawinisha231272-wm/formkit/actions/runs/52358948101) passed
on attempt 1 and printed bundle SHA-256
`d1c5fd10e48105575381902c838620e78d7a37c2979bf8ae284bb05ac568e9b5` (113 files). No product code
changed in PR #34. The full verify log is
`/tmp/ourform-m09e-required-message-full-verify.log` in the local work environment.

### PR #33 rolling preview release — 2026-12-28

The owner-approved rolling release for exact source `5df7870e8f2263386d83515e342656079c21e362`
completed through deployment job 11. The first-attempt post-merge Verify was run `52327394615`;
its ZIP SHA-256 `7d4044d843a1ca41e0400c0cf7ad6bdf913b4b41d2c4648817cab06c26031efc` matched the
clean native rebuild (113 files, 1,333,745 bytes). The bundle passed manifest, allowlist and ZIP
integrity checks. No signed upload URL or credentials are recorded here.

Before deployment, unstarted jobs 8, 9, and 10 were cancelled. The handoff records job 8 as an
orphan cleanup at `2026-12-28T17:30:25Z`; job 9 as an owner-approved Codex cancellation at
`2026-12-28T18:07:40Z` (its origin was unknown); and job 10 as an owner-approved direct coordinator
AWS session cancellation at `2026-12-28T18:23:14Z`, after an invalid upload endpoint response, to
permit the direct upload. Actor roles come from the contemporaneous release handoffs; CloudTrail
confirms successful stop calls. A later read-only ListJobs/GetBranch/CloudTrail review confirmed all
A 3:49 PM ET read-only ListJobs/GetBranch/CloudTrail review confirmed all 11 jobs were terminal,
with no pending or active deployment; job 11 was the active successful release.

One fresh deployment job (11) received the exact digest-matched ZIP; its upload returned HTTP 200
and `StartDeployment` was called once. Job 11 completed `SUCCEED` / DEPLOY+VERIFY from
`2026-12-28T18:24:13.753Z` to `2026-12-28T18:24:26.757Z`. The deployed version is
`0.9.0-m09c-dev-20261228+5df7870`.

Five anonymous GET checks returned 401: `/`, `builder.html?empty`, `builder.html?approved`,
`build.json`, and `assets/builder-CLUTHJ38.js`. App and branch Basic Auth remained enabled, auto-build
remained disabled, and the custom-header configuration hash remained
`be0bacbbec91478fee2696c1f60a545c99539b19c647eca67b60289010714da8`. The pinned M09c review
preview remained on job 1 with Basic Auth enabled, auto-build disabled, and its anonymous builder
route still returning 401. No authenticated remote smoke or rollback drill is claimed.

This release does not complete M09e-1. PR #34 merged as `c83c0ae084c39404559a999f7273fb8fcc3783de`;
its post-merge Verify `52358948101` passed on attempt 1 and printed bundle SHA-256
`d1c5fd10e48105575381902c838620e78d7a37c2979bf8ae284bb05ac568e9b5` (113 files). Test-only PR #36
added Select/Radio choice rename and add checks, then merged as
`2b724d4f6550490750ff8d2174cda7f0be45a70e`. Its push/PR Verify runs `52369654412` and `52369760018`
and post-merge Verify `52387439671` all passed on attempt 1; the post-merge run printed bundle
SHA-256 `268dc5f754b24997437255c27c7f8e692206c4555fb0e2cddcb56f426342e4c3` (113 files). The tests
were the only code change in PR #36. Owner visual approval of the private gallery remains pending.
The separate M09c human-review gate and M11 Delete deferral are unchanged.

See the [detailed PR #33 rolling release receipt](reviews/m09e-pr33-rolling-release-job11.md).
