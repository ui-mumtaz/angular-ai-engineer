# Lesson 21 — Reliable agents: saved runs, crashes, budgets and memory

| | |
|---|---|
| Module | M7 · Agentic AI |
| Prerequisites | Lessons 12, 15 and 20; the course database; your own OpenAI key for `crash`, `half`, `memory` and `budget` |
| Verified on | 2026-12-25 (PostgreSQL 18, gpt-6-luna, OpenAI SDK 7.80.0, Anthropic SDK 1.23.0 with a fake network) |
| Checkpoint | `236387c` |

## Objectives
1. Save a run, so that another server can continue it. 2. Decide what may be repeated. 3. Stop a run before it spends too much. 4. Give an agent a memory without mixing up two customers.

## Acceptance criteria
- [x] After a real process died, a second one continues with the next step and doesn't pay for the first ones again.
- [x] A change that was open during the crash isn't repeated; the customer reads that it's unclear, and a person gets a task.
- [x] One open run, two servers: only one gets it. A server that lost its run can't write any more.
- [x] A run that kills every server is given up.
- [x] Limits for tokens and money are checked before each call.
- [x] Retries in one layer only.
- [x] A user sees only their own earlier conversations.
- [x] 20 new tests: 11 without anything, 9 with PostgreSQL (`npm run test:db`).

## Architecture
`event → row in agent_steps → next step` · `restart: claim (lease is over) → play the events again → continue`
`budget: spent + worst next call > limit → stop; room for only one → that call must be the answer`

## Decisions
| Question | Choice | Why |
|---|---|---|
| What to save | events, not the state | shows what happened, and the reducer builds the state again |
| When | before the tool runs, and after it | there's always a trace of what we wanted to do |
| Column type | `json`, not `jsonb` | `jsonb` changes the order of the fields; the model's message goes back unchanged |
| Who works on a run | a lease of 90 s, a run may work for 60 s | no heartbeat needed |
| Open change after a crash | unknown result, never again | it may have worked |
| Unknown result | our text and a person, never the model's text | the model wrote "I've sent it" |
| Rights | user id is saved, permissions are read again | they may have changed |
| Memory | a tool with the last 3 finished runs | costs little if nobody needs it |

## Files (commit `236387c`)
`lab/server/db/migrations/020_agent_runs.sql` · `src/agent/run-store.ts` · `retry.ts` · `memory.ts` · `run-agent.ts` · `state.ts` · `support-agent.ts` (`settle`) · `limits.test.ts` · `run-store.dbtest.ts` · `scripts/l21-reliable.ts` · new permission `history:read`

## Commands
```bash
cd lab && docker compose up -d --wait
cd server
npm run l21 -- migrate   # no key; also: two, poison, circles, nested, retry
npm run l21 -- crash     # your OpenAI key; also: half, memory, budget. After crash: steps (no key)
npm run test:db          # uses its own databases
```
The runs `crash`, `half`, `memory`, `two` and `poison` empty the table `agent_runs` first. Another database: set `DATABASE_URL`.

## Verified output (`lab/runs/l21-*`)
| Run | Result |
|---|---|
| `crash` | server 1 dies after 2 rounds (722 tokens in); server 2 needs 2 more model calls, 4 together |
| `steps` | 7 events; input tokens per call 310, 412, 479, 561 |
| `half-first` | one request at the desk, but the model says "I've sent your refund request" and nobody checks |
| `half` | the same crash after the fix: our text, and a task for a person |
| `two` / `poison` | one server gets the run / given up at restart 3 |
| `nested` | SDK and loop both retry: 9 requests, 5.3 s. Only the loop: 3 requests, 1.1 s |
| `retry` | waits of 452 and 835 ms, then an answer; HTTP 400 isn't repeated |
| `budget` | 0.02 USD: answered for 0.00028. 0.0022 USD: money limit after 2 tools, with the wrong number "4 GB". 0.0005 USD: nothing sent |
| `circles` | 50 calls allowed, stopped after 4 model calls |
| `memory` | without memory: handed over. With memory: REQ-1 and its reason. Cara sees nothing |

**Limits:** one laptop, no load test. If the server dies after the last step and before `settle()`, the automatic handover is lost; write both in one transaction in a real system. Costs ignore cached tokens. `resumeOne()` isn't called by the server yet, only by the script. The circle check doesn't see two alternating tools (that's the challenge).

## Common errors
| Mistake | Instead |
|---|---|
| A run that lives only in memory | One row for every event |
| A change is repeated after a crash | Unknown result, and a person |
| Two layers retry | `maxRetries: 0` in the SDK, or no retry in the loop |
| A budget that's checked after the bill | Worst case before each call |
| Memory without an owner | `who` in the query, and a date to forget |

## Interview Q&A
1. **The server crashes while a tool is running. What happens?** The call was saved before it started. Another server takes the run when the lease is over. Reading is repeated, a change becomes an unknown result, and a person checks it.
2. **How do you limit the cost?** Worst case before each call, one call kept for the answer, a stop reason.
3. **How does an agent remember?** We save text and send it again. The server decides whose it is and how long we keep it.

## Challenge
Extend the circle check so that it sees two tools that alternate forever. Write the test first. **Done when** that agent stops with `no_progress` and a normal run still gets its answer.

**Next, Lesson 22:** the Model Context Protocol.
