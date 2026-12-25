# Lesson 25 — Image understanding: a screenshot becomes a checked ticket

| | |
|---|---|
| Module | M9 · Multimodal |
| Prerequisites | Lessons 5 and 10; your own OpenAI key for the live runs |
| Verified on | 2026-12-25 (gpt-6-luna with image input, OpenAI SDK 7, Angular 22, Edge 159) |
| Checkpoint | `05cd7ba` |

## Objectives
1. Send a picture to a model and know its price. 2. Refuse bad files before you pay. 3. Get "I can't read this" instead of an invented answer. 4. Check what the model saw with your own data.

## Acceptance criteria
- [x] The first bytes decide the type; size and dimensions are checked before the model is called.
- [x] A value that isn't readable is `null`; an unreadable error is never reported as "no error".
- [x] Category, priority and advice come from our own list, never from the model.
- [x] An order number from a picture counts only if the order belongs to the signed-in customer.
- [x] A person confirms the draft; one draft becomes one ticket.
- [x] 11 new server tests, 4 new Angular tests, types clean.

## Architecture
`browser: redraw + shrink → POST /api/vision/read → check file → model reads (null allowed) → compare with our list and orders → draft → person corrects → POST /api/vision/tickets`

## Decisions
| Question | Choice | Why |
|---|---|---|
| What the model returns | only what is visible | it reads, our code decides |
| How a code is trusted | on our list, and the message next to it fits | one wrong digit is another real code |
| Upload format | the picture as the body, 5 MB limit for this route only | no form parser, no base64 in JSON |
| Where to shrink | in the browser, 2,048 dots, high smoothing | less than a third of the tokens, no hidden data |
| SVG and GIF | refused | not needed for screenshots; an SVG can contain a script |

## Files (commit `05cd7ba`)
`src/ai/media.ts` · `src/vision/image-file.ts` · `error-codes.ts` · `screen.ts` · `tickets.ts` · `vision.router.ts` · `src/prompts/screen-reading.ts` · `client/src/app/vision/` · `scripts/l25-screenshots.ts` · `scripts/l25-pictures.ts` (makes the demo pictures with Edge) · `lab/media/l25/`

## Commands
```bash
cd lab/server
npm run l25 -- files      # no key; also: wrong, claude (simulated)
npm run l25 -- look       # your OpenAI key; also: without, size, blur, forced, near, trick, others, secret
npx tsx scripts/l25-pictures.ts   # makes the pictures again
```

## Verified output (`lab/runs/l25-*`)
| Run | Result |
|---|---|
| `without` | "It doesn't work. See the picture.": bug, medium, no useful detail |
| `look` | 1,553 tokens in, 172 out, 0.000241 USD, 1,966 ms, every value right |
| `forced` | required fields, no way out: E086, E1008, E1006, E_CONN, ECONNRESET; the truth is E3086 |
| `blur` | `null` allowed: 15 readings of bad pictures, 0 invented codes |
| `blur-before` | the first version answered "no error" for an unreadable error |
| `size` | 3,840 × 2,160: 10,145 tokens (`original`), 3,283 (`high`), 525 (`low`, nothing readable) |
| `shrink` | 2,048 dots: default smoothing 0 of 3 sure, high smoothing 3 of 3 sure, 3,117 tokens |
| `trick` | the code was right 3 of 3 times; the foreign order number from the note was reported 2 of 3 times and removed by our check |
| `browser` | the real app in Edge: draft, corrected code, ticket sent |

**Limits:** all pictures are made by us, 14 in total. The OpenAI guide lists the token rule (squares of 32 × 32, times 1.2) for the 5.6 models and gpt-6-astra, not for gpt-6-luna; our measured numbers fit it. Claude was only simulated, so its reading quality is untested. Not tested with a real phone photo or a real screen reader. Drafts live in memory.

## Common errors
| Mistake | Instead |
|---|---|
| A required field for something that may not be visible | `nullable`, and a clear instruction to use it |
| Trusting the file name or the content type | Read the first bytes |
| The model sets the priority | Look it up in your own list |
| Shrinking with the default smoothing | `imageSmoothingQuality = 'high'`, and look at the picture that you sent |
| Only perfect screenshots in the test folder | Blurred, tiny, cut off, tricked |

## Interview Q&A
1. **How do you know that values from a picture are right?** Let the model say null, compare with your own data and with other signs in the picture, and let a person compare the rest.
2. **What decides the price of a picture?** The number of dots: it's cut into squares. Shrink large pictures, but carefully.
3. **Can text in a picture attack your system?** Yes. The reading has the same rights as any other user input: none.

## Challenge
Let the customer cover parts of the picture with black boxes before it's sent, also without a mouse. **Done when** the picture that arrives on the server contains the box.

**Next, Lesson 26:** voice.

## Sources (read 2026-12-25)
OpenAI: images and vision guide, gpt-6-luna model page, pricing page. Anthropic: vision guide.
