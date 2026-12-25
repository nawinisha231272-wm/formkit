# ADR-0023 — Field-aware generated editors and lazy feature retry isolation

Status: **accepted by the owner for M09e-1 implementation on 2026-12-24**, amended by the owner
to allow Settings and Settings Retry at 11,050 Brotli bytes each for the combined S5 + S3 + S4
work, then amended on 2026-12-24 for the S5b Tabs/Columns slice only to 12,300 Brotli bytes each.
Bulk and Bulk Retry stay at 4,800; all other ceilings remain unchanged.

## Context

The pinned blank-form builder can create a static Select and render respondent values, but choice
rows and Tabs are edited as JSON text. Columns expose two default slots but no count/width editor.
Type defaults are generic textareas, and validation errors have no per-rule author override. These
paths work at the schema/runtime layer but are poor for first-time no-code authors.

The generated Vite app also requests a lazy feature's primary module and its identical Retry copy
on idle preload. In the emitted `index-*.js`, Vite's preload helper for a primary dynamic import
includes the retry file in its dependency list. This causes duplicate responses even though the
retry importer is selected only after an error in source logic.

## Proposed decisions

1. Keep the current JSON wire shapes. Use structured builder editors over existing
   `optionsProperty` and tab metadata; use a dedicated slot-aware Columns editor over the existing
   `columns` structure. Select/Radio and Tabs use structured options with the existing
   `{value,label}[]` representation. Radio starts with two editable starter choices.
2. Add only additive typed builder metadata needed for conditional/advanced/help/starter display.
   No executable JSON and no form-supplied callback. Public SDK changes follow ADR-0003 inventory,
   README, spec, changeset and test requirements.
3. Keep application network access host-owned. Future API choices are selected from registered
   host providers; URLs, credentials and secrets do not enter form JSON or SDK-managed requests.
4. Keep the existing size ceilings and established accounting unchanged. M09e-1 must measure its
   consumer build before implementation approval. Any lazy feature requires an owner-approved
   ceiling before shipping.
5. Retry modules must not be preloaded along with successful primary modules. Isolate Retry
   imports so a failed primary request followed by an explicit user Retry loads the alternate URL
   while a successful idle preload requests only the primary entry. Preserve CSP, offline,
   `assetBase`, lifecycle cancellation and accessibility behavior.

## Consequences

- Tabs/Columns/choice authoring improves without changing submitted form definitions.
- A new generic list-of-records SDK kind is not required by this decision; defer it unless the
  prototype demonstrates reuse beyond a builder-level editor.
- Additive metadata is public API and needs complete compatibility/export accounting. It may not
  be represented as arbitrary functions in JSON.
- The Retry change may alter chunk names and compressed measurements. Report primary, Retry,
  deferred union and all existing gates using the canonical consumer-build method. Do not adjust a
  ceiling by estimating bytes.
- This ADR does not authorize M09e ordering, Checkbox group, multi-select, host data-source
  authoring, PDF, signatures or domain packs.

## Evidence to require before acceptance

- Browser trace proves primary-only successful preload and Retry-only-after-failure for Settings,
  command bar, quick-add, bulk editor, planning, Data, Logic and map.
- Import/export/Node parity, keyboard, pointer, axe and five-theme checks for proposed generated
  editors.
- Consumer measurements and a size allowance proposal. Measure published/consumer compression
  with `scripts/builder-size-gate.mjs` semantics: esbuild 0.25.12 minified production bundle,
  `node:zlib.brotliCompressSync`, and shared chunks counted once per closure.

Owner approval of this exact scope and ordering was recorded 2026-12-24. Existing ceilings remain
unchanged; checkpoint 1 must pass them before polish begins.

## Owner size amendment — Settings allowance

The owner approved the Settings and Settings Retry ceiling of **11,050 Brotli bytes each** for
the combined M09e S5 + S3 + S4 delivery. The canonical gate enforces both entries separately.
Bulk and Bulk Retry remain **4,800**. No other ceiling, accounting boundary or test threshold
changes.

## Owner size amendment — S5b Tabs/Columns

On 2026-12-24 the owner approved **12,300 Brotli bytes each** for Settings and Settings Retry
for the S5b Tabs/Columns structured editor work. The measured S5b-only Settings closure is
12,226 bytes, leaving 74 bytes of headroom. This allowance is limited to S5b; it does not
authorize S3/S4 or any other work to use the increase. Bulk and Bulk Retry remain **4,800**,
and every initial, builder-core, no-logic, logic-increment, Logic, map, and aggregate ceiling is
unchanged.
