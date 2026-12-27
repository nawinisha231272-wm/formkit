# ADR-0023 — Field-aware generated editors and lazy feature retry isolation

Status: **accepted by the owner for M09e-1 implementation on 2026-12-24**, with amendments on
2026-12-26. Settings and Settings Retry are 11,050 Brotli bytes for combined S5 + S3 + S4 work,
and 12,500 for the S5b Tabs/Columns slice only. A separate security-patch-only allowance sets the
full initial consumer closure to 78,150 and the matched no-logic consumer to 30,000. Other gates
remain unchanged.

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

## Owner amendment — security patch and S5b layout editors — 2026-12-26

The owner approved two scoped allowances, each applying only to the stated work:

- **Semver security patch only:** the exact consumer measurement was 78,138 bytes full enabled
  closure and 29,972 bytes matched no-logic closure. Allow full closure up to **78,150** and
  matched no-logic closure up to **30,000** to ship the `semver` 7.8.6 security update. These
  allowances do not fund unrelated features; builder UI, builder-core, Logic increment and all
  lazy ceilings remain unchanged.
- **S5b Tabs/Columns only:** Settings and Settings Retry may each reach **12,500** Brotli bytes
  for the re-based Tabs/Columns slice, measured at 12,459 each. Bulk and Bulk Retry stay at
  **4,800**. This does not raise any initial-closure, core, no-logic or other lazy allowance.

For this security-only patch, the canonical full-closure and matched no-logic checks enforce
78,150 and 30,000 respectively. The S5b-specific Settings value is a separate future amendment
and must not be applied as a general Settings limit in the security patch.

## Owner amendment — S5b full-closure allowance — 2026-12-27

At 2026-12-27 08:48:34 AM ET, the owner approved a **S5b-only** full initial consumer closure
ceiling of **78,200 Brotli bytes**, based on the measured 78,151 bytes. All other ceilings remain
unchanged, including the 30,000 matched no-logic ceiling and S5b-only 12,500 Settings/Retry
ceilings. The allowance does not fund other features. The canonical gate and its policy test
allow equality and reject a one-byte overage.

## Owner amendment — combined S3a + S3b ceilings — 2026-12-27

At 2026-12-27 05:45:12 PM ET, the owner approved these **S3a + S3b-only** ceilings for the
combined Number step/decimals and per-rule validation-message work, based on the canonical
post-S5b measurement on `653bfd504eba3c8568bb305230d5b3d7f6f95928`:

| Gate                           | Measured Brotli bytes | S3a + S3b ceiling |
| ------------------------------ | --------------------: | ----------------: |
| Full initial closure           |                79,270 |            79,300 |
| Matched no-logic form consumer |                31,253 |            31,300 |
| Settings                       |                12,653 |            12,700 |
| Settings Retry                 |                12,653 |            12,700 |
| Bulk editor                    |                 4,811 |             4,850 |
| Bulk editor Retry              |                 4,798 | 4,800 (unchanged) |

The measurement log is `/tmp/ourform-s3-final-composite-size.log`, SHA-256
`e22f2a0ca55a2fec8cb2a2de18bc82bff32db964b8c9816c6d5f68a37f96fb17`. Builder UI, builder-core,
opt-in Logic increment, all other lazy-feature and aggregate ceilings remain unchanged. The Bulk
editor increase covers the measured per-field-only validation-message exclusion; Bulk Retry gets
no increase. The canonical gate and equality/one-byte-over tests enforce each changed ceiling.
