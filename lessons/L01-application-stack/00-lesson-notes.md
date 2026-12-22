# Lesson 1 — From Angular UI Lead to AI Engineer: the complete application stack

| | |
|---|---|
| Module | M1 · AI Engineering Foundations |
| Runtime | 18:19 |
| Prerequisites | Course intro · Node ^22.22.3, ^24.15 or 26+ (runs used v22.23.4) · Angular 22.3 · `lab/` cloned · your own OpenAI key in `lab/server/.env` |
| Verified on | 2026-12-21 (`research/TECH-VERIFICATION-2026-12-20.md`, section "Re-check before Lesson 1") |
| Checkpoint | commit `a660ba5` on `main` |

## Objectives
1. Draw the five layers of an AI application and place each job in exactly one of them.
2. Name the three trust boundaries and what must never cross them.
3. Load configuration and secrets so the server fails fast and nothing leaks.
4. Prove with a real network trace that the browser never calls a model provider.

## Feature goal and acceptance criteria
Harden the lab's foundation so every later lesson can rely on it.
- [x] The server refuses to start with invalid config and lists every problem without echoing values (`l01-run2-failfast.txt`).
- [x] Secrets are wrapped so string, JSON and `console.log` all print `[redacted]` (`config.test.ts`).
- [x] `GET /api/health` reports provider, model, uptime and key *presence*, never values (`l01-run3-health.txt`).
- [x] Every request gets an `x-request-id` that also appears in a metadata-only log line (`l01-server.log`).
- [x] `x-powered-by` is removed.
- [x] A browser session against the real app contacts only `localhost:4300` (`l01-run5-browser-network.txt`).
- [x] All tests pass with no network and no keys: 11/11 (`l01-run1-tests.txt`).

## Concepts (introduced in this order)
- **An AI dependency is untrusted, probabilistic and metered.** The engineering job is the system around it.
- **Five layers.** Angular client (experience) · backend API (trust) · AI provider layer (adapters, the only code that reads keys) · data and knowledge (permission-aware) · quality and operations (evidence).
- **Three trust boundaries.** Browser→backend: user input is untrusted. Backend→provider: output is untrusted and every call is metered. Backend→data: every read respects permissions. Secrets cross none of them: not toward the browser, not into logs, not into prompts.
- **Backend for frontend.** The backend exposes application operations (`POST /api/triage { text }`), not a raw prompt proxy.
- **One origin.** The browser calls `/api` on its own origin. In development the Angular dev server proxies it (`proxy.conf.json`); in production a reverse proxy or a single deployment does the same.

## Architecture
```
Browser (Angular, :4300) ──/api──▶ dev-server proxy ──▶ Backend (:3100)
                                                         ├─ request-log (id, method, path, status, ms)
                                                         ├─ routes: /api/health · /api/triage · /api/chat
                                                         ├─ config.ts (Zod env schema, Secret)
                                                         └─ ai/ adapters ──▶ OpenAI (key read here only) · Claude (mock without key)
```

## Files changed (commit `a660ba5`)
| File | Change |
|---|---|
| `lab/server/src/config.ts` | **new**: `Secret`, Zod `EnvSchema`, `loadConfig()`, `describeConfig()` |
| `lab/server/src/http/request-log.ts` | **new**: request-id middleware |
| `lab/server/src/http/app.ts` | `createApp(provider, config?, log?)`, `x-powered-by` off, richer `/api/health` |
| `lab/server/src/ai/select-provider.ts` | takes `AppConfig`; `reveal()` only here |
| `lab/server/src/main.ts` | load config once, exit 1 with a clear message on `ConfigError` |
| `lab/server/scripts/triage.ts` | uses `loadConfig()` |
| `lab/server/src/config.test.ts` | **new**: 4 tests |
| `lab/server/src/http/app.test.ts` | + health leak test |
| `lab/server/src/triage/triage.test.ts` | provider-selection test uses `loadConfig()` |
| `lab/experiments/l01-key-leak/*` | **new**: the anti-pattern and how the run was made |

