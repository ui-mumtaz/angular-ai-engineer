# Lesson 8 voiceover script — Angular AI chat interface with Signals and RxJS

Runs: `lab/runs/l08-*` (2026-12-23, gpt-6-luna, Angular 22.3). Code: commit `aa1eef3`. No real screen reader was used: the counts are changes in the page.

## Narration script

**[SCREEN: cold-stop]**

I ask my chat a question. The answer starts, and I press stop. On the screen, I have half a sentence. Then I ask my next question. And look at what my app sends to the model: the half sentence, as if the model had finished it. The model now believes that it said something that it never finished.

**[SCREEN: cold-three]**

And that was only the first problem. The stop button threw my keyboard out of the page. And the note that said "this answer is not complete" was gone after the next question. The chat looked fine in every demo. I only found this because I measured it.

**[SCREEN: brand-intro]**

Welcome to AI Learning Stack, and to lesson 8 of Angular AI Engineer.

**[SCREEN: title]**

Today we build the chat interface, with Angular signals and RxJS. It's a small component, but it has to be correct with a mouse, with a keyboard, and with a screen reader.

**[SCREEN: objectives]**

By the end, you'll be able to do four things. Give every message its own state. Decide what belongs in a signal, and what belongs in RxJS. Build a chat that works without a mouse, and that a screen reader can follow. And test all of that without a model, and without a network.

**[SCREEN: where-we-are]**

Let's see where we are. From lesson 7, we have a stream. It gives us pieces of text, and then exactly one ending: done, or an error. The service for that is finished, and we don't touch it today. What's missing is everything between that stream and the person who reads it.

**[SCREEN: old-code]**

This was my old component. A list of messages. A draft for the text that's still arriving. A flag for streaming. And one note for the whole chat. That's four signals, and they have to change together. Forget one of them once, and the screen is telling a story that isn't true.

**[SCREEN: before-run]**

So I measured the old version in the browser, with real answers. I pressed stop with the keyboard. Before that, the focus was on the stop button. After that, it was on the body of the page. In the next request, the half answer was included. And the note was gone.

**[SCREEN: root-cause]**

These look like three different bugs, but two of them have the same cause. The half answer and the missing note both come from one decision: the message didn't know how it ended. It was only a role and some text. So the app couldn't know it either.

**[SCREEN: state-list]**

Here's the fix. Every answer has a state. It's waiting, when we've asked, and nothing has come back yet. It's writing, while the text is arriving. And then it ends in exactly one way: complete, cut off by the length limit, blocked, unknown, stopped by the user, or failed.

**[SCREEN: state-type]**

In TypeScript, it looks like this. A question has a text. An answer has a text, a state, and a note. They're two different types, so a question can never be in the state "writing". And the note lives in the message that it belongs to. It can't disappear when something else happens.

**[SCREEN: waiting-writing]**

Why do we need waiting and writing, and not simply busy? Because the user sees two different things. While we wait, there's no text, so the screen says "thinking". That's the hint that we promised in lesson 7, when the server waits for the first event. When the first piece arrives, the hint goes away, and the text takes its place.

**[SCREEN: one-truth]**

Notice what's missing. There's no streaming flag any more, and there's no draft. If the last message is waiting or writing, then the chat is busy. We don't store that a second time, we calculate it. One fact, in one place.

**[SCREEN: apply-event]**

How does an answer change? With one small function. It takes the old answer and one event, and it returns a new answer. A piece of text is added at the end. Done sets the state. An error sets the state to failed, and keeps the text that's already there.

**[SCREEN: stop-event]**

And here's my favorite line. Stop is an event too. When the user presses the button, the answer gets a stopped event, exactly like it gets a done from the server. So there's no special case for stop. And special cases are where bugs like to live.

**[SCREEN: pure]**

This function knows nothing about Angular, and nothing about the network. You give it two values, and you get one back. That's why the tests for it are so short. If you take only one idea from today, take this one: keep the rules of your chat outside of the component.

