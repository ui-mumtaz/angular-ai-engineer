# Lesson 9 voiceover script — History, cancellation, retries, loading and error states

Runs: `lab/runs/l09-*` (2026-12-24, gpt-6-luna, Angular 22.3). Code: commit `907ab50`. No real screen reader was used.

## Narration script

**[SCREEN: cold-eleven]**

My chat works perfectly. I ask 10 questions, and I get 10 good answers. Then I ask question 11, and it fails. I ask again, and it fails again. And it will never answer in this conversation again. Nobody attacked it, and nothing was down. The user simply talked to it for a little too long.

**[SCREEN: cold-demo]**

No demo shows you this, because a demo has three questions. Real users have more. They talk for a long time, they reload the page, and they lose their connection. Today we make our chat ready for them.

**[SCREEN: brand-intro]**

Welcome to AI Learning Stack, and to lesson 9 of Angular AI Engineer.

**[SCREEN: title]**

Today is about everything that happens around a good answer. The history, the waiting, the errors, and the second try. It's the part that users remember when it's missing.

**[SCREEN: objectives]**

By the end, you'll be able to do four things. Keep a conversation alive, however long it gets. Bring it back after a reload, without a lie on the screen. Add a second try that helps, and doesn't make things worse. And write error messages that tell people what to do.

**[SCREEN: where-we-are]**

From lesson 8, we have a chat where every answer has its own state. Waiting, writing, and then one ending. We keep all of that. Almost everything today is one more event, or one more field, on top of it. That's the reward for a clean state.

**[SCREEN: before-run]**

Let's look at question 11. I ran a normal conversation against our own server, with the real SDK and a fake network. Questions 1 to 10 are fine. Then comes status 400, a bad request. And the message says something about the body. No user can do anything with that.

**[SCREEN: root-cause]**

What happened? At the very beginning of this course, I added a limit: 20 messages for each request. It was meant to protect the server. But every question sends the whole conversation again. After 10 questions and 10 answers, the next one makes 21. And from then on, every request is too big.

**[SCREEN: second-limit]**

There was a second limit, and it's worse. Each message could have 4,000 characters. That's plenty for a question. But the model's own answers are sent back as well. In my test, one long answer was enough, and the very next question was refused. Our own answer broke our own chat.

**[SCREEN: poisoned]**

I call this a poisoned history. One message in the list can't be sent, so nothing after it can be sent either. When you see a chat that's broken until you start a new one, that's often the reason. Remember this, because it's easy to build, and hard to find.

**[SCREEN: why-resend]**

Why do we send everything again? Because the model remembers nothing between two calls. We saw that in lesson 2. If it should know what you said before, that has to be in the request. So a longer conversation means a bigger request, and more input tokens that you pay for, every single time.

**[SCREEN: three-options]**

So what do we do with a long conversation? There are three usual ways. Refuse it, and that's what we had. Send only the newest part. Or let a model write a summary of the old part. A summary keeps more, but it costs another call, and it can be wrong. We start with the newest part.

**[SCREEN: recent-code]**

The function is called recent, and it lives on the server. We start with the last question, and it always stays. Then we go back in time, and take one more message, as long as it fits into 24,000 characters. Everything before that is left out.

**[SCREEN: recent-detail]**

One detail. If the first message that we keep is an answer, we drop it as well. An answer without its question only confuses the model. So the list always starts with something that the user said. That's one line of code, and one test.

**[SCREEN: chars-or-tokens]**

Why characters, and not tokens? A model counts in tokens, and in lesson 2 we counted them exactly. But that needs a call for every request. Characters are only a rough limit. In English, a token has about 4 of them. In Hindi, it's often fewer. So I stay far below the real limit, and then rough is good enough.

**[SCREEN: memory-run]**

And what does the model lose? I tried it with a real model. The user says that their workspace is called Bluebird. Two questions later, they ask for the name. With the complete history, the answer is Bluebird. With a history that was cut, the model says that it can't see the name.

