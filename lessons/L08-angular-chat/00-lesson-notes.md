# Lesson 8 — The Angular AI chat interface with Signals and RxJS

| | |
|---|---|
| Module | M3 · Production AI UX |
| Prerequisites | Lesson 7; your own OpenAI key in `lab/server/.env` only for live answers |
| Verified on | 2026-12-23 (gpt-6-luna, Angular 22.3, vitest 5, jsdom 31) |
| Checkpoint | `aa1eef3` |

## Objectives
1. Give every message its own state. 2. Decide what belongs in a signal and what belongs in RxJS. 3. Build a chat that works without a mouse and that a screen reader can follow. 4. Test it without a model or a network.

## Acceptance criteria
- [x] Every answer ends in one state, with its own note when it's not complete.
- [x] Stopped and failed answers never go back to the model.
- [x] One answer at a time; a draft written meanwhile stays in the box.
- [x] Stop closes the request and keeps the keyboard focus.
- [x] The status line changes twice per answer, however many pieces arrive.
- [x] Model text is shown as text, never as HTML.
- [x] 9/9 client tests pass; the Angular client builds.

## Architecture
`question → Subject → exhaustMap → merge(stream, stops) → takeWhile → applyEvent → messages signal → template`. `busy` and `announcement` are computed from the messages. `takeUntilDestroyed` ends the request when the user leaves.

## Signal or RxJS?
| Question | Tool | In this chat |
|---|---|---|
| What is true now? | signal, computed | messages, busy, announcement |
| What happens over time? | RxJS | the stream, stop, one answer at a time |

## Files (commit `aa1eef3`)
`lab/client/src/app/chat/message.ts` · `chat.store.ts` · `chat-message.ts` · `chat.ts` · `chat.spec.ts`

## Commands
```bash
cd lab/client
npm test          # no key, no server
npm start         # needs lab/server running with your own key
```

## Verified output (`lab/runs/l08-*`)
| | Before | After |
|---|---|---|
| Live region changes per answer | 16, 13, 17 | 2, 2, 2 |
| Focus after stop with the keyboard | body | Stop button |
| Half answer in the next request | yes | no |
| "Not complete" note after the next question | gone | still there |

The first answer after the change: 64 pieces, 16 changes on the screen.

**Unverified:** a real screen reader (the counts are changes in the page), other browsers, long formatted answers, two questions in a row with live Claude.

## Common errors
| Mistake | Instead |
|---|---|
| A flag that repeats a fact | `computed` from the messages |
| One note for the whole chat | A note in every answer |
| A button that disappears with the focus | `aria-disabled`, and it stays |
| A live region around growing text | One `role="status"` line |
| Half an answer in the history | One function decides what is sent |

## Interview Q&A
1. **When signals, when RxJS?** Signals for the state that the template shows, RxJS for what happens over time.
2. **`exhaustMap` or `switchMap` for sending a question?** `exhaustMap`: a second question must not cancel the running answer.
3. **How do you make a streaming answer accessible?** One status line that says when it starts and what came out, no live region around the text.

## Challenge
A copy button on every finished answer: works with the keyboard, the status line says "copied", hidden while the answer is being written. **Done when** a test proves all three.

**Next, Lesson 9:** history, retries and errors.
