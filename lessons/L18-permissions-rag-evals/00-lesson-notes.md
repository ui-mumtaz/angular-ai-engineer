# Lesson 18 — Who may see what, checked citations, and a RAG evaluation

| | |
|---|---|
| Module | M6 · Advanced RAG |
| Prerequisites | Lessons 16 and 17 (`npm run l16 -- load`, `npm run l17 -- load`); your own OpenAI key for everything except `doors` |
| Verified on | 2026-12-25 (PostgreSQL 18.7, pgvector 1.0.0, gpt-6-luna, text-embedding-3-small) |
| Checkpoint | `a83dbd5` (branch `texts/m06`) |

## Objectives
1. Give every document an owner. 2. Put the permissions into the query. 3. Check the numbers in an answer. 4. Write an evaluation that tells you which part is broken.

## Acceptance criteria
- [x] Four people ask the same question, and nobody gets a passage that isn't for them.
- [x] The same rule protects the search, the list, the click on a source and the neighbors; an unknown and a forbidden id get the same answer.
- [x] A forgotten permission hides a document. The file can't decide about its own permissions.
- [x] A number that isn't in the quotes or in the question is not shown.
- [x] 20 evaluation cases: 20 right, 0 leaks. Without the rule: 5 right, 14 leaks.
- [x] 11 new tests: 5 without a database (one of them checks the prompt snapshot), 5 with it, 1 Angular.

## Architecture
`session → Who → SQL (rule before the limit) → passages of this person → model → quotes and numbers checked`

**The rule** (`src/rag/access.ts`, only there): customers see public pages (`customer_id` is null, `audience` = customers) and their own documents. Our team sees public pages and `audience` = staff, but no private document of a customer.

**Trust boundary:** `Who` comes from our server. Metadata in a file, the request body and the model never decide about permissions. **There is no real sign-in yet:** `DEMO_USER` in the environment says who sits at the browser. Without it, the answer is 401. Never use it on a public server (sign-in: lesson 29).

## Decisions
| Question | Choice | Why |
|---|---|---|
| Where the permission stands | own columns on `documents` | metadata is written by the author of a file |
| Default for `audience` | `staff` | forgotten means hidden, and not public |
| Old uploads | stay hidden | nobody saved their owner; a person has to decide |
| `Who` in the search | a required argument | the compiler shows every place that forgets it |
| Old `PgIndex.search` | only public pages | it doesn't know who is asking |
| Forbidden source | 404, like an unknown one | a 403 says that the document exists |

## Files (commit `a83dbd5`)
`lab/server/src/rag/access.ts` · `claims.ts` · `rag-eval.ts` · `hybrid.ts` · `pg-index.ts` · `src/knowledge/documents.ts` · `routes.ts` · `src/prompts/knowledge-answer.ts` (version 2) · `db/migrations/012_document_owner.sql` · `scripts/l18-permissions.ts` · `scripts/l18-cases.ts` · `lab/knowledge-private/`

## Commands
```bash
npm run l18 -- load       # then: who, prompt, eval, eval-open, eval-weak
npm run l18 -- doors      # no key
DEMO_USER=anna npm start  # or in .env; try ben, cara and dana, too
```

## Verified output (`lab/runs/l18-*`)
| Run | Result |
|---|---|
| `who` | "Which discount do we have?" Anna and Ben 15 percent, Cara 22 percent, Dana `not_found`; without the rule both agreements and an internal note; filtered later: 1 of 3 left for Ben |
| `prompt` | both agreements in the prompt and a rule to keep quiet: no secret number in 6 of 6 questions, but the refusal confirms that Birch Logistics is a customer |
| `eval-first` | 19 of 20, 12 of 12 found, 0 leaks: Ben's agreement (12 seats) and the public page (5 seats) contradict each other |
| `eval`, `eval2`, with prompt version 2 | 20 of 20, twice; 0 leaks; about 0.004 USD |
| `eval-open`, without the rule | 5 of 20, 14 leaks (the same count with prompt version 1 in `eval-open-prompt1`, where the answers themselves told more) |
| `eval-weak`, one passage and no reranking | 17 of 20, 0 leaks; Anna gets the public price of 12 USD and not her 9 USD |
| `http` | nobody: 401; Ben: 404 for a foreign passage, 403 for an upload, 400 for an additional `customerId` |

**Limits:** 20 cases with invented companies, and the prompt was repaired for a question that was already known. `who` and `prompt` ran before prompt version 2. The number check knows digits and simple English number words in the source. It doesn't see a wrong choice between two numbers that are both in the quote, and it never had to stop an answer in the live runs. Row level security isn't used.

**The numbers of lesson 17** belong to its own checkpoint. Since this lesson, `l16` and `l17` ask as Dana. After the change, only `l16 ask` and `l17 filter` were run again. The way from an empty database (all three `load` commands, one after the other) wasn't run with the final code.

## Common errors
| Mistake | Instead |
|---|---|
| "Never reveal …" in the prompt | The passage doesn't leave the database |
| Filter after the search | The rule in the query, before the limit |
| The source opens without a check | The same rule in every query |
| Permission from metadata or from the request | Own columns, and `Who` from the session |
| The evaluation uses the rule that it checks | A second list, written by hand |
| Saved answers for everybody | An answer belongs to the person who asked |

## Interview Q&A
1. **How do you make a RAG system safe for many customers?** Every document has an owner, the rule is in the query before the limit, the person comes from the session, and every other way to the text uses the same rule.
2. **Why isn't a prompt enough?** It can fail, and the text has already left the server.
3. **What do you measure?** Search, answer, source and leaks, each one alone.

## Challenge
A new kind of document, only for owners: Anna may read it, Ben may not. Write the two cases first. **Done when** both are green and there's no leak.

**Next, Lesson 19:** what an agent is, and when you don't need one.
