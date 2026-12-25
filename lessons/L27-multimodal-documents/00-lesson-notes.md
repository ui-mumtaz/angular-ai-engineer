# Lesson 27 — Multimodal documents: talk with a scanned contract

| | |
|---|---|
| Module | M9 · Multimodal |
| Prerequisites | Lessons 14 and 25; your own OpenAI key for the live runs |
| Verified on | 2026-12-25 (gpt-6-luna, text-embedding-3-small, pdfjs-dist 6.5, @napi-rs/canvas 1.2) |
| Checkpoint | `7c416a9` |

## Objectives
1. Find the pages that really need a model. 2. Turn a scan into text and mark every hole. 3. Have a conversation where "it" is understood. 4. Show a source that a person can compare.

## Acceptance criteria
- [x] Real text is used directly; only scans and pages with a large picture go to a model.
- [x] An unreadable place stays a hole, is counted by our code, and is shown to the customer.
- [x] Every passage and every quote belongs to exactly one page.
- [x] A follow-up question is completed before the search, and a new topic stays a new topic.
- [x] A document, its pages and its conversation belong to one customer; for others it's a 404.
- [x] 13 new server tests (10 for documents, 3 saved prompts), types clean.

## Architecture
`PDF → check → plan per page → text | draw + read twice → doubts → passages per page → vectors in memory`
`question → complete it → search → answer with checked quote → page, who read it, doubts → original page as a picture`

## Decisions
| Question | Choice | Why |
|---|---|---|
| Whole file or single pages | one page per call | our code knows the page number |
| Copy or summary | copy | a summary decides too early what matters |
| Trust in a reading | read twice, compare the numbers | cheap; finds some mistakes, not all |
| Follow-up questions | a small call before the search | "And when is it?" can't be searched |
| Where the conversation lives | on the server | the browser can't invent older turns |

## Files (commit `7c416a9`)
`src/vision/document-pages.ts` (open, plan, draw) · `document.ts` (read, compare, passages) · `document-chat.ts` · `document.router.ts` (`/api/scans`) · `src/prompts/page-reading.ts` · `follow-up.ts` · `scripts/l27-scans.ts` · `scripts/l27-documents.ts` (makes the demo agreement) · `lab/media/l27/`

New packages: `pdfjs-dist` (opens the PDF) and `@napi-rs/canvas` (draws a page without a browser).

## Commands
```bash
cd lab/server
npm run l27 -- plan       # no key; also: hole, claude (simulated)
npm run l27 -- chat       # your OpenAI key; also: read, small, versions, alone, whole
```

## Verified output (`lab/runs/l27-*`)
| Run | Result |
|---|---|
| `plan` | page 1 free; pages 2, 3 and 4 need a model |
| `read` | table, sum, "handwriting" and all six chart values right; the stain became `[unreadable]`; 14,490 tokens in, 0.00255 USD |
| `read-first` | our own words "Page 3 of 4" were copied into the page |
| `small` | 1,600 to 700 dots: all numbers right; 500: "19" read as "14" twice, no warning; 400: many mistakes, warning |
| `chat-first` | "before the end" became "before the training ends", so nothing was found |
| `versions` | version 1 changed the topic 3 of 3 times, version 2 0 of 3 times |
| `chat` | 4 of 6 answered with a source; the stained number: not found, plus a hint to page 4; credit card: not found |
| `whole` | the complete PDF: about 7,080 tokens per question, and "30 days" 4 of 4 times (with `whole-first`); the paper says 45, under the stain |
| `http` | upload 14.5 s, questions 2.0 to 2.7 s |

**Limits:** one invented document with four pages; the handwriting is a font; no real scanner. Claude was only simulated. Two equal readings are no proof. The comparison `whole` used a very short instruction. No Angular screen. Rooms live in memory for 30 minutes. Tables over two pages aren't connected.

## Common errors
| Mistake | Instead |
|---|---|
| Taking the text of a page and missing its chart | Look for large pictures, too |
| A quote check as proof for a scan | It only proves that the quote is in our copy; show the original page |
| Searching with "And when is it?" | Complete the question first |
| "Not found" for a number under a stain | Say that the page is hard to read |
| Extra facts in the prompt | They can end up in the text |

## Interview Q&A
1. **How do you handle a PDF with scanned pages?** Plan per page, use real text directly, let a model copy the rest with holes marked, and keep page and origin with each passage.
2. **Two readings agree. Is it right?** No. Both can make the same mistake; ours did.
3. **How does a search understand a follow-up question?** A small call completes it first, without changing the topic, and with the original question as a second try.

## Challenge
Check the table with math: quantity × price = total, and all totals = sum. **Done when** a wrong 330 is found even if both readings say it.

**Next, Lesson 28:** prompt injection.

## Sources (read 2026-12-25)
OpenAI: file inputs guide, images and vision guide, pricing. Anthropic: PDF support.
