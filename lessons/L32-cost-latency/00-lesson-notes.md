# Lesson 32 — Cost and latency: know what every answer costs

| | |
|---|---|
| Module | M11 · Production |
| Prerequisites | Lessons 2 (tokens and prices), 6 (fallback), 15 (database), 31 (evals); your own OpenAI key for the live runs |
| Verified on | 2026-12-25 (gpt-6-luna, text-embedding-3-small, PostgreSQL 18.7) |
| Checkpoint | see the commit "Lesson 32: usage ledger with budgets, …" |

## Objectives
1. Write down the price of every call by customer and feature. 2. Stop a call before the budget is gone. 3. Make answers faster, and know why. 4. Use caches, limits and a second provider without new problems.

## Acceptance criteria
- [x] One row for each call, without any question or answer text.
- [x] 10 requests at the same moment can't spend more than the daily budget.
- [x] Cached and written tokens are billed correctly for both providers.
- [x] A saved answer always says for whom it is; errors and "not found" are never saved.
- [x] 12 new tests without a database or key, and 6 with the database.

## Architecture
`FallbackProvider( BreakerProvider( MeteredProvider( OpenAI ) ), MeteredProvider( Claude ) )`
`reserve the highest price (transaction, lock for one customer) → call → settle with the real price`

## Decisions
| Question | Choice | Why |
|---|---|---|
| Where to count | a wrapper with the same contract | no other code changes; each provider is billed under its own name |
| Budget | reserve, then settle | "read, then call" let 10 of 10 requests through |
| Call without a bill (stopped, timeout) | keep the reserved amount | zero would be an open door |
| Empty budget | its own error kind, HTTP 429 | no retry, no second provider, the fuse doesn't count it |
| Prompt cache | `stable` field in the request, mark in front of the question | OpenAI's automatic mark is at the end of the message, including the question |
| Answer cache | exact question only, `scope` required | opposite questions had a similarity of 0.91, the same meaning 0.60 |
| Rate limit | bucket in memory, 20 at once and 20 per minute | enough for one server; more servers need a shared store |

## Files
`db/migrations/060_usage.sql` · `src/usage/tokens.ts` · `ledger.ts` · `metered.provider.ts` · `answer-cache.ts` · `rate-limit.ts` · `breaker.provider.ts` · `usage.test.ts` · `ledger.dbtest.ts` · `scripts/l32-cost.ts`
Changed: `src/ai/contract.ts` (`stable`, cached and written tokens), both adapters, `pricing.ts` (Claude Haiku 5.5), `provider-error.ts` (`budget`), `select-provider.ts` (fuse), `http/app.ts` (rate limit)

## Commands
```bash
cd lab/server
npm run l32 -- retries       # no key; also: breaker, flood
npm run l32 -- race          # no key, needs DATABASE_URL to a database of your own; it empties the table usage_events
npm run l32 -- cache         # your OpenAI key; also: latency, effort, parallel, similar, report (report needs the database, too)
npm run test:usage           # makes and deletes its own database
```

## Verified output (`lab/runs/l32-*`)
| Run | Result |
|---|---|
| `cache`, 5 questions, about 1,740 tokens | question in the same text: 0 cached, 0.001088 USD for the input; with the mark: 1,725 cached from the second call on, 0.000291 USD |
| `latency`, 6 calls each, half under | 16 tokens in: 482 ms; 6,286 in: 501 ms; 549 out: 3,030 ms; first text 416–456 ms |
| `effort`, 24 tickets twice | medium 107 tokens, 0.078 USD for 1,000 tickets; none 62 tokens, 0.056 USD; refund 100% each |
| `parallel` | 2,806 ms one after the other, 857 ms at the same time |
| `similar` | turn on / turn off 0.91; yearly / monthly 0.89; same meaning, other words 0.60 |
| `race`, budget 0.0016 USD | read, then call: 10 calls, 0.0050 USD; reserve: 3 calls, 0.0015 USD |
| `retries` (simulated) | 3, 9 and 27 requests for one question |
| `breaker` (simulated) | about 2.5 s for everybody; with the fuse 8, 2 and 2 ms from the fourth customer on |
| `flood` | 50 at once: 20 answered, 30 refused, `Retry-After: 3` |

The price for one million questions in the script is calculated from single calls: 0.000217, 0.000174 (no cache) and 0.000018 USD for the input.

**Limits:** few calls, one laptop. Claude was never called: its cache format and its bill are tested with the real SDK and a fake network. The ledger isn't connected to the chat route yet, because it needs the customer from the session. The answer cache isn't mounted in a route. `similar` has only five pairs.

## Common errors
| Mistake | Instead |
|---|---|
| No maximum for the output | `maxOutputTokens` in every call: the budget needs it |
| Check the budget after the call | Reserve first |
| A time or an ID at the start of the prompt | Stable parts first, unchanged |
| A saved answer without the customer in the key | `scope` is required |
| Retries in the SDK, in our loop and in the queue | One place |

## Interview Q&A
1. **The AI feature is too expensive. What do you do?** Measure by feature and customer, shorten the output, less thinking or a smaller model, cache the stable part, and run the evals after each step.
2. **How do you stop a customer from spending too much?** Reserve the highest price before the call in one transaction, and correct it afterwards.
3. **Prompt cache or answer cache?** The first saves reading, the second saves the answer, and only the second can show it to the wrong person.

## Challenge
A note for the customer at 80 percent of the daily budget. **Done when** a test shows that it appears exactly once a day, also with 10 requests at the same time.

## Sources
Read 2026-12-25: OpenAI prompt caching, rate limits, latency optimization, gpt-6-luna; Anthropic pricing, prompt caching, Claude Haiku 5.5.

**Next, Lesson 33:** logs, traces, metrics and a container.
