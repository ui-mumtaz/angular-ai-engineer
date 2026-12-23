# Packaging — Lesson 8: The Angular AI chat interface with Signals and RxJS

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE08-Angular-Chat.mp4` ({{RUNTIME}})
**Thumbnail:** `lessons/L08-angular-chat/thumbnail/AAE8_thumb.png` (1280×720, from `t_l08.html`)
**Thumbnail text:** "STOP BROKE MY CHAT" (three measured bugs in the old version)

## Title
Angular AI Engineer: Build an AI Chat with Signals & RxJS. Accessible and Tested | Lesson 8

## Tags
angular ai chat, angular signals, rxjs, signals vs rxjs, exhaustmap vs switchmap, angular chat component, streaming chat ui, angular accessibility, aria live region, role status, screen reader chat, keyboard navigation, aria-disabled, iscomposing, takeuntildestroyed, angular vitest, angular testing, chat ui angular, angular ai, angular ai engineer, full stack ai engineer, ai engineering course, llm interview questions, ai learning stack

## Description
I pressed stop in my own AI chat. The half sentence went back to the model as if it were finished, the keyboard focus was gone, and so was the note that said "not complete". It looked fine in every demo.

Lesson 8 of Angular AI Engineer builds the chat interface properly, with Angular signals and RxJS, for the mouse, the keyboard and the screen reader.

What you'll see, from runs on 23 December 2026:
• The old chat: up to 17 live region changes for one short answer. The new one: 2
• 64 pieces of text, but only 16 updates on the screen, so no buffer was needed
• Stop: the request closes, the focus stays, the half answer is left out
• 9 of 9 tests pass, without a model and without a network

🧱 In this lesson
• A state for every message, and one function that changes it
• Signals for what is true now, RxJS for what happens over time
• exhaustMap or switchMap, and why it matters here
• Enter, Shift+Enter, Escape, and keyboards for Hindi and Japanese
• One status line for screen readers, not a live region around the text

⚠️ Honest note: I counted changes in the page. I have not tested with a real screen reader yet, and I used one browser with short answers.

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint aa1eef3). Start with: cd lab/client, npm test

⏱️ Chapters
{{CHAPTERS}}

#Angular #RxJS #Accessibility #TypeScript #AIEngineering

## Pinned comment
⌨️ Put the mouse away and use your own chat for one minute. Where did the focus go after "stop"? Tell me below.
Your challenge: a copy button on every finished answer, and a test that proves it works with the keyboard and the status line.
Next: Lesson 9, history, retries and errors. 🔔

## Community post (AI Learning Stack only)
⌨️ You press "stop" in an AI chat, and half an answer stays on the screen. What should the next request send to the model?

🔹 Everything, with the half answer
🔹 Only the questions and finished answers
🔹 Only the last question
🔹 I never thought about it

Mine did the first one. Lesson 8 of Angular AI Engineer is live: the chat interface with Signals and RxJS.
