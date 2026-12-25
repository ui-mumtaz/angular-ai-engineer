# Packaging — Lesson 13: RAG architecture: search first, then answer, then prove it

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE13-RAG-Architecture.mp4` (18:43)
**Thumbnail:** `lessons/L13-rag-architecture/thumbnail/AAE13_thumb.png` (1280×720, from `t_l13.html`)
**Thumbnail text:** "MAKE YOUR AI PROVE IT"

## Title
Angular AI Engineer: RAG from Zero. Search, Answer & Checked Sources | Lesson 13

## Tags
rag tutorial, retrieval augmented generation, rag architecture, rag from scratch, rag typescript, rag citations, llm hallucination, grounded answers, bm25 search, rag evaluation, openai structured outputs, ai with own documents, node ai backend, angular ai, angular ai engineer, full stack ai engineer, ai engineering course, llm interview questions, ai learning stack

## Description
I asked a model how long I can get a refund for a yearly plan. It couldn't know. Then our server searched our help pages first, and the same model answered: 30 days, with the exact sentence that proves it.

Lesson 13 of Angular AI Engineer builds a complete RAG system in memory, and checks every source that the model names.

What you'll see, from runs on 24 December 2026:
• All passages: 1,233 input tokens. The best three: 270
• The answer with an exact quote as its proof (live)
• A simulated model that lies: the invented quote is stopped, and one lie still gets through
• One sentence changes in a file, and the answer changes too (live)
• The search test: 12 of 12 with our words, 3 of 12 with the words of real people

🧱 In this lesson
• The two halves of RAG: prepare and answer
• Passages with stable IDs
• A word search in memory
• Answers as structured output, with exact quotes
• Four outcomes, and what each one tells you

⚠️ Honest note: the help pages are invented for this course. The check proves that a quote exists, not that the answer follows from it. We test that in lesson 18.

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint 966afbf). Start with: npm run l13 -- search

⏱️ Chapters
0:00 The model without our documents
0:32 Lesson 13: RAG architecture
1:04 An open book exam
2:08 Two halves: prepare and answer
3:14 Documents and passages
5:08 The word search
6:44 The prompt and the schema
8:35 Check the proof
9:35 A model that lies
10:26 Four outcomes
11:35 One sentence changes
12:36 Test the search on its own
13:17 Real people: 3 out of 12
14:33 When an answer is bad
15:22 RAG or a tool?
16:08 Tests and the whole path
16:42 Mistakes, interview questions, challenge
18:04 Recap and next: embeddings

#RAG #AIEngineering #TypeScript #Angular #LLM

## Pinned comment
📖 Ask a friend for three questions about a page they haven't read. How many does your search find? Tell us your number.
Your challenge: a new help page with three sections, and questions in somebody else's words.
Next: Lesson 14, search by meaning. 🔔

## Community post (AI Learning Stack only)
📖 Your RAG app gives a bad answer. Where do you look first?

🔹 The prompt
🔹 The model
🔹 The search
🔹 The documents

Lesson 13 of Angular AI Engineer is live: a RAG system that has to prove its answers.
