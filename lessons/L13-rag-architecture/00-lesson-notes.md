# Lesson 13 — RAG architecture: search first, then answer, then prove it

| | |
|---|---|
| Module | M5 · RAG and semantic search |
| Prerequisites | Lessons 4 and 5; your own OpenAI key for `ask`, `without`, `outside`, `tokens`, `change` and `meaning` |
| Verified on | 2026-12-24 (gpt-6-luna for the live runs) |
| Checkpoint | `966afbf` |

## Objectives
1. Explain the parts of a RAG system. 2. Build a small one completely in memory. 3. Check every source that the model names. 4. Measure the search on its own, without a model.

## Acceptance criteria
- [x] Every passage has a stable, readable ID; two equal IDs stop the ingestion.
- [x] Nothing found means no model call.
- [x] An answer is shown only if the source was really sent and the quote is really in it.
- [x] Four separate outcomes: `answered`, `no_match`, `not_found`, `unproven`.
- [x] The search has its own test with 24 questions.
- [x] Server tests 129/129 (13 new), types clean.

## Architecture
`document changes → read → cut → index` · `question → search → 3 numbered passages → model → check quotes → answer or an honest "not found"`

## Decisions
| Question | Choice | Why |
|---|---|---|
| Search today | word search (BM25) in memory | free, repeatable, and its limits are easy to see |
| Interface | one method, `search` | lessons 14 and 15 replace what's behind it |
| Proof | number and exact quote | a number alone is easy to invent |
| Wrong proof | no answer at all | people trust an answer with a source more |
| IDs for the model | only 1, 2, 3 | our code translates them back |

## Files (commit `966afbf`)
`lab/knowledge/*.md` · `src/rag/ingest.ts` · `retriever.ts` · `ask.ts` · `src/prompts/knowledge-answer.ts` · `scripts/l13-rag.ts` · `l13-questions.ts`

## Commands
```bash
cd lab/server
npm run l13 -- search     # no key; also: passages, recall, fake
npm run l13 -- ask        # your OpenAI key; also: without, outside, tokens, change, meaning
npm test
```

## Verified output (`lab/runs/l13-*`)
| Run | Result |
|---|---|
| `tokens` (live) | all passages 1,233 input tokens; three passages 270 |
| `ask` (live) | "30 days", with the exact sentence; 329 in, 51 out |
| `change` (live) | one sentence changed: 45 days |
| `fake` (simulated) | invented quote: `unproven`; real quote with a wrong answer: `answered` |
| `recall` | our words 12/12; words of real people 3/12 |

**Limits:** the check proves that the sentence exists, not that the answer follows from it (lesson 18). The help pages are invented demo content. The word search doesn't know that "coworker" and "colleague" mean the same (lesson 14).

## Common errors
| Mistake | Instead |
|---|---|
| Passages without an origin | File, section and ID from the start |
| A model call with nothing found | Stop, and offer a person |
| Sources that nobody checks | Check number and quote |
| Test questions in the words of the page | Words of real people |
| A new prompt first | Test the search first |

## Interview Q&A
1. **What is RAG?** The application searches its own documents first and gives the best passages to the model with the question. The knowledge can change without changing the model.
2. **How do you stop invented sources?** Numbered passages; the model returns the number and an exact quote; the server checks both.
3. **The answers are bad. Where do you look first?** At the search, with a list of questions and without the model.

## Challenge
A new help page with three sections and three questions, in the words of somebody who hasn't read it. **Done when** you've run the search and counted how many it finds.

**Next, Lesson 14:** chunks, metadata and embeddings.