**[SCREEN: memory-tokens]**

That's an honest answer, and I was happy to see it. But don't count on it, because another model might guess. Look at the price as well: 92 input tokens for the complete list, and 56 for the short one. So every limit is a trade. You save money, and the model forgets.

**[SCREEN: tell-user]**

So we tell the user. When the server leaves something out, it adds one word to the last event: trimmed. And the screen says: this conversation is long, the assistant no longer sees its oldest messages. Now the user understands why it forgot the name, and they can simply say it again.

**[SCREEN: limits-server]**

The server still has limits, because a public address needs them. But now they fit the way people talk. The browser sends its newest 40 messages, and the server accepts 40. A question can have 4,000 characters, and an answer 20,000. The last message has to be a question.

**[SCREEN: too-long]**

And if somebody pastes a text that's too long? The old chat would have sent it, and the history would have been poisoned. Now the text stays in the box, and a line below says how many characters it has, and how many are allowed. The best error is the one that never leaves the browser.

**[SCREEN: trust-history]**

A short word about trust. The history comes from the browser, so a user can change it. They can even invent an answer, where the assistant promises them a refund. For the text of a chat, that's harmless. But never let a real action depend on it. In module 4, the server checks every action by itself.

**[SCREEN: after-run]**

Here's the same conversation after the change. 20 questions, 39 messages, and every request is fine. The conversation with the long answer goes on too. And there's a test with 39 messages of 4,000 characters each. The model gets the newest 5, and the browser learns that the rest is missing.

**[SCREEN: reload-title]**

The next problem is the reload. In the old version, the conversation lived in the memory of the page. One press on F5, and everything was gone. The user was maybe in the middle of a problem with their money. So where do we keep it?

**[SCREEN: where-store]**

There are three places. Local storage can stay on the computer for months. Session storage belongs to this tab, and it's normally gone when you close the tab. And a database on our server, which needs a login and rules for who may read what. That one comes later in this course.

**[SCREEN: session-why]**

I chose session storage. Support questions are customer data, and many computers are shared, in an office or in a library. If the next person opens the page tomorrow, they shouldn't find your invoice problem. A reload keeps the chat, and closing the tab removes it. For today, that's the right size.

**[SCREEN: save-code]**

Saving is an effect in the store. When the messages change, we save them. But not for every piece of text, because one answer has dozens of them. We save when an answer starts, and when it ends. And if the storage is full or blocked, the chat still works. It just doesn't remember.

**[SCREEN: load-code]**

Loading is more interesting, because saved data isn't your data any more. It may come from an old version of your app. Somebody may have edited it. So we check every message: does it have an ID, a role, a known state? If anything looks wrong, we start with an empty chat. An empty chat is better than a white page.

**[SCREEN: version-key]**

And look at the name of the key. It ends with version 1. If you change the shape of a message next month, you change that number, and old data is simply ignored. It costs you three characters today, and it saves you a very strange bug report later.

**[SCREEN: reload-lie]**

Now the trap. What if the user reloads while an answer is being written? We saved it as waiting. If we load it like that, the screen says "thinking", and it will say that forever. Nobody is thinking. The request ended together with the old page.

**[SCREEN: reload-fix]**

So when we load, every open answer gets an event. The same kind of event as a lost connection: the page was reloaded before this answer was complete. The answer is now failed, it has a clear note, and a button to try again. No new state, and no special case on the screen.

**[SCREEN: reload-run]**

I tried it in the browser, with a real answer that had just started. After the reload, all 4 messages were there. The note was there, and the stop button was off. And the server had already ended the call to the model, because the browser had left. That's lesson 7 at work.

**[SCREEN: retry-title]**

And that brings us to the button: try again. It looks like the easiest feature of the day. One click, and we send the same question once more. But there are three questions behind it. When does it help? Who does it? And how often?

**[SCREEN: when-helps]**