Full source is in the repository at the checkpoint. The two new files are short enough to read in full: `lab/server/src/config.ts` and `lab/server/src/http/request-log.ts`.

## Commands
```bash
cd lab/server
cp .env.example .env            # then put your own OPENAI_API_KEY in .env yourself
npm install
npm test                        # 11 tests, no network, no keys
npm start                       # API on :3100
curl -s -i localhost:3100/api/health
cd ../client && npx ng serve --port 4300   # proxy.conf.json forwards /api to :3100
```

## Verified output (real runs, 2026-12-21)
All files are in `lab/runs/`:
- `l01-run1-tests.txt`: 11 pass, 0 fail.
- `l01-run2-failfast.txt`: `OPENAI_API_KEY= npm start` printed `OPENAI_API_KEY: required when AI_PROVIDER=openai (put it in server/.env)` and exited with code 1.
- `l01-run3-health.txt`: HTTP 200, `x-request-id: 04c63414`, no `x-powered-by`, `"openai":{"key":"set"}`, `"anthropic":{"key":"missing (Claude runs as a labelled mock)"}`. `/api/nope` returned 404.
- `l01-run4-key-leak.txt`: production build `main-G6T5IM43.js` (120.29 kB raw, 36.47 kB estimated transfer) in 1.666 s. `grep` found `sk-FAKE-DEMO-KEY-NOT-REAL-0000` next to `fetch("https:`.
- `l01-run5-browser-network.txt`: 13 requests, 1 host (`localhost:4300`), 0 to `api.openai.com`, 0 to `api.anthropic.com`. One `POST /api/triage`, status 200, `x-request-id=557be869`. Result: billing · high · frustrated · refund requested.
- `l01-server.log`: `[http] id=557be869 POST /api/triage status=200 ms=5840`.

**Illustrative, not measured:** the lifecycle bar in the video splits that 5,840 ms into "our code" and "model call" for teaching. Per-step timings were not instrumented in this lesson. Tracing arrives in Lesson 33.

## Tests added
- A missing key fails fast and names the variable.
- All config problems are reported at once, without values.
- A `Secret` never prints as a string, as JSON, or via `inspect`.
- `describeConfig` reports presence, never values.
- `/api/health` never contains the key, has no `x-powered-by`, and logs a line with the same request id it returned.

## Common errors
| Symptom | Cause / fix |
|---|---|
| "OPENAI_API_KEY: required" but `.env` has it | Server started outside `lab/server`, so `.env` wasn't found. |
| A new key is ignored | An old value is exported in your shell. `--env-file-if-exists` doesn't override existing variables. |
| CORS error in the browser | Something calls the provider or `:3100` directly instead of `/api`. |
| `.env` committed | Rotate the key first, then clean history. |

## Production checklist
- [ ] Keys only in server-side env or a platform secret store; separate keys for dev, staging and prod.
- [ ] Server refuses to start with invalid config.
- [ ] Health and logs show presence, never values.
- [ ] Every request has an id returned to the client.
- [ ] The browser talks to one origin.
- [ ] A test searches responses for a fake secret.

## Interview Q&A
1. **Why can't Angular call a provider directly, even with a restricted key?** The restriction protects the provider, not you. Anyone holding the key spends your quota, skips your validation and tenant rules, and is indistinguishable from your users.
2. **What should a health endpoint return?** Status, version or uptime, and which dependencies are configured: presence, not values.
3. **Why validate config at startup?** So a bad deploy fails immediately and loudly instead of on the first customer request.

## Challenge
Add `version` (from `package.json`) to `/api/health`. Write a test that starts the app with a fake key and searches every response from every route for it.
**Done when** the test fails if you deliberately put the key in any response, and passes once you remove it.

## Recap and next
Five layers, with the backend owning trust. Three boundaries, which secrets never cross. A key in Angular is public. Config is validated at startup and never printed. One request id joins the browser and the server.
**Next, Lesson 2:** LLM fundamentals: tokens, context windows, inference and limits, with real token counts and costs.
