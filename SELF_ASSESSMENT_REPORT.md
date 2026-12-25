# Self-assessment — PA#5 · Harness and AI dossier (CSC13008)

Submitted by:
- 24120288 — Nguyễn Thành Dự
- 24120294 — Nguyễn Đức Duy

The dossier is `HARNESS.md`. The PA#4 report is in the git history (`e9346c7`).

**We claim: 85 / 100**

| # | Criterion | Max | We claim | Evidence |
|---|---|---|---|---|
| 1 | The rules file and how it changed | 15 | 14 | `CLAUDE.md`, 555 words: stack, the six gate commands word for word as in `HARNESS.md` §3, conventions, and a never list about this product. Detail is in `docs/RULES.md`. It changed in PA#2, PA#3, PA#4 and PA#5, one timeline row per commit (`HARNESS.md` §4). Rules traced to an incident: `42c89ab` (S5 attack test) and `a3511a1` (seed queries); to `AI-LOG.md`: `cb8a976` (PA#2 entry 5) and `5594835` (PA#4 entries 1 and 4). Deduction: the file was about 2,470 words until 25/12, and the two rules that come from incidents were added in PA#5. |
| 2 | Gates that run and can fail | 25 | 19 | Format (`1e62be0`), lint (`213bd2e`), tests (`72e740a`) and build, one command each (`HARNESS.md` §2, §3); output on a fresh clone in `checks/gates-final.txt` (commit `5af2633`: all six exit 0, 84/84 tests). CI (`c0ec48b`) runs the same commands on every push. Red to green: `c0ec48b` (run 51738380783, format and lint red) → `f1698e9` (run 51744492100, lint red) → `5187939` (run 51744700606, green), with no gate file changed in between; `checks/ci-runs.png`. Tests were red at `0388e54` and `c2a04a1`. No `eslint-disable`, `.skip` or `continue-on-error` in the code; the one `eslint-disable` left from PA#4 was removed in `5f37c51`. Deduction: CI exists only since PA#5, so its runs come from one milestone, and the build gate has no recorded red run. |
| 3 | Self-review | 25 | 23 | `HARNESS.md` §5, seven incidents: PA#2 `ec62973`; PA#3 `448cc11`, `c9aaca0`, `77a07f0`; PA#4 `fa19cd2`, `78dfcb7`; PA#5 `5187939`. Each names what the assistant produced, what caught it, the fix, and the rule or why none was needed. Two were caught by an automated gate: `fa19cd2` by `npm test`, `5187939` by lint on CI. Deduction: the others were found by hand or by reading output, and the faulty page of `448cc11` was fixed before it was committed. |
| 4 | `AI-LOG.md` for the whole project | 20 | 17 | One file with entries from PA#2 to PA#5, first commit `6b4687a` (04/11), changed on 9 different days up to 25/12. The logs in our PA#2, PA#3 and PA#4 zips are still in it with no line changed. Both members have entries in every milestone. Rejected proposals that can be found in commits: PA#5 entry 6 (`8d8e2fe` → `a3511a1`). Deduction: *Rejected* is "không có" in 25 entries, and *Changed* is thin in PA#3 entries 2–5. |
| 5 | Human gates | 10 | 9 | `HARNESS.md` §6: seven steps, who ran each and where it is recorded, including where an assistant ran the command. Ruleset `protect-main` (25/12): pull request, one approval and green `client` and `server` checks, no bypass. Not delegated: that ruleset, `AI-LOG.md` PA#5 entry 5 (`Tool: none`). No `.env`, `marking.env` or real key in any commit of any branch (195 commits checked on 25/12). `server/.env.example` has placeholders and local defaults only. Deduction: nothing technical protected `main` before 25/12, and the GitHub CLI on Duy's machine still has admin rights. |
| 6 | Commit history of the harness | 5 | 3 | Each gate, each PA#5 change to `CLAUDE.md` and each `HARNESS.md` section is its own commit with the reason in the message. Deduction: formatter, linter and CI all arrived in the last milestone; `5594835` mixes the rules file with `AI-LOG.md` and `brief.md`; some commits of 25/12 were made seconds apart at the end of one task. |
| | **Total** | **100** | **85** | |

## What we did not manage

- **CI before PA#5.** Formatter, linter and CI were added on 25/12/2026. Until then the tests ran on our own machines. We did not rebuild history to hide this.
- **A short rules file during the semester.** `CLAUDE.md` kept growing until PA#5.
- **Rules written the day an incident happened.** The S5 and seed incidents are from 19/12; their rules are from 25/12.
- **A recorded red run of the build gate.** We only checked on a copy that a broken import makes it fail.
- **Prompts committed before the work.** Duy's PA#5 prompts were copied into `brief.md` afterwards (`a331475`).
