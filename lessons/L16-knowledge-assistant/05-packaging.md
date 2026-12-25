# Packaging — Lesson 16: A knowledge assistant: upload, ask, and open every source

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE16-Knowledge-Assistant.mp4` (18:59)
**Thumbnail:** `lessons/L16-knowledge-assistant/thumbnail/AAE16_thumb.png` (1280×720, from `t_l16.html`)
**Thumbnail text:** "REAL SOURCE, WRONG ANSWER" (real browser run: `lab/runs/l16-browser.txt`)

## Title
Angular AI Engineer: Chat With Your PDFs. Real Source, Wrong Answer? | Lesson 16

## Tags
chat with pdf, rag angular, pdf parser node, pdfjs node, mammoth docx, file upload security, zip bomb, worker threads node, express file upload, angular resource api, angular signals, knowledge base ai, rag citations, document qa, rag typescript, openai embeddings, pgvector, angular ai, angular ai engineer, full stack ai engineer, ai engineering course, llm interview questions, ai learning stack

## Description
I uploaded a contract and asked a question about it. The answer had a source, the quote was real, and it was still the wrong answer.

Lesson 16 of Angular AI Engineer builds a knowledge assistant with a real screen: upload a document, ask a question, and open the exact place it came from.

What you'll see, from runs on 25 December 2026:
• Seven bad files, seven clear messages, and nothing in the database
• A PDF where the heading of section 8 is glued to the page header
• The same PDF as 10 clean passages, with section and page
• A table that nobody could find: 0.39, and 0.50 after one small change
• An upload that tries to replace our own refund page

🧱 In this lesson
• Upload without trusting the name, the type or the content
• Reading PDF and Word files in a separate thread, with limits
• Headers, footers, headings and tables
• An Angular page with router, signals and resource
• Sources that open, with the quote marked

⚠️ Honest note: I tested one PDF with one column on a busy laptop. Two columns, tables inside a PDF and scans are not covered here. There's no sign-in yet, so keep this page on your own computer until lesson 18.

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint c3ab67f). Start without a key: npm run l16 -- parse

⏱️ Chapters
0:00 A real source, the wrong answer
0:34 Lesson 16: a knowledge assistant
1:03 The path of a file
1:37 Upload: body, name, log
2:41 Cheap checks first
4:01 Read strangers' files in a separate thread
5:07 ZIP bombs and seven bad files
6:13 A PDF is a drawing
8:49 Word files
9:21 Tables: could not find it
11:02 Somebody uploads refunds.md
12:09 The Angular page
13:27 Sources that you can open
15:15 Back to the wrong answer
16:04 Database down, time, tests
16:57 Mistakes, interview questions, challenge
18:18 Recap and next: hybrid search

#Angular #RAG #PDF #TypeScript #AIEngineering

## Pinned comment
📄 What's the worst PDF that you ever had to read with code? Tell me below.
Your challenge: a button that deletes a document, and an assistant that can't quote it any more.
Next: Lesson 17, words and meaning in one search. 🔔

## Community post (AI Learning Stack only)
📄 Your AI answers with a real quote from a real document. What does that prove?

🔹 The answer is right
🔹 The words are in the document
🔹 The document is up to date
🔹 The AI understood me

Lesson 16 of Angular AI Engineer is live: upload, ask, and open every source.
