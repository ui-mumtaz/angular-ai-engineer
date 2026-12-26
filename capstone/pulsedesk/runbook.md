# Runbook: PulseDesk AI

For the person who gets the call at night. Start at the top, and don't try to be clever. First stop the damage, then look for the reason.

## The first five minutes
1. **Write down the time** and what you see. Everybody else will ask for it.
2. `GET /livez` and `GET /readyz` on each server.
   - alive no → the platform restarts it. If it happens again and again: roll back.
   - alive yes, ready no → the answer names the check that failed. Repair that, not the server.
3. **Was there a new version in the last hour?** Then roll back first, and look for the reason later.
4. A customer gave you a request ID (`x-request-id`)? Search the log for it. The line has a `traceId`. Open that trace.

## What you see → what you do
| You see | It's probably | Do this |
|---|---|---|
| many `error=rate_limit` or `timeout` for one provider, `[breaker] … open` | the provider is down or busy | check its status page. With `AI_FALLBACK`, customers already get answers from the second one. Don't restart anything |
| `run_unfinished` or `triage_failed` with `error=auth` | the key was deleted or replaced | put the new key into the secret store, restart the servers one after the other |
| slow answers, and the time is in `chat …` | long answers, or several attempts below it | look at the output tokens and the attempts in the trace. New prompt? Set `ASSISTANT_VERSION` back and deploy |
| the server refuses to start: "has quotes around it" | Docker keeps the quotes of a `.env` file, Node takes them away | remove the quotes in the file |
| many tickets with "The assistant" as the source and `stopped` in their facts | runs end without an answer | search the log for `run_unfinished`: the field `error` says why |
| slow answers, and the time is in `search` | the database | connections, long queries, disk space |
| costs jump up | one customer or one feature | table `usage_events`: sum by customer and feature for today. The page "Usage" shows the same. Lower `DAILY_USD`: today, it counts for all customers |
| answers are wrong, but fast and without errors | a changed prompt, model or document | roll back, then `npm run eval -- assistant` against the baseline |
| `connections_cut` at every deployment | answers need longer than the time to stop | give the platform and `maxMs` more time |

## Roll back
1. Start the last version that worked, with its fixed tag. Never `latest`.
2. Wait until `/readyz` says yes, then stop the new one.
3. The database is not rolled back. That's why a migration only adds things, and removes them one version later.

## A key was leaked
1. Delete it at the provider **now**. Everything else can wait.
2. Make a new one, put it into the secret store, restart.
3. Look at the usage at the provider since the leak. Then find out how it happened, and write it down.

## Afterwards
What happened, when did we notice, what helped, and which test or alarm would have found it earlier? No names. One improvement is enough, if somebody really does it.

## Alarms that may wake somebody up
- More than 5% of the requests end with a 5xx for 5 minutes.
- 95% of the first texts need longer than 5 seconds for 10 minutes.
- No server is ready.
- More than 80% of the daily money is used before noon.

These numbers are a start and not a truth: they were never tested with real traffic. Everything else belongs on a screen, not into a phone.
