# Course lab — Angular AI Engineer

This is the support-desk slice shown in the course intro. It grows one lesson at a time (see `../01-COURSE-PLAN.md`).

| Lesson | Adds | Checkpoint |
|---|---|---|
| 0 · Intro | provider contract, triage, SSE chat, Claude mock | `9322e51` |
| 1 · Application stack | validated config, redacted `Secret`, request IDs, health endpoint, key-leak experiment | `a660ba5` |
| 2 · LLM fundamentals | token counting, pricing, context budget, inference experiments | `5dafe97` |
| 3 · Provider APIs | `generateText`, finish states, one error vocabulary, `POST /api/answer`, adapter tests against a fake network | `a471bfe` |
| 4 · Prompts and context | versioned prompt registry, context builder, snapshot tests, version comparison, rollback by configuration | `0435050` |
| 5 · Structured outputs | `readStructured()`: finish → JSON → schema, `applyRules()`, triage prompt v1, `nullable` order ID | `ee9ccb4` |
| 6 · Provider abstraction | shared contract tests, `unknown` finish state, optional fallback provider, the mock only by name | `4d5149b` |
| 7 · Streaming | one `done` or `error` per stream, silence limits, stop that reaches the model | `4144faf` |
| 8 · Angular chat | `client/src/app/chat/`: state per message, `ChatStore` (Signals + RxJS), one status line for screen readers, keyboard, component tests | see root README |
| 9 · History and retries | newest part of the conversation, saved chat, bounded "try again", slow and unreachable states | `907ab50` |
| 10 · Function calling | `server/src/tools/`: tool contract, order tools, safe runner, bounded loop on the Responses API | see root README |

To see the code exactly as it was in a lesson: `git checkout <checkpoint>`.

```
lab/
  server/   Node + TypeScript + Express 5 backend (owns every model call)
    src/ai/contract.ts             application contract: generateText, generateStructured, streamText, finish states
    src/ai/openai.provider.ts      primary: OpenAI Responses API (openai 7.80.0)
    src/ai/claude.provider.ts      secondary: Anthropic Messages API (@anthropic-ai/sdk 1.23.0)
    src/ai/mock-claude.provider.ts only with AI_PROVIDER=claude-mock (fixed answers, labelled)
    src/ai/select-provider.ts      provider selection from validated config; the only place a key is revealed
    src/ai/fallback.provider.ts    two providers behind one contract                        (Lesson 6)
    src/ai/contract.test.ts        one list of promises, run against every provider         (Lesson 6)
    src/ai/provider-error.ts       vendor errors -> one vocabulary -> safe HTTP answers      (Lesson 3)
    src/answer/answer.service.ts   one question, one answer, one bounded retry               (Lesson 3)
    src/prompts/registry.ts        every prompt version, renderPrompt()                      (Lesson 4)
    src/prompts/support-answer.ts  three versions and the context they receive               (Lesson 4)
    src/prompts/snapshots/         exact text per published version; never overwritten       (Lesson 4)
    src/ai/pricing.ts              model limits and prices with a verified date, costUsd()   (Lesson 2)
    src/ai/context-budget.ts       fitToBudget(): newest messages that fit a token budget    (Lesson 2)
    src/config.ts                  Zod env schema, Secret, fail-fast loadConfig()            (Lesson 1)
    src/http/request-log.ts        x-request-id + metadata-only log line                     (Lesson 1)
    src/triage/*                   ticket triage: Zod schema, instructions, service
    src/http/app.ts                GET /api/health · POST /api/triage · POST /api/answer · POST /api/chat (SSE)
    scripts/triage.ts              CLI triage run
    scripts/l02-tokens.ts          Lesson 2 experiments (npm run l02 -- <name>)
    scripts/l03-first-call.ts      Lesson 3 runs: answer, retry, timeout (npm run l03 -- <name>)
    scripts/l04-prompts.ts         Lesson 4: show a prompt, compare versions (npm run l04 -- <name>)
    scripts/l05-structured.ts      Lesson 5: JSON by prompt vs schema, missing data, cut-off answers (npm run l05 -- <name>)
    scripts/l06-providers.ts       Lesson 6: stop reasons, vendor requests, fallback, deadline (npm run l06 -- <name>)
    scripts/l07-stream.ts          Lesson 7: speed, stop, broken connections, cut bytes (npm run l07 -- <name>)
  client/   Angular 22.3 app: triage panel + streaming chat (Signals + RxJS, fetch-based SSE, Stop = abort)
  experiments/  l01-key-leak: why a key in Angular is public (fake key)
  runs/     real outputs used in the videos: run* (intro), l01-*, l02-*, l03-*, l04-*, l05-*, l06-*, l07-*, l08-*, l09-*, l10-*
```

