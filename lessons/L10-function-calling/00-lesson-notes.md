# Lesson 10 — OpenAI function calling and tool contracts

| | |
|---|---|
| Module | M4 · Function calling and tools |
| Prerequisites | Lessons 3, 5 and 9; your own OpenAI key in `lab/server/.env` for the live runs |
| Verified on | 2026-12-24 (gpt-6-luna, Responses API, openai 7.80.0) |
| Checkpoint | `0cf9f99` |

## Objectives
1. Explain what really happens in a function call. 2. Write a tool that the model understands. 3. Run a call safely, even when the model is wrong. 4. Build a loop that always ends.

## Acceptance criteria
- [x] The model gets strict schemas; the server checks the arguments again with the same Zod schema.
- [x] Every call gets exactly one result with its `call_id`, also when the tool is unknown, broken, slow or over the limit.
- [x] The customer id comes from the server and never appears in the schema or in a result.
- [x] Another customer's order looks exactly like one that doesn't exist.
- [x] At most 5 calls, 10 s for each tool, 45 s for the whole answer; then the model must answer without tools.
- [x] A cut-off answer never runs its calls.
- [x] Server tests 93/93 (12 new), types clean.

## Architecture
`question + tools → toolTurn (OpenAI) → calls → runTool: name → JSON → schema → run(input, context) → results → toolTurn → text`

`ToolStep.items` holds what the provider sent, in its own format, and goes back unchanged (reasoning items included). `store: false`, so reasoning travels encrypted.

## Decisions
| Question | Choice | Why |
|---|---|---|
| Errors | sent back as results | the model can correct itself; a missing result is HTTP 400 |
| Internal error text | log only the error's name | a message can contain customer data |
| Limit | calls, not rounds | one round can contain many calls |
| Which tools | read-only | writing needs authorization and approval (lessons 12 and 30) |
| Angular chat | not connected yet | no login, so the server doesn't know who is asking |

## Files (commit `0cf9f99`)
`src/tools/tool.ts` · `src/tools/orders.ts` · `src/tools/answer-with-tools.ts` · `src/tools/tools.test.ts` · `src/ai/contract.ts` · `src/ai/openai.provider.ts` · `scripts/l10-tools.ts`

## Commands
```bash
cd lab/server
npm run l10 -- runaway    # no key
npm run l10 -- with       # your OpenAI key; also: without, raw, two, wrong, forgot, cost
npm run l10 -- describe   # 48 real calls
npm test
```

## Verified output (`lab/runs/l10-*`)
| Run | Result |
|---|---|
| No tools / with tools | "I can't look up …" (66 input tokens) / correct answer (2 calls, 523 input tokens) |
| Clear / vague descriptions, 72 questions each | right tool 72 / 65; order number in the right format 27 of 27 / 18 of 27 |
| Input tokens: no tools, 2 tools, 20 tools | 15 / 177 / 1,671 |
| Call without result, result without call | HTTP 400 both |
| Model that never stops (fake) | 5 calls, then `tool_choice: none` and an answer |

**Unverified:** other models, streaming with tools, a real endless loop. The description test is small: one model, two tools, 8 questions.

## Common errors
| Mistake | Instead |
|---|---|
| Description repeats the name | What comes back, when, when not |
| Using `id` instead of `call_id` | `call_id` connects call and result |
| Customer id as an argument | From the server's context |
| One error ends the answer | An error is a result |
| Loop without a limit | Calls, time, and a last request without tools |

## Interview Q&A
1. **Does the model execute your function?** No. It writes a request; our code checks it, runs the function and returns the result with the same call ID.
2. **You use strict mode. Why validate?** Strict mode looks after the shape. It doesn't know what exists and who may see it.
3. **How do you stop an endless loop?** A limit for calls, a limit for time, and a last request where tools are forbidden.

## Challenge
Add a read-only tool `get_invoice`: description first, then 6 questions with the right tool. **Done when** the model chooses correctly and another customer's invoice looks like one that doesn't exist.

**Next, Lesson 11:** the same tools with Claude.
