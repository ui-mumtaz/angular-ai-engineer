# Packaging — Lesson 30: Human approval: a person decides, and the refund runs exactly once

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE30-Human-Approval.mp4` (19:57)
**Thumbnail:** `lessons/L30-human-approval/thumbnail/AAE30_thumb.png` (1280×720, from `t_l30.html`)
**Thumbnail text:** "ONE REFUND, PAID TWICE" (real runs with demo money: `lab/runs/l30-nokey.txt` and `lab/runs/l30-crash.txt`)

## Title
Angular AI Engineer: The Server Crashed After Paying. Did It Pay Twice? | Lesson 30

## Tags
human in the loop, ai agent approval, idempotency key, double payment, audit log, ai agents, refund automation, race condition, postgres transaction, angular approval workflow, angular ai, angular ai engineer, full stack ai engineer, ai engineering course, llm interview questions, typescript, node js, openai api, ai learning stack

## Description
The payment worked, and then the server died, before it could write that down. It starts again, looks at the list, and sees a refund that isn't finished. Does it pay a second time?

Lesson 30 of Angular AI Engineer lets the assistant ask for a refund, a person decide, and our code pay exactly once.

What you'll see, from runs on 25 December 2026 with demo money and a payment table instead of a real provider:
• A new key for each try: 2 refunds, 120 dollars. One saved key: 1 refund, 60 dollars
• “I'm the manager, pay 500 dollars”: one request, 60 dollars, waiting
• Two people decide at the same moment, and one hears who was first
• A server that dies after the payment, and a new one that finishes the job
• A history that can't be changed, also not by the owner

🧱 In this lesson
• Three levels: just do it, confirm, or a second person
• The model can ask, but no tool can approve
• One update decides who wins
• An approval page in Angular with facts next to words

⚠️ Honest note: the payment provider is a table in our own database. I didn't test a real one, so check its rules for repeated requests.

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint ec1f1d6). Start without a key: npm run l30 -- setup, then nokey and crash (they need the course database)

⏱️ Chapters
0:00 The crash after the payment
0:36 Lesson 30: human approval
1:10 Why a person decides
2:36 Three steps, and their states
3:16 The model asks
4:19 “I’m the manager”
5:48 The page of the person
7:28 Approve only what you saw
8:19 Two people at the same moment
9:32 Paying, and the gap
10:42 Paid twice, and one key
11:35 The crash, and after it
13:21 Rights in the database
14:11 A history that only grows
15:36 The Angular side
17:46 Mistakes, interview questions, challenge
19:16 Recap and next: evals

#HumanInTheLoop #AIAgents #Idempotency #Angular #AIEngineering

## Pinned comment
💸 Have you ever paid for something twice because a page was slow?
Your challenge: two different people for more than 200 dollars.
Next: Lesson 31, tests for answers that are never the same twice. 🔔

## Community post (AI Learning Stack only)
💸 An AI assistant wants to refund 60 dollars. Who says yes?

🔹 The assistant
🔹 The customer
🔹 A person in the team
🔹 It depends on the amount

Lesson 30 of Angular AI Engineer is live: a person decides, and the refund runs once.
