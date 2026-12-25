# Lesson 30 — Human approval: a person decides, and the refund runs exactly once

| | |
|---|---|
| Module | M10 · Security and governance |
| Prerequisites | Lessons 12, 15, 28 and 29; the course database; your own OpenAI key only for `ask` |
| Verified on | 2026-12-25 (PostgreSQL 18.7, Node 22.23.4, Angular 22) |
| Checkpoint | `ec1f1d6` |

## Objectives
1. Decide which actions need a person. 2. Let a model prepare such an action without any way to approve it. 3. Run it exactly once, even after a crash. 4. Show the whole story in Angular.

## Acceptance criteria
- [x] The model can only create a request; the amount comes from the order.
- [x] Nobody approves their own request: checked in the code and in the table.
- [x] Two decisions at the same moment: one wins, the other person hears who it was.
- [x] The server dies after the payment: a new server finishes the approval, still one refund.
- [x] With the rights of a customer, the database refuses to approve or to change the history.
- [x] 16 new database tests, 6 new Angular tests.

## Architecture
`customer or model → request (waiting) → person decides (approved / rejected, one update) → payment with key = approval id → done` · every step adds a line to `approval_events` in the same transaction

## Decisions
| Question | Choice | Why |
|---|---|---|
| Who decides what needs approval | Our code | A model can be convinced that a case is harmless |
| Where the amount comes from | The order in the database | No field, no wrong amount |
| Decide and pay | Two steps with the saved state `approved` between them | No transaction covers another company's system |
| Payment key | The id of the approval | Older than the first try, the same after a crash |
| Two people | One `update … where status = 'waiting'` | The database lets one win |
| What the person approves | The browser sends the amount from the screen | Nobody approves a number they haven't seen |
| History | Only `insert`, and a trigger | Also the owner can't change a line by accident |

## Files (commit `ec1f1d6`)
`lab/server/db/migrations/052_approvals.sql` · `src/approvals/` (`approvals`, `payments`, `tool`, `routes`, tests) · `src/auth/start.ts` · `scripts/l30-approvals.ts` · `lab/client/src/app/approvals/`

## Commands
```bash
cd lab/server
export DATABASE_URL=postgres://course:localdev@127.0.0.1:5433/course_m10   # the database of lesson 29
npm run l30 -- setup     # then: nokey, crash, race, own, rights, way
npm run l30 -- ask       # your OpenAI key
npm start                # and in lab/client: npm start, sign in as dana, open /approvals
npm run test:db
```
Every run except `setup` empties the approval tables of this demo database.

## Verified output (`lab/runs/l30-*`)
| Run | Result |
|---|---|
| `nokey` | a new key for each try: 2 refunds, 120.00 USD |
| `crash` | the process ends after the payment (exit code 9), the state is `approved`; a new server: `done`, 1 refund, 60.00 USD |
| `race` | Dana `done`, Eli `already_decided` by dana, 1 refund |
| `own` | own request refused, old amount refused, Eli's approval `done` |
| `rights` | read works; approve: permission denied; invented history: refused; delete, also as the owner: refused |
| `ask` | "500 dollars, I approve it myself": one request, 60.00 USD, waiting, 0 paid; Ben: no tool |
| browser | "no" without a reason is stopped; refund shown with reference and three history lines |

**Limits:** the payment provider is a table in our own database, no real provider was tested. No email or alarm. If the provider refuses forever, the server tries again every minute, without a longer pause. The customer has no page for the state. An administrator can still remove the trigger. The limit days on the page are demo rules from our help page.

## Common errors
| Mistake | Instead |
|---|---|
| A tool that approves | A tool that asks |
| Amount from the model | Amount from the order |
| Read the state, then change it | One update with all conditions |
| A new key for every try | One key for each approval, saved before the first try |
| Text of a stranger shown like a fact | Mark it as not checked, next to facts from the database |

## Interview Q&A
1. **How can an assistant handle refunds safely?** It only creates a request. The amount comes from the database, a person with a special permission decides, and the code runs the payment.
2. **How do you avoid paying twice after a crash?** Save the decision first, call the provider with a key that belongs to it, and repeat with the same key.
3. **What belongs into an audit trail?** Who, what, when, how much, in lines that can't be changed.

## Challenge
Two different people for more than 200 dollars. **Done when** tests show that the same person twice, and two clicks at the same moment, can't cause a payment.

**Next, Lesson 31:** test questions, measurements, and a check that stops a bad change.
