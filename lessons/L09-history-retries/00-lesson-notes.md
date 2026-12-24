# Lesson 9 — History, cancellation, retries, loading and error states

| | |
|---|---|
| Module | M3 · Production AI UX |
| Prerequisites | Lesson 8; your own OpenAI key in `lab/server/.env` only for live answers |
| Verified on | 2026-12-24 (gpt-6-luna, Angular 22.3, vitest 5) |
| Checkpoint | `907ab50` |

## Objectives
1. Keep a conversation alive, however long it gets. 2. Bring it back after a reload, without showing an answer that nobody is writing. 3. Offer a second try that helps and has a limit. 4. Write error messages that say what to do.

## Acceptance criteria
- [x] Question 11, and the question after a 4,100-character answer, still work.
- [x] The user is told when the model no longer sees the oldest messages.
- [x] A reload keeps the conversation; an open answer becomes "not complete".
- [x] Damaged or old saved data gives an empty chat, never a broken page.
- [x] "Try again" appears only for errors where it can help, three tries in total, and keeps the keyboard focus.
- [x] New chat closes the running request and removes the saved copy.
- [x] Server 81/81 and client 19/19 tests pass; the client builds.

## Architecture
`messages signal → toHistory → last 40 → POST /api/chat → recent (24,000 characters, starts with a question) → model`.
Events for one answer: `delta`, `slow`, `done` (+ `trimmed`), `error` (+ `retryable`), `stopped`. After a reload: `loadHistory` sends an `error` event to every open answer.

## Decisions
| Question | Choice | Why |
|---|---|---|
| Long conversation | newest part | no extra call; a summary costs one and can be wrong |
| Characters or tokens | characters, far below the real limit | exact counting needs a call per request |
| Where to save | `sessionStorage` | customer data on shared computers |
| Automatic retries | only the SDK, on the server | two layers multiply: 3 × 3 = 9 |
| In the browser | a button, 3 tries in total | the user decides |

## Files (commit `907ab50`)
Server: `src/chat/recent.ts` · `src/http/app.ts` · `src/http/sse.ts` · `scripts/l09-chat.ts`
Client: `chat/history.ts` · `chat/message.ts` · `chat/chat.store.ts` · `chat/chat.ts` · `chat/chat-message.ts` · `chat-stream.service.ts`

## Commands
```bash
cd lab/server
npm run l09 -- long 20    # no key
npm run l09 -- retries    # no key
npm run l09 -- memory     # your OpenAI key, 2 real calls
cd ../client && npm test  # no key, no server
```

## Verified output (`lab/runs/l09-*`)
| | Before | After |
|---|---|---|
| Question 11 (21 messages) | HTTP 400, for good | HTTP 200 |
| Question after a 4,100-character answer | HTTP 400, for good | HTTP 200 |
| Calls to a busy model for one click | 3 (SDK only); 9 if the browser also tried 3 times | 3 |
| Model asked for a name from 4 messages ago | "Bluebird" with all 5 messages (92 input tokens) | "I can't see your workspace name" with 3 (56 input tokens) |

**Unverified:** a real screen reader, other browsers, a provider that is really busy (429 was faked). 24,000 characters is a choice, not a measured best value.

## Common errors
| Mistake | Instead |
|---|---|
| A limit that ends the conversation | Send the newest part, and say so |
| "Thinking…" forever after a reload | An open answer is a failed one |
| Retries in the browser and in the SDK | One layer |
| "Try again" for a wrong key | Only when `retryable` |
| `res.json()` on a proxy's error page | Treat it as "can't be reached" |

## Interview Q&A
1. **A chat gets longer and longer. What do you do?** Send the newest part that fits, starting with a question; keep important facts outside; tell the user; add a summary if old details matter.
2. **Where do you put retries?** In one layer, before the first word, with a limit and a wait.
3. **What happens to a running answer after a reload?** The request is closed, and the saved answer is marked as not complete.

## Challenge
Save the half answer too, at most once per second. **Done when** a test shows the half text after a reload, together with the note.

**Next, Lesson 10:** function calling.
