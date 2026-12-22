# Packaging — Lesson 2: LLM fundamentals

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE02-LLM-Fundamentals.mp4` (18:28)
**Thumbnail:** `lessons/L02-llm-fundamentals/thumbnail/AAE2_thumb.png` (1280×720, from `t_l02.html`)
**Thumbnail text:** "PAID FOR NOTHING?" · stamp "EMPTY · BUT BILLED" · card with the real run (64 output tokens, 64 reasoning, empty answer)

## Title
Angular AI Engineer: I Paid for an Empty AI Answer. Tokens, Context & Cost Explained | Lesson 2

## Tags
llm fundamentals, tokens explained, context window explained, llm tokens, reasoning tokens, max_output_tokens, openai responses api, openai token counting, llm cost calculator, reduce openai cost, prompt caching, context window vs memory, llm inference explained, llm nondeterministic, testing llm applications, prompt injection, angular ai, angular ai engineer, full stack ai engineer, ai engineering course, node typescript ai, gpt-6-luna, sliding window chat history, ai learning stack

## Description
I asked a model for five causes of duplicate card charges. It used 64 output tokens, I paid for all of them, and the answer was an empty string. No exception, no network error. This lesson explains why, and how to make sure your users never see it.

Lesson 2 of Angular AI Engineer covers tokens, context windows, inference, limitations and trade-offs. Everything ends up as code, a number, or a decision.

Real gpt-6-luna runs from 22 December 2026:
• A 36-character UUID costs about 30 tokens. A 78-character English sentence costs about 13
• max_output_tokens=64: status incomplete, 64 reasoning tokens, 0 characters of text
• Counted before the call: 29 input tokens. Billed after the call: 29
• 41 messages trimmed to fit a 1,000-token budget: 18 kept, 961 tokens, 7 counting calls
• Four reasoning-effort levels: 8 to 93 output tokens, same correct answer (one small task, one run each)
• Same prompt three times: two identical answers, one different
• 18 of 18 tests pass with no network and no keys

🧱 In this lesson
• How next-token generation works, and what follows from it
• Counting tokens for the exact request with responses.inputTokens.count
• Why the context window is a shared limit and not a memory
• fitToBudget: a tested sliding window with binary search
• Reasoning tokens, incomplete responses and safe retries
• A dated price table, cost per request and four ways to spend less
• Prompt caching, nondeterminism and how to test AI output
• Hallucination, knowledge cutoff, prompt injection, and what to do about each

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint 5dafe97). Run every experiment yourself with: npm run l02 -- count

Prices and limits were checked in OpenAI's documentation on 22 December 2026 and can change.

⏱️ Chapters
0:00 I paid for an empty answer
0:34 Lesson 2: LLM fundamentals
1:10 What a language model actually does
1:53 Tokens, measured: English, code, JSON, UUIDs, Hindi
3:56 Context windows are not memory
4:55 Why you shouldn't send everything
5:33 Building a context budget: fitToBudget
7:05 Real run: 41 messages into 1,000 tokens
7:45 Inference and the usage report
8:24 Why the answer was empty: reasoning tokens
9:56 Reasoning effort: 11x the output, same answer
10:50 Turning tokens into money
12:04 Prompt caching
12:47 Same prompt, different answer: how to test
13:27 Limits, prompt injection and trade-offs
15:09 What it means in Angular, tests and mistakes
16:08 Interview questions and your challenge
17:45 Recap and next: the OpenAI and Claude APIs

#LLM #AIEngineering #OpenAI #Angular #TypeScript

## Pinned comment
💸 Have you ever been billed for an AI answer your users never saw? Check your logs for status "incomplete" and tell me what you find.
Your challenge: extend fitToBudget with a pinned message that is never dropped, and prove it with a test.
Next: Lesson 3, the OpenAI and Claude APIs behind one secure backend contract. 🔔

## Community post (AI Learning Stack only)
💸 I paid for 64 tokens and got an empty string back.

No exception. No network error. Just nothing, because the model spent its whole output limit on reasoning before it wrote a word.

Lesson 2 of Angular AI Engineer is live: tokens, context windows, inference and cost, all measured with real runs.

Quick guess before you watch: how many tokens does one 36-character UUID cost?
🔹 About 5
🔹 About 9
🔹 About 18
🔹 About 30
