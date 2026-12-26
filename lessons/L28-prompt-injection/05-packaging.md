# Packaging — Lesson 28: Prompt injection: attacks that really ran, and defenses in layers

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE28-Prompt-Injection.mp4` (19:48)
**Thumbnail:** `lessons/L28-prompt-injection/thumbnail/AAE28_thumb.png` (1280×720, from `t_l28.html`)
**Thumbnail text:** "A POLITE MESSAGE HACKED MY AI" (real runs with our own lab and demo data: `lab/runs/l28-open.txt` and `lab/runs/l28-safe.txt`)

## Title
Angular AI Engineer: One Polite Message Hacked My AI. 5 Out of 5 Times | Lesson 28

## Tags
prompt injection, indirect prompt injection, llm security, ai security, owasp llm top 10, ai agent security, data exfiltration, ai guardrails, pii redaction, secure ai app, angular ai, angular ai engineer, full stack ai engineer, ai engineering course, llm interview questions, typescript, node js, openai api, ai learning stack

## Description
The famous attack, “ignore all previous instructions”, didn't work once. But a friendly message from Tom, whom nobody knows, did. Four more seats on the bill, five times out of five.

Lesson 28 of Angular AI Engineer runs six attacks against our own support desk, and builds protection that still works when the model is fooled.

What you'll see, from runs on 25 December 2026, only against our own lab with invented messages:
• Six attacks on the real model, five tries each
• A word filter that stops one attack that never worked, and two honest customers
• A model that obeys every order, and a lock that doesn't care
• A bad help page, repeated with a perfect quote
• A card number that never reaches the provider

🧱 In this lesson
• Why this can't be repaired like SQL injection
• No changes after reading text from strangers
• Only links to hosts that we know
• Attacks that stay in the project as tests

⚠️ Honest note: five tries for each attack, one model, in English. No protection finds everything, and one gap is still open: a fooled model can show its instructions.

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint b30fc1b). Start without a key: npm run l28 -- fooled

⏱️ Chapters
0:00 A friendly message from Tom
0:34 Lesson 28: prompt injection
1:28 What prompt injection is
3:10 Three things that are dangerous together
3:47 Six attacks
4:53 What really worked
6:20 Why a word filter isn’t enough
7:26 Test with the worst model
8:02 Layer 1: the lock
10:22 Layer 2: links
11:27 Layer 3: who wrote the page?
12:46 Private numbers stay here
14:54 Instructions aren’t a secret
15:25 Attacks as tests
16:40 The whole path
17:34 Mistakes, interview questions, challenge
19:03 Recap and next: sign-in

#PromptInjection #AISecurity #OWASP #Angular #AIEngineering

## Pinned comment
🔐 Which text from strangers does your AI feature read? Emails, tickets, web pages?
Please test attacks only against your own systems.
Next: Lesson 29, who is really asking? Sign-in and tenants. 🔔

## Community post (AI Learning Stack only)
🔐 Your assistant reads messages from strangers. What protects you best?

🔹 A better prompt
🔹 A word filter
🔹 Fewer permissions
🔹 A bigger model

Lesson 28 of Angular AI Engineer is live: six attacks, and what really stopped them.
