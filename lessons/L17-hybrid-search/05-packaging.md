# Packaging — Lesson 17: Hybrid search: words, meaning, both, and a second look

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE17-Hybrid-Search.mp4` (20:04)
**Thumbnail:** `lessons/L17-hybrid-search/thumbnail/AAE17_thumb.png` (1280×720, from `t_l17.html`)
**Thumbnail text:** "HYBRID SEARCH GOT WORSE" (real run: `lab/runs/l17-measure.txt`, 33 → 30 → 37 of 38)

## Title
Angular AI Engineer: Hybrid Search Made My RAG Worse. Then Reranking Fixed It | Lesson 17

## Tags
hybrid search, rag reranking, reciprocal rank fusion, postgresql full text search, tsvector, pgvector hybrid search, reranker llm, rag evaluation, metadata filtering, semantic search vs keyword search, gin index, rag typescript, rag tutorial, vector search, openai embeddings, node postgres, angular ai, angular ai engineer, full stack ai engineer, ai engineering course, llm interview questions, ai learning stack

## Description
A customer types an error code, our help page has exactly this code, and the search finds three other ones. So I added a word search, like every article says. The code was found, and the total result got worse.

Lesson 17 of Angular AI Engineer builds a hybrid search step by step, and measures every step with the same 38 questions.

What you'll see, from live runs on 25 December 2026 (right passage in the first three):
• Only words: 19 of 38. Only meaning: 33 of 38
• Both together: 30 of 38. Yes, worse
• With reranking: 37 of 38, for about one second more per question
• 400 more error codes: the word search still finds the right one, and 387 others are closer by meaning
• A filter that hid all pages about refunds, without any error

🧱 In this lesson
• The word search that's already inside of PostgreSQL
• Reciprocal rank fusion in about ten lines
• Reranking with a normal small model that may only return numbers
• Filters inside of the query
• What still works when the provider is down

⚠️ Honest note: this is one small collection with 38 questions, and the 400 extra codes are made up. One question is almost 3 percent. Take the method, and measure with your own list.

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint ff0480b). Start with: npm run l17 -- measure

⏱️ Chapters
0:00 The code is there, the search misses it
0:34 Lesson 17: hybrid search
1:05 Why meaning fails with codes
1:42 The word search in PostgreSQL
3:19 A whole sentence finds nothing
5:00 Two lists, one result
7:03 38 questions, measured
8:10 Why both together were worse
9:01 400 more error codes
9:53 Reranking: a second look
12:11 What does it cost?
13:25 Filters, and rows without a value
15:10 The provider is down
16:00 Before and after
17:08 What I would do first
18:00 Mistakes, interview questions, challenge
19:22 Recap and next: permissions

#RAG #HybridSearch #PostgreSQL #TypeScript #AIEngineering

## Pinned comment
🔎 Did a "better" search ever make your results worse? Tell me what happened.
Your challenge: ten questions with codes, ten in everyday words, and every step of the table.
Next: Lesson 18, who may see which document. 🔔

## Community post (AI Learning Stack only)
🔎 My search by meaning finds 33 of 38 answers. I add a word search on top. What happens?

🔹 38 of 38
🔹 36 of 38
🔹 33 of 38
🔹 30 of 38

Lesson 17 of Angular AI Engineer is live: hybrid search, reranking, and a number that I didn't expect.
