# Lesson 34 — PulseDesk AI: the architecture

| | |
|---|---|
| Module | M12 · Capstone |
| Prerequisites | Lessons 1 to 33, mainly 6, 10, 15, 21, 29 and 32 |
| Verified on | 2026-12-26 (Node 22, PostgreSQL 18 with pgvector, gpt-6-luna) |
| Code | `capstone/pulsedesk/` |

## Objectives
1. Decide what an AI application may do, before how.
2. Draw tables that lose no question.
3. Write a server where nobody can forget a permission.
4. Give the application one door to the models.

## Acceptance criteria
- [x] The question and the answer survive when the page is closed.
- [x] The same request ID twice: one answer, one bill.
- [x] A route without `needs` doesn't compile.
- [x] A ticket is saved before a model sees it.
- [x] A test builds the same application with a scripted model.

## Architecture
`Angular (7 pages) → door (cookie, origin) → routes.ts (permission, limit, size, shape) → desk/ → DeskAi → redact → choose → bill → fuse → trace → SDK`

PostgreSQL: 17 tables, the roles `pulsedesk_app` (sees one customer) and `pulsedesk_staff`.

## Decisions
| Question | Choice | Why |
|---|---|---|
| Services | one server | a small team can run it |
| Old code | copy, no shared package (ADR-0004) | the lab stays as the videos show it |
| Answer of the assistant | in one piece, with steps | it is checked before anybody reads it |
| History | from the database | the browser can't invent a promise |
| Routes | one list with a required permission | a test can walk through it |

## Files
- `server/src/desk.ts`: puts everything together
- `server/src/http/{route,routes,door}.ts`
- `server/src/ai/desk-ai.ts`
- `server/src/desk/{conversations,tickets}.ts`
- `server/db/migrations/`
- `client/src/app/app.routes.ts`, `ask/ask.store.ts`

## Commands
```bash
docker compose up -d --wait
cd server && npm ci && npm run setup && npm start
npm test && npm run test:db
```

## Verified output
- 84 files in the server: 42 the same as in the lab, 29 changed, 13 new; 3,897 lines, client 891, SQL 290.
- 77 tests: 27 + 24 + 26.
- `runs/route-without-needs.txt`: `Property 'needs' is missing`.
- First load of the Angular app: 276 kB, 75.9 kB over the network.
- Page closed in the middle of a live question: the answer was in the conversation.

## Limits
- Demo payments, no page for accounts, never deployed.
- No second lock (row level security) for documents, runs, usage and users.

## Common errors
- `base-uri 'none'` in the CSP breaks Angular, because it needs its `<base>` tag. Use `'self'`.
- `.page` hosts need `display: block`, or margins do nothing.

## Interview questions
- How do you make sure that nobody forgets a permission?
- Why don't you stream the answer of the assistant?
- What happens when a customer clicks twice?

## Challenge
An eighth page with all changes that were made in the name of a customer: sentence, table, route, test with Cara, page.

## Sources
- The code and the runs of this repository; lessons 6, 9, 21, 28, 29, 30, 32
