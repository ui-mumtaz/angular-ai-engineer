# Lesson 16 — A knowledge assistant: upload, ask, and open every source

| | |
|---|---|
| Module | M6 · Advanced RAG |
| Prerequisites | Lesson 15 (the database is running); Node 22.13 or newer; your own OpenAI key for `load`, `table`, `ask` and the page |
| Verified on | 2026-12-25 (Node 22.23.4, PostgreSQL 18.7, pdfjs-dist 6.5.438, mammoth 1.13.1, Angular 22.3, gpt-6-luna, text-embedding-3-small) |
| Checkpoint | `616297b` (branch `texts/m06`) |

## Objectives
1. Accept a file from a stranger without trusting it. 2. Get clean text out of a PDF and a Word file. 3. Build the page in Angular. 4. Show a source that a person can really check.

## Acceptance criteria
- [x] Markdown, PDF and Word become passages; a scan, a damaged file and a renamed program get a clear message and leave nothing in the database.
- [x] A file that never ends, or kills its thread, doesn't stop the server.
- [x] An upload can't replace one of our own pages.
- [x] A click on a source opens the passage with its neighbors and marks the exact quote, always as text and never as HTML.
- [x] 25 new tests: 15 server, 4 with a database, 6 Angular.

## Architecture
`file → size, kind, first bytes → separate thread: text with headings → passages with section and page → embeddings → one transaction` · `question → search → model → checked quotes → click → GET /api/passages/:id`

**Trust boundary:** everything in the file, its name and its type is input from a stranger. The browser's checks are only friendly. There is no sign-in yet: use this page only on your own computer until lesson 18.

## Decisions
| Question | Choice | Why |
|---|---|---|
| How the file travels | it is the complete body; the name is in the header `x-file-name` | no form parser; names don't end up in addresses and logs |
| Where it is read | worker thread, 30 s, 256 MB heap, two at a time | Node does one thing at a time; a thread can be closed from outside |
| PDF library | `pdfjs-dist` | from Mozilla, runs on Node 22.13; `unpdf` 3 needs Node 24 |
| Word library | `mammoth` to HTML, then only the text | it reads real heading styles; its README says that it doesn't sanitize |
| Tables | the complete table and one passage for each row | a question is mostly about one row |
| Name in the database | `upload/<name>` | our own `refunds.md` can't be replaced |

## Files (commit `616297b`)
`lab/server/src/knowledge/` (`parse.ts`, `parse-worker.ts`, `parse-safely.ts`, `documents.ts`, `quote.ts`, `routes.ts`, `start.ts`) · `db/migrations/010_document_details.sql` · `scripts/l16-upload.ts` · `lab/client/src/app/knowledge/` · `app.routes.ts` · samples in `lab/knowledge-upload/`

## Commands
```bash
cd lab/server
npm run l16 -- parse      # no key, no database; also: naive, bad
npm run l16 -- load       # database and your key; also: ask. Only a key: table
npm start                 # then in lab/client: npx ng serve --port 4300, and open /knowledge
npm run test:db
```

## Verified output (`lab/runs/l16-*`)
| Run | Result |
|---|---|
| `naive` | "8. ChangesExample Desk Ltd. …": heading, page header and footer in one piece, the text of the section after them |
| `parse` | PDF: 10 passages from 3 pages, no header or footer; Word: 9 passages (5 before every table row got its own) |
| `bad` | 7 of 7 files refused, each with its own message (the "bomb" is a small file whose list of contents claims 900 MB) |
| `ask-before`, table in one piece | "How do I have to write the date in my import file?" → `not_found` |
| `table` | whole table 0.39, the row alone 0.50 and first |
| `ask` | 3 answers with checked quotes, football → `not_found` |
| `browser` | asked before the upload was ready: a real quote, but from the page about plans; afterwards the right answer from page 3 |

**Limits:** one laptop that was busy (an upload took 24 s in the browser run, most of it is not our parsing). One PDF with one column, printed by a browser. Not tested: two columns, tables in a PDF, files saved by Word itself, a real screen reader. A thread doesn't limit every kind of memory: a public service needs a container with a hard limit.

## Common errors
| Mistake | Instead |
|---|---|
| Trusting the ending of the name | Compare it with the first bytes, and don't rely on that alone |
| Reading strange files in the main thread | A worker thread or container with limits |
| Saving a scan as an empty document | Say that there is no text |
| File names in logs | Log the pattern of the address (`/api/passages/:id`) |
| HTML from a document on the page | Split the text and let Angular show it as text |
| No `error` handler on the pool | `pool.on('error', …)`, or a database restart ends the server |

## Interview Q&A
1. **How do you accept documents from users?** A short list of kinds, a size limit, a check of the content, reading in a separate thread or container with limits, and a name that we control.
2. **Why is a PDF so difficult?** It's a drawing. Headings, headers and paragraphs have to be found again, and that is a guess.
3. **What does a checked quote prove?** That the words are in the document. Not that they answer the question.

## Challenge
Add a button that deletes an uploaded document, with its passages, and protect our own pages. **Done when** the assistant can't quote the deleted file any more.

## Sources (read 2026-12-25)
[mammoth README](https://github.com/mwilliamson/mammoth.js) · [OWASP File Upload Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html) · [Angular `isActive`](https://angular.dev/api/router/isActive) · npm pages of `pdfjs-dist` and `unpdf` (required Node versions)

**Next, Lesson 17:** word search and vector search together, and what each step really brings.
