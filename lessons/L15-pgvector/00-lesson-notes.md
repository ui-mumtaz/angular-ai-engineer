# Lesson 15 — PostgreSQL and pgvector: a real home for the search

| | |
|---|---|
| Module | M5 · RAG and semantic search |
| Prerequisites | Lesson 14; Docker, or your own PostgreSQL with pgvector; your own OpenAI key for `load`, `recall` and `change` |
| Verified on | 2026-12-24 (PostgreSQL 18.7, pgvector 1.0.0, Docker 29.10.2, text-embedding-3-small) |
| Checkpoint | `3e5ab02` |

## Objectives
1. Start a database with one command. 2. Design tables for documents, passages and vectors. 3. Replace a document safely. 4. Decide when you need an index.

## Acceptance criteria
- [x] The passages survive a new container; loading again costs 0 tokens.
- [x] A document is replaced completely, or not at all.
- [x] Deleting a document deletes its passages.
- [x] Vectors of another model are never compared; a wrong length is refused.
- [x] Database tests 10/10 (`npm run test:db`), server tests 139/139 without Docker.

## Architecture
`document → fingerprint → (new?) embeddings → one transaction: delete old, insert new` · `question → embedding → order by distance → 3 passages → model → check quotes`

## Decisions
| Question | Choice | Why |
|---|---|---|
| Which database | PostgreSQL + pgvector | users, permissions and passages in one query, one backup |
| When to embed | before the transaction | never hold a lock while you wait for the internet |
| What to replace | the complete document | a few more tokens, much simpler |
| Metadata | JSON | gets its own column as soon as permissions depend on it |
| Image tag and port | fixed version, `127.0.0.1` only | the same database for everybody, not reachable from the network |

## Files (commit `3e5ab02`)
`lab/compose.yaml` · `lab/server/db/migrations/001_passages.sql` · `002_passages_hnsw.sql` · `src/db/db.ts` · `src/rag/pg-index.ts` · `pg-index.dbtest.ts` · `scripts/l15-pgvector.ts`

## Commands
```bash
cd lab && docker compose up -d --wait
cd server
npm run l15 -- migrate    # no key; also: table, gone, plan, speed
npm run l15 -- load       # your OpenAI key; also: recall, change
npm run test:db           # uses its own database
```
`docker compose down` keeps the data. `docker compose down --volumes` deletes it.

## Verified output (`lab/runs/l15-*`)
| Run | Result |
|---|---|
| `load`, then again in a new container | 11 documents, 36 passages, 1,709 tokens; then 0 changed, 0 tokens |
| `change` | one sentence: 1 document changed, 138 tokens |
| `gone` | 4 passages, 0 after deleting the document |
| `recall` | our words 12/12, real people 10/12 (11 in lesson 14, with fewer documents) |
| `speed`, 20,000 made-up vectors | exact 32.0 ms; HNSW 4.9 ms with 200 of 200 true neighbors; `ef_search` 10: 180 of 200; 200: 12.4 ms |
| `plan` | `Seq Scan`: with 36 rows, PostgreSQL doesn't use the index |

**Limits:** the laptop was busy, and the vectors for `speed` were made up and shorter (256 numbers), so take the method and not the numbers. Not tested with a million real passages or on a server in the cloud. Every passage is visible to everyone until lesson 18.

## Common errors
| Mistake | Instead |
|---|---|
| Delete and write without a transaction | `begin … commit`, completely or not at all |
| Wait for the provider while a transaction is open | Get the vectors first |
| Pages that are gone, but still in the index | `on delete cascade`, and `removeOthers` with the complete list |
| An image with the tag `latest` | A fixed version |
| An index that nobody has measured | Compare with the exact search, and use `explain` |

## Interview Q&A
1. **Why pgvector, and not a special vector database?** The passages live next to users and permissions. One query searches and filters, and there's one backup. With a huge number of vectors or special needs, compare and measure.
2. **What does an HNSW index change?** It's much faster, but approximate, so it can miss results.
3. **How do you update a document?** Get the vectors first, then replace all passages in one transaction, and use a fingerprint to skip what didn't change.

## Challenge
Add a column for the date from the file's metadata, with a new migration, and show it below each result. **Done when** a database that already has data gets the new column without losing a passage.

**Next, Lesson 16:** a knowledge assistant in Angular.
