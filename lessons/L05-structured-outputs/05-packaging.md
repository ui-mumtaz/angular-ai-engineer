# Packaging — Lesson 5: Structured outputs, JSON Schema and runtime validation

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE05-Structured-Outputs.mp4` (18:16)
**Thumbnail:** `lessons/L05-structured-outputs/thumbnail/AAE5_thumb.png` (1280×720, from `t_l05.html`)
**Thumbnail text:** "VALID JSON. ALL WRONG" (real run: 10 of 10 answers passed the schema, all 10 had wrong values)

## Title
Angular AI Engineer: Valid JSON, Wrong Data. Structured Outputs, JSON Schema & Zod | Lesson 5

## Tags
structured outputs, openai structured outputs, json schema, zod, zodtextformat, claude structured outputs, llm json output, runtime validation typescript, json mode vs structured outputs, llm data extraction, ticket triage ai, zod nullable, openai responses api, anthropic output_config, typescript type assertion, llm validation, angular ai, angular ai engineer, full stack ai engineer, ai engineering course, gpt-6-luna, llm interview questions, ai learning stack

## Description
Ten answers. All ten passed a strict schema. All ten were wrong: category "billing", an empty order number, and an amount of $0, for a question about sponsoring a football club.

Lesson 5 of Angular AI Engineer shows how to get data from a model that your code can really use: one Zod schema, one function that checks every answer, and business rules the model can't change.

Real gpt-6-luna runs from 23 December 2026:
• "Reply in JSON": 30 of 30 answers were valid JSON, 1 of 30 had values the app accepts
• A careful prompt with every rule: 30 of 30
• A schema sent to the API: 30 of 30, at almost the same cost
• Missing data with every field required: 10 of 10 wrong. With null and "other" allowed: 10 of 10 honest
• 48 of 48 tests pass with the real SDKs and a fake network

🧱 In this lesson
• JSON Schema and Zod: the type, the request format and the runtime check from one definition
• Strict mode rules: everything required, nullable instead of optional
• What OpenAI and Claude receive for the same schema, and why the length limit isn't equal
• Finished → JSON → schema: one place that reads every answer
• Cut-off answers, refusals and log lines without customer data
• Rules in code: the model may add an approval, never remove one

⚠️ Honest note: this is a small test, six tickets on one model. The live Claude API was not called; its adapter is tested with Anthropic's real SDK and a fake network. Refusals are handled in code but were not seen live.

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint ee9ccb4). Start with: npm run l05 -- schema

⏱️ Chapters
0:00 10 valid answers, all of them wrong
0:32 Lesson 5: structured outputs
1:04 Why text isn't enough
1:42 “Reply in JSON”: 1 usable answer in 30
2:37 Careful prompt or schema?
3:39 JSON Schema and Zod: one definition, three uses
5:04 Strict mode: required, nullable, sending it
6:02 What the schema costs
6:24 Same schema, two different guarantees
7:06 One function that checks every answer
7:51 Cut-off answers, refusals and safe logs
9:09 Why the model wrote $0
10:40 Business rules belong in code
12:38 The full request, end to end
13:30 When the check fails
14:10 The Angular side, tests and limits
15:21 JSON mode, when not to use it, mistakes
16:17 Interview questions and your challenge
17:32 Recap and next: one interface, two providers

#StructuredOutputs #TypeScript #OpenAI #Angular #AIEngineering

## Pinned comment
🧾 Look at one schema in your project: what should the model write when the answer isn't there? Tell me which field has no way out.
Your challenge: add productArea, explain it in ticket-triage@2, and prove "angry is never low priority" with a test.
Next: Lesson 6, one interface and two providers. 🔔

## Community post (AI Learning Stack only)
🧾 I sent a model a support ticket with no order number and no amount, plus a strict schema where every field was required.

What did it write for the amount?
🔹 It made one up
🔹 null
🔹 0
🔹 It returned an error

It did the same thing ten times out of ten. Lesson 5 of Angular AI Engineer is live: structured outputs, and why valid JSON isn't valid data.
