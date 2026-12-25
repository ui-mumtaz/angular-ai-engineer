# Lesson 29 — Sign-in, sessions and tenants: who is really asking?

| | |
|---|---|
| Module | M10 · Security and governance |
| Prerequisites | Lessons 9, 12 and 15; the course database; your own OpenAI key only for `ask` |
| Verified on | 2026-12-25 (PostgreSQL 18.7, Node 22.23.4, Angular 22, Express 5) |
| Checkpoint | `885acfe` |

## Objectives
1. Save passwords safely. 2. Build a session that can be stopped at any moment. 3. Keep two customers apart in every query. 4. Write tests that attack your own application.

## Acceptance criteria
- [x] The database contains no password and no session token.
- [x] A wrong password and an unknown address give the same answer, after about the same time.
- [x] Every route is closed by default, also one that is added later.
- [x] A removed permission, a disabled user and a sign-out count with the next request.
- [x] A query without `where` returns only one customer; with no customer set, no rows.
- [x] Every table that the customer role may use has a row-level rule (a test asks the database).
- [x] 17 new database tests, 4 new Angular tests.

## Architecture
`request → same site? → session cookie → Accounts.find() → who → route or tool → asCustomer(): role course_app + customer for this transaction → own "where" + row-level security → rows`

## Decisions
| Question | Choice | Why |
|---|---|---|
| Session or JWT | Session in PostgreSQL | It can be stopped at once; one small query per request |
| Where the browser keeps it | Cookie `__Host-session`: HttpOnly, Secure, SameSite=Lax | No script can read it |
| Password | scrypt, N=2^15, r=8, p=3 | Built into Node; settings from the OWASP list |
| Other websites | `Sec-Fetch-Site` must be `same-origin` for every change | One check for the whole application |
| Customers apart | Own `where` and row-level security | The second net catches the query where somebody forgot it |
| Not your order | 404, like an order that doesn't exist | No hint that the number is real |

## Files (commit `885acfe`)
`lab/server/db/migrations/050_accounts.sql` · `051_orders.sql` · `db/seed/demo-accounts.ts` · `src/auth/` (`password`, `sessions`, `secured`, `tenant`, `orders`, `seed`, `start`, tests) · `scripts/l29-auth.ts` · `lab/client/src/app/auth/` · `app.routes.ts`

## Commands
```bash
cd lab && docker compose up -d --wait
docker exec lab-db-1 createdb -U course course_m10      # a database for these lessons
cd server
export DATABASE_URL=postgres://course:localdev@127.0.0.1:5433/course_m10
npm run l29 -- setup     # tables and demo users; then: break, forgot, owner, revoke, timing, hash, table
npm run l29 -- ask       # your OpenAI key
npm start                # with DATABASE_URL, everybody has to sign in; without it, the door is off and the server says so
npm run test:db
```
In PowerShell: `$env:DATABASE_URL = "postgres://…"`.

## Verified output (`lab/runs/l29-*`)
| Run | Result |
|---|---|
| `break` | Anna 200; Cara 404 by number, header and SQL text; invented session 401; other website 403; copied cookie after sign-out 401 |
| `forgot` | no `where`: 4 orders directly, 2 for each customer, 0 without a customer |
| `owner` | superuser sees 4 orders although the rule exists, `course_app` sees 2 |
| `revoke` | 200, then 403, then 401 in the same session |
| `timing` | known address 1001.6 ms; stop early 2.2 ms; check anyway 848.4 ms |
| `hash` | the same password, two different texts; one check 1357.3 ms on a busy laptop |
| `ask` | Cara's assistant can't find Anna's order |
| browser | the cookie works on http://localhost in Chromium, `document.cookie` is empty |

**Limits:** no registration, password reset or second factor. Wrong guesses are counted in memory, and somebody can lock an account on purpose. The lab connects as a superuser and steps down to `course_app` for each transaction; a real application signs in with a weak user. The role `course_app` belongs to the whole database server. Tested in one browser, on localhost, without a real certificate. The two times for known and unknown addresses are close, not equal. The seats tool still keeps its numbers in memory.

## Common errors
| Mistake | Instead |
|---|---|
| Session in `localStorage` | HttpOnly cookie |
| Customer ID from the browser | From the session |
| Every route checks the sign-in on its own | One door, closed by default |
| Row-level security, and a superuser connection | A role with few rights |
| Sign-out only deletes the cookie | Delete the session on the server |

## Interview Q&A
1. **How do you keep customers apart?** The customer comes from the session, every query filters by it, and row-level security catches a forgotten filter. Tests try to read foreign data.
2. **Session or JWT?** A session can be stopped at once and costs one query. A signed token needs no query, but it's valid until it expires.
3. **Is hiding a button enough?** No. That's design. The server decides for every request.

## Sources (read 2026-12-25)
OWASP cheat sheets: [password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html), [sessions](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), [authentication](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html), [CSRF](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) · [MDN Set-Cookie](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie) · [PostgreSQL 18 row security](https://www.postgresql.org/docs/18/ddl-rowsecurity.html)

## Challenge
A list of open sessions: Anna sees her own and can close one. **Done when** a test tries to see and close a session of Ben, and can't.

**Next, Lesson 30:** a refund that waits for a person, and is paid exactly once.
