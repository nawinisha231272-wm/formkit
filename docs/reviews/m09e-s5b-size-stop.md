# S5b size gate stop — 2026-12-27

Worktree: `/tmp/ourform-m09e-s5b-after-security`, branch `m09e-s5b-after-security`, based on PR #29 merge `b8474b2b9a5601f98f4a87fc34bff072eec6c6b0`, with local S5b focus/occupied-column refinements and the owner-approved Settings/Retry limit set to 12,500.

Pinned Node `v22.22.3`, pnpm `10.10.0`; `pnpm install --frozen-lockfile --offline` and `pnpm build` passed (27/27 tasks). Targeted Tabs/Columns browser suite passed 30/30 across Chromium, Firefox and WebKit, all five themes.

The first `pnpm size` run stopped at the unchanged full initial closure gate. Because its tool output was truncated, I ran the same command once more on the unchanged tree solely to retain a complete output log at `/tmp/ourform-m09e-s5b-size-capture.log`; no source changed between runs. The second result confirmed the same failure: **full initial closure 78,151 / 78,150 Brotli bytes** (one byte over).

Complete measurements from the captured report:

| Gate                                        |      Measured |    Ceiling | Result    |
| ------------------------------------------- | ------------: | ---------: | --------- |
| Builder UI initial (excluding builder-core) |        32,472 |     32,600 | PASS      |
| Builder-core consumer contribution          |         7,675 |      8,300 | PASS      |
| Standalone builder package                  |      30.93 kB |    31.6 kB | PASS      |
| Full initial closure                        |        78,151 |     78,150 | FAIL by 1 |
| Matched no-logic form consumer              |        29,954 |     30,000 | PASS      |
| Logic-enabled form consumer                 |        36,328 |          — | measured  |
| Opt-in Logic increment                      |         6,374 |      7,000 | PASS      |
| Settings / Settings Retry                   |   12,459 each |     12,500 | PASS      |
| Logic                                       |        11,809 |     11,900 | PASS      |
| JSON                                        |           671 |      8,000 | PASS      |
| Map                                         |         4,132 |     10,000 | PASS      |
| Logic + JSON + map                          |        16,612 |     28,000 | PASS      |
| Logic + JSON + map + Settings               |        29,071 |     36,000 | PASS      |
| Command bar                                 |         3,586 |      4,500 | PASS      |
| Quick-add                                   |         1,869 |      3,750 | PASS      |
| Bulk editor / Retry                         | 4,789 / 4,779 | 4,800 each | PASS      |
| Bulk planning / Retry                       |    1,547 each |      1,750 | PASS      |
| Data / Retry                                |      269 each |        300 | PASS      |
| History (unbudgeted)                        |           264 | unbudgeted | —         |

At the time of this capture, no cap was changed beyond the already owner-approved S5b
Settings/Retry 12,500 limit, and full verification had not started. The owner later approved a
S5b-only full-closure ceiling of 78,200 bytes at 2026-12-27 08:48:34 AM ET. The subsequent full
pinned verification passed at 78,151/78,200; the final evidence and all other measured gates are
recorded in `docs/progress.md`.
