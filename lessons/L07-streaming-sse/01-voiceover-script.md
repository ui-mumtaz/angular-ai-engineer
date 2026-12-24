# Lesson 7 voiceover script — Streaming with SSE: model, backend, Angular

Runs: `lab/runs/l07-*` (2026-12-23, gpt-6-luna). Code: commit `4144faf`. The live Claude API was not called: Claude's side uses Anthropic's real SDK with a fake network.

## Narration script

**[SCREEN: cold-half]**

A customer asks: is my refund approved? The answer starts to appear. Your refund is not. And then, nothing. No more words, no error, no warning. Is it not approved? Not possible? Not ready until Friday? The customer can't know. And my app didn't know either.

**[SCREEN: cold-why]**

I caused that break on purpose, with a test connection that stops in the middle. My server called it a success, and my screen showed half a sentence as if it were the whole answer. Streaming is easy to start. Ending it honestly is the real work. Today, we do both.

**[SCREEN: brand-intro]**

Welcome to AI Learning Stack, and to lesson 7 of Angular AI Engineer.

**[SCREEN: title]**

Streaming: from the model, through our backend, and into Angular. In short: how to show an answer while it's still being written, and how to be honest when it doesn't finish.

**[SCREEN: objectives]**

By the end, you'll be able to do four things. Send an answer from the model to the browser, piece by piece. Give the user a stop button that really stops the model. Notice every broken connection, even a silent one. And make sure that half an answer never looks like a whole one.

**[SCREEN: why-stream]**

Why do we stream at all? Because of the wait. A model writes its answer piece by piece anyway. Without streaming, we collect all the pieces on the server, and the user looks at a spinner until the last one is there. With streaming, the user starts to read while the model is still writing. You know this from every chat app you've used this year.

**[SCREEN: speed-long]**

I measured it. I asked for a refund guide of about 500 words, 5 times with streaming and 5 times without. Without streaming, the typical wait was 5.1 seconds. With streaming, the first words were there after 0.8 seconds. That's the difference between "it's working" and "is it broken?"

**[SCREEN: speed-short]**

But look at a short answer. First words after 1.4 seconds with streaming, and 2.2 seconds for the full answer without it. That's a small win. And in one of the 5 runs, streaming was even slower. So streaming doesn't make the model faster. It makes the waiting shorter, and it helps most when answers are long.

**[SCREEN: sse-what]**

How do the pieces travel? We use server sent events, or SSE. The name sounds big, but the idea is small. It's one normal HTTP response that stays open. The server writes a little text, waits, and writes some more. Every message ends with an empty line.

**[SCREEN: sse-frame]**

This is one message. The first line gives the type of the event. The second line holds the data, and we send it as JSON. Then an empty line, and that's the end of the message. You can read it with your own eyes, and that makes it very pleasant to debug.

**[SCREEN: websocket]**

Why not a WebSocket? A WebSocket is a connection in both directions, and that's great for a game or a shared document. But a chat answer goes one way: from the server to the browser. The question is a normal request, and the answer is a normal response. So all the usual parts keep working: status codes, sign in, and logs.

**[SCREEN: eventsource]**

The browser has a built in reader for this, called EventSource. We don't use it here, for two reasons. It can only send a GET request, and our question belongs in the body of a POST. And when the connection breaks, it connects again by itself. For news, that's nice. For a model call, it could mean that you pay for the same question twice.

**[SCREEN: three-hops]**

So here's the full picture. The model sends pieces to our backend. The backend translates them, and passes them on to Angular. Angular puts them on the screen. That's 3 programs and 2 connections, and each of those connections can break by itself. Keep this picture in mind, because the rest of the lesson is about it.

**[SCREEN: vendor-events]**

First, the model side. OpenAI and Claude both stream, but with different events. OpenAI sends a text delta, and at the end, response completed. Claude starts a message, sends the text in small pieces, then the reason why it stopped, and then message stop. Same idea, different words. You know this from lesson 6.

**[SCREEN: model-events]**

