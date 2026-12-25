# Packaging — Lesson 14: Chunks, metadata and embeddings: search by meaning

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE14-Chunks-Embeddings.mp4` (19:13)
**Thumbnail:** `lessons/L14-chunks-embeddings/thumbnail/AAE14_thumb.png` (1280×720, from `t_l14.html`)
**Thumbnail text:** "SEARCH BY MEANING"

## Title
Angular AI Engineer: Embeddings & Chunking Explained. Search by Meaning | Lesson 14

## Tags
embeddings explained, text embeddings, chunking strategies, rag chunking, semantic search, vector search, cosine similarity, text-embedding-3-small, openai embeddings, rag tutorial, rag typescript, chunk overlap, embedding cache, metadata rag, node ai backend, angular ai, angular ai engineer, full stack ai engineer, ai engineering course, llm interview questions, ai learning stack

## Description
"How can my coworker join us?" Our help page says: invite a colleague. So the word search found nothing. Today we change one class, and the same 12 questions from real people go from 3 found to 11.

Lesson 14 of Angular AI Engineer teaches the search to compare the meaning, and cuts long documents without breaking them.

What you'll see, from live runs on 24 December 2026:
• "coworker" and "colleague": 0.88. The opposite sentence: 0.68, closer than the right answer
• Real questions found: 3 of 12 with words, 11 of 12 with meaning
• Four ways to cut a document: ours finds 12 of 12 with less than half of the text
• The cache: 827 tokens, then 0, then 30 for one changed sentence
• An idea that I expected to work, and it didn't

🧱 In this lesson
• Embeddings, without any math
• A vector search in memory
• Chunks: headings first, then sentences
• Metadata, and why you save it on the first day
• Why one simple score limit doesn't work

⚠️ Honest note: this is one handbook and 12 questions for each test, and the documents are invented. Take the test with you, not the number 600.

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint a6194be). Start with: npm run l14 -- chunks

⏱️ Chapters
0:00 The page was there, the search missed it
0:31 Lesson 14: chunks and embeddings
0:59 A map of meaning
2:01 Comparing sentences
2:36 The opposite is close, too
3:29 The code
4:51 From 3 to 11 out of 12
6:42 It always finds something
7:43 Cutting long documents
8:42 Headings, then sentences
10:00 Metadata
11:07 Four ways to cut, measured
12:45 What did not help
13:16 Cost and cache
14:39 One model, one map
15:46 What the word search still does
16:39 The whole path
17:15 Mistakes, interview questions, challenge
18:32 Recap and next: PostgreSQL

#Embeddings #RAG #TypeScript #Angular #AIEngineering

## Pinned comment
🗺️ Which two sentences surprised you most when you compared them? Post your pair and the score.
Your challenge: five questions, one long document, three chunk sizes. Which size wins?
Next: Lesson 15, PostgreSQL and pgvector. 🔔

## Community post (AI Learning Stack only)
🗺️ "How can my coworker join us?" Which sentence is closest for an embedding model?

🔹 Invite a colleague
🔹 How can my coworker leave us?
🔹 Download a receipt
🔹 The weather is nice today

Lesson 14 of Angular AI Engineer is live: search by meaning, and where it goes wrong.
