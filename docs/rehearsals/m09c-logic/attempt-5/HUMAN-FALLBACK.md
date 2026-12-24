# M09c human fallback review pack

## Result

The final authorized isolated agent attempt is **PARTIAL**. The clean clone and first render
worked. The pointer route completed the requested rule and proved its preview, map, and export.
The keyboard route did not complete: the trigger stayed `Full name`, then the Action combobox did
not appear and the action step timed out after 30 seconds. No keyboard final export or cross-route
comparison exists. Do not count this as a pass and do not launch another agent attempt.

## Provenance and run

- Exact clone commit: `6bdfb9d50e339c45e557aedbeeda9007a02e337b`.
- Provenance: `isolated session, no conversation context, clean clone at 6bdfb9d50e339c45e557aedbeeda9007a02e337b`.
- Trial: 2026-12-24 00:50:37–01:00:10 UTC (2026-12-23 19:50:37–20:00:10 EST), 9m 33s.
- Report SHA-256: `1f39c37bc8ea6f7ffc875d6660ff14d46ff58fa33905633b3e95116ac3d42e13`.
- No forbidden material was accessed. No further attempt was run.

## Human review checklist

Using `apps/docs/builder-author-guide.md` and the running builder, review or perform the keyboard
route from a fresh `?approved` state:

1. Choose **Customer type** as the field-change trigger using the keyboard picker.
2. Add the condition **Customer type equals Business** and the three actions in order: Show Company
   details, Require Tax ID, Set value Order reference to literal text `company`; keep Otherwise as
   Revert this rule's contributions.
3. Confirm the trigger picker commits the selected option and that the action controls appear.
4. In Preview, check Business (Company details visible, Tax ID required, Order reference `company`)
   and Individual (Company details hidden, contributions reverted).
5. Open the dependency map and export the definition. Confirm only the requested Business customers
   rule was added and all other definition content stayed unchanged.

The retained keyboard accessibility snapshots, screenshots, and exact timeout are alongside this
file. The report identifies the guide instruction that confused the author. This pack does not
classify the timeout as a product bug; it records the trial outcome for the owner to judge.
