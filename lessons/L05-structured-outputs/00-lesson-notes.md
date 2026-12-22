# Lesson 5 — Structured outputs, JSON Schema and runtime validation

| | |
|---|---|
| Module | M2 · Prompt Engineering and Structured AI |
| Prerequisites | Lessons 3 and 4; your own OpenAI key in `lab/server/.env` for the live runs |
| Verified on | 2026-12-23 (OpenAI structured outputs guide; Claude structured outputs schema rules; openai 7.80.0, @anthropic-ai/sdk 1.23.0) |
| Checkpoint | `ee9ccb4` |

## Objectives
1. Describe data with one schema and send it to the model. 2. Leave room for "I don't know". 3. Check every answer at runtime in one place. 4. Keep business rules in code.

## Acceptance criteria
- [x] Both adapters send the schema and pass every answer through `readStructured()`.
- [x] Cut-off, refused, unparsable and off-schema answers become `ProviderError('bad_output')` with a detail that never contains a value.
- [x] `applyRules()` forces approval for refunds and drops an order ID that isn't in the ticket.
- [x] 48/48 tests pass with no network and no keys; the Angular client builds.

## Concepts
- Valid JSON is not valid data: `"Bug"` is not `"bug"`.
- One Zod schema gives the TypeScript type, the JSON Schema and the runtime check.
- Strict mode: every property is required and extra ones are forbidden. Optional data is `nullable()`.
- The same limit can be a rule for one provider and a hint for the other (`maxLength`: the Claude SDK moves it into the description).
- A schema checks the shape. Truth and business meaning need code.

## Files (commit `ee9ccb4`)
`src/ai/structured.ts` · `structured.test.ts` · `openai.provider.ts` · `claude.provider.ts` · `src/triage/` · `src/prompts/ticket-triage.ts` · `scripts/l05-structured.ts` · `lab/client/src/app/app.ts`

## Commands
```bash
cd lab/server
npm test
npm run l05 -- schema       # no model call
npm run l05 -- rules        # no model call
npm run l05 -- raw          # 1 real call
npm run l05 -- cutoff       # 1 real call
npm run l05 -- missing 10   # 20 real calls
npm run l05 -- compare 5    # 90 real calls, under one cent
```

## Verified output (`lab/runs/l05-*`)
| Way | Valid JSON | Passes the schema | Right values | Avg in/out | 30 calls |
|---|---|---|---|---|---|
| A · "Reply in JSON" + field names | 30/30 | 1/30 | 1/30 | 157/102 | $0.001998 |
| B · careful prompt | 30/30 | 30/30 | 30/30 | 213/106 | $0.002233 |
| C · schema sent to the API | 30/30 | 30/30 | 30/30 | 247/96 | $0.002184 |

Missing data: every field required → 10× `billing`, `""`, `0`. With `other` and `null` → 10× `other`, `null`, `null`.
Costs are calculated from token usage and the prices checked on 2026-12-22.

**Limits:** six tickets, one model. One hostile ticket proves nothing about security.
**Unverified:** live Claude behaviour (no key) and a live refusal.

## Common errors
| Mistake | Instead |
|---|---|
| "It parses, so it's fine" | Check the values too |
| Every field required, no way out | `null` and `other` |
| `JSON.parse(text) as Triage` | A runtime check |
| A business rule in the prompt | A business rule in code |

## Interview Q&A
1. **Why validate if the schema is guaranteed?** Only finished answers are covered, providers enforce different parts, and your check survives a provider change.
2. **What can a schema not check?** Truth, and business meaning.
3. **How do you handle missing data?** Allow null and add a value like `other`; otherwise the model fills the gap.

## Challenge
Add `productArea` (allowed values plus `other`), explain it in `ticket-triage@2`, and add one rule: angry is never low priority. **Done when** a test proves the rule for both providers and the old snapshot is unchanged.

**Next, Lesson 6:** one interface, two providers.
