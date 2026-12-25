# Lesson 26 — Voice: ask by speaking, and listen to the answer

| | |
|---|---|
| Module | M9 · Multimodal |
| Prerequisites | Lessons 4, 8 and 25; your own OpenAI key for the live runs |
| Verified on | 2026-12-25 (gpt-transcribe, gpt-realtime-2.1-mini, gpt-6-luna, OpenAI SDK 7, Angular 22, Edge 159) |
| Checkpoint | `1bcff15` |

## Objectives
1. Turn speech into text, with names that only you know. 2. Read an answer aloud, and check the words. 3. Record a question in Angular with respect for the user. 4. Find models that end before they stop.

## Acceptance criteria
- [x] No model in this lesson is on OpenAI's list of models that end (checked by a test and a date).
- [x] The recognized text lands in the input box; it's never sent automatically.
- [x] A reading that isn't word for word is not played.
- [x] The microphone is off after stop, after leaving the page, and after 60 seconds.
- [x] The button says "AI voice".
- [x] 13 new server tests, 5 new Angular tests, types clean.

## Architecture
`microphone → POST /api/voice/transcribe → text in the box → person checks and sends → chat → "Listen" → version for the ear → Realtime API → compare the words → WAV`

## Decisions
| Question | Choice | Why |
|---|---|---|
| Speech to speech, or text in the middle | text in the middle | it can be shown, corrected and checked |
| Reading model | `gpt-realtime-2.1-mini` over a WebSocket | the simple speech models end on 2027-01-06; this is the replacement on the official page |
| Codes ("O R D one zero four two") | our own function, only for our two formats | no second model, no guessing |
| Play at once or check first | check first | the full text must be known before anybody hears it |
| Read every answer aloud | no, only on a click | about 85 percent of the price of a round is the voice |

## Files (commit `1bcff15`)
`src/voice/models.ts` · `audio-file.ts` · `transcribe.ts` · `spoken-codes.ts` · `speak.ts` · `speakable.ts` · `voice.router.ts` · `client/src/app/voice/` · `scripts/l26-voice.ts` · `lab/media/l26/`

## Commands
```bash
cd lab/server
npm run l26 -- ending     # no key; also: ear
npm run l26 -- hear       # your OpenAI key; also: actor, check, clips, noise, silence, languages, whole, old
```

## Verified output (`lab/runs/l26-*`)
| Run | Result |
|---|---|
| `actor` | friendly instruction: 1 of 3 readings answered the text; strict instruction: 3 of 3 exact |
| `check` | 6 of 6 texts exact, also the text with an instruction in it |
| `hear-first` → `hear` | codes came as words, now `ORD-1042` and `E3086`; "Zemtrada" without hints, "Zentrada" with hints |
| `noise` | "Please don't cancel my flight." instead of "my plan"; "Fiftys, not fifty." |
| `silence` | empty text six times |
| `languages` | the text was right, but the language field said "en" for German and Hindi when we gave hints |
| `whole` | 4,884 and 4,739 ms; 0.00022 + 0.00006 + 0.00170 USD |
| `old` | gpt-4o-mini-tts still works today |
| `browser` | the real app in Edge with a sound file as the microphone: nothing sent before the click |

**Limits:** all clips are made by a model; no real people, accents or two speakers. The text that comes with the sound is made by the same model, so it isn't a proof for each sound. Only Edge was tested. The chat answer in `browser` doesn't use the help pages. No sign-in and no limit per user yet.

## Dates and prices (official pages, 2026-12-25)
| Model | Status |
|---|---|
| tts-1, tts-1-hd, gpt-4o-mini-tts | end 2027-01-06 |
| whisper-1, gpt-4o-transcribe, gpt-4o-mini-transcribe, gpt-4o-transcribe-diarize | end 2027-02-26 |
| gpt-transcribe | 0.0045 USD per minute, files up to 25 MB |
| gpt-realtime-2.1-mini | audio out 20 USD, text in 0.60 USD, text out 2.40 USD per 1M tokens |

## Common errors
| Mistake | Instead |
|---|---|
| A model from an old tutorial | Check the deprecations page, and keep the dates in a test |
| Sending the recognized text at once | Show it first |
| Trusting a realtime model to read | Strict instruction, and compare the words |
| Reading Markdown and links aloud | A separate version for the ear |
| A microphone that stays on | Stop on every way out, also after a late permission |

## Interview Q&A
1. **Why show the text before you use it?** The model writes clean sentences even when it didn't understand.
2. **What can go wrong when a realtime model reads a text?** It may answer it. Strict instructions, compare, and don't play a different text.
3. **How do you handle models that end?** A list with dates, and a test.

## Challenge
Keep the sound of an answer for a short time. The key is text + model + voice. **Done when** a second click makes no call, and a changed answer gets a new sound.

**Next, Lesson 27:** documents with scans, tables and charts.

## Sources (read 2026-12-25)
OpenAI: deprecations, pricing, speech to text, text to speech, realtime guides and model pages, usage policies.
