# Lesson 3 — The OpenAI and Claude APIs: secure backend architecture and first integration

| | |
|---|---|
| Module | M1 · AI Engineering Foundations |
| Prerequisites | Lessons 1 and 2; your own OpenAI key in `lab/server/.env` |
| Verified on | 2026-12-22, from live runs and the installed SDK source (openai 7.80.0, @anthropic-ai/sdk 1.23.0) |
| Checkpoint | `a471bfe` |

## Objectives
1. Call the Responses API and read everything that comes back. 2. Hide two providers behind one contract. 3. Turn failures into something the app can act on. 4. Test it without network, key or cost.

## Acceptance criteria
- [x] The browser can only send `{ question }`; an extra field such as `model` is a 400 and the provider is not called.
- [x] Both adapters return the same `TextResult`; a truncated answer is `finish: 'length'`, not an exception.
- [x] Vendor errors become `ProviderError`; no vendor message, key or status is forwarded to the browser.
- [x] One 45-second deadline covers SDK retries and the service's own second attempt.
- [x] An empty truncated answer is retried once; usage adds up both attempts.
- [x] 30/30 tests pass with no network and no keys.

## Architecture
Angular → route (validates) → service (what to ask, how often, deadline) → adapter (one vendor's language) → provider. The key is revealed only in `select-provider.ts`.

## Files
`src/ai/contract.ts` · `openai.provider.ts` · `claude.provider.ts` · `provider-error.ts` · `adapters.test.ts` · `src/answer/answer.service.ts` · `src/http/app.ts` · `scripts/l03-first-call.ts`

## Commands
```bash
cd lab/server
npm test
npm run l03 -- answer     # retry | timeout (real calls, tiny cost)
```

## Verified output (`lab/runs/l03-*`)
| Run | Result |
|---|---|
| tests | 30/30 |
| answer | complete, 1 attempt, 39 in / 119 out |
| retry (cap 24, then 96) | finish=length, 2 attempts, 78 in / 120 out, text cut mid-sentence |
| timeout (50 ms) | kind=timeout, browser would see 504, retryable |
| badkey | provider 401 → browser 502, not retryable, no key in the output or log |
| http | 200 with `{ text, finish }`; extra `model` field → 400 in 8 ms |
| mock | provider=claude-mock, no usage |

**SDK facts, read from source:** default timeout 10 minutes, 2 retries, backoff 0.5 s then 1 s with up to 25% jitter, retries on connection errors, 408, 409, 429 and 5xx. `store` defaults to true, with responses kept at least 30 days.
**Calculated:** the 91-second worst case (3 × 30 s + 1.5 s). The three attempts are proven by a test with a short timeout.
**Unverified:** live Claude behaviour (no key), and what is retained when `store: false`.

## Common errors
| Mistake | Instead |
|---|---|
| Raw provider error to the browser | Map it and send the safe part |
| Forwarding a provider 401 | 502; a 401 means the user's session in Angular |
| Own retry loop around the SDK's | Let one layer retry |
| Per-attempt timeout treated as a deadline | One `AbortSignal` across every attempt |

## Interview Q&A
1. **How would you support two providers?** A contract in the application's terms, an adapter each, selection from config, shared contract tests.
2. **30-second timeout, longer waits?** The timeout is per attempt and the SDK retries.
3. **Provider returns 401: what does the browser get?** A generic non-retryable failure; the operator gets the detail.

## Challenge
Pass the provider's retry-after value through as `retryAfterS` and a header. **Done when** a test shows it for both providers, with no vendor type in the route.

**Next, Lesson 4:** system and user prompts, context engineering, prompt versioning.