First: when does it help? If the model is busy, if it took too long, or if the connection broke, then a second try can work. If the key is wrong, or the request is refused, it can't. The same call will fail in the same way. Our server knows the difference, and it sends one field: retryable.

**[SCREEN: who-retries]**

Second: who does it? The SDK already tries again by itself. By default, that's two more times, with a short wait. It only does that before the first word, and that's the right moment, because the user doesn't notice anything. So a lot of small problems never reach your code.

**[SCREEN: retries-run]**

Now imagine that the browser does it too, automatically, three times. I counted that, with a provider that's always busy. One request from the browser becomes 3 calls to the model. Three requests from the browser become 9. The numbers don't add up, they multiply.

**[SCREEN: retry-storm]**

And when does that happen? Exactly when the provider already has too much to do. Now every one of your users sends 9 times as many calls. You make the problem bigger, and you wait longer for the error. That's called a retry storm. So the rule is: automatic tries in one layer only.

**[SCREEN: user-decides]**

In our app, that layer is the SDK, on the server. In the browser, nothing starts by itself. The user gets a button. A person who clicks it has read the message, and still wants the answer. And while they read, a few seconds pass. That's a pretty good waiting time, and it's free.

**[SCREEN: how-often]**

Third: how often? Three times in total. If the third try fails as well, the button goes away, and the text says: please contact support. A button that never works is worse than no button, because it takes the user's time, and gives them hope for nothing.

**[SCREEN: can-retry-code]**

In the code, that's one function. Can we try again? Only if the answer failed, if the server says that it can help, and if there were fewer than 3 tries. A stopped answer doesn't get the button. The user wanted it to end, and they can always ask again.

**[SCREEN: retry-code]**

And this is the store. We take the failed answer out of the list, and start a new one in its place, with the same ID, and one more try on the counter. The question stays where it is. So the model gets the question once, and never sees the broken half.

**[SCREEN: same-pipe]**

What I like here is what you don't see. There's no second way to start an answer. A question and a new try go through the same subject, and the same exhaust map. So one answer at a time is still true, even if somebody clicks very fast.

**[SCREEN: focus-again]**

And do you remember the lost focus from lesson 8? A button that disappears takes the keyboard with it. The try again button disappears when you click it. So we move the focus to the question box first, and then we start. And a test checks it, so the old mistake can't come back.

**[SCREEN: retry-danger]**

One warning. Asking for text twice is safe. It costs a little money, and that's all. But a refund that runs twice is a real problem. If the connection breaks, you don't know if the first one worked. For actions, you need an ID that the server can recognize. We build that in module 4.

**[SCREEN: waiting-title]**

Now the waiting. When a user presses send, how long is it okay to show the same word? In lesson 7, we gave the model 30 seconds for its first event. That's fair to the model. But for a person, 30 seconds without any change feels broken.

**[SCREEN: slow-event]**

So after 8 seconds without a word, the note changes: this is taking longer than usual, you can wait, or stop. In the code, it's a timer that sends one more event, called slow. If the answer is already being written, the event does nothing.

**[SCREEN: slow-why]**

Notice what the message does. It says that we know about it, and it gives the user a choice. It doesn't promise that it will be done soon, because we don't know that. And please, no progress bar that's simply invented. People notice, and then they don't believe your real numbers either.

**[SCREEN: loading-stages]**

So one answer has up to four stages on the screen. Thinking, right after the click. Longer than usual, after 8 seconds. Then the text as it arrives. And at the end, a complete answer, or a note. At every moment, the user can see what's going on, and stop it.

**[SCREEN: errors-title]**

And the errors. A good message answers three questions. What happened? Is my text safe? And what can I do now? It doesn't need a number, and it doesn't need the name of our provider. That belongs in our log.

**[SCREEN: unreachable]**

Here's one that I had wrong. If the server was down, my chat said: the connection was lost, this answer is not complete. But there was no answer at all. So now we remember if anything has arrived. If not, it says: the assistant can't be reached, check your connection, and try again.

