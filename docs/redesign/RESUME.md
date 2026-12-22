# Resume point (paused 2026-12-22)

Main branch `feat/coast-v8`: C1–C6 done, archived, pushed (last: c51746a, bookings).

Unfinished work, each paused mid-implementation and pushed as one WIP commit:

| Change | Branch | Based on | State |
|---|---|---|---|
| C7 v8-clients | `feat/coast-v8-c7` | c51746a | code mostly written (37 files); tasks.md not ticked yet; no suite run |
| C8 v8-payments | `feat/coast-v8-c8` | c51746a | 24/48 tasks; was writing the e2e spec |
| C9 v8-settings | `feat/coast-v8-c9` | 4b90fb9 (pre-C6: merge will need conflict resolution) | 68/73 tasks; was updating design.md reconciliation/deviations |

To resume, for each branch: check it out (or `git worktree add`), drop the WIP commit's files into the
working tree (`git reset --soft HEAD~1`), have an implementer finish the remaining tasks in
`openspec/changes/<change>/tasks.md` (verify ticked tasks against the code, since none of the suites ran at pause),
run all suites, independent review, fix, then merge into `feat/coast-v8`, archive, and commit.
After that: C10 v8-visitor-forms (needs C9's form_design), C11 v8-integrations, C12 v8-release-qa
(includes docs/redesign/C12-FOLLOWUPS.md). Delete the side branches once merged.