**[SCREEN: example-stop]**

Let's go through one example. I ask about single sign on. The answer is waiting. A piece arrives: open settings. Now it's writing. I press stop. The state is stopped, the text is still there, and the note says that it's not complete. That's three events and three new answers, and the old ones were never changed.

**[SCREEN: history]**

The same goes for the question: what may the model see? One function decides that. All the questions go in. From the answers, only the ones that the model ended itself, or that reached the length limit. Stopped and failed answers stay on the screen, but they don't go back to the model.

**[SCREEN: history-why]**

Why do I keep the ones that were cut off by the limit? Because a user will often write: please continue. And then the model needs to see where it was. That's a product decision, and yours may be different. What matters is that it's written down in one place, and that a test protects it.

**[SCREEN: history-two-questions]**

After a stop, the model sees two questions in a row, without an answer between them. Is that a problem? In my run with OpenAI, it wasn't, and the second question got a normal answer. I haven't tried that with Claude itself, so it's on my list for the day when we have a key.

**[SCREEN: signals-or-rx]**

Now the question that every Angular developer asks: signals, or RxJS? In this chat, we need both, and the border is clear. A signal answers the question: what is true now? RxJS answers the question: what happens over time?

**[SCREEN: signals-side]**

The messages are true now. Whether we're busy is true now. The sentence for the screen reader is true now. The template reads these values at any moment, and it doesn't care how they got there. So they're signals.

**[SCREEN: rx-side]**

A stream of pieces happens over time. So does a click on stop, in the middle of it. So does a user who leaves the page. Here we need words like "ignore this while something is running", or "end this when that happens". RxJS already has those words, and they've been tested for many years.

**[SCREEN: store-signals]**

Both meet in one class, the chat store. First, the signals. The list of messages is private, and the outside only gets a version that it can read. Busy is computed. The announcement for the screen reader is computed too. Nobody else can change the list.

**[SCREEN: store-pipe]**

Then the pipe. Every question goes into a subject. Exhaust map starts an answer, and ignores new questions until that answer has ended. That's the rule of our chat: one answer at a time. With switch map, a second question would cancel the first answer. That's right for a search box, and wrong here.

**[SCREEN: store-answer]**

And this is one answer. We merge two sources: the stream from the server, and the stop events. We take events while they're pieces of text. The first other event is still included, and then everything ends. So done, error and stop all close the same door.

**[SCREEN: subscribe-once]**

Look at how often we subscribe: once, in the constructor. The component never sees a subscription, and it never has to clean one up. In the old version, I kept the subscription in a variable, and every method had to know about it. When you see that in your own code, it's often a sign that a pipe is missing.

**[SCREEN: unsubscribe]**

What happens when that door closes? The subscription to the stream ends. In lesson 7, we connected that to an abort. So the browser closes the request, our server sees it, and the call to the model stops. One small operator here, and the effect goes all the way back to the provider.

**[SCREEN: leave-page]**

There's one more way to end an answer: the user goes to another page. The store belongs to the component, so it's destroyed together with it. And take until destroyed ends the subscription. Without that line, a hidden answer would continue, and you'd pay for text that nobody will ever read.

**[SCREEN: template]**

With the state in order, the component is almost boring. And I mean that as a compliment. It shows one message component for each message. It has a box for the question, a send button, and a stop button. It has no rules of its own.

**[SCREEN: track]**

Look at the word track. We track each message by its ID, and not by its position. When a piece of text arrives, only the last message is a new object. All the old messages stay the same, so Angular doesn't have to draw them again. In a long conversation, that makes a difference.

**[SCREEN: batching-question]**

Now a question about speed. An answer arrives in many small pieces. Do we have to collect them first, so that Angular doesn't draw the page for every single one? I was ready to write a buffer for that. But first, I measured.

**[SCREEN: batching-run]**

The first answer came in 64 pieces. The conversation on the screen changed 16 times. Pieces that arrive close together end up in one update, because Angular doesn't draw at every signal change. It waits a moment, and then draws once. So I didn't write the buffer.