**[SCREEN: html-error]**

There's a small trap in the same place. If your server is down, something in front of it may answer instead, with its own error page. That page isn't JSON. If your code expects JSON, it breaks inside of the error handling, and the user sees nothing. Our code treats that page as "can't be reached".

**[SCREEN: error-table]**

Here are all of them in one place. Busy: try again. Too slow: try again. Can't be reached: check your connection. Lost in the middle: not complete, try again. And a mistake on our side, like a wrong key: the assistant couldn't answer, and no button. The user can't fix our key.

**[SCREEN: stopped-run]**

I tested the worst case in the browser, too. I turned the server off, asked a question, and clicked try again, twice. The first two times, I got the message and the button. The third time, the button was gone, and the text sent me to support. That's exactly what I wanted to see.

**[SCREEN: new-chat]**

And one more button: new chat. It does two things, and the order matters. First, it stops the running answer. Then it clears the list, and the saved copy. If you only clear the list, the old request is still open, and you're paying for an answer that has no place to go.

**[SCREEN: cancel-ways]**

So now there are four ways to cancel. The stop button, the escape key, new chat, and leaving the page. All four end the same subscription, and all four close the call to the model. If you add a fifth one, connect it to the same place.

**[SCREEN: tests-run]**

What do the tests say? On the server, there are 81, and 4 of them are new. In the browser, there are 19, and 10 are new. They all pass, and none of them needs a model or a network.

**[SCREEN: test-code]**

This one is my favorite. We ask two questions, and we destroy the page in the middle of the second answer. Then we open it again. The first answer must be there, the note must be there, and nothing may look as if it's still running. Then we click try again, and check what's sent.

**[SCREEN: honest-limits]**

What did we not prove? I tested in one browser, and I still haven't used a real screen reader. The limit of 24,000 characters is my choice, and not a measured best value. And the busy provider was a fake one, because I can't ask a real one to be busy.

**[SCREEN: examples]**

Which way fits your own app? For short support chats, the newest part is enough. For a tutor or a coach, you'll want a summary, because old facts matter. And important facts, like the plan or the order, don't belong in the history at all. Your server knows them, and adds them to every request, like we did in lesson 4.

**[SCREEN: mistakes]**

These are the mistakes I'd look for in a review. A limit that ends the conversation. A saved answer that's still thinking after a reload. Tries in two layers. A button for an error that will never go away. And one message for every kind of error.

**[SCREEN: interview-1]**

Interview questions. Question one: a chat gets longer and longer. What do you do? Send the newest part that fits, and start it with a question. Keep important facts outside of the history. Tell the user when something is left out. And if old details matter, add a summary.

**[SCREEN: interview-2]**

Question two: where do you put retries? In one layer only, before the first word, with a limit and a wait. Two layers multiply. Question three: what happens to a running answer when the page reloads? The request is closed, and the saved answer must be marked as not complete.

**[SCREEN: challenge]**

Your challenge. The user reloads, and the text that had already arrived is lost, because we only save at the start and at the end. Save the half answer too, but not more than once per second. You're done when a test shows the half text after a reload, together with the note.

**[SCREEN: checkpoint]**

You'll find the checkpoint in the course repository. Start with the command long, and then retries. They don't need a key. The command memory makes two real calls, so for that one, you need your own OpenAI key.

**[SCREEN: recap]**

Let's recap. A long conversation is normal, so trim it, and say so. Saved data can be wrong, so check it. An open answer after a reload is a failed one. Automatic tries belong in one layer, and the user gets a button that can also give up. And every error says what to do next.

**[SCREEN: next]**

Next, lesson 10: function calling. Until now, our model can only talk. In the next lesson, it can ask our server to do something, like looking up an order. And we decide if it may.

**[SCREEN: brand-ending]**

If this lesson helped you, give it a like, subscribe to AI Learning Stack, and ask your questions in the comments. I'll see you in lesson 10.

---
