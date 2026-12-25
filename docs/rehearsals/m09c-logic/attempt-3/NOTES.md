# Attempt 3 acceptance ruling

**Ruling: PARTIAL — prompt defect.** Attempt 3 is not M09c independent-author evidence for the full two-route task.

| Gate | Result | Evidence / reason |
| --- | --- | --- |
| Isolation and forbidden-access audit | PASS per the trial record | The report records the clean clone at `47d5699b2a8ce79ea38007a12182df59fc7afd5c`, no conversation context, and no forbidden-file access. No mid-trial assistance is recorded. |
| Exact definition and unchanged remainder | FAIL | The required three-action Business rule appears in the export, but the author started from `?logic`, where the target rule already existed, and disabled the separate `Order reference from customer` rule. The export therefore does not demonstrate authoring the rule from the documented empty-root-rule start with the rest unchanged. The exported `order-caption` rule has `enabled: false`. |
| Prompt/guide conflict resolved from docs alone | FAIL | The report identifies the VAT/Invoice type versus Tax ID/Order reference mismatch and records guide-only reading, but does not explicitly state that the author resolved the conflict from the docs alone. |
| Both routes in both Preview states, map, and export | FAIL | Mouse and keyboard route artifacts show Business results, map, and export. The report says Individual was selected, but it retains no per-route Individual Preview evidence. The gate requires explicit evidence for both Business and Individual on each route. |

The prompt defect came from **reviewer handoff wording**: the handoff asked for VAT and Invoice type while the guide's fixture exposes Tax ID and Order reference, and it directed the author to the pre-populated `?logic` example instead of the `?approved` authoring start. This made the requested exact untouched-definition result impossible to demonstrate as written.

`PROMPT.md` and `TRIAL-REPORT.md` remain untouched. The report's saved SHA-256 is `46aed12f62dc8cde85064f9383b8424d18ec445106771b44eba0b21a324801e5`.

Attempt 4 uses a corrected task prompt: the guide's fixture fields and values are named explicitly, `?approved` is the start, and mouse and keyboard routes each must capture Business and Individual Preview states, the dependency map, and an export. It will use a clean clone at the same pushed SHA with no trial-time messages.


Post-trial mechanical JSON comparison is saved in `export-rule-diff.json`: the exported Business customers rule exactly matches the guide rule object, but there is no pre-trial JSON export of the `?logic` starting state and the report records that `order-caption` was disabled. Therefore the full definition’s unchanged remainder is not proven; the exact-rule match alone does not pass gate 2.
