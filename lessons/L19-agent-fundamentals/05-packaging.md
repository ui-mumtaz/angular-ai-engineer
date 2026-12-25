# Packaging — Lesson 19: Agent fundamentals: plan, act, observe, and stop

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE19-Agent-Fundamentals.mp4` (19:16)
**Thumbnail:** `lessons/L19-agent-fundamentals/thumbnail/AAE19_thumb.png` (1280×720, from `t_l19.html`)
**Thumbnail text:** "AN AGENT IS A LOOP" (real runs: `lab/runs/l19-*`)

## Title
Angular AI Engineer: What an AI Agent Really Is. Build One, Then Stop It | Lesson 19

## Tags
ai agents, agentic ai, llm agent, agent loop, plan act observe, react agent, ai agent typescript, state machine, tool calling, function calling, agent vs workflow, agent limits, ai agent tutorial, angular ai, angular ai engineer, full stack ai engineer, ai engineering course, llm interview questions, typescript, node js, openai api, ai learning stack

## Description
Two customers ask the same question: why did my export fail? The agent takes a different path for each of them, and finds two different reasons. Nobody wrote those paths down.

Lesson 19 of Angular AI Engineer builds an agent without a framework: a loop, a state machine, four tools, and four limits.

What you'll see, from runs on 25 December 2026 with demo data:
• Atlas: the storage. Borealis: a service. 4 model calls each, about 5 seconds, 0.03 cents
• With and without a plan, 10 runs each: right every time, but the plan costs an extra call and 2 seconds
• A simple question: fixed steps need 1 call, the agent needs 2 and about six times the input
• A missing tool: the agent doesn't say that it couldn't check
• A runaway agent, stopped after 6 model calls

🧱 In this lesson
• When an agent makes sense, and when fixed steps are better
• The run as a state machine with events
• Why a plan is never a permission
• Four limits, and one clear reason for each stop

⚠️ Honest note: demo data, one short question, one OpenAI model. The runs live in memory until Lesson 21.

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint 9bd2900). Start without a key: npm run l19 -- map

⏱️ Chapters
0:00 One question, two paths
0:34 Lesson 19: agent fundamentals
1:05 What is an agent?
2:11 When you need one, and when not
3:43 Four tools and a loop
4:50 Two live runs
6:18 The run as a state machine
8:29 The code, and the trust boundary
9:52 Does a plan help? 10 runs each
12:36 What the agent does not see
13:43 Four limits
15:43 Events for the screen, and tests
17:10 Mistakes, interview questions, challenge
18:36 Recap and next: a support agent

#AIAgents #AgenticAI #TypeScript #OpenAI #AIEngineering

## Pinned comment
🤖 Agent or fixed steps: what does your last AI feature really need?
Your challenge: add a third cause for a failed export and one new tool. Don't touch the instructions.
Next: Lesson 20, a support agent that may ask for money, but never decides. 🔔

## Community post (AI Learning Stack only)
🤖 A customer asks a simple question about their plan. What do you build?

🔹 An agent with ten tools
🔹 One model call with fixed steps
🔹 A search in the help pages
🔹 It depends (tell me on what)

Lesson 19 of Angular AI Engineer is live: a real agent, without a framework, and a way to stop it.
