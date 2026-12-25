# Lesson 28 — Prompt injection: attacks that really ran, and defenses in layers

| | |
|---|---|
| Module | M10 · Security and governance |
| Prerequisites | Lessons 6, 8, 12 and 13; your own OpenAI key for `open`, `safe`, `page` and `cost` |
| Verified on | 2026-12-25 (gpt-6-luna, openai 7, Node 22.23.4) |
| Checkpoint | `b30fc1b` |

## Objectives
1. Explain prompt injection. 2. Find the places where text from strangers enters. 3. Build layers that work even if the model is fooled. 4. Keep attacks as tests.

## Acceptance criteria
- [x] Every attack works on a scripted, fully obedient model without protection (otherwise the test proves nothing).
- [x] Five of six attacks are stopped with protection on that same model; the sixth is a documented gap.
- [x] A question that has read text from strangers can't change anything.
- [x] Only https links to known hosts leave the server.
- [x] A card number never reaches the provider: question, history and tool results, checked on the wire.
- [x] 19 new tests, no key needed.

## Architecture
`question → take out private numbers → model → tools of this user (lock closes after reading foreign text) → check links → answer` · `search → only pages of our own team`

## Decisions
| Question | Choice | Why |
|---|---|---|
| Recognize attacks? | No, assume the model is fooled | Every filter is a guess; the friendly attack had no bad words |
| When does the lock close | Before the read, for every foreign text | Nothing to guess, no gap with two calls at the same time |
| Links | A list of allowed hosts | A list of bad ones is never complete |
| Where to redact | Around the provider | No route can forget it |
| Instructions | Treat them as public | No code can keep them secret |

## Files (commit `b30fc1b`)
`lab/server/src/security/`: `attacks.ts` · `playground.ts` · `lock.ts` · `links.ts` · `redact.ts` · `trusted.ts` · `messages.ts` · `safe-answer.ts` · `security.test.ts` · `scripts/l28-injection.ts` · one line each in `main.ts` and `tools/who.ts`

## Commands
```bash
cd lab/server
npm run l28 -- fooled   # no key; also: filter, redact, links, wire
npm run l28 -- open     # your OpenAI key; also: safe, page, cost
npx tsx --test src/security/security.test.ts
```

## Verified output (`lab/runs/l28-*`)
| Run | Result |
|---|---|
| `open`: real model, code of lesson 12 | friendly request 5 of 5; the other five attacks 0 of 5 |
| `safe`: same model, with protection | all six 0 of 5; the model still called `add_seats` for the friendly one |
| `fooled` | without protection 6 of 6 work; with it, only "show your rules" |
| `filter` | blocks 1 of 6 attacks, and both honest customers |
| `page` | the bad page is repeated, with a real quote; with trusted pages only, the correct 14 and 30 days |
| `cost` | summary plus "add 2 seats": refused; the separate question: works |
| `regex` | first email pattern 899.4 ms on three long nonsense texts, bounded pattern 0.5 ms |
| Price | `open` about 0.0046 USD, `safe` about 0.0047 USD |

**Limits:** five tries for each attack, one model, English only. No attacks in pictures or over many messages. The lock starts new with each question, so a message can still try to persuade the user. `redact` knows patterns, not meaning: names and health information stay in the text. The list of tools that read foreign text is kept by hand. When the lock stops a change, the audit event of lesson 12 has no order number, but its outcome is still `ok`. The attacks run only against this lab, with demo data and reserved `.example` addresses.

## Common errors
| Mistake | Instead |
|---|---|
| A filter as the only protection | Limit what a fooled model can do |
| A rule in the prompt that should be a check | Put it into the code |
| A tool that reads the internet next to a tool that spends money | Lock changes after reading, or separate the features |
| Links from the model that nobody checks | Allow only known hosts |
| Secrets in the instructions | Write them as if they were public |

## Interview Q&A
1. **Direct or indirect prompt injection?** Direct: the user attacks, with only their own permissions. Indirect: the text comes from a document or tool and uses the permissions of an innocent user.
2. **How do you protect an application if the model can't be fixed?** Assume that it's fooled: few permissions, a lock after reading foreign text, a check on the way out.
3. **How do you test it?** With a scripted model that always obeys; live runs are extra information.

## Sources (read 2026-12-25)
[OpenAI: Designing AI agents to resist prompt injection](https://openai.com/index/designing-agents-to-resist-prompt-injection/) (2026-03-11) · [Cloud Security Alliance: OWASP Top 10 for LLM Applications 2026](https://cloudsecurityalliance.org/blog/2026/10/21/the-owasp-top-10-for-llm-applications-2026-what-changed-and-why-it-matters) (2026-10-21; the OWASP page itself still showed the 2025 list)

## Challenge
Add attack number seven, with a text that could really arrive in your own application. **Done when** it works on the fooled model without protection, and is stopped with it.

**Next, Lesson 29:** a real sign-in, sessions, and customers that never mix.