So our contract has only 2 events. Delta means: here's a piece of text. Done means: this was everything, and here's why the model stopped. And one rule makes it strong: every stream has exactly one done, at the end. If something goes wrong, the adapter throws an error. There's no third way.

**[SCREEN: sdk-quiet]**

And that rule matters more than I expected. When the connection to the provider just ends, both SDKs finish the loop quietly. No error. Your code simply runs on to the next line. That's how my half sentence became a success.

**[SCREEN: throw-code]**

The fix is one line after the loop. When the final event arrives, we return. So if we ever get past the loop, the final event is missing, and we throw. Either we stopped it ourselves, or the provider broke. In both cases, it's not a finished answer.

**[SCREEN: before-key]**

Now our own backend. Here's another thing I found in my old code. With a wrong key, the browser got status 200, and an error message inside the stream. Every dashboard would have counted that as a success. Why did it happen? Because the server opened the stream first, and called the model after that.

**[SCREEN: status-once]**

An HTTP status is sent once, at the very beginning. After that, you can't change it. So the trick is to wait. We don't send anything until the first event from the model has arrived. If there's an error before that, we can still answer with a real error status.

**[SCREEN: send-code]**

In the code, it looks like this. We go through the events. When the first one arrives, and the headers aren't sent yet, we send status 200 and the headers. Then we write the event. If something fails, we ask the same question: are the headers out? If not, a normal error. If they are, one error event at the end of the stream.

**[SCREEN: after-key]**

And the result: the wrong key is now a 502, with the same safe error as in lesson 3. The broken connection is still a 200, because some text was already on its way. But now it ends with an error event, and the browser knows that the answer isn't complete.

**[SCREEN: wait-price]**

Waiting for the first event has a small price, and I'd rather tell you now. Until the model starts, the browser doesn't even know that the request was accepted. So the screen shows its own hint the moment the user presses send. That hint comes from Angular, and not from the server.

**[SCREEN: one-end]**

So this is the promise to the browser. Pieces of text, and then exactly one ending: done, or error. And if neither of them arrives, that also tells us something: the connection itself broke. Three cases, and the screen can explain every one of them.

**[SCREEN: headers]**

There are 3 headers to know. The content type, text event stream. Cache control, so that nobody stores or changes the stream on the way. And X Accel Buffering, set to no. It tells an nginx server in front of your app not to collect the pieces. If your stream works on your laptop, and arrives in one big block on the server, look there first.

**[SCREEN: json-lines]**

A small detail that saves you a strange bug. An empty line ends a message. So what if the model writes an empty line, between two paragraphs? If you send raw text, your message is cut in two. We send JSON, and JSON writes a line break as two harmless characters. There's a test for exactly that.

**[SCREEN: stop-question]**

Next, the stop button. The user has seen enough, and presses stop. What has to happen? The easy version hides the text. That looks right, and it even feels fast. But behind the screen, the model keeps writing, and you keep paying for words that nobody will read.

**[SCREEN: stop-chain]**

A real stop travels all the way back. Angular ends its request. The backend sees that the connection is closed, and gives that signal to the SDK. The SDK closes the connection to the model. Three steps, and if one of them is missing, the button is only decoration.

**[SCREEN: stop-code]**

On the server, that's an abort controller and one line. When the response closes, abort. And we pass that signal down, through the chat service, into the adapter. The same line covers the user who closes the tab, or whose train goes into a tunnel. For the server, all of them have left.

**[SCREEN: stop-run]**

Here's a real run. I asked for a guide of 400 words, and pressed stop shortly after the first ones. The log says: 40 pieces, one and a half seconds, stopped by browser. The test goes one step further. It checks that the connection to the provider is really closed, for both adapters.

**[SCREEN: stop-bill]**

And what does a stopped answer cost? Honestly, I don't know the exact number. The usage comes with the last event, and after a stop, there's no last event. The input was read, and some words were written, so don't call it free. Write stopped answers to the log, and compare them with your bill.

**[SCREEN: silence]**

