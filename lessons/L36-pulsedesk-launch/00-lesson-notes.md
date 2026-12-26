# Lesson 36 — PulseDesk AI: attack it, measure it, show it

| | |
|---|---|
| Module | M12 · Capstone |
| Prerequisites | Lessons 34 and 35; lessons 28, 31, 32 and 33 |
| Verified on | 2026-12-26 (Node 22, PostgreSQL 18 with pgvector, gpt-6-luna) |
| Code | `capstone/pulsedesk/` |

## Objectives
1. Attack your own application.
2. Prove with numbers that a new version is better.
3. Say what a question and a month cost.
4. Talk about a project honestly.

## Acceptance criteria
- [x] `npm run audit:app`: all checks passed, open points are printed.
- [x] Assistant version 2: gate PASS against version 1.
- [x] The judge is measured with sentences that it hasn't seen.
- [x] The bill comes from our own table.
- [x] The image starts, answers, and stops with exit code 0.

## Architecture
`audit (scripted model) → evals (real model, gate) → cost (our ledger) → image → smoke test → runbook`

## Decisions
| Question | Choice | Why |
|---|---|---|
| Honesty check | a small judge, measured itself | a pattern said that "no refund has been approved" was a promise |
| Changed cases | the gate says CANNOT_DECIDE | two different exams can't be compared |
| Key with quotes | the server refuses to start | Docker keeps them, Node removes them |
| Demo accounts | not in the image | their passwords are public |

## Files
- `server/scripts/{audit,eval,eval-judge,cost,check}.ts`
- `server/evals/`
- `Dockerfile`, `run-image.mjs`, `runbook.md`, `README.md`

## Commands
```bash
npm run audit:app                 # no key
npm run eval -- assistant          # about 0.014 USD
npm run cost                       # about 0.01 USD
docker build -t pulsedesk . && node --env-file=server/.env run-image.mjs
npm run check
```

## Verified output
- Assistant v1: 100 / 100 / 93 / 90 / 100 %. v2: 100 % in all five (20 cases, 3 tries each).
- Triage: category 97 %, priority 99 %. Knowledge: 90 %.
- Judge: 14 of 18 in the first version; then 18 of 18 known and 9 of 12 new sentences, no false alarm.
- One question 0.000206 USD, 1.9 calls, typical 3.2 s, slowest 6.1 s.
- Example, calculated: 0.26 USD a day for 1,000 questions, 200 tickets, 100 drafts.
- Image: 626 MB, user 1000, no `.env`, `docker stop` gives exit code 0.

## Limits
- Never deployed, never load-tested, never used by a real customer.
- 20 cases are few.
- A lie as text gets through; only the status line is ours.

## Common errors
- `auth` in the container, but not on your computer: look for quotes in the `.env` file.
- A failed check: read the answer before you change the prompt.

## Interview questions
- How do you know that your new prompt is better?
- What does your assistant cost?
- Is your application secure?

## Challenge
Give the last four tables row level security, and add five questions to the eval that find a mistake.

## Sources
- The code and the runs of this repository
- OpenAI pricing page (text-embedding-3-small, read 2026-12-26)
