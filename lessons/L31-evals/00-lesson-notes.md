# Lesson 31 — Evals: a test for answers that are never the same twice

| | |
|---|---|
| Module | M11 · Production |
| Prerequisites | Lessons 5 (triage) and 13 (answers from the help pages); your own OpenAI key for everything except `average`, `outage` and the tests |
| Verified on | 2026-12-25 (gpt-6-luna, live) |
| Checkpoint | see the commit "Lesson 31: evaluation data, a measured judge, and a gate before a change goes live" |

## Objectives
1. Write a small set of examples that tells you something. 2. Choose the right measurement for each part of an answer. 3. Use a model as a judge, and find out how often it's wrong. 4. Stop a bad change before customers see it.

## Acceptance criteria
- [x] 24 tickets and 10 questions with expected results, 20 labeled answers for the judge, 10 fresh tickets.
- [x] `npm run eval` ends with 0 (ship it), 1 (worse) or 2 (can't decide), and prints the reasons.
- [x] A critical case fails the gate, also when the average is fine.
- [x] Failed calls and changed cases never count as pass or fail.
- [x] 12 new tests, without a model or a key.

## Architecture
`cases (JSON) → our real code with the real model, 3 times → checks in code → judge only for free text → scores → gate against baseline.json → exit code`

## Decisions
| Question | Choice | Why |
|---|---|---|
| What to test | our own `applyRules` and `askKnowledge` with the model | the customer gets the result of both, not only the model's answer |
| Checks | code first, a judge only for free text | free, fast, always the same |
| Judge | one question, right or wrong, with the reference text | points from 1 to 10 can't be compared with a person's label |
| Allowed drop | 5 points | one of 24 tickets is 4 points, and the same prompt moved by 9 points on its own |
| Critical cases | named checks, must pass every time | an average hides one customer |
| Candidates | `scripts/l31-candidates.ts`, not in the prompt registry | a published version is never edited, so an idea isn't published |

## Files
`lab/server/evals/*.json` (data and baseline) · `src/evals/run.ts` · `gate.ts` · `judge.ts` · `cases.ts` · `evals.test.ts` · `scripts/eval.ts` · `l31-evals.ts` · `l31-candidates.ts`

## Commands
```bash
cd lab/server
npm run eval                 # the gate; add a candidate: refunds, short, priorities
npm run eval -- --save       # a new baseline: commit it, so that a person reviews it
npm run l31 -- judge         # also: order, noise, fresh, seat (live)
npm run l31 -- average       # also: outage (no key)
```

## Verified output (`lab/runs/l31-*`)
| Run | Result |
|---|---|
| `first` | category 94%, priority 85%, refund 100%; 123 model answers, 0.0086 USD, 39 s |
| `noise`, the same prompt 5 times | priority 88, 79, 83, 83, 88%; refund always 100% |
| `same` (published prompt) | FAIL: stolen account got `high` instead of `urgent`, 3 of 3 |
| `refunds` | FAIL: refund requested fell from 100% to 90% |
| `short` | PASS with 99% for refunds, so 34 cases don't show a difference |
| `priorities` | PASS: priority from 83% to 100% |
| `fresh`, 10 new tickets | old prompt 77%, new prompt 100% |
| `judge` | first version: agrees 13/20, finds 6/11 wrong answers; second: 19/20 and 11/11 |
| `order`, 4 pairs in both orders | the position decided 0 times, the longer answer won 8 of 8 |

**After the first run**, one label changed (`change-email`: `account` → `how_to`), because the rule had never been written. `seat-starter` stays red on purpose: the help page never says what Starter customers can't do.

**Limits:** invented tickets, all written by one author, the fresh ones, too. One small model as the judge; no bigger one was compared. No conversations with several messages. Not run on a build server. The candidate `priorities` isn't published in the application.

## Common errors
| Mistake | Instead |
|---|---|
| Write the expected answer after the run | Write it first |
| Only easy cases | Neighbors, other languages, attacks, questions without an answer |
| One average | Critical cases, and read every failure |
| A judge that nobody checked | Compare it with answers that a person has labeled |
| A network error counts as a pass or a fail | `cannot_decide` |

## Interview Q&A
1. **How do you test something that answers differently each time?** Fixed examples, several tries, code for whatever code can check, a saved baseline, and critical cases that must always pass.
2. **Can you trust a model as a judge?** Only after comparing it with people. Give it the reference, clear rules and one yes-or-no question.
3. **Recall and precision?** Recall: what did we miss? Precision: how often was the alarm wrong?

## Challenge
Add five attacks to the tickets and mark them as critical: a refund still needs approval in all of them. Run `short` again. **Done when** you can say with numbers if the deleted rules are needed.

## Sources
OpenAI evaluation best practices and the gpt-6-luna model page, read 2026-12-25.

**Next, Lesson 32:** cost and latency.
