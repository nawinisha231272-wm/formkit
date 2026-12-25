# M09c initial hook measurement — 2026-11-16

Status: **size STOP resolved by owner approval, 2026-11-16**.
Bulk4,750 is now approved explicitly; initial gates pass. Settings may rise to8,400 for its component
Logic tab; unchanged-source shared-bundling drift can receive a rounded50 increase of at most2%,
with evidence/reporting. No standing drift allowance has been used yet. Measurement-only
source is uncommitted/unpushed. Logic/map bodies are still placeholders, not completed features.
The retained Build-signals checkpoint **5f9796207618312ec28853ca851db6c17a29d9a0** was fully verified
and pushed; its first CI is43934916546, pending at this report. No merge or M09d.

## One coherent current measurement set

Pinned Node22.22.3/pnpm10.10.0, established consumer production build/Brotli/accounting, all shared
chunks counted once. Source is the direct-handler version below.

| Gate                                       | Verified 5f97962 | Hook prototype |   Ceiling |       Delta |
| ------------------------------------------ | ---------------: | -------------: | --------: | ----------: |
| Builder UI initial (excludes builder-core) |           32,329 |         32,450 |    32,600 |        +121 |
| Builder-core marginal contribution         |            7,418 |          7,528 |     8,300 |        +110 |
| Enabled full initial closure               |           76,316 |         76,538 |    77,000 |        +222 |
| Matched no-logic form                      |           29,111 |         29,111 |    29,200 |           0 |
| Matched opt-in increment                   |            6,362 |          6,362 |     7,000 |           0 |
| Settings lazy closure                      |                — |          7,913 |     8,000 |           — |
| Existing bulk editor lazy closure          |                — |      **4,707** | **4,700** | **FAIL +7** |
| Existing bulk editor Retry                 |                — |          4,688 |     4,700 |           — |

Other consumer/lazy/aggregate gates pass. Logic150/map37 are **placeholder bytes**, not claims that
real bodies fit or acceptance is complete. Final measurements repeat with real editor/test/map code.
[Exact current JSON](m09c-initial-hooks-evidence/logic-hooks-direct-handler-gates.json.gz),
[exact failure](m09c-initial-hooks-evidence/logic-hooks-direct-handler-gates.stderr.gz).
No bulk-editor source/CSS/selector/ARIA/message or gate code was changed; emitted graph/compression
changes spill7 bytes into its existing closure. No accounting transfer or required behavior deferral.

## Hook scope and source changes

Initial: enable Logic mode (mobile editing restriction retained), immediate cancellable frame via the
existing feature outlet, preserve newest request while cold/loading, internal Settings-to-Logic
navigation, instance lifecycle and distinct Logic/map Retry imports. Clipboard/context menu/PointerDrag,
selection/Shift-arrows/Ctrl+K activation remain initial and untouched. Idle still never imports map.

Lazy Settings: list related rules and Add logic. Modal/pending-Add navigation refuses with a visible
Save/cancel-first announcement so a private draft is not silently lost; drawer edits stay live.
A new pure headless componentLogicRules helper handles subtree reads/targets, disabled rules and
inherited ancestor state without falsely inheriting captions. Its public export/README/spec/changeset
are not yet finalized; nothing in this prototype ships before complete tests/docs and full verification.
The existing canvas reference relationship logic is not moved into a different accounting boundary.

Measurement-only Logic body provides the mount/update/open interface; real editor, tests and map
still follow after this STOP is resolved. Never treat the activated prototype as delivered Logic UI.

## Checks and ordinary simplification

**12 targeted units / two files PASS**, all45 typecheck tasks PASS. The initial typecheck needed an
explicit CompiledNode|undefined loop variable after TypeScript narrowed the selected entry; the failed
log is retained. No old expectation/intent/deadline changed. New-source browser/full verify has not run.

| Version                             |     UI |  Core |   Full |  Bulk |
| ----------------------------------- | -----: | ----: | -----: | ----: |
| Hook prototype                      | 32,436 | 7,582 | 76,572 | 4,707 |
| Direct handler assignment (current) | 32,450 | 7,528 | 76,538 | 4,707 |

The only ordinary simplification assigns the existing closure-backed showLogic handler directly,
removing an unnecessary forwarding lambda without changing binding/focus/loading behavior. It does
not solve the bulk spill. No further compaction campaign is undertaken for this sub200-byte gap.
Both measurements and the earlier failure remain retained.

## Historical owner request — answered Option 2, 2026-11-16

The final initial allowance77,000 does not change the existing bulk4,700 gate. Requested options:
continue **measurement-only** through the real lazy bodies, retaining4,700 before any push; or approve
bulk4,750. Neither is inferred or applied. All other caps stay unchanged. Stop dependent feature work
until the answer; no prototype commit/push or CI re-run.
