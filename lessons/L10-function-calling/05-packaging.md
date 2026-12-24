# Packaging — Lesson 10: OpenAI function calling and tool contracts

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE10-Function-Calling.mp4` (18:02)
**Thumbnail:** `lessons/L10-function-calling/thumbnail/AAE10_thumb.png` (1280×720, from `t_l10.html`)
**Thumbnail text:** "AI CAN'T RUN YOUR CODE" (the model only writes a request; our server runs the function)

## Title
Angular AI Engineer: OpenAI Function Calling in TypeScript. Safe Tools & Agent Loop | Lesson 10

## Tags
openai function calling, function calling typescript, openai responses api, llm tools, tool calling, tool use llm, ai agent loop, zod schema openai, strict mode json schema, call_id, function_call_output, parallel tool calls, tool_choice, llm security, node ai backend, angular ai, angular ai engineer, full stack ai engineer, ai engineering course, gpt-6-luna, llm interview questions, ai learning stack

## Description
A customer asks: where is my order? The model answers: I can't look that up right now, please try again later. Later won't help, because nobody connected it to our orders.

Lesson 10 of Angular AI Engineer connects the model to our own data with function calling, and keeps our server in charge of every call.

What you'll see, from runs on 24 December 2026:
• The same question without tools and with tools
• The function call that the model really sent
• Clear tool descriptions: right tool 72 of 72 times. Vague ones: 65 of 72
• Status 400 when a call has no result
• Input tokens with no tools, 2 tools and 20 tools: 15, 177 and 1,671
• A model that never stops asking, and the limit that ends it
• 93 of 93 server tests pass, with the real SDK and a fake network

🧱 In this lesson
• The five steps of a function call
• A tool contract: name, description, input, run
• Strict mode, and why we still check
• Errors as results, without internal details
• Who's asking: from the server, never from the model
• A loop with limits for calls and time

⚠️ Honest note: the description test is small (one model, two tools), the orders are demo data, and the model that never stops was a fake one. The Angular chat gets its tools after the login in lesson 12.

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint 0cf9f99). Start with: npm run l10 -- runaway

⏱️ Chapters
0:00 "Please try again later"
0:38 Lesson 10: function calling
1:10 The model never runs your function
2:01 What the model really sends
2:31 The tool contract
2:58 Strict mode, and its limits
3:32 Descriptions: 72 of 72 against 65
5:58 Running a call safely
6:58 Every call needs a result
7:31 What goes back to the model
8:18 The loop
9:39 A model that never stops
11:20 Who's asking? Never ask the model
12:56 What tools cost
14:19 When you don't need a tool
14:52 Tests and honest limits
15:58 Mistakes, interview questions, challenge
17:21 Recap and next: Claude tool use

#OpenAI #FunctionCalling #TypeScript #Angular #AIEngineering

## Pinned comment
🔧 Read the description of one of your own tools or functions. Does it say when NOT to use it? That sentence made the difference in my test.
Your challenge: add a read-only tool get_invoice, write the description first, and test it with 6 questions.
Next: Lesson 11, the same tools with Claude. 🔔

## Community post (AI Learning Stack only)
🔧 An AI model "calls" your function. Who really runs it?

🔹 The model
🔹 OpenAI's servers
🔹 Your own backend
🔹 The browser

Lesson 10 of Angular AI Engineer is live: function calling, safe tools and a loop that always ends.
