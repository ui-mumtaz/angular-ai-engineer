# Packaging — Lesson 35: PulseDesk AI: integration, failover, and a hole between two good parts

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE35-PulseDesk-Integration.mp4` (19:49)
**Thumbnail:** `lessons/L35-pulsedesk-integration/thumbnail/AAE35_thumb.png` (1280×720, from `t_l35.html`)
**Thumbnail text:** "A CRASH OPENED MY SAFETY LOCK" (real test run: `capstone/pulsedesk/runs/lock-bug-before.txt`)

## Title
Angular AI Engineer: A Crash Opened My Safety Lock | Lesson 35

## Tags
llm failover, openai claude fallback, ai agent recovery, durable agents, ai integration, circuit breaker, mcp server, prompt injection, ai agent bug, ai system design, resilient ai, angular ai, angular ai engineer, full stack ai engineer, ai engineering course, llm interview questions, typescript, node js, openai api, ai learning stack

## Description
The safety lock worked, and its test was green. The restart after a crash worked, too, and its test was green. Together, they had a hole.

Lesson 35 of Angular AI Engineer follows one question through all of PulseDesk AI. Then we turn off a provider, kill a server, and look at what happens between the parts.

What you'll see, from runs on 26 December 2026:
• One question, step by step, and what the model really gets to see
• Three questions, seven model calls, less than a tenth of a cent
• OpenAI is down, and Claude takes over (both networks are made up)
• A server that dies in the middle, and another one that finishes the work
• A red test that I was happy about

🧱 In this lesson
• Five gaps that only appear when good parts meet
• Never mix two providers in one agent run
• Safety rules that survive a restart
• A draft that searches with the eyes of the customer

⚠️ Honest note: I have no key for Claude, so the real Claude has never answered here. That part uses the real libraries with a made-up network.

🌐 Try PulseDesk AI yourself, with real AI: https://pulsedesk-ai-demo.onrender.com/ (invented data; it may need a minute to wake up, and it has a small daily limit)
🌐 The same pages without a server or a model: https://ui-mumtaz.github.io/angular-ai-engineer/

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint 62b0799). Start without a key: npm run switch (in capstone/pulsedesk/server)

⏱️ Chapters
0:00 Two good parts, one hole
0:34 Lesson 35: integration
1:09 One question, step by step
2:20 Tools, search, and the answer
3:49 “Please ask for the refund”
5:18 Five gaps
6:57 The pattern behind them
7:34 OpenAI is down
8:50 And in the middle of a run?
9:42 Our own server dies
10:53 The hole in the lock
12:26 A log that sounded too good
12:48 The other side of the desk
14:59 MCP: programs as guests
16:10 Limits, order of work, tests
17:45 Mistakes, interview questions, challenge
19:09 Recap and next

#AIAgents #OpenAI #Claude #Angular #AIEngineering

## Pinned comment
🔓 Have you ever had two parts that worked alone, and failed together?
Your challenge is in the video. Start without a key, in capstone/pulsedesk/server: npm run switch
Next: Lesson 36, the last one. We attack it, measure it, and show it. 🔔

## Community post (AI Learning Stack only)
🔓 Your AI provider fails in the middle of an answer. What should your app do?

🔹 Switch to another one
🔹 Start again
🔹 Tell the customer, open a ticket
🔹 Wait and hope

Lesson 35 of Angular AI Engineer is live: what happens when good parts meet.
