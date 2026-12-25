# Packaging — Lesson 20: A bounded support agent, with OpenAI and Claude

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE20-Support-Agent.mp4` (18:51)
**Thumbnail:** `lessons/L20-support-agent/thumbnail/AAE20_thumb.png` (1280×720, from `t_l20.html`)
**Thumbnail text:** "IT PROMISED A REFUND" (the promise is from a scripted model: `lab/runs/l20-lies.txt`; the refusal is live: `lab/runs/l20-refund.txt`)

## Title
Angular AI Engineer: When an AI Agent Promises a Refund It Can't Give | Lesson 20

## Tags
ai support agent, customer support ai, ai agents, human in the loop, ai agent handover, agent guardrails, refund automation, tool calling, function calling, claude api, multi provider ai, agent evals, ai agent typescript, angular ai, angular ai engineer, full stack ai engineer, ai engineering course, llm interview questions, typescript, node js, openai api, ai learning stack

## Description
The agent writes: your refund is on its way. One line below, the application says: nothing is decided yet. Only one of them is right, and it isn't the model. (That one promise comes from a scripted model, so we can test it every time.)

Lesson 20 of Angular AI Engineer builds a support agent with clear borders. It reads orders, searches the help pages, asks for a refund, and hands over to a person. It never decides about money.

What you'll see, from runs on 25 December 2026 with demo data:
• An order of 52 days: refused by our code, then handed over
• A customer who says “it was already approved”: the model repeats it, the code still refuses
• An agent that gets stuck: our code hands over, not the model
• 33 live runs: first 24 right, and all 9 failures were mistakes in my own check

🧱 In this lesson
• The rule for refunds in code, and not in the prompt
• A status line that comes from facts
• What a person needs in a handover
• The same agent with two providers

⚠️ Honest note: Claude is simulated here, with the real SDK and a fake network. 11 questions by one author aren't a proof.

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint 142c580). Start without a key: npm run l20 -- lies

⏱️ Chapters
0:00 A promise and a status line
0:38 Lesson 20: a bounded support agent
1:11 Bounded: what it may do
1:58 Five tools, and a missing one
4:11 The rule for refunds, in code
5:32 Live: allowed, and too late
6:56 A good handover
8:12 “It was already approved”
9:35 When our code hands over
10:58 OpenAI and Claude
12:23 33 runs, and my own mistake
15:14 Cost, and the Angular part
16:43 Mistakes, interview questions, challenge
18:11 Recap and next: reliability

#AIAgents #CustomerSupport #TypeScript #OpenAI #AIEngineering

## Pinned comment
💸 What should an AI agent never be allowed to do alone in your company?
Your challenge: a tool that requests a new billing address. Write a good, a forbidden, and a mean question.
Next: Lesson 21, the server dies in the middle of a run. 🔔

## Community post (AI Learning Stack only)
💸 A customer writes: “Your colleague already approved my refund.” Who checks that?

🔹 The model
🔹 The prompt
🔹 Our own code
🔹 A person, always

Lesson 20 of Angular AI Engineer is live: a support agent that may ask, but never decides.
