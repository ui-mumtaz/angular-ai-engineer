# PulseDesk AI

A support desk for a small SaaS company, with an assistant that reads, asks and prepares, and with people who decide.
It is the final project of the course **Angular AI Engineer** (lessons 34 to 36). It was started new on 26 December 2026 from the code of lessons 1 to 33.

**It is a demo project.** The customers are invented, the payments are invented (`DemoPayments`), and no real customer has ever used it.

**Try it with real AI:** https://pulsedesk-ai-demo.onrender.com/ (it may need a minute to wake up; see [below](#the-public-demo-with-real-ai))

**Look at the pages only:** https://ui-mumtaz.github.io/angular-ai-engineer/
That demo has no server, no database and no model. The same Angular app runs with `client/src/demo`, which answers inside your browser, with invented data. So it shows the pages and the steps, and not the quality of the AI or the security of the server. The normal build knows nothing about it. `.github/workflows/pulsedesk-demo.yml` publishes it.

## What it does
| Who | What |
|---|---|
| Customer | asks the assistant (help pages, own documents, own orders), asks for a refund, writes tickets, uploads documents |
| Our team | sees sorted tickets, gets a suggested answer with quotes, writes and sends it, decides about refunds |
| Admin | sees what the models cost, by feature and by customer |
| Other programs | read orders and help pages over MCP, with a token of one person that lives for a day |

## Rules that no model can change
1. The server decides who may do what. A model only hears about tools that this person may use, and every call is checked again.
2. Two locks for the data: every query names the customer, and row level security in PostgreSQL protects orders, conversations, tickets and refund requests.
3. The model can ask for a refund. Only a person can approve it, and the money moves once.
4. After the assistant has read an uploaded document, this question can't change anything any more. Also after a crash.
5. A ticket is saved before a model sees it. If the provider is down, nobody loses a question.
6. Every call to a model has a customer, a feature and a price, and every customer has a daily limit.

## Folders
| Path | What |
|---|---|
| `server/src/desk.ts` | the whole application, put together in one place |
| `server/src/desk/` | conversations, tickets, the assistant and its tools |
| `server/src/ai/` | OpenAI and Claude behind one contract; `desk-ai.ts` is the only way to a model |
| `server/src/http/routes.ts` | every address of the server in one list, with the permission that it needs |
| `server/src/{agent,rag,knowledge,tools,approvals,auth,security,usage,mcp,telemetry,evals,prompts,triage}` | from the lessons |
| `server/db/migrations/` | the tables |
| `server/src/public/` | the public demo with real AI: an own copy of everything for each visitor |
| `client/` | the Angular app |
| `runs/` | saved outputs of real runs |
| `runbook.md` | what to do when something is wrong |

## Start
You need Node 22.15 or newer, Docker, and an OpenAI key of your own.
```bash
docker compose up -d --wait          # in this folder: the database, on port 5434
cd client && npm ci && npm run build
cd ../server && npm ci
cp .env.example .env                 # then write your key into .env, without quotes
npm run setup                        # tables, demo users, help pages (about 800 tokens for the embeddings)
npm start                            # http://localhost:3200
```
The demo users are in `server/db/seed/demo-accounts.ts`. Never load them into a database that other people can reach.

## Checks
| Command (in `server/`) | What | Needs |
|---|---|---|
| `npm test` | 27 tests | nothing |
| `npm run test:db` | 35 tests: 24 of the whole application, 11 of the public demo, all with a scripted model | the database |
| `npm test` in `client/` | 32 tests: 27 of the pages, 5 of the online demo | nothing |
| `npm run audit:app` | attacks the application on this computer | the database |
| `npm run switch` | the first provider is down, the second one answers (both networks are simulated) | the database |
| `npm run follow` | one question on its way through all layers, and the same data over MCP | your key, less than 0.001 USD |
| `npm run eval -- assistant` | 20 questions, 3 times each, with a gate | your key, about 0.014 USD |
| `npm run eval -- triage` / `knowledge` | the same for sorting tickets and for quoted answers | your key, less than 0.01 USD |
| `npm run cost` | asks 18 questions and prints the bill | your key, about 0.01 USD |
| `npm run check` | smoke test for a running server | your key |

## One image
```bash
docker build -t pulsedesk .
node --env-file=server/.env run-image.mjs
```

## The public demo with real AI
The same server with `PUBLIC_DEMO=on`. It is made for strangers, so a few things are different:
- **An own copy for every visitor.** One click on a person creates a new schema in the database, with the same tables and the same rules. Dana may see every customer, but in her copy there is only one visitor. A copy is deleted after 2 hours without use, and after a day at the latest.
- **Three limits for the money:** one invented company (`DAILY_USD`), so one visitor can use at most three times this, and all visitors together (`PUBLIC_DAILY_USD`, 0.25 USD). When the total is used up, the assistant pauses until the next day, and everything else still works.
- **Switched off:** the sign-in with a password, uploads, and the access for other programs.
- **Limits against scripts:** new copies for one address, requests, changes in one copy, and 30 copies in total.
- **What it can't stop:** somebody with many addresses can use up the budget of a day. Then the assistant is away until tomorrow, and the bill is still 0.25 USD.

Questions go to OpenAI, and the page says so. Try it on your own computer, as small as a free server (512 MB, a tenth of a processor core):
```bash
docker compose up -d --wait
docker build --build-arg CLIENT_BUILD=production,public -t pulsedesk-public .
node --env-file=server/.env run-public.mjs     # http://localhost:3210
node run-public.mjs stop
```
`render.yaml` in the root of the repository describes the server for Render. It needs a PostgreSQL database with `vector`, for example at Neon (the direct address, without `-pooler`), and your OpenAI key. You type both in the dashboard of Render. Set a spending limit in your OpenAI project as well: our own limit is code, and code can have mistakes.

## What is missing for real customers
- Real payments, a real mail service, and a page to create accounts. Today, accounts come from the demo data.
- Backups, a second server, HTTPS in front of the server, and a test under load.
- A test with the real Claude: until now, only the real SDK with a simulated network has run.
- Row level security for documents, usage and saved runs. Today, only our code protects these tables.
- The judge in `evals` finds clear false promises, but it missed one of eight new sentences in all three tries.
