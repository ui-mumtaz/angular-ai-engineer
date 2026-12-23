# Packaging — Lesson 6: Provider abstraction, OpenAI first and Claude second

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE06-Provider-Abstraction.mp4` (18:43)
**Thumbnail:** `lessons/L06-provider-abstraction/thumbnail/AAE6_thumb.png` (1280×720, from `t_l06.html`)
**Thumbnail text:** "STATUS 200. ALL FAKE" (real run: three different tickets, one built-in sample answer, HTTP 200)

## Title
Angular AI Engineer: Switch Between OpenAI & Claude Safely. Contract Tests & Fallback | Lesson 6

## Tags
llm provider abstraction, openai and claude, multi provider llm, llm fallback, contract testing, typescript adapter pattern, openai responses api, claude messages api, anthropic sdk typescript, stop reason, llm gateway, ai failover, openai sdk compatibility, vendor lock in ai, llm error handling, claude 529 overloaded, angular ai, angular ai engineer, full stack ai engineer, ai engineering course, gpt-6-luna, llm interview questions, ai learning stack

## Description
I changed one word in a config file, from openai to claude, and sent three support tickets. All three came back with status 200. All three said "this customer was charged twice". None of them had been.

Lesson 6 of Angular AI Engineer makes switching providers safe: one contract, two adapters, one list of tests for both, and a backup provider that knows when to stay quiet.

What you'll see, from runs on 23 December 2026:
• The silent mock, and the server that now refuses to start without a key
• 14 ways a response can end: my old code called 5 unfinished ones "complete"
• The requests that the real OpenAI and Anthropic SDKs send for the same call
• A simulated Claude outage (529), answered by a real OpenAI call
• A backup that never got any time to answer, and the fix
• 64 of 64 tests pass with the real SDKs and a fake network

🧱 In this lesson
• A contract in your own words, not your first provider's
• Same field name, different meaning: input_tokens
• The "unknown" state for stop reasons you've never seen
• Contract tests that run against every provider
• Fallback only for busy, slow or down. Never for a wrong key or a refusal
• A time budget, so the second provider can still answer

⚠️ Honest note: the live Claude API was not called. Claude's side runs Anthropic's real SDK with a fake network, and the outage is simulated. The two models' quality was not compared.

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint 4d5149b). Start with: npm run l06 -- requests

⏱️ Chapters
0:00 One word changed, three fake refunds
0:35 Lesson 6: one interface, two providers
1:12 The mock that turned itself on
2:13 Why two providers, and what the contract is
3:28 Two APIs, side by side
4:31 Same field name, different meaning
5:13 Why did the model stop? 5 of 14 wrong
6:08 The missing word: unknown
7:58 Contract tests: one list for every provider
9:37 Building the fallback
10:17 When a fallback helps, and when it hides errors
11:13 Claude down, OpenAI answers
11:54 My backup never had time to answer
12:52 Streaming, privacy and configuration
13:53 Prompts, compatibility layers and gateways
15:38 The Angular side, tests and limits
16:34 Mistakes, interview questions, challenge
18:02 Recap and next: streaming

#OpenAI #Claude #TypeScript #Angular #AIEngineering

## Pinned comment
🔀 If your AI provider went down tonight, what would your users see? Be honest 🙂
Your challenge: after 3 failures in a row, skip the first provider for 30 seconds, then try it again. The contract tests have to stay green.
Next: Lesson 7, streaming from the model to Angular. 🔔

## Community post (AI Learning Stack only)
🔀 Your app has a backup AI provider. When should it NOT be used?

🔹 The first provider is overloaded
🔹 The first provider is too slow
🔹 Your API key is wrong
🔹 The first provider is down

One of these would have hidden a mistake of mine for weeks. Lesson 6 of Angular AI Engineer is live: one interface, two providers.
