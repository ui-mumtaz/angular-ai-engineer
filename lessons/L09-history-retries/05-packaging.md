# Packaging — Lesson 9: History, cancellation, retries, loading and error states

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE09-History-Retries.mp4` (18:02)
**Thumbnail:** `lessons/L09-history-retries/thumbnail/AAE9_thumb.png` (1280×720, from `t_l09.html`)
**Thumbnail text:** "QUESTION 11 KILLED IT" (real run: questions 1 to 10 fine, 11 gives HTTP 400)

## Title
Angular AI Engineer: Why AI Chats Break. History, Retries & Error States Done Right | Lesson 9

## Tags
ai chat history, llm context window, conversation memory llm, chat history trimming, angular ai chat, angular signals, sessionstorage angular, retry strategy, retry storm, llm error handling, openai rate limit, 429 too many requests, loading states ux, error messages ux, rxjs retry, cancel http request angular, openai responses api, angular ai, angular ai engineer, full stack ai engineer, ai engineering course, llm interview questions, ai learning stack

## Description
My AI chat answered ten questions perfectly. Question 11 failed, and so did every question after it, forever. Nothing was down. The conversation was simply one message too long for a limit I had set myself.

Lesson 9 of Angular AI Engineer covers everything around a good answer: long conversations, reloads, waiting, errors and a second try that helps.

What you'll see, from runs on 24 December 2026:
• Question 11: HTTP 400 before, HTTP 200 after
• One long answer from the model that broke the very next question
• What a real model forgets when the history is trimmed (92 input tokens, then 56)
• Two retry layers: one click becomes 9 calls to a busy model
• A reload in the middle of a live answer, and a server that is turned off
• 81 server tests and 19 browser tests pass

🧱 In this lesson
• Send the newest part, starting with a question, and tell the user
• sessionStorage or localStorage for customer data
• Why an open answer after a reload is a failed one
• When "try again" helps, who does it, and how often
• Waiting messages and errors that say what to do next

⚠️ Honest note: the busy provider was faked, 24,000 characters is my choice and not a measured best value, and I tested one browser without a real screen reader.

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint 907ab50). Start with: npm run l09 -- long

⏱️ Chapters
0:00 Question 11 kills the chat
0:31 Lesson 9: history, retries and errors
1:19 What went wrong: two hidden limits
2:29 Why every call sends everything again
3:03 Keep the newest part
3:53 What the model forgets
4:43 Limits that fit real people
5:55 Reload: where does the chat live?
6:45 Save and load, safely
7:37 The answer that thinks forever
8:27 Try again: when, who, how often
9:18 One click, 9 calls
10:28 The code for a safe second try
11:49 Waiting: after 8 seconds
12:56 Errors that say what to do
14:26 New chat, and four ways to cancel
14:58 Tests and honest limits
16:02 Mistakes, interview questions, challenge
17:22 Recap and next: function calling

#Angular #OpenAI #TypeScript #UX #AIEngineering

## Pinned comment
💬 How long is the longest conversation you ever tested in your own AI chat? Mine was three questions, and that's how I missed this bug.
Your challenge: save the half answer too, at most once per second, and prove it with a test.
Next: Lesson 10, function calling. 🔔

## Community post (AI Learning Stack only)
💬 The AI provider is busy. Who should try again?

🔹 The SDK on the server
🔹 The browser, automatically
🔹 Both, to be safe
🔹 The user, with a button

"Both" turned one click into 9 calls in my test. Lesson 9 of Angular AI Engineer is live: history, retries and errors.
