# Packaging — Lesson 7: Streaming with SSE, from the model to Angular

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE07-Streaming-SSE.mp4` (18:25)
**Thumbnail:** `lessons/L07-streaming-sse/thumbnail/AAE7_thumb.png` (1280×720, from `t_l07.html`)
**Thumbnail text:** "HALF AN ANSWER" (simulated broken connection; the old app showed it as finished)

## Title
Angular AI Engineer: Streaming AI Answers with SSE. Stop Button & Broken Connections | Lesson 7

## Tags
llm streaming, server sent events, sse angular, sse node express, openai streaming typescript, claude streaming api, angular streaming chat, fetch readablestream, abortcontroller, stop generating button, eventsource vs fetch, sse vs websocket, sse heartbeat, nginx x-accel-buffering, textdecoder stream, backpressure node, chat ui angular, angular ai, angular ai engineer, full stack ai engineer, ai engineering course, gpt-6-luna, llm interview questions, ai learning stack

## Description
A customer asks "is my refund approved?" The answer appears: "Your refund is not". And then the connection breaks. My server called it a success, and my screen showed it as the whole answer.

Lesson 7 of Angular AI Engineer streams an answer from the model, through a Node backend, into Angular, and makes every ending honest: finished, cut off, stopped or lost.

What you'll see, from runs on 23 December 2026:
• A 500-word answer: first words after 0.8 s with streaming, 5.1 s without (median of 5)
• A short answer, where streaming helps much less
• A wrong key that returned status 200, and the fix
• A real stop: 40 pieces, 1.5 seconds, model call closed
• One network chunk with 19 events inside
• A broken connection that Angular's dev proxy hid from the browser
• 77 of 77 server tests pass, with the real SDKs and a fake network

🧱 In this lesson
• Two events for every provider: delta and done
• Wait for the first event before you send the status
• A stop that travels from Angular to the model
• Limits for silence, heartbeats and slow readers
• A small SSE reader that survives any cut, even inside an emoji
• When not to stream

⚠️ Honest note: the broken connections are simulated, and the live Claude API was not called (real SDK, fake network). Five runs per case show a direction, not a benchmark.

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint 4144faf). Start with: npm run l07 -- failures

⏱️ Chapters
0:00 Half an answer, status 200
0:35 Lesson 7: streaming with SSE
1:09 Why stream? 0.8 s against 5.1 s
2:08 SSE in plain words
2:42 Why not WebSocket or EventSource
3:23 Model → backend → Angular
4:04 Two events, one ending
4:53 Status 200 for a wrong key, and the fix
6:41 Headers, buffering and empty lines
7:24 A stop button that stops the model
8:53 Silence: idle limits, heartbeats, slow readers
10:04 A network chunk is not an event
11:13 The Angular service
11:46 The break my browser never saw
12:56 An ending for every case
13:30 Backup provider, and when not to stream
15:26 Logs, tests and limits
16:15 Mistakes, interview questions, challenge
17:46 Recap and next: the Angular chat

#Angular #SSE #OpenAI #TypeScript #AIEngineering

## Pinned comment
✂️ Cut the connection in the middle of an AI answer in your own app. What does the user see? Tell me, I was surprised by mine.
Your challenge: a "try again" button that appears only when it can help, and never sends the broken answer back to the model.
Next: Lesson 8, the Angular chat interface. 🔔

## Community post (AI Learning Stack only)
✂️ A streamed AI answer breaks in the middle: "Your refund is not". What should the app do?

🔹 Hide the text and show an error
🔹 Keep the text and say it's not complete
🔹 Start again automatically
🔹 Nothing, the user will notice

Mine did the last one. Lesson 7 of Angular AI Engineer is live: streaming with SSE.