## Setup
```powershell
cd "C:\AI\ANGULAR AI ENGINEER\lab\server"; npm install
Copy-Item .env.example .env   # then add your own key yourself; never commit .env
```
To save your key from the clipboard without it appearing on screen:
```powershell
Add-Content -Path "C:\AI\ANGULAR AI ENGINEER\lab\server\.env" -Value ("OPENAI_API_KEY=" + (Get-Clipboard))
```

## Run
```powershell
cd "C:\AI\ANGULAR AI ENGINEER\lab\server"; npm start          # API on http://localhost:3100
cd "C:\AI\ANGULAR AI ENGINEER\lab\client"; npx ng serve --port 4300   # proxies /api → 3100
cd "C:\AI\ANGULAR AI ENGINEER\lab\server"; npm run triage -- "I was charged twice…"
cd "C:\AI\ANGULAR AI ENGINEER\lab\server"; npm test         # 315 tests, no network, no keys (npm run test:db: 72 more, with the database)
cd "C:\AI\ANGULAR AI ENGINEER\lab\client"; npm test         # 45 tests; npm run test:sse for the stream reader
cd "C:\AI\ANGULAR AI ENGINEER\lab\server"; npm run l02 -- count   # also: inference, limit, effort, varies, budget (real calls, tiny cost)
```
Switch provider: `AI_PROVIDER=claude` in `.env`; the server refuses to start without `ANTHROPIC_API_KEY`. For fixed development answers, ask for them by name: `AI_PROVIDER=claude-mock`. Optional second provider: `AI_FALLBACK=claude`.

## Verified (Node 22.23.4, Windows 11)
- 2026-12-25: Lessons 16 to 33 together: server 315/315, database 72/72, `ng test` 45/45. The built server was used over HTTP by three signed-in demo users, with live answers: upload, ask, open a source, picture, scan, assistant.
- 2026-12-23: Lesson 8: `ng test` 9/9 pass, before/after browser run with live answers (`runs/l08-*`). Not tested with a real screen reader.
- 2026-12-24: Lesson 10: `tsc --noEmit` clean, server 93/93, live function calling runs with `gpt-6-luna` (`runs/l10-*`).
- 2026-12-24: Lesson 9: server 81/81 and `ng test` 19/19 pass, live browser run with reload, retry and a stopped API (`runs/l09-*`).
- 2026-12-22: Lesson 4: `npm test` 38/38 pass, 90 live calls comparing three prompt versions, edited-prompt and rollback runs (`runs/l04-*`).
- 2026-12-23: Lesson 5: `npm test` 48/48 pass, live runs comparing three ways to get JSON (90 calls), missing-data runs (20 calls), one HTTP run (`runs/l05-*`).
- 2026-12-22: Lesson 3: `npm test` 30/30 pass, live answer, retry, timeout and rejected-key runs (`runs/l03-*`).
- 2026-12-22: `tsc --noEmit` clean, `npm test` 18/18 pass (`runs/l02-run1-tests.txt`), six live token experiments (`runs/l02-run2..7`).
- 2026-12-21: health, fail-fast, key-leak and browser-network runs (`runs/l01-*`).
- 2026-12-20: the runs below.
- Live OpenAI triage with `gpt-6-luna`: 207 in / 122 out tokens, 2310 ms (`runs/run1-triage-openai.txt`).
- SSE stream through the Angular proxy. Stop aborts the upstream call; `server.log` shows `aborted=true`.
- The live Claude adapter has **not** been run, because there is no Anthropic key. Its request and response handling is tested through the real SDK with a fake network; Claude's live behaviour is unverified.

Ports 3100 and 4300 are used because 3000 and 4200 were busy on the recording machine.
