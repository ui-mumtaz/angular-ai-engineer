# Lesson 4 — System prompts, user prompts, context engineering and prompt versioning

| | |
|---|---|
| Module | M2 · Prompt Engineering and Structured AI |
| Prerequisites | Lessons 1 to 3; your own OpenAI key in `lab/server/.env` |
| Verified on | 2026-12-22, from live gpt-6-luna runs |
| Checkpoint | `0435050` |

## Objectives
1. Put rules in the instructions and data in the input. 2. Build the context on the backend. 3. Version every prompt, compare versions and roll back. 4. Test that published prompts don't change.

## Acceptance criteria
- [x] The browser sends only `{ question }`; plan, articles and prompt version come from the backend.
- [x] Customer text cannot close its own section of the prompt.
- [x] Editing a published prompt fails a test, and the snapshot script refuses to overwrite it.
- [x] An unknown version stops the server at startup.
- [x] Every answer is logged with its prompt reference, never with its text.
- [x] 38/38 tests pass with no network and no keys.

## Architecture
Route (validates) → service (deadline, retry) → `renderPrompt(id, version, vars)` → adapter (`instructions` for OpenAI, `system` for Claude). The live version is `SUPPORT_ANSWER_PROMPT`.

## Files
`src/prompts/registry.ts` · `support-answer.ts` · `help-articles.ts` (invented demo content) · `snapshot.ts` · `snapshots/` · `prompts.test.ts` · `src/answer/answer.service.ts` · `src/config.ts` · `scripts/l04-prompts.ts` · `scripts/prompt-snapshot.ts`

## Commands
```bash
cd lab/server
npm test
npm run prompts:snapshot
npm run l04 -- show 3      # no key needed
npm run l04 -- compare 5   # 90 real calls, about half a cent
```

## Verified output (`lab/runs/l04-*`)
| Version | Passed | Avg input | Avg output | 30 calls |
|---|---|---|---|---|
| 1 · question only | 0/30 | 40 | 105 | $0.001699 |
| 2 · + context | 28/30 | 197 | 89 | $0.001932 |
| 3 · + rules | 29/30 | 289 | 68 | $0.001888 |

Costs are calculated from token usage and the prices checked on 2026-12-22. The first round (3 repeats) is kept in `l04-run-compare-first-checks.txt`: three good answers failed because the checks were wrong.

**Limits:** six questions and five runs show large differences only. One injection attempt proves nothing about security. The prompt is too short to be cached.
**Unverified:** live Claude behaviour (no key).

## Common errors
| Mistake | Instead |
|---|---|
| Editing a prompt in place | Add a version |
| Fixing the wording first | Check what the model could see |
| Judging by one good answer | Same cases, several runs, read the failures |
| "Never reveal this" in a prompt | Leave the secret out |

## Interview Q&A
1. **System prompt or user prompt?** Developer's role, rules and format; the request and its data. More weight, not a security boundary.
2. **What is context engineering?** Choosing facts, documents, history and their order for each request.
3. **How do you change a prompt safely?** New version, same cases, release by configuration, log the version, keep the old one.

## Challenge
Write `support-answer@4` that always names the plan which solves the problem. **Done when** it passes 30/30 and no other case got worse.

**Next, Lesson 5:** structured outputs, JSON schemas and runtime validation.
