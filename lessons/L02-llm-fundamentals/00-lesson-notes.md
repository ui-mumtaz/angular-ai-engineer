# Lesson 2 — LLM fundamentals: tokens, context windows, inference, limitations and trade-offs

| | |
|---|---|
| Module | M1 · AI Engineering Foundations |
| Prerequisites | Lesson 1; your own OpenAI key in `lab/server/.env` |
| Verified on | 2026-12-22 (`research/TECH-VERIFICATION-2026-12-20.md`, "Re-check before Lesson 2") |
| Checkpoint | `5dafe97` |

## Objectives
1. Count a request's tokens before sending it. 2. Turn tokens into cost. 3. Keep a conversation inside a budget. 4. Explain why answers vary and design for it.

## Acceptance criteria
- [x] `costUsd()` prices plain, cached and written input, output, and the long-context jump; an unknown model throws.
- [x] `fitToBudget()` keeps the newest messages that fit, always keeps the latest, and throws if that one alone is too big.
- [x] Every experiment is repeatable with `npm run l02 -- <name>`; output saved in `lab/runs/l02-*`.
- [x] 18/18 tests pass with no network and no keys.

## Concepts
- A model scores the next token, one is chosen, and the loop repeats. Hence streaming, length-based cost, and "likely" rather than "true".
- A token is a chunk of the model's vocabulary. Characters ÷ 4 fails on code, JSON, IDs, emoji and other languages.
- The context window is shared by instructions, history, documents, tool results and the answer. It is not memory.
- `max_output_tokens` covers reasoning as well as visible text. When it runs out: `status: "incomplete"`, possibly with empty text.
- Generation is not deterministic from the caller's point of view: test rules and structure, not wording.

## Files (commit `5dafe97`)
`lab/server/src/ai/pricing.ts` · `context-budget.ts` · `tokens.test.ts` · `lab/server/scripts/l02-tokens.ts` · `npm run l02`

## Commands
```bash
cd lab/server
npm test
npm run l02 -- count      # inference | limit | effort | varies | budget (real calls, tiny cost)
```

## Verified output (`lab/runs/`)
| Run | Result |
|---|---|
| l02-run2-count | English 78 chars ≈ 13 tokens · TypeScript 81 ≈ 27 · JSON 83 ≈ 22 · UUID 36 ≈ 30 · Hindi 59 ≈ 19 · emoji 8 ≈ 12 · one letter = 7 with framing |
| l02-run3-inference | 29 counted = 29 billed; 61 output tokens, 28 of them reasoning; $0.000033 |
| l02-run4-limit | caps of 16 and 64: incomplete, 0 characters; cap of 2,000: completed with 103 tokens |
| l02-run5-effort | 8 / 58 / 73 / 93 output tokens for none / low / medium / high; all answered $23.20 |
| l02-run6-varies | 2 of 3 answers identical |
| l02-run7-budget | 41 messages, 2,225 tokens → 18 kept, 961 tokens, 7 counting calls |

**Limits of this evidence:** single runs and single samples. They show behaviour, not benchmarks. Cost projections are arithmetic at prices checked on 2026-12-22.
**Unverified:** whether the counting endpoint is billed, the tokenizer encoding of gpt-6-luna, `truncation` defaults. The lesson makes no claim about them.
The incomplete-status guard shown in the video is a sketch; it is built in Lesson 3.

## Common errors
| Mistake | Instead |
|---|---|
| characters ÷ 4 | count the exact request |
| tiny output limit to save money | generous cap, check `status` |
| sending all history | set a budget |
| logging only the text | log status and usage |

## Interview Q&A
1. **What is a context window, and is it memory?** The maximum tokens in one request, shared by input and output. Not memory: history is supplied and paid for again.
2. **A request succeeds but the text is empty?** Check status and incomplete reason, then reasoning tokens.
3. **How would you cut cost?** Measure, shorten output, trim context, order the prompt for caching, test a smaller model on real examples.

## Challenge
Add a pinned message to `fitToBudget`. **Done when** a test shows it surviving while newer messages are dropped, with the total still inside the budget.

**Next, Lesson 3:** the OpenAI and Claude APIs: secure backend architecture and first integration.
