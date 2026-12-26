# Packaging — Lesson 21: Reliable agents: saved runs, crashes, budgets and memory

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE21-Reliable-Agents.mp4` (19:52)
**Thumbnail:** `lessons/L21-agent-reliability/thumbnail/AAE21_thumb.png` (1280×720, from `t_l21.html`)
**Thumbnail text:** "I KILLED THE SERVER" (real run: `lab/runs/l21-crash.txt`)

## Title
Angular AI Engineer: I Killed the Server Mid-Run. The AI Agent Finished | Lesson 21

## Tags
reliable ai agents, durable execution, agent crash recovery, event sourcing, postgres, retries, exponential backoff, idempotency, ai agent memory, llm budget, token cost, agent state, ai agent typescript, angular ai, angular ai engineer, full stack ai engineer, ai engineering course, llm interview questions, typescript, node js, openai api, ai learning stack

## Description
I stopped the server in the middle of a run. A second server took over, and used what the first one had already paid for. And then a second crash showed a lie: the agent said that it had sent a refund request, and nobody had checked.

Lesson 21 of Angular AI Engineer makes our agent reliable: saved steps, a lease, careful retries, a budget, and a memory that belongs to one customer.

What you'll see, from runs on 25 December 2026:
• A crash after 2 rounds: 4 model calls altogether, none paid twice
• A crash in the middle of a refund: “unknown” is an honest state, and a person looks at it
• Two layers of retries: 9 requests and 5.3 seconds. One layer: 3 requests and 1.1 seconds
• A budget of 0.0022 dollars: it stops, and the last answer has a wrong number
• An agent in a circle: 50 calls allowed, stopped after 4

🧱 In this lesson
• Events in PostgreSQL, and how to replay them
• A lease, and what to do with a poison run
• What you may repeat, and what never
• Memory with an owner, and a way to forget

⚠️ Honest note: one laptop, no load test. A crash after the last step, before the handover is saved, can still lose that handover.

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint 92b2f4f). Start without a key: npm run l21 -- nested

⏱️ Chapters
0:00 The server dies
0:36 Lesson 21: reliable agents
1:09 Why agents need this
1:26 Save every step
3:32 A crash, and a second server
5:46 What may be repeated?
6:31 A crash in the middle of a refund
8:30 Retries, and two layers of them
10:28 A budget for one run
13:03 An agent in a circle
13:53 Memory, and who owns it
16:42 Every reason to stop, and tests
17:41 Mistakes, interview questions, challenge
19:09 Recap and next: MCP

#AIAgents #PostgreSQL #TypeScript #Reliability #AIEngineering

## Pinned comment
💥 What happens in your app if the server dies between “refund sent” and “saved”?
Your challenge: a circle check for two tools that alternate forever. Write the test first.
Next: Lesson 22, what really goes over the wire with MCP. 🔔

## Community post (AI Learning Stack only)
💥 The server dies right after “send refund request”. Was it sent? What does your agent do?

🔹 Send it again
🔹 Say “done”
🔹 Say “unknown”, and ask a person
🔹 Start from the beginning

Lesson 21 of Angular AI Engineer is live: crashes, retries, budgets and memory.
