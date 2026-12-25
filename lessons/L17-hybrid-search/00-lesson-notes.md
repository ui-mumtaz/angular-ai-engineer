# Lesson 17 — Hybrid search: words, meaning, both, and a second look

| | |
|---|---|
| Module | M6 · Advanced RAG |
| Prerequisites | Lessons 15 and 16 (`npm run l16 -- load` first); your own OpenAI key for everything except `sentence` and `down` |
| Verified on | 2026-12-25 (PostgreSQL 18.7, pgvector 1.0.0, text-embedding-3-small, gpt-6-luna) |
| Checkpoint | `e0f79fe` (branch `texts/m06`) |

## Objectives
1. Use the word search in PostgreSQL. 2. Put two result lists together in a fair way. 3. Filter by metadata inside of the query. 4. Add a reranker, and know what it costs.

## Acceptance criteria
- [x] `E4017` is in first place, also between 400 other codes.
- [x] Every step is measured with the same 38 questions, written before the first run.
- [x] The filter works in both searches, before the limit.
- [x] Without embeddings or without the reranker, there is still a result, and a line in the log.
- [x] 10 new tests: 5 without a database (one of them checks the prompt snapshot), 5 with it.

## Architecture
`question → words (20) + meaning (20), at the same time → fusion by place → best 10 → reranker → 3 passages → model → check quotes`

**Trust boundary:** the reranker reads text from uploaded files. It can only return numbers, so in the worst case the order is bad. Metadata comes from the author of a file: this filter is for convenience, never for permissions (lesson 18).

## Verified output (`lab/runs/l17-*`)
In the first three (in first place), 16 documents, 72 passages:

| Step | codes and names (10) | code in a sentence (4) | everyday words (12) | handbook (12) | all (38) |
|---|---|---|---|---|---|
| words, all of them | 6 (6) | 0 (0) | 0 (0) | 1 (1) | 7 (7) |
| words, any of them | 8 (8) | 4 (2) | 0 (0) | 7 (4) | 19 (14) |
| meaning | 8 (7) | 4 (3) | 10 (7) | 11 (11) | **33 (28)** |
| both | 9 (9) | 4 (4) | 7 (3) | 10 (6) | **30 (22)** |
| both, meaning twice (tried after the first run) | 9 (9) | 4 (4) | 7 (3) | 12 (7) | 32 (23) |
| meaning, then reranked | 10 (10) | 4 (4) | 11 (9) | 12 (12) | **37 (35)** |
| both, then reranked | 10 (10) | 4 (4) | 11 (9) | 12 (12) | **37 (35)** (36 in the first run) |

| Run | Result |
|---|---|
| `code` | E4017: meaning finds E4071 (0.410), E4016 (0.406), E4029; words find only the right one |
| `many`, 400 more codes | words: still place 1; meaning: 387 passages are closer than the right one (counted exactly, without the index); both: place 1 |
| `measure`, reranking | median 964 ms, slowest 2,978 ms, about 0.005 USD for 38 questions; word search median 9 ms |
| `filter` | filtered afterwards: 1 of 3 left; in the query with 44 passages without a value: wrong pages; after giving them a value: 3 of 3 about refunds |
| `down` | E4017 is found without embeddings; "How can my coworker join us?" is not |
| `ask` | E4017 and "I can't log in any more.": `not_found` before, answered now |

**What each step brings:** in this small collection, fusion made the total worse, and the word search brought nothing more once a reranker was there. With 400 more codes, the word search is the only one that finds a code that stands alone.

**Limits:** 38 questions, one of them is almost 3 percent. One small collection, one busy laptop. The 400 codes have made-up texts. No special reranking model was tested. The word search uses the English rules only.

## Decisions
| Question | Choice | Why |
|---|---|---|
| Words connected with | or | with "and", a whole sentence finds almost nothing |
| Combine | places (reciprocal rank fusion, 60), not scores | the two scores have nothing in common |
| Reranker | our normal small model, 10 passages, only numbers back | no additional provider; it can't add or remove a passage |
| If a step fails | go on without it, and write a log line | a weaker answer is better than none, but somebody has to know |

## Files (commit `e0f79fe`)
`lab/server/src/rag/hybrid.ts` · `hybrid-rerank.ts` · `src/prompts/passage-rerank.ts` · `db/migrations/011_passages_words.sql` · `scripts/l17-hybrid.ts` · `scripts/l17-questions.ts` · `lab/knowledge-more/` · `src/knowledge/start.ts` uses the new search

## Commands
```bash
npm run l17 -- load       # then: code, measure, many, filter, ask
npm run l17 -- sentence   # no key; also: down
```

## Common errors
| Mistake | Instead |
|---|---|
| Adding the scores of two searches | Combine the places |
| `plainto_tsquery` or `websearch_to_tsquery` for a question | Replace the "and" with an "or" |
| Filter after the limit | A condition in the SQL of both searches |
| Rows without a value | Count them first, and let a person decide |
| Changing the weights until your own test looks good | Fresh questions for the last check |

## Interview Q&A
1. **What is hybrid search?** Search by words and by meaning, put into one list by place. Meaning understands people, words find codes and names.
2. **What does a reranker do?** It reads the question with a few passages and sorts them again. It can't find what the search didn't bring.
3. **Where does a filter belong?** Inside of the query, before the limit.

## Challenge
Ten questions with names and codes and ten in everyday words from your own documents, through all steps. **Done when** you can say which step you would leave out, with numbers.

## Sources (read 2026-12-25)
[PostgreSQL 18: Controlling Text Search](https://www.postgresql.org/docs/18/textsearch-controls.html) · [pgvector: Hybrid Search](https://github.com/pgvector/pgvector#hybrid-search) · [Cormack, Clarke, Büttcher 2009](https://plg.uwaterloo.ca/~gvcormac/cormacksigir09-rrf.pdf) · [gpt-6-luna](https://developers.openai.com/api/docs/models/gpt-6-luna)

**Next, Lesson 18:** who may see which passage, and a small evaluation of the complete path.
