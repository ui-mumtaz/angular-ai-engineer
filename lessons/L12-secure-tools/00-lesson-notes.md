# Lesson 12 — Secure tools: permissions, safe repeats and an audit log

| | |
|---|---|
| Module | M4 · Function calling and tools |
| Prerequisites | Lessons 9 to 11; your own OpenAI key for `who`, `trick` and `twice` |
| Verified on | 2026-12-24 (gpt-6-luna for the live runs) |
| Checkpoint | `5820d6a` |

## Objectives
1. Decide on the server who may use which tool. 2. Make sure one request changes something only once. 3. Give an honest answer when the result is unknown. 4. Write a useful log without private data.

## Acceptance criteria
- [x] Every tool must name a permission, or the code doesn't compile.
- [x] The model only gets allowed tools, and `runTool` checks the permission again.
- [x] The same request ID changes something once, also at the same moment; another input is a `conflict`.
- [x] A change without an answer is `unknown_result` and never runs again.
- [x] Refused attempts are in the audit log; arguments, results and chat text aren't.
- [x] Server tests 116/116 (13 new), types clean.

## Architecture
`session → who → toolsFor(who) → model → call → runTool: name → permission → input → once(user + request + tool) → run → audit → result`

## Decisions
| Question | Choice | Why |
|---|---|---|
| Key for repeats | user, request ID, tool | the model makes a new call ID for every try |
| Input in the key? | no, saved next to it | another number on a retry would run a second time |
| What we save | the promise | a second request can wait for the first one |
| After a timeout | `unknown_result` | "failed" would invite the model to try again |
| Customer closes the window | the change finishes | half a change is worse than a whole one |

## Files (commit `5820d6a`)
`src/tools/who.ts` · `once.ts` · `audit.ts` · `seats.ts` · `tool.ts` · `secure-tools.test.ts` · `scripts/l12-secure-tools.ts`

## Commands
```bash
cd lab/server
npm run l12 -- blind      # no key; also: retry, conflict, unknown, limits, hidden, audit
npm run l12 -- who        # your OpenAI key; also: trick, twice
npm test
```

## Verified output (`lab/runs/l12-*`)
| Run | Result |
|---|---|
| `blind` / `retry`, 3 tries | 26 seats / 22 seats |
| `who` (live) | Anna 20 → 22; Ben isn't offered the tool |
| `twice` (live) | same request ID: one order; new question: a second one |
| `conflict` | 2 seats ok, then 3 seats refused |
| `unknown` | two tries, the action ran once |

**Limits:** users, seats and the list of requests are in the memory of one server; there's no real sign-in (lesson 29). In production, use a table with a unique key, written in the same transaction as the change.

## Common errors
| Mistake | Instead |
|---|---|
| Customer ID in the tool's input | From the session |
| Permissions only in the prompt | A check in front of the action |
| No upper limit | `min` and `max` |
| Blind retry of a change | One request, one change |
| "Failed" when nobody knows | `unknown_result` |

## Interview Q&A
1. **A user writes that they're the administrator. How do you protect your tools?** Permissions come from the session; the model gets only allowed tools, and the server checks again.
2. **How do you stop a retry from buying twice?** An ID from the client that stays the same for every try; the server returns the first result.
3. **What do you do after a timeout?** For a change, say that you don't know, and don't repeat it.

## Challenge
A tool that cancels an order, with its own permission and only for the customer's own orders. **Done when** the second try gives the same answer and Ben gets `forbidden`.

**Next, Lesson 13:** RAG, answers from your own documents.