**[SCREEN: batching-limit]**

That's true for this chat, with plain text and short answers. If you turn every piece into formatted text, with colored code, then each update costs a lot more. Measure it again with your own app. But don't solve a problem that you haven't seen yet.

**[SCREEN: plain-text]**

Speaking of formatted text: you'll see two stars around some words in my chat. That's Markdown, and I show it as plain text on purpose. Text from a model is text from outside, like a comment from a stranger. Angular shows it as text, and it never runs as HTML. There's a test for that.

**[SCREEN: markdown]**

If you want bold words and lists, use a Markdown library, and let Angular clean the result before it goes into the page. And never use bypass security trust HTML for a model's answer. The name is already a warning. We come back to this in the security module.

**[SCREEN: colour]**

And a small thing about color. My notes are yellow, but the color is never the only sign. The words say it too: stopped, this answer is not complete. Some people can't see the difference between yellow and white, and in bright sunlight, you can't either.

**[SCREEN: keyboard-title]**

Next, the keyboard. Many people never use a mouse. Some can't, and some are simply faster without it. A chat is mostly typing, so the hands are already there. What do they expect?

**[SCREEN: keys]**

Enter sends. Shift and Enter makes a new line. Escape stops the answer. And we write that below the box, because a shortcut that nobody knows about doesn't help anyone. The text is connected to the box, so a screen reader can read it too.

**[SCREEN: composing]**

And here's a detail that's easy to miss. If you write Hindi or Japanese, your keyboard often builds a word in several steps, and Enter confirms the word. In many chats, that Enter sends half a message. The browser tells us with a flag called "is composing". So we check it, and we leave that Enter alone.

**[SCREEN: keep-draft]**

What if you press Enter while an answer is still arriving? Then nothing is sent, and your text stays in the box. That sounds small. But if the app empties the box and ignores the question, your user has to type everything again. And they'll remember that.

**[SCREEN: focus-lost]**

Now the lost focus. In the old version, the stop button was removed from the page when the answer ended. But it had the focus. When the element with the focus disappears, the browser has no good place for it. So it falls back to the body, and a keyboard user has to start from the top.

**[SCREEN: focus-fix]**

The fix is simple: both buttons stay. When stop has nothing to do, we mark it with ARIA disabled, and a click on it does nothing. We don't use the normal disabled attribute here, because a disabled button can lose the focus as well. Nothing disappears, so nothing gets lost.

**[SCREEN: scroll]**

One more thing that everyone knows. You scroll up to read something again, and the chat pulls you back down with every new word. So we follow the text only if you're already at the bottom. If you've scrolled up, we leave you there. When you send a new question, we follow again.

**[SCREEN: sr-title]**

And now the part that most chats forget. What does a person hear, who can't see the screen? For this, the web has live regions. You mark a part of the page, and when its text changes, the screen reader says it, without moving the focus.

**[SCREEN: sr-old]**

My old chat had one. The whole conversation was a live region. That sounds right, and I thought it was right. But then I counted. For one short answer, that region changed 16 times, then 13, and then 17. Every change is a possible announcement, in the middle of a sentence.

**[SCREEN: sr-idea]**

Think about how you'd do it as a person. A friend can't see your screen, and asks you what's happening. You don't read out every word as it appears. You say: it's answering. And when it's done, you read the answer. That's two sentences, and not seventeen.

**[SCREEN: sr-status]**

So that's what we build. The conversation isn't a live region any more. Next to it, there's one small line with the role "status". You can't see it, but a screen reader can. It's in the page from the beginning, because a region that appears together with its text is often missed.

**[SCREEN: announce]**

What does it say? While we wait, and while the text is arriving: the assistant is answering. At the end, a short answer is read out. For a long one, it only says that the answer is ready, and how many words it has. And if something went wrong, it says the note.

**[SCREEN: sr-long]**

