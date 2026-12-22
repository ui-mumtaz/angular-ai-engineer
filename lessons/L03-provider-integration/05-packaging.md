# Packaging — Lesson 3: The OpenAI and Claude APIs

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE03-OpenAI-Claude-APIs.mp4` (18:15)
**Thumbnail:** `lessons/L03-provider-integration/thumbnail/AAE3_thumb.png` (1280×720, from `t_l03.html`)
**Thumbnail text:** "30s TIMEOUT = 91s WAIT" (calculated worst case: three 30-second attempts plus backoff)

## Title
Angular AI Engineer: OpenAI & Claude APIs Behind One Secure Backend (Errors, Retries, Tests) | Lesson 3

## Tags
openai responses api, claude messages api, openai node sdk, anthropic sdk typescript, multi provider llm, llm provider abstraction, adapter pattern typescript, secure openai api key, openai error handling, llm retries timeout, abortsignal timeout, openai store false, test openai without api key, mock fetch openai sdk, express ai backend, angular ai, angular ai engineer, full stack ai engineer, ai engineering course, gpt-6-luna, llm interview questions, ai learning stack

## Description
Your timeout says 30 seconds. Your users can wait 91. Both the OpenAI and Claude SDKs retry twice by default, and the timeout applies to each attempt.

Lesson 3 of Angular AI Engineer builds a first integration you could actually ship: OpenAI and Claude behind one contract, on a secure backend, with errors, retries and deadlines that behave.

What you'll see, from real runs on 22 December 2026:
• A rejected API key: the browser gets a safe 502, the server log gets the real reason
• A live gpt-6-luna answer, and why a correct integration can still give an ungrounded answer
• An empty answer retried once with more room, and still honestly marked as cut off
• A billing bug my own run caught: 96 tokens reported, 120 billed
• 30 of 30 tests passing with the real SDKs and a fake network. No key, no cost

🧱 In this lesson
• The Responses API call, field by field, including store: false
• The same call with Anthropic's Messages API
• One contract, one adapter per provider, one finish field
• Mapping vendor errors to safe HTTP responses
• SDK retries, per-attempt timeouts, and one deadline with AbortSignal
• Contract tests that run against both adapters

⚠️ Honest note: the Claude adapter is tested through Anthropic's real SDK with a fake network. The live Claude API was not called in this lesson. The 91 seconds is a calculated worst case.

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint a471bfe)

⏱️ Chapters
0:00 I gave my backend a wrong key
0:41 Lesson 3: the OpenAI and Claude APIs
1:14 What the 5-line tutorial leaves out
1:35 Route, service, adapter, provider
2:10 The Responses API call, field by field
3:16 store: false, and what it really means
4:07 The same call for Claude
4:48 One contract and the finish field
6:04 Choosing the provider, and why not in the browser
7:32 First real answer
8:24 One vocabulary for errors
9:55 Never forward a 401
10:15 Retries: what the SDK already does
10:58 A 30-second timeout can take 91 seconds
12:30 The empty-answer guard and a billing bug
13:59 Testing the real SDK with a fake network
15:04 What we did not test
15:40 The Angular side and common mistakes
16:14 Interview questions and your challenge
17:34 Recap and next: prompts and context

#OpenAI #Claude #TypeScript #Angular #AIEngineering

## Pinned comment
⏱️ Go and check your LLM client: what is the timeout, and how many retries? Multiply them and tell me your real worst case.
Your challenge: pass the provider's retry-after value through to the browser, for both providers, with no vendor type in the route.
Next: Lesson 4, prompts and context engineering, with versions and tests. 🔔

## Community post (AI Learning Stack only)
⏱️ You set a 30-second timeout on your AI call. The provider hangs. How long can your user wait?

🔹 30 seconds
🔹 60 seconds
🔹 About 91 seconds
🔹 10 minutes

The answer surprised me enough to write a test for it. Lesson 3 of Angular AI Engineer is live: OpenAI and Claude behind one secure backend.
