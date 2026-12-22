# Packaging — Lesson 1: The complete application stack

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE01-Application-Stack.mp4` (18:19)
**Thumbnail:** `lessons/L01-application-stack/thumbnail/AAE1_thumb.png` (1280×720, from `t_l01.html`, the same glass/purple style as the intro)
**Thumbnail text:** "YOUR AI KEY IS PUBLIC?" · stamp "FOUND IN 1 GREP" · bundle card showing the fake marker key · pill "5 LAYERS · 3 TRUST BOUNDARIES"

## Title
Angular AI Engineer: Your API Key Is in the Bundle. The Complete AI App Stack | Lesson 1

## Tags
angular ai, angular ai engineer, angular api key security, api key in angular, angular environment.ts secret, backend for frontend, bff pattern, angular proxy config, ai application architecture, llm app architecture, openai api key security, node typescript backend, express 5, zod config validation, env file node, request id logging, health check endpoint, trust boundaries, full stack ai engineer, ai engineering course, angular 22, openai responses api, claude api, ai learning stack

## Description
I put a (fake) OpenAI key in an Angular service, ran a production build, and found it in the minified bundle with one grep, right next to the fetch call to the provider. Minifying doesn't hide it. Bundling doesn't hide it. If your Angular app can read a key, so can everyone.

Lesson 1 of **Angular AI Engineer** turns that one fact into the architecture of every AI application in this course: five layers, three trust boundaries, and a backend that owns every secret.

Everything on screen was run on 21 December 2026:
• Production build: main-G6T5IM43.js, 120.29 kB raw. `grep` found the fake key in 1 command
• `OPENAI_API_KEY= npm start` → one clear error line and exit code 1, no stack trace
• `/api/health` → 200 with x-request-id, key *presence* only, no x-powered-by
• Headless Chrome on the real Angular app: 13 requests, 1 host, 0 to api.openai.com, 0 to api.anthropic.com
• One request ID (557be869) joins the browser trace to the server log line (5,840 ms)
• 11 of 11 tests pass with no network and no keys

🧱 In this lesson
• The five layers: Angular client, backend API, AI provider layer, data and knowledge, quality and operations
• Three trust boundaries and the rule that secrets cross none of them
• Backend for frontend vs a generic proxy: application operations, not raw prompts
• One origin with proxy.conf.json, and what changes in production
• .env vs .env.example, Node's --env-file-if-exists, and production secret stores
• A Zod-validated config with a Secret type that prints [redacted]
• Fail-fast startup, a safe health endpoint and request-ID logging
• Tests that try to find the secret in every response

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint a660ba5). You need Node 22+, Angular 22 and your own OpenAI key in lab/server/.env. Claude runs as a labelled mock until a lesson needs it.

⏱️ Chapters
0:00 An API key found in a production Angular bundle
0:36 Lesson 1: the complete application stack
1:35 From UI lead to AI engineer: what changes
2:06 The five layers of an AI application
4:05 Practice: where does each job belong?
4:54 The three trust boundaries
5:21 Real run: building and grepping a leaky bundle
6:43 The right path: one origin, backend for frontend
8:01 Project layout and .env files
9:33 Validated config and a Secret that never prints
10:46 Real run: failing fast on a missing key
11:11 Health endpoint and request IDs
12:33 Real proof: 0 requests to OpenAI from the browser
13:46 One request, end to end
14:17 11 tests: hunting for the secret
15:11 Common errors and the production checklist
16:19 Interview questions and your challenge
17:24 Git checkpoint, recap and what's next

#Angular #AIEngineering #OpenAI #TypeScript #WebSecurity

## Pinned comment
🔑 Quick check: search your own Angular project's built JavaScript for your provider key prefix. Did you find anything? (No need to post the key 😅)
Your challenge from this lesson: add `version` to /api/health and write a test that hunts for a fake key in every response from every route. Post how you did it below.
Next: Lesson 2, LLM fundamentals. Real token counts, context windows and costs. 🔔

## Community post (AI Learning Stack only)
🔑 Lesson 1 of Angular AI Engineer is live.

I put a fake OpenAI key in an Angular service, ran a production build, and found it in the minified bundle with ONE grep.

Then we fixed it properly: five layers, three trust boundaries, a backend that owns every secret, a config that refuses to start when it's wrong, and a real browser trace showing 0 requests to OpenAI.

Where does your team keep AI keys today?
🔹 Backend env / secret manager
🔹 Angular environment.ts 😬
🔹 A serverless proxy
🔹 Not sure, going to check now
