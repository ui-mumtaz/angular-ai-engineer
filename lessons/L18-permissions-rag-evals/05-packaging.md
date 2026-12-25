# Packaging — Lesson 18: Who may see what, checked citations, and a RAG evaluation

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE18-Permissions-RAG-Evals.mp4` (19:21)
**Thumbnail:** `lessons/L18-permissions-rag-evals/thumbnail/AAE18_thumb.png` (1280×720, from `t_l18.html`)
**Thumbnail text:** "MY AI LEAKED A SECRET" (real run with the rule removed: `lab/runs/l18-eval-open-prompt1.txt`)

## Title
Angular AI Engineer: My RAG Leaked Another Customer's Data. Permissions + RAG Evals | Lesson 18

## Tags
rag security, rag permissions, multi tenant rag, rag evaluation, llm evals, data leakage llm, access control rag, pgvector security, row level security, tenant isolation, prompt injection, rag citations, rag testing, llm security, rag typescript, node postgres, angular ai, angular ai engineer, full stack ai engineer, ai engineering course, llm interview questions, ai learning stack

## Description
Which discount do we have? A harmless question. And the assistant told one customer the discount of another one, with perfect sources.

Lesson 18 of Angular AI Engineer gives every document an owner, puts the permissions into the database query, and builds a small evaluation that finds the hole if somebody opens it again.

What you'll see, from live runs on 25 December 2026, with two invented companies:
• Without the rule: 14 of 20 questions with a leak, even the one about the weather
• With the rule: 0 leaks, and 20 of 20 right after one repair
• The same question from four people: 15, 15 and 22 percent, and "I couldn't find that"
• Six mean questions against a prompt that should keep a secret
• One harmless change: a real quote, and the wrong price

🧱 In this lesson
• Owner and audience as real columns, and a safe default
• One rule in SQL, before the limit, for every door
• A check for the numbers in an answer
• An evaluation that says which part is broken

⚠️ Honest note: there's no real sign-in yet. A setting on the server says who is asking, and the login comes in lesson 29. 20 questions are a start, not a proof.

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint dec757c). Start without a key: npm run l18 -- doors

⏱️ Chapters
0:00 Another customer in the answer
0:38 Lesson 18: permissions and evaluation
1:08 Four people, four kinds of documents
1:43 Can a prompt keep a secret?
2:52 Every document gets an owner
4:20 One rule, in one place
4:53 After the search is too late
5:56 Who is asking?
7:24 The other doors
9:46 A real quote, a wrong number
11:10 20 questions for the complete path
13:08 19 of 20, and why
14:18 Without the rule: 14 leaks
15:31 Cost, size, a second lock
17:15 Mistakes, interview questions, challenge
18:39 Recap and next: agents

#RAG #AISecurity #PostgreSQL #TypeScript #AIEngineering

## Pinned comment
🔐 Would you trust a prompt to keep a secret? Tell me why, or why not.
Your challenge: a document only for owners. Anna may read it, Ben may not. Write the two test cases first.
Next: Lesson 19, what an agent really is. 🔔

## Community post (AI Learning Stack only)
🔐 How do you stop an AI assistant from telling customer A the prices of customer B?

🔹 "Never reveal it" in the prompt
🔹 Filter after the search
🔹 The rule inside of the database query
🔹 A bigger model

Lesson 18 of Angular AI Engineer is live: 14 leaks, one rule, and a test that finds them.
