# Packaging — Lesson 4: Prompts and Context Engineering

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE04-Prompts-and-Context.mp4` ({{RUNTIME}})
**Thumbnail:** `lessons/L04-prompts-and-context/thumbnail/AAE4_thumb.png` (1280×720, from `t_l04.html`)
**Thumbnail text:** "SAME MODEL 0 → 29 / 30" (real runs: version 1 against version 3, 30 calls each)

## Title
Angular AI Engineer: Prompts as Code, Context Engineering, Versions & Tests (0 to 29/30) | Lesson 4

## Tags
context engineering, prompt engineering, prompt versioning, system prompt vs user prompt, prompt registry, prompt testing, prompt snapshot tests, prompt rollback, few shot prompting, prompt injection, openai responses api instructions, claude system prompt, llm context, typescript prompts, prompt management, angular ai, angular ai engineer, full stack ai engineer, ai engineering course, gpt-6-luna, llm interview questions, ai learning stack

## Description
My support assistant answered politely, clearly, and wrongly: it invented a Billing page that doesn't exist. I didn't change the model. I changed what the model could see, and the score went from 0 to 28 out of 30.

Lesson 4 of Angular AI Engineer treats prompts like code: a version, a test, a comparison and a rollback.

What you'll see, from real gpt-6-luna runs on 22 December 2026:
• The same question before and after adding context
• Three prompt versions, 30 calls each: 0/30, 28/30 and 29/30
• A prompt injection that still works 1 time in 5 on version 2
• The one answer the strict version got wrong, and the checks that I got wrong
• 7 times more input for about 11% more cost

🧱 In this lesson
• System prompt, user prompt, and what goes where
• Building context on the backend, in a cache-friendly order
• Escaping customer text, and what that does not protect
• A typed prompt registry in one TypeScript file
• Snapshot tests that refuse to change a published prompt
• Release and rollback with one environment variable

⚠️ Honest note: the help articles are invented demo content. Six questions and five runs show big differences, not small ones, and passing one injection attempt is not proof of security. The live Claude API was not called in this lesson.

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint 0435050)

⏱️ Chapters
{{CHAPTERS}}

#PromptEngineering #ContextEngineering #TypeScript #Angular #AIEngineering

## Pinned comment
🧪 Where does your prompt live right now: in a function, a file, or a database? And could you roll it back tonight?
Your challenge: write support-answer@4, keep the strict rule, and get all 30 to pass without making another case worse.
Next: Lesson 5, structured outputs with runtime validation. 🔔

## Community post (AI Learning Stack only)
🧪 Same model, same questions. Version 1 of my prompt scored 0 out of 30. What fixed most of it?

🔹 Better wording
🔹 A bigger model
🔹 Showing it the right information
🔹 More reasoning effort

I ran 90 real calls to find out. Lesson 4 of Angular AI Engineer is live.