The next problem is silence. The connection is open, but nothing arrives. A normal deadline doesn't fit here. If you allow 20 seconds in total, you cut off a long answer that was perfectly healthy. So we don't limit the whole answer. We limit the silence.

**[SCREEN: idle-code]**

Our chat service has 2 limits. The model has 30 seconds to send its first event. After that, it has 15 seconds for each next one. Every event starts the clock again. If the clock runs out, we stop the model call, and the user gets a clear message, with the option to try again.

**[SCREEN: heartbeat]**

Then there's the space between our server and the browser. Many proxies close a connection when it's quiet for too long. So every 15 seconds, the server sends a heartbeat: a line that starts with a colon. The browser's reader ignores it. But for everything on the way, it's a sign of life.

**[SCREEN: backpressure]**

And the opposite problem: the reader is slower than the model. A phone with a bad connection, for example. Then the unsent text piles up in the memory of your server. Node tells you when that happens, because write returns false. So we wait until the buffer is empty again, and then we go on.

**[SCREEN: chunk-not-event]**

Now the browser side. Here's the mistake I see most often. You read a piece from the network, and treat it as one event. But a network chunk isn't an event. In one of my real runs, a single chunk held 19 events. And on another day, one event can arrive in two halves.

**[SCREEN: emoji]**

It can even be cut inside a character. An emoji is 4 bytes long. If the cut is in the middle, and you decode each part alone, you get these little question marks. The text decoder has a stream option for this. It keeps the first half, and waits for the rest.

**[SCREEN: parser-code]**

So the reader does three things. It decodes with the stream option. It adds the text to a buffer, and cuts it at every empty line. And it puts the last part back, because it may not be complete. Then it reads every full message. It's about 20 lines, and you write them once.

**[SCREEN: parser-test]**

How do you test that? Cut the same stream into chunks of 1 byte. Then 2 bytes, then 3, up to the whole thing in one piece. The same events must come out every time. This test needs no network, no browser, and no model. And it includes an emoji, and a few words in Hindi.

**[SCREEN: observable]**

In Angular, a service turns the stream into an observable. Each event is one value. When the component unsubscribes, the request is aborted, and that's our stop button. So the stop button in the component is one line: unsubscribe.

**[SCREEN: lost-line]**

And look at the end of the loop. If the stream ends, and nobody said done or error, the service adds an event by itself: the connection was lost, this answer is not complete. It's the same idea as in the adapter. A missing ending is an ending too, and it needs a name.

**[SCREEN: proxy-hang]**

I thought I was finished. Then I tried it in the real browser, and cut the connection. The screen just waited. Five seconds, ten seconds, 15 seconds. The cursor was blinking, as if the model was still thinking. But the server was long gone.

**[SCREEN: proxy-why]**

Why? Angular's development server sits in the middle, as a proxy. I asked the backend directly, and the break was visible after half a second. Through the proxy, it never arrived. The proxy kept the browser's side open, with nothing behind it. Something similar can happen with other programs on the way.

**[SCREEN: browser-limit]**

So the browser needs its own limit for silence. Every chunk that arrives starts the clock again, and that includes the heartbeats. So a slow model is fine, because the server keeps saying: still here. But after 40 seconds with nothing at all, we end the request, and say that the connection was lost.

**[SCREEN: numbers-fit]**

These numbers belong together. The model gets 30 seconds to start. The heartbeat comes every 15 seconds. And the browser waits for 40, so it always waits longer than the server. If you turn that around, the browser gives up on answers that were just about to arrive.

**[SCREEN: ui-result]**

And this is the screen now, with the same broken connection. Your refund is not. And right below it: the connection was lost, this answer is not complete. The text stays, because the user has already read it. But nobody will take it for a full answer.

**[SCREEN: endings-table]**

Here are all the endings in one place. Complete: we say nothing. Cut off by the length limit: we say so. Blocked by the provider: we say so. Stopped by the user: not complete. Lost connection: not complete, please try again. One short note for each of them, and that's all it takes.

**[SCREEN: fallback-stream]**

