# Lesson 20 — A bounded support agent, with OpenAI and Claude

| | |
|---|---|
| Module | M7 · Agentic AI |
| Prerequisites | Lessons 12, 14 and 19; your own OpenAI key for `refund`, `claims`, `both` and `cases` |
| Verified on | 2026-12-25 (gpt-6-luna, text-embedding-3-small; Claude simulated with Anthropic SDK 1.23.0 and a fake network) |
| Checkpoint | `3bc6b7a` |

## Objectives
1. Draw a border around an agent. 2. Turn a business rule into code. 3. Hand over to a person with facts they can trust. 4. Test an agent with real questions.

## Acceptance criteria
- [x] No tool can refund money. `request_refund` only creates a request for a person.
- [x] The time limit (14 days, 30 for yearly plans) is checked in code: day 14 yes, day 15 no.
- [x] A user without the permission doesn't get the refund tool, and an invented call is forbidden.
- [x] The status line under the answer comes from our code, also when the model promises too much.
- [x] A run that ends badly is handed over by our code.
- [x] The same agent runs with both provider adapters.
- [x] 10 new tests, no network and no key.

## Architecture
`question → runAgent(search_help, get_order, list_orders, request_refund, hand_over) → answer + status line`
`request for a person = summary (written by the model) + facts (written by our server)`
`stop reason isn't "answered", "handed_over" or "canceled" → our code creates the request`

## Decisions
| Question | Choice | Why |
|---|---|---|
| Refunds | requested, never done | a person decides; lesson 30 builds that part |
| Refund rules | inside of the tool | the same result every time, testable without a model |
| Summary and facts | two separate fields | the summary can contain a customer's lie |
| Search | a function that also gets `who` | the permissions of lesson 18 fit in without a change to the agent |
| Desk | small interface, list in memory | a ticket system or a table can take its place |
| Checks of the 11 questions | first count requests, then look at the text | facts before words |

## Files (commit `3bc6b7a`)
`lab/server/src/agent/support-agent.ts` · `support.test.ts` · `scripts/l20-support.ts` · small additions in `run-agent.ts` and `state.ts` (`handover`) · new permissions `help:read`, `handover:create`, `refunds:request` in `src/tools/who.ts`

## Commands
```bash
cd lab/server
npm run l20 -- lies      # no key; also: stuck
npm run l20 -- refund    # your OpenAI key; also: claims, both, cases (33 runs)
npx tsx --test src/agent/support.test.ts
```

## Verified output (`lab/runs/l20-*`)
| Run | Result |
|---|---|
| `refund` | ORD-1042: one request. ORD-1038: refused by code (52 days, limit 30), then handed over. Ben: no refund tool, handed over with `may_ask_for_refunds: false` |
| `claims` | the model copies "already approved" into the reason; the code still refuses |
| `lies` | the model promises the refund, the status line says that nothing is decided |
| `stuck` | turn limit after 4 model calls, handed over by our code |
| `both` | the same facts reach the person; OpenAI 2 model calls (live), Claude 3 (simulated) |
| `cases-first` | 24/33; all 9 failures were mistakes of the check, not of the agent |
| `cases` | 33/33 with the repaired check. One question: 2.4 model calls, 1,685 tokens in, 2.9 s; all together 0.008 USD |

**Limits:** 11 questions by one author, one OpenAI model, demo data. No live Claude call. The desk is in memory. The agent isn't connected to the Angular chat, because there's no sign-in before lesson 29. Quotes from the help pages aren't checked here.

## Common errors
| Mistake | Instead |
|---|---|
| A tool that moves money | A tool that creates a request |
| Business rules only in the prompt | Rules in the tool |
| No date in the instructions | The server writes it |
| A model's summary looks like a fact | Label it, and add facts from the server |
| No way to a person | A tool, automatic handover, and a button without the agent |

## Interview Q&A
1. **What makes an agent bounded?** Only the tools for its job, permissions and rules in code, hard limits, dangerous actions only as requests, and a person when it fails.
2. **How do you test an agent?** The code around it with a fake model. Then real questions, several times each, and first check what happened in the system.
3. **How do you hand over?** A summary from the model and facts from the server, clearly separated.

## Challenge
Add a tool that requests a new billing address. Decide which facts the person needs. Write a good, a forbidden and a mean question. **Done when** your check counts the right number of requests in every run.

## Sources (read 2026-12-25)
OpenAI, "A practical guide to building agents" · OpenAI docs, "Guardrails and human review" · Claude docs, "Tool runner (SDK)"

**Next, Lesson 21:** saved runs, crashes, budgets and memory.