Why not read a long answer? Because an announcement can't be paused, and you can't go back one line. In the conversation itself, you can. Every message has its own heading, so a screen reader user can jump from message to message, and read at their own speed.

**[SCREEN: sr-focus]**

Should we move the focus to the answer when it's ready? I decided against it. Maybe the user is already writing the next question, and then we'd take the keyboard away in the middle of a word. The status line tells them that the answer is there. When they go there is their decision.

**[SCREEN: after-run]**

Here's the same measurement with the new version. Three answers with more than 60 pieces each, and the status line changed 2 times for each of them. After stop, the focus is still on the stop button. The next request has both questions, and no half answer. And the note is still there, under its own message.

**[SCREEN: before-after]**

Before and after, next to each other. The live region: up to 17 changes, now 2. The focus after stop: lost, now kept. The half answer: sent to the model, now left out. The note: gone after the next question, now part of the message.

**[SCREEN: tests-setup]**

How do we make sure that it stays like that? With tests, and without a model. We give the component a fake stream service. The test decides when a piece arrives, when the stream ends, and when it breaks. So we can test the moment in the middle, and that's where all the bugs were.

**[SCREEN: test-code]**

This is the test for stop. We write a question, and press Enter. Half an answer arrives. We put the focus on stop, and click it. Then we check three things: the request is closed, the focus is still there, and the next request doesn't contain the half answer.

**[SCREEN: tests-run]**

There are 9 tests, and they all pass. Three are for the rules, without Angular. Six are for the real component, with real key events. And they need only a few seconds, so there's no excuse to skip them.

**[SCREEN: test-not]**

And what don't I test? The colors, the exact place of a button, or the words of the model. Those change all the time, and a test for them only makes noise. I test the promises: what's sent, what's stopped, what's announced, and where the focus is.

**[SCREEN: honest-limits]**

So what's still not tested? I counted changes in the page, and that's not the same as listening. I haven't tested this with a real screen reader yet, and you should, before your users do. Every screen reader behaves a little differently. And I tested in one browser, with short answers.

**[SCREEN: try-it]**

You can do a first test in five minutes, with no extra software. Windows has Narrator, and a Mac has VoiceOver. Turn it on, close your eyes, and ask your own chat a question. You'll learn more from that than from any checklist.

**[SCREEN: mistakes]**

These are the mistakes I'd look for in a review. A flag that repeats something you already know. A note that belongs to the whole chat, and not to a message. A button that disappears while it has the focus. A live region around text that's still being written. And half an answer in the history.

**[SCREEN: interview-1]**

Interview questions. Question one: when do you use signals, and when do you use RxJS? Signals for the state that the template shows. RxJS for things that happen over time: streams, cancelling, and one after the other. In a chat, RxJS receives the events, and a signal holds the result.

**[SCREEN: interview-2]**

Question two: exhaust map or switch map, for sending a question? Exhaust map, because a second question must not cancel the answer that's running. Question three: how do you make a streaming answer accessible? Not with a live region around the text. With one status line that says when it starts, and what came out.

**[SCREEN: challenge]**

Your challenge. Add a copy button to every finished answer. It must work with the keyboard, the status line has to say "copied", and it must not appear while the answer is still being written. You're done when a test proves all three.

**[SCREEN: checkpoint]**

You'll find the checkpoint in the course repository. Go to the client folder, and run the tests first. They don't need a key. To talk to a real model, start the server with your own OpenAI key, and then the client.

**[SCREEN: recap]**

Let's recap. Every message knows its own state. Signals hold what's true now, and RxJS handles what happens over time. Stop is an event like all the others. Nothing with the focus may disappear. And a screen reader needs two good sentences, not every word.

**[SCREEN: next]**

Next, lesson 9: history, retries, and errors. What happens when you reload the page? When is it safe to try again? And how long can a conversation get, before it's too much for the model? We'll build on exactly this store.

**[SCREEN: brand-ending]**

If this lesson helped you, give it a like, subscribe to AI Learning Stack, and ask your questions in the comments. I'll see you in lesson 9.

---
