# Lesson 11 — Claude tool use and provider-specific behavior

| | |
|---|---|
| Module | M4 · Function calling and tools |
| Prerequisites | Lessons 6 and 10; your own OpenAI key for `both`, `limits` and `swap` |
| Verified on | 2026-12-24: OpenAI live (gpt-6-luna); Claude simulated (real `@anthropic-ai/sdk` 1.23.0, fake network) |
| Checkpoint | `3ce6d8f` |

## Objectives
1. Read and write Claude's tool messages. 2. Send results back in the right form. 3. Know where the two providers really differ. 4. Test all of it without a key and without a network.

## Acceptance criteria
- [x] The loop and the tools are the same for both providers; the contract got one optional field (`failed`).
- [x] The model's message goes back unchanged, thinking blocks included; all results go into one user message.
- [x] Calls run only after `stop_reason: "tool_use"`; an unknown reason never counts as finished.
- [x] Number limits move into the description for Claude, and our own Zod check still refuses 500.
- [x] A checker finds the five typical mistakes, two of which give no error.
- [x] Server tests 103/103 (10 new), types clean.

## Architecture
`ToolTurnRequest → ClaudeProvider.toolTurn → messages.create → content blocks → { text, calls, items } → the same loop as in lesson 10`

## The differences
| | OpenAI | Claude |
|---|---|---|
| Arguments | string | object |
| Result | own item (`function_call_output`) | `tool_result` block in a user message |
| Errors | only in the text | text and `is_error` |
| Number limits in strict mode | in the schema | in the description |
| Sign for a call | completed | `stop_reason: "tool_use"` |

## Files (commit `3ce6d8f`)
`src/ai/claude.provider.ts` · `src/ai/contract.ts` · `src/tools/tool.ts` · `src/tools/claude-tools.test.ts` · `scripts/l11-*.ts`

## Commands
```bash
cd lab/server
npm run l11 -- mistakes   # no key; also: stops, wire, schema, runaway
npm run l11 -- both       # your OpenAI key; also: limits, swap
npm run l11 -- live       # your Anthropic key (not run in this course yet)
npm test
```

## Verified output (`lab/runs/l11-*`)
| Run | Result |
|---|---|
| `stops` (simulated) | the tool runs only after `tool_use`; 0 times after five other reasons |
| `limits` (live, OpenAI) | `minimum` and `maximum` accepted, call with `limit: 3` |
| `mistakes` (simulated) | three times HTTP 400, two quiet mistakes |
| `swap` (live, OpenAI) | a round from Claude: HTTP 400; from the start: works |

**Unverified:** every behavior of a real Claude model, including quality, speed, token counts and the status codes above, which come from the documentation.

## Common errors
| Mistake | Instead |
|---|---|
| Trust the input because it's an object | Check it with our schema |
| Run calls after any stop reason | Only after `tool_use` |
| Throw thinking blocks away | Send the whole message back |
| One message for each result | All results in one message |
| Switch the provider in the middle | Start again from the question |

## Interview Q&A
1. **How do you send a tool result to Claude?** As a `tool_result` block in a user message, directly after the call, with the same ID; several results go into one message.
2. **When is it safe to run a call?** Only when the stop reason is `tool_use` and our own schema accepts the input.
3. **Why keep the thinking blocks?** A loop with tools is one single answer, and the model needs its own reasoning to continue.

## Challenge
Add a number with a minimum and a maximum to your own tool. **Done when** both requests are valid and your own check refuses a value that's too big.

**Next, Lesson 12:** tools that change something.