In lesson 6, I left something open: the backup provider for streams. Now we can add it, with one limit. Before the first word, the second provider may step in, and the user doesn't notice. After the first word, it's too late, because another model can't finish the sentence of the first one.

**[SCREEN: fallback-test]**

The test shows both sides. First, Claude is down before the first word. The backup answers, and the user sees one complete text. Then, Claude breaks after one word. The backup stays out of it, the word stays on the screen, and the stream ends with an error. That's less comfortable, but it's true.

**[SCREEN: no-auto-retry]**

And please don't start again automatically in the middle of an answer. The text would jump, and the second answer may say something different. For a customer who is worried about their money, that's the last thing they need. Show what you have, say that it isn't complete, and offer a button. The user decides if it's worth a second try.

**[SCREEN: structured-stream]**

When shouldn't you stream? When code reads the answer. Our ticket triage returns an object, and half an object can't be checked. So triage stays as it was, with one complete response. The same goes for anything that starts an action. First check the whole answer, and then act.

**[SCREEN: unsafe-early]**

There's one more price. With streaming, the user sees words before anybody can check the full answer. If the provider blocks it halfway, the first half was already on the screen. So if your text has to be checked before people see it, streaming is the wrong choice.

**[SCREEN: where-used]**

A few examples from daily work. A chat with a customer: stream it. A long summary for a colleague: stream it. A draft reply that an agent reads and then edits: stream it, but switch on the send button only when the answer is complete. A category for the ticket list: don't stream it. A report that runs at night: don't stream it either, because nobody is watching.

**[SCREEN: logs]**

What goes into the log? One line for each answer. The time to the first text, the number of pieces, the total time, and how it ended. For streaming, the first number is the one your users feel. And as always, no question and no answer text in the log.

**[SCREEN: tests]**

There are 13 new tests on the server, 77 in total, and they all pass. For both providers, they check the text, the ending, the dropped connection, the silent model, and the user who leaves. Real SDKs, and a fake network, because you can't ask a live model to break in the middle.

**[SCREEN: honest-limits]**

What did we not prove? 5 runs for each case show a direction, and not a guarantee for your users. I still haven't called Claude itself, because there's no key in this lab. And I tested one proxy, the one on my own machine. Test yours too, with a real cut.

**[SCREEN: mistakes]**

These are the mistakes I'd look for in a review. A stream that can end without saying why. Status 200 for a call that never worked. A stop button that only hides the text. A network chunk that's treated as an event. And no limit for silence in the browser.

**[SCREEN: interview-1]**

Interview questions. Question one: why server sent events, and not a WebSocket? Because the answer goes in one direction, over a normal HTTP response. Status codes, sign in, and logging keep working. A WebSocket is worth it when both sides send at any time.

**[SCREEN: interview-2]**

Question two: the user presses stop. How do you make sure that the model stops too? The browser aborts the request, the server sees the closed connection, and passes an abort signal to the SDK. And a test proves it. Question three: how do you find a stream that broke? Every stream must end with done or error. If both are missing, or it's silent for too long, it's broken.

**[SCREEN: challenge]**

Your challenge. Add a "try again" button that appears only when an error says it can help. It sends the same question again, and the broken answer must not be sent to the model as part of the history. You're done when you can cut the connection, press the button, and get one complete answer.

**[SCREEN: checkpoint]**

The checkpoint is in the course repository, with every run from today. Start with the failures command, and then chunks. They don't call a model, so you don't need a key. For speed and stop, you need your own OpenAI key, and they make real calls.

**[SCREEN: recap]**

Let's recap. Streaming makes the waiting shorter, not the model faster. Wait for the first event before you send a status. A stop has to reach the model. Limit the silence, on the server and in the browser. And every stream ends with a reason that the user can see.

**[SCREEN: next]**

Next, lesson 8: the Angular chat interface. We'll use this stream to build a real chat, with signals, a clean state for every message, and a screen that also works well with a keyboard and a screen reader.

**[SCREEN: brand-ending]**

If this lesson helped you, give it a like, subscribe to AI Learning Stack, and ask your questions in the comments. I'll see you in lesson 8.

---
