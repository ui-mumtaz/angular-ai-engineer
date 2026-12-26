# Lesson 35 — PulseDesk AI: when good parts meet

| | |
|---|---|
| Module | M12 · Capstone |
| Prerequisites | Lesson 34; lessons 10, 17, 21, 24, 28 and 32 |
| Verified on | 2026-12-26 (Node 22, PostgreSQL 18 with pgvector, gpt-6-luna) |
| Code | `capstone/pulsedesk/` |

## Objectives
1. Follow one question through all layers.
2. Let a second provider take over without a mess.
3. Go on after a crash and keep the safety rules.
4. Find mistakes that only appear between two parts.

## Acceptance criteria
- [x] A live question can be followed layer by layer (`npm run follow`).
- [x] First provider down: the second one answers, and gets its own bill (`npm run switch`).
- [x] A run never mixes two providers.
- [x] The lock stays closed after a crash.
- [x] A draft for a customer only uses what this customer may read.
- [x] MCP uses the same tools with the same checks.

## Architecture
`question → database → agent (5 rounds, 6 calls, 45 s) → tools with the person from the session → answer → links out → database → browser`

Every step is saved with the name of its provider. A free run is taken over by another server.

## Decisions
| Question | Choice | Why |
|---|---|---|
| Second provider | only in the first round | steps have the format of the first one |
| Lock | calculated from the saved steps | a variable is gone after a crash |
| Stopped change | its own outcome `locked` | the audit log said `ok` |
| Budget used up | a sentence, no ticket | otherwise one ticket for each question |
| Search for a draft | with the eyes of the customer | an internal page must not slip into the text |

## Files
- `server/src/ai/{desk-ai,fallback.provider}.ts`
- `server/src/desk/{agent,assistant}.ts`
- `server/src/security/lock.ts`
- `server/src/agent/run-store.ts`
- `server/src/mcp/`
- `server/scripts/{follow,switch}.ts`

## Commands
```bash
npm run switch      # no key
npm run follow      # your key, less than a tenth of a cent
npm run test:db
```

## Verified output
- `runs/follow.txt`: 3 questions, 7 calls to the model, 2 searches, 0.0009 USD; the card number is `[card]` for the model.
- `runs/switch.txt`: requests to OpenAI 1, 1, 1, 0; bill: 8 for Claude, 1 never sent, 3 unknown.
- `runs/lock-bug-before.txt`: expected 0, actual 1, before the repair.
- The times in `follow.txt` are too long: the computer was rendering a video.

## Limits
- The real Claude was never called.
- Our own database keeps the full text of the customer, with the card number.
- Text from an uploaded document can reach the next question through the history.

## Common errors
- `tool_result` in a foreign format after a switch: keep the run with the provider that began.
- A test that kills the server hangs: heartbeats keep the line open, so close all connections.

## Interview questions
- Your provider fails in the middle of an agent run. What do you do?
- How can one server continue the work of another one?
- How do you know that your safety rules survive that?

## Challenge
Mark answers that were made from an uploaded document, and close the lock for the next question of this conversation, too. Test first.

## Sources
- The code and the runs of this repository
- Claude docs on tool results (lesson 10), MCP specification (lessons 22 to 24)
