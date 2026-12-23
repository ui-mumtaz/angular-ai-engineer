# Lesson 7 — Streaming with SSE: model, backend, Angular

| | |
|---|---|
| Module | M3 · Production AI UX |
| Prerequisites | Lessons 3 and 6; your own OpenAI key in `lab/server/.env` for `speed` and `stop` |
| Verified on | 2026-12-23 (gpt-6-luna, openai 7.80.0, @anthropic-ai/sdk 1.23.0, Angular 22.3) |
| Checkpoint | `4144faf` |

## Objectives
1. Send an answer from the model to the browser, piece by piece. 2. Build a stop that reaches the model. 3. Notice every broken connection, even a silent one. 4. Never show half an answer as a whole one.

## Acceptance criteria
- [x] Every model stream ends with exactly one `done`, or a thrown `ProviderError`.
- [x] A failure before the first event is a real HTTP error. After it, it's one `error` event.
- [x] When the browser leaves, the connection to the provider is closed (both adapters).
- [x] A silent model is stopped: 30 s to the first event, 15 s between events.
- [x] The browser notices silence by itself after 40 s; heartbeats count as life.
- [x] The SSE reader gives the same events for every chunk size, also inside an emoji.
- [x] 77/77 server tests and 2/2 reader tests pass; the Angular client builds.

## Architecture
`model → SDK → adapter (delta · done) → streamChat (silence limits) → sendStream (status, SSE, heartbeat, backpressure) → readEvents → ChatStreamService → screen`. Stop travels the other way: `unsubscribe → fetch abort → res 'close' → AbortSignal → SDK`.

## How each stream ends
| Ending | What the browser gets | What the user reads |
|---|---|---|
| complete | `done` | nothing extra |
| length limit | `done`, `finish: length` | Cut off: the answer hit its length limit. |
| refusal or filter | `done`, `finish: blocked` | The provider blocked this answer. |
| provider broke | `error` | The assistant is unavailable. Please try again. |
| connection broke or went silent | nothing | The connection was lost. This answer is not complete. |
| user stopped | – | Stopped. This answer is not complete. |

## Files (commit `4144faf`)
`server/src/ai/contract.ts` · `openai.provider.ts` · `claude.provider.ts` · `fallback.provider.ts` · `server/src/chat/chat.service.ts` · `stream.test.ts` · `server/src/http/sse.ts` · `app.ts` · `client/src/app/sse.ts` · `sse.spec.ts` · `chat-stream.service.ts` · `app.ts` · `server/scripts/l07-stream.ts`

## Commands
```bash
cd lab/server
npm test
npm run l07 -- failures       # no key, no model call
npm run l07 -- chunks         # no key, no model call
npm run l07 -- speed 5        # real calls
npm run l07 -- speed 5 long   # real calls
npm run l07 -- stop           # one real call
cd ../client && npm run test:sse
```

## Verified output (`lab/runs/l07-*`)
- About 500 words, median of 5: first words 0.8 s, finished 4.4 s; without streaming 5.1 s.
- Short answer, median of 5: first words 1.4 s, finished 2.1 s; without streaming 2.2 s. Run 1 was slower with streaming (3.4 s against 1.8 s).
- Before: wrong key → HTTP 200; dropped connection → no final event. After: 502; `event: error`.
- Dropped connection: visible after 0.5 s directly, still waiting after 8 s through `ng serve`'s proxy.

**Unverified:** live Claude, what a stopped answer costs, any proxy other than Angular's dev server (the nginx header is from its documentation).

## Common errors
| Mistake | Instead |
|---|---|
| The stream just ends | Always `done` or `error` |
| Status 200 before the model answers | Wait for the first event |
| Stop only hides the text | Pass the abort signal to the SDK |
| A chunk is treated as an event | Buffer, split at empty lines |
| One deadline for the whole answer | A limit for silence |

## Interview Q&A
1. **Why SSE and not a WebSocket?** One direction, a normal HTTP response; status codes, sign-in and logging keep working.
2. **How does stop reach the model?** Browser abort → closed connection → abort signal → SDK. A test proves it.
3. **How do you find a broken stream?** No `done` and no `error`, or silence for too long.

## Challenge
A "Try again" button, only when `retryable` is true. It sends the same question without the broken answer in the history. **Done when** you cut the connection, press the button, and get one complete answer.

**Next, Lesson 8:** the Angular chat interface with Signals.
