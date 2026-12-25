# Packaging — Lesson 15: PostgreSQL and pgvector: a real home for the search

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE15-PostgreSQL-pgvector.mp4` (19:26)
**Thumbnail:** `lessons/L15-pgvector/thumbnail/AAE15_thumb.png` (1280×720, from `t_l15.html`)
**Thumbnail text:** "YOUR INDEX IS IGNORED" (real run: `explain` shows a Seq Scan with 36 rows)

## Title
Angular AI Engineer: PostgreSQL + pgvector for RAG. Do You Really Need a Vector Database? | Lesson 15

## Tags
pgvector, postgresql vector search, pgvector tutorial, vector database, hnsw index, rag database, semantic search postgres, docker postgres, node postgres typescript, database migrations, postgres transaction, explain analyze, embeddings database, rag typescript, openai embeddings, angular ai, angular ai engineer, full stack ai engineer, ai engineering course, llm interview questions, ai learning stack

## Description
I created an index for my vector search. Then I asked PostgreSQL how it runs the query, and it ignored the index completely. It was right.

Lesson 15 of Angular AI Engineer moves the search out of the server's memory and into a normal database that can also search by meaning.

What you'll see, from runs on 24 December 2026:
• A new container, the same data: 11 documents, 0 changed, 0 tokens paid
• One changed sentence: 138 tokens, and never half a page
• 20,000 vectors: 32 ms without an index, 5 ms with HNSW, 200 of 200 true neighbors
• The same index with a faster setting: only 180 of 200
• More documents, and the search got worse: 11 of 12 became 10

🧱 In this lesson
• PostgreSQL 18 and pgvector with one Docker command
• Tables for documents, passages and vectors, with migrations
• Replacing a document in one transaction
• Deleting what's gone
• When you need an index, and how to check it

⚠️ Honest note: the speed test ran on a busy laptop with made-up, shorter vectors. Copy the method, not the numbers. There's no login yet, so don't put private documents in there before lesson 18.

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint 3e5ab02). Start with: docker compose up -d --wait

⏱️ Chapters
0:00 Restart the server, lose everything
0:32 Lesson 15: PostgreSQL and pgvector
1:02 Why PostgreSQL?
1:39 Docker in one minute
3:18 The tables
5:25 Migrations
6:27 Saving without holes
7:27 Embeddings first, then the transaction
8:38 Pages that disappear
9:40 The search query
10:48 Did the database make it worse?
11:38 The HNSW index
12:31 Measured: 32 ms or 5 ms
13:43 The index is ignored
15:07 Connections, rights, backups
16:24 The whole picture
17:21 Mistakes, interview questions, challenge
18:47 Recap and next: the knowledge assistant

#PostgreSQL #pgvector #RAG #TypeScript #AIEngineering

## Pinned comment
🐘 Did you ever check with EXPLAIN if your index is really used? Tell me what you found.
Your challenge: a new column, a new migration, and not one lost passage.
Next: Lesson 16, a knowledge assistant in Angular. 🔔

## Community post (AI Learning Stack only)
🐘 Your table has 36 rows and a perfect index. What does PostgreSQL do?

🔹 It uses the index, of course
🔹 It reads the whole table
🔹 It asks the AI
🔹 It depends on the weather

Lesson 15 of Angular AI Engineer is live: pgvector, transactions, and an index that was ignored for a good reason.
