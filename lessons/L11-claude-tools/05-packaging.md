# Packaging — Lesson 11: Claude tool use and provider-specific behavior

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE11-Claude-Tool-Use.mp4` ({{RUNTIME}})
**Thumbnail:** `lessons/L11-claude-tools/thumbnail/AAE11_thumb.png` (1280×720, from `t_l11.html`)
**Thumbnail text:** "SAME TOOLS NEW TRAPS" (the same tools with a second provider)

## Title
Angular AI Engineer: Claude Tool Use in TypeScript. One Tool Loop for OpenAI & Claude | Lesson 11

## Tags
claude tool use, anthropic tool use, claude api typescript, tool_result, stop_reason tool_use, claude vs openai api, openai function calling, llm provider abstraction, multi provider llm, claude thinking blocks, strict tool use, json schema minimum maximum, parallel tool use, zod schema, node ai backend, angular ai, angular ai engineer, full stack ai engineer, ai engineering course, llm interview questions, ai learning stack

## Description
Our tool loop works with OpenAI. How much of it do we have to write again for Claude? In our project: one method and one optional field. But inside that method, there are traps. Some give you an error. Others only give you worse answers.

Lesson 11 of Angular AI Engineer connects the same tools to a second provider.

What you'll see, from runs on 24 December 2026:
• The messages that our Claude adapter sends, block by block
• The same call with six stop reasons: only one of them runs the tool
• minimum and maximum in a strict schema: OpenAI accepts them (live), Claude's documentation says status 400
• Five typical mistakes: three loud ones and two quiet ones
• A round from Claude sent to OpenAI: status 400 (live)
• 103 of 103 server tests pass, with the real SDKs and a fake network

🧱 In this lesson
• tool_use and tool_result blocks
• Why the model's message goes back unchanged, thinking included
• Stop reasons, and why an unknown one is never "finished"
• Errors, parallel calls and tool_choice
• One table with all the differences

⚠️ Honest note: I have no Claude key for this course yet, so every Claude answer here is simulated: real Anthropic SDK, fake network, rules from the official documentation. The OpenAI calls marked as live are real.

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint 3ce6d8f). Start with: npm run l11 -- mistakes

⏱️ Chapters
{{CHAPTERS}}

#Claude #OpenAI #TypeScript #Angular #AIEngineering

## Pinned comment
🔁 Do you have an Anthropic key? Run npm run l11 -- live and write here what you got. I haven't run it, and I'd really like to know.
Your challenge: add a number with a minimum and a maximum to your own tool, and make the request valid for both providers.
Next: Lesson 12, tools that change something, and what happens if they run twice. 🔔

## Community post (AI Learning Stack only)
🔁 Your tool schema says: maximum 10. The model asks for 500. Who stops it?

🔹 The model provider, always
🔹 The model itself
🔹 Your own server
🔹 Nobody

Lesson 11 of Angular AI Engineer is live: the same tools with OpenAI and Claude, and the traps in between.
