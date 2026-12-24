# Lesson 14 — Chunks, metadata and embeddings: search by meaning

| | |
|---|---|
| Module | M5 · RAG and semantic search |
| Prerequisites | Lesson 13; your own OpenAI key for everything except `chunks` |
| Verified on | 2026-12-24 (text-embedding-3-small; `ask` also uses gpt-6-luna) |
| Checkpoint | `a6194be` |

## Objectives
1. Explain what an embedding is, without math. 2. Build a search with it. 3. Cut a long document without breaking it. 4. Measure both.

## Acceptance criteria
- [x] The new index has the same `search` method; prompt, checks and outcomes didn't change.
- [x] Chunks end at headings or between sentences, and carry their path and metadata.
- [x] The same text is never paid for twice with the same model.
- [x] Vectors of different lengths throw an error.
- [x] Server tests 139/139 (10 new), types clean.

## Architecture
`document → metadata → headings → sentences → chunk + path → embedding (cached) → index` · `question → embedding → 3 closest → model → check quotes`

## Decisions
| Question | Choice | Why |
|---|---|---|
| Where to cut | headings, then sentences, 600 characters | same result as big pieces with less than half of the text |
| Overlap | the last sentence | "this" keeps its meaning |
| Text for the map | headings and text | kept apart from the text we show and quote |
| Low scores | the model says no | one simple limit throws away good results |
| Cache key | model name and text | every model has its own map |

## Files (commit `a6194be`)
`src/rag/chunk.ts` · `embed.ts` · `vector-index.ts` · `lab/knowledge-long/security-handbook.md` · `scripts/l14-meaning.ts` · `l14-questions.ts`

## Commands
```bash
cd lab/server
npm run l14 -- chunks     # no key
npm run l14 -- pairs      # your OpenAI key; also: numbers, recall, weather, cut, cache, ask
npm test
```

## Verified output (`lab/runs/l14-*`)
| Run | Result |
|---|---|
| `pairs` | colleague join 0.88 · invite 0.59 · the opposite 0.68 · receipt 0.12 |
| `recall`, real people | words 3/12, meaning 11/12 (first place 1 and 8) |
| `cut` | every 200 characters 10/12; every 1,000 12/12 with 2,849 characters sent; ours 12/12 with 1,060 |
| `cache` | 827 tokens, then 0, then 30 for one changed sentence |
| `weather` | nonsense 0.18, a correct one 0.26, an unanswerable one 0.44 |

**Limits:** one document and 12 questions for each test, so test with your own. Headings in the embedded text didn't help here (8 instead of 9 in first place). Tables aren't handled. The index is in memory (lesson 15).

## Common errors
| Mistake | Instead |
|---|---|
| Cut after a fixed number of characters | Headings, then sentences |
| Chunks without path and date | Save both from the first day |
| Two models in one index | One model, and save its name |
| One magic limit for the score | Let the model say no |
| A chunk size from an article | A test with your own documents |

## Interview Q&A
1. **What is an embedding?** A list of numbers for a text. Texts with a similar meaning get similar numbers. But an opposite can be very close.
2. **How do you cut documents?** At the headings, then between sentences, with a small overlap, path and metadata.
3. **How do you choose the size?** With a list of questions and the proof for each answer.

## Challenge
Five questions with their proofs for a long document of your own, and three sizes in the cut test. **Done when** you can say which size you'd choose, and show the numbers.

**Next, Lesson 15:** PostgreSQL and pgvector.
