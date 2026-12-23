# Lesson 6 — Provider abstraction: OpenAI first, Claude second

| | |
|---|---|
| Module | M2 · Prompt Engineering and Structured AI |
| Prerequisites | Lessons 3 to 5; your own OpenAI key in `lab/server/.env` for the one live run |
| Verified on | 2026-12-23 (Anthropic: stop reasons, errors, OpenAI SDK compatibility; types of openai 7.80.0 and @anthropic-ai/sdk 1.23.0) |
| Checkpoint | `4d5149b` |

## Objectives
1. Hide two APIs behind one contract. 2. Translate what really differs. 3. Prove it with one set of tests. 4. Add a backup provider that helps only when it should.

## Acceptance criteria
- [x] `AI_PROVIDER=claude` without a key stops the server at startup. The mock runs only as `claude-mock`.
- [x] A stop reason or status we don't know is `unknown`, never `complete`.
- [x] The same contract tests pass for OpenAI, Claude, and the pair with a fallback.
- [x] The fallback is used only for `rate_limit`, `timeout` and `unavailable`, once, and only while there is time left.
- [x] 64/64 tests pass with no network and no keys; the Angular client builds.

## What differs
| | OpenAI Responses | Claude Messages | Our contract |
|---|---|---|---|
| Rules | `instructions` | `system` | `instructions` |
| Input | `input` | `messages` | `input` |
| Limit | `max_output_tokens` | `max_tokens` (required) | `maxOutputTokens` |
| Text | `output_text` | content blocks | `text` |
| End | `status`, `incomplete_details` | `stop_reason` | `complete` · `length` · `blocked` · `unknown` |
| `input_tokens` | includes cached tokens | cached tokens are in separate fields | `inputTokens` (we don't use Claude's cache yet) |

## Architecture
`routes → AiProvider → FallbackProvider → ClaudeProvider / OpenAiProvider → vendor SDK`. Every layer below `AiProvider` can change without touching a route or Angular.

## Files (commit `4d5149b`)
`src/ai/contract.ts` · `claude.provider.ts` · `openai.provider.ts` · `provider-error.ts` · `fallback.provider.ts` · `select-provider.ts` · `contract.test.ts` · `src/config.ts` · `scripts/l06-providers.ts` · `lab/client/src/app/app.ts`

## Commands
```bash
cd lab/server
npm test
npm run l06 -- requests   # no key, no model call
npm run l06 -- stops      # no key, no model call
npm run l06 -- switch     # no key, no model call
npm run l06 -- deadline   # no key, no model call
npm run l06 -- fallback   # one real OpenAI call; the Claude outage is simulated
```

## Verified output (`lab/runs/l06-*`)
- Before: three different tickets, one built-in answer, HTTP 200. 5 of 14 endings wrongly counted as `complete`.
- After: `ANTHROPIC_API_KEY: required when AI_PROVIDER=claude`, exit 1.
- `[fallback] from=claude kind=unavailable status=529 to=openai`, then a correct triage from gpt-6-luna.
- Wrong key: `kind=auth status=401, fallback not used`.
- 3 s deadline: first provider allowed 30 s → failed after 3.0 s; allowed 1 s → answered after 1.2 s.

**Unverified:** live Claude behaviour (no key), a real outage, and how the two models compare. Streaming has no fallback yet.

## Common errors
| Mistake | Instead |
|---|---|
| A mock that turns itself on | A mock only by name |
| A new stop reason counts as finished | `unknown` |
| Fallback for every error | Only busy, slow or down |
| The first provider uses the whole deadline | A time budget |

## Interview Q&A
1. **How do you support two providers?** One small contract in your own words, an adapter for each, one list of contract tests, and the choice in backend configuration.
2. **When should a fallback not be used?** Wrong key, bad request, bad answer, refusal, or no time left.
3. **What about an unknown stop reason?** Never complete. Give it its own state and log it.

## Challenge
After three failures in a row, go straight to the second provider for 30 seconds, then try the first one again. **Done when** the contract tests are still green and a new test proves both steps.

**Next, Lesson 7:** streaming from the model to Angular.
