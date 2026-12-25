# Lesson 19 — Agent fundamentals: plan, act, observe, and stop

| | |
|---|---|
| Module | M7 · Agentic AI |
| Prerequisites | Lessons 5, 10 and 12; your own OpenAI key for `investigate`, `blind`, `plan` and `simple` |
| Verified on | 2026-12-25 (gpt-6-luna, OpenAI SDK 7.80.0; the runaway model is simulated with the Anthropic SDK and a fake network) |
| Checkpoint | `43d5f18` |

## Objectives
1. Explain what an agent is. 2. Decide when you don't need one. 3. Build the loop as a small state machine. 4. Make every run end, with a reason.

## Acceptance criteria
- [x] The same agent finds two different causes on two different paths.
- [x] The state changes only in `transition()`; an event at the wrong moment is refused.
- [x] Hard limits for model calls, tool calls, one tool, and the complete run. The last model call is kept for an answer.
- [x] Every run ends with one stop reason and never with an exception, also when it was canceled or cut off.
- [x] 10 new tests, no network and no key.

## Architecture
`goal → (plan) → thinking → acting → observed → thinking → … → done (stop reason)`
Every call still goes through `runTool()` of lessons 10 and 12: name, permission, input, audit. What the agent adds: a goal, an explicit state, events, limits for everything, and a stop reason.

## Decisions
| Question | Choice | Why |
|---|---|---|
| Loop | state machine with a pure `transition()` | testable, readable, and plain data that lesson 21 can save |
| Plan | possible, but off | no better in our measurement, 25% more model calls |
| Limits reached | one last call without tools | the customer gets an answer |
| Run went badly | a state with a reason, no exception | what was done and paid for isn't lost |
| Arithmetic | in the tool (`free_gb`) | code subtracts correctly every time |

## Files (commit `43d5f18`)
`lab/server/src/agent/state.ts` · `run-agent.ts` · `exports.ts` · `agent.test.ts` · `scripts/l19-agent.ts` · new permission `exports:read` in `src/tools/who.ts`

## Commands
```bash
cd lab/server
npm run l19 -- map          # no key; also: runaway
npm run l19 -- investigate  # your OpenAI key; also: blind, plan (31 runs), simple
npx tsx --test src/agent/agent.test.ts
```

## Verified output (`lab/runs/l19-*`)
| Run | Result |
|---|---|
| `investigate` | Atlas: storage; Borealis: service. 4 model calls each, about 1,800 tokens in, 5 s, 0.03 cents |
| `first-run` | the right path, but "free at least 4 GB" (1.5 GB is enough) |
| `plan`, 10 runs each | right 10/10 in all three versions. No plan: 4 calls, 1,828 in, 5.1 s. Plan: 5 calls, 2,242 in, 7.0 s |
| `blind` | without the storage tool, it says "4 GB" and doesn't say that it couldn't check |
| `simple`, 5 runs each | fixed steps: 1 call, 73 in, 1.1 s. Agent: 2 calls, 469 in, 1.6 s |
| `runaway` | stopped at the turn limit after 6 model calls, with an answer |

**Limits:** demo data, one short question, one OpenAI model. The wrong number happened once and couldn't be repeated, so the better tool isn't proven by the measurement. Runs live in memory until lesson 21.

## Common errors
| Mistake | Instead |
|---|---|
| An agent for a job with fixed steps | Write the steps as code |
| A loop without a limit, or a limit in the prompt | Limits in the code |
| The model does the math | The tool returns the finished number |
| All calls are used for tools | Keep the last one for the answer |
| Nobody knows why a run ended | One stop reason for every run |

## Interview Q&A
1. **Workflow or agent?** In a workflow, the code decides the next step. In an agent, the model decides it from the results so far, and the code checks it. If you know the steps, take the workflow.
2. **How do you make sure that it stops?** Hard limits in the code for calls and time, the last call kept for the answer, one stop reason.
3. **Why a state machine?** Steps are explicit, wrong ones are refused, and the state is plain data.

## Challenge
Add a third cause for a failed export with new demo data and one new tool. Don't change the instructions. **Done when** the agent finds it on its own and the two old cases still work.

## Sources (read 2026-12-25)
Anthropic, "Building effective agents" · Claude docs, "Tool runner (SDK)" · OpenAI, model page and pricing of gpt-6-luna

**Next, Lesson 20:** a support agent that knows when to hand over to a person.
