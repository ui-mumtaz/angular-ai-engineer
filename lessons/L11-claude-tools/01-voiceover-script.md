# Lesson 11 voiceover script — Claude tool use and provider-specific behavior

Runs: `lab/runs/l11-*` (2026-12-24). OpenAI calls are live (gpt-6-luna). Claude is simulated: real Anthropic SDK 1.23.0, fake network, rules from the public documentation. No live Claude call was made. Code: commit `3ce6d8f`.

## Narration script

**[SCREEN: cold-same]**

In the last lesson, we built a loop that lets a model use our tools. It works with OpenAI. Now your team wants to use Claude as well. How much of that code do you have to write again? The loop? The tools? The safety checks?

**[SCREEN: cold-answer]**

The answer in our project is: one method, and one optional field. The loop stayed the same. The tools stayed the same. But inside that one method, there are a few traps. Some of them give you an error. And some of them give you no error at all, just worse answers.

**[SCREEN: brand-intro]**

Welcome to AI Learning Stack, and to lesson 11 of Angular AI Engineer.

**[SCREEN: title]**

Today, it's about tool use with Claude. We take the tools from lesson 10, and we connect them to a second provider. And we'll find out if our contract was really neutral, or if we only wrote it for OpenAI.

**[SCREEN: objectives]**

By the end, you'll be able to do four things. Read and write the messages that Claude uses for tools. Send results back in the right form. Know where the two providers really behave differently. And test all of it without a key and without a network.

**[SCREEN: honest-start]**

One thing first, because it's important. I don't have a Claude key for this course yet. So every Claude answer in this video is simulated. The Anthropic SDK is real, our code is real, and the rules come from the official documentation. But no real Claude model has answered here. When a run is live, I'll say so.

**[SCREEN: contract-recap]**

Let's remember our contract. A provider has a method called tool turn. It gets the question, the tools, and all the rounds so far. It returns text, and a list of calls. It never runs a tool. The provider translates, and our own code decides.

**[SCREEN: translator]**

So think of the provider as a translator. In the middle, there's our own language: calls and results. On the left, someone speaks OpenAI. On the right, someone speaks Claude. If the translator is good, the people in the middle don't notice who's on the other side.

**[SCREEN: same-idea]**

The idea behind it is the same with both. The model asks for a call. Our server checks it and runs it. The result goes back, and the model writes the answer. And the biggest rule from lesson 10 is also the same: Claude doesn't run your function. It only asks.

**[SCREEN: blocks]**

But the messages look different. With OpenAI, you get a flat list of items. With Claude, you get one message, and the message contains blocks. A block can be text. It can be thinking. Or it can be a tool use block, and that's the call.

**[SCREEN: tool-use-block]**

Here's such a block. The type is tool use. It has an ID, it has the name of the tool, and it has the input. That's all we need. The ID starts with other letters than the one from OpenAI, but we never look inside it. We only send it back.

**[SCREEN: input-object]**

Here's the first small difference. OpenAI sends the arguments as a string. Claude sends the input as an object, already parsed. That's comfortable. But it's dangerous too, because an object looks like something that you can trust. You can't. It still comes from a model.

**[SCREEN: back-to-string]**

So our provider does something that looks strange at first. It turns the object back into a string. Why? Because then there's only one way into our tools. One function reads the JSON, checks the schema, and runs the tool. If Claude had its own shortcut, we'd have two doors, and one of them would be open.

**[SCREEN: result-title]**

Next question: how do we send the result back? With OpenAI, a result is its own item in the list. With Claude, it's a block inside a message. And that message has the role user.

**[SCREEN: result-user]**

That surprises many people. The role is user, but no person wrote it. For Claude, there are only two sides in this conversation. The assistant is the model, and user is everything that comes from our side. So a tool result is a message from us.

**[SCREEN: wire-run]**

This is the second request that our adapter sent. First, there's the question from the customer. Then there's the message from the model, with a thinking block and the call. And then there's our message, with the result. The two IDs are the same, and that's how Claude knows what belongs together.

**[SCREEN: order-rule]**

There are strict rules for the order. The result has to come directly after the call. Nothing may stand between them. And inside our message, the results come first. If you want to add a sentence of your own, it has to come after them.

**[SCREEN: ui-messages]**

There's a practical side to that rule. Don't use the messages from your chat window as the messages for the model. The customer sees a question and an answer. The model needs the question, the call, the result, and the answer. If you keep only one list for both, sooner or later a result will lose its call.

**[SCREEN: adapter-title]**

So let's look at the code. It's one method in our Claude provider, and it has the same name and the same input as the one for OpenAI. I'll show you the request first, and then the answer.

**[SCREEN: request-code]**

For each round that we've already had, we write two messages. The first one has the role assistant, and it contains exactly what the model sent. The second one has the role user, and it contains our results. That's the whole translation for the history.

**[SCREEN: unchanged]**

The most important word here is unchanged. We don't rebuild the message from the parts that we understand. We keep the original, and we send the original back. In our contract, that field has the type unknown. Our loop carries it around, but it never opens it.

**[SCREEN: thinking]**

Why is that so important? Because of the thinking blocks. Many Claude models think before they call a tool. In the response, you usually see an empty text and a long signature. It looks like something that you can throw away. Please don't.

**[SCREEN: thinking-why]**

For Claude, the call and the result belong to one single answer, even if it takes several requests. If you remove the thinking, the model has to continue without knowing why it asked. The documentation says it clearly: you can lose that reasoning, even when there's no error.

**[SCREEN: thinking-openai]**

OpenAI has the same idea with a different name. There, it was the encrypted reasoning item from lesson 10. So the rule for both is the same, and you can remember it as one sentence: what the model sent goes back whole, and in the same order.

**[SCREEN: answer-code]**

Now the answer. We go through the blocks. The text blocks become our text. The tool use blocks become our calls. And everything together, with the blocks that we don't know, becomes the item list for the next round. After this line, our loop doesn't see any more that it was Claude.

**[SCREEN: text-and-call]**

One detail in that answer. Claude often writes a short sentence before the call, something like: let me check that for you. So you can have text and a call in the same message. Text doesn't mean that the model is finished. Always look at the reason why it stopped.

**[SCREEN: stop-title]**

And that brings us to the most important part of this lesson: the stop reason. With OpenAI, a response with a call was simply completed. Claude tells you more exactly. If it wants a tool, the reason is tool use.

**[SCREEN: stop-rule]**

So the rule is short. If the reason is tool use, we may run the calls. For every other reason, we run nothing, even if there's a tool block in the message. That block may be cut in half, or the answer may have been refused.

**[SCREEN: stop-run]**

I tested that with one and the same call, and six different reasons. For tool use, the tool ran once. When the answer hit the token limit, it didn't run. After a refusal, it didn't run. And it didn't run for a reason that I invented myself.

**[SCREEN: new-reason]**

Why did I invent one? Because the list grows. For this lesson, I compared the documentation with the types in my SDK version. One stop reason isn't in the types yet. It means that the call didn't fit the schema. Our code had never heard of it, and still did the right thing.

**[SCREEN: unknown-safe]**

That's not luck. It's a decision that we made in lesson 6. Everything that we don't know becomes unknown, and unknown is never a finished answer. So a new reason can make our app a little less helpful for a day. But it can't make it run something that it shouldn't.

**[SCREEN: schema-title]**

Now to the trap that's the easiest to miss: the schema. In lesson 10, we described our tools with Zod. We have a tool that lists orders, and it has a limit: at least 1, and at most 10. With OpenAI, that worked.

**[SCREEN: schema-live]**

I checked it again for this lesson, with a real call. OpenAI accepts the minimum and the maximum in strict mode, and the model asked for 3 orders. So you'd think that this schema is simply correct. It is. But it's not correct for everyone.

**[SCREEN: schema-claude]**

Claude has a strict mode too, but it knows a smaller part of JSON schema. According to the documentation, minimum and maximum aren't supported, and the request comes back with status 400. The same schema, the same tool, and one provider says yes while the other one says no.

**[SCREEN: schema-helper]**

You don't have to solve that by hand. The Anthropic SDK has a helper for it. It takes the limits out of the schema, and writes them into the description. So the model can still read them: minimum 1, maximum 10. It's now a request, and no longer a rule.

**[SCREEN: schema-check]**

And that's exactly why we check everything again on our server. If the model asks for 500 orders, the provider won't stop it. But our own Zod schema will. There's a test for that. The call is refused, and the model gets an error back that it can understand.

**[SCREEN: schema-lesson]**

In lesson 10, I said that your next provider may be less strict. Here it is. If we had trusted the first provider, we'd have a hole now, and nobody would have changed a line of the tool. A check that you own moves with you. A check that you borrow doesn't.

**[SCREEN: error-title]**

The next difference is a nice one. Claude has a field for errors. When a tool fails, you can put a small flag on the result: is error. Then the model knows immediately that this isn't data, but a problem.

**[SCREEN: error-contract]**

Our contract didn't have that. So here's the one field that I added: failed. It's optional. The function that runs our tools sets it, the Claude adapter translates it, and the OpenAI adapter ignores it. That's how a contract should grow: one small step, and only when somebody really needs it.

**[SCREEN: error-both]**

But our OpenAI adapter doesn't pass a flag like that. So the text of the result has to say it as well. That's why it still contains the word error, for both providers. Never put important information only into a field that one of them doesn't get.

**[SCREEN: not-found]**

And be careful what you call an error. An order that doesn't exist is not a failure. The tool worked, and the answer is: not found. If you mark that as an error, the model may think that the system is broken, and try again. A failure means that the call itself didn't work.

**[SCREEN: parallel-title]**

What about several calls at once? Claude does that too. One message can contain two or three tool use blocks. We run them at the same time, like before. The interesting part is how the results go back.

**[SCREEN: parallel-rule]**

All of them belong in one single message. It's tempting to send one message for each result, because that looks tidy. But the documentation warns about it. Claude sees that history, and learns to call only one tool at a time.

**[SCREEN: quiet]**

Think about what that means. Your app still works. Your tests are green. But the answers get slower and more expensive, because every tool now needs its own round. I call that a quiet mistake. And those are the ones that you'll search for the longest.

**[SCREEN: mistakes-run]**

So I built a small checker that knows the documented rules, and I gave it the typical mistakes. A schema straight from Zod: refused. A missing result: refused. Text before the results: refused. One message for each result: no error, but worse. Thinking thrown away: no error, but worse.

**[SCREEN: checker-why]**

The first three would find you by themselves, on the first day. The last two wouldn't. So the last two are the reason why this checker exists. If an error message can't help you, write a test that can.

**[SCREEN: choice]**

Next: can you force the model to use a tool? In lesson 10, we had auto and none, and Claude has both of them. There's also a setting that forces a call. But some newer Claude models refuse it with an error. So don't build your feature on it. Say it in the prompt instead, and then check if a call came.

**[SCREEN: choice-none]**

For our loop, that's fine. We only need two settings. Auto, as long as the model may ask. And none, for the last round, when it has to answer. One detail: in that last round, we still send the list of tools, because the history contains calls to them.

**[SCREEN: runaway-run]**

And here's the endless loop from the last lesson, now with a simulated Claude that never stops asking. Five rounds with tools, then none, and then an answer. I didn't write a single new line in the loop for that. The limit is in the loop, and not in the provider.

**[SCREEN: both-run]**

Now both of them, side by side. The same question, the same loop, the same tool. On top, it's OpenAI, and that's a real call. Below, it's the simulated Claude. Both needed two model calls, and both ran the same function on our server. And the loop couldn't tell the difference.

**[SCREEN: swap-title]**

So now a tempting idea. If both fit into the same loop, can we switch in the middle? Round one with Claude, round two with OpenAI? For example, when one of them is down. I tried it, with a real call to OpenAI.

**[SCREEN: swap-run]**

The answer was status 400. Of course it was. The message from the first round is written in the language of the first provider. The signature, the block types, the IDs: the other one can't read them. Our contract hides the difference, but it doesn't make it disappear.

**[SCREEN: swap-rule]**

So one answer belongs to one provider, from the first round to the last. If it fails in the middle, you start again from the question. With our tools, that's harmless, because they only read. With a tool that sends money, starting again could mean paying twice. Keep that in mind for the next lesson.

**[SCREEN: history-between]**

And between two questions? There, you may switch. What we keep in the chat is only text: the question, and the final answer. Both providers understand that. That's another good reason to keep the rounds of the tools out of the chat history.

**[SCREEN: tokens]**

What about the costs? Here too, the tools are part of the input, and you pay for them in every round. But don't copy the numbers from lesson 10. Every provider counts tokens in its own way. If you want to compare prices, measure the same questions with both of them.

**[SCREEN: max-tokens]**

And watch the limit for the output. With Claude, you have to set one in every request, and the thinking counts too. If you set it too low, the model thinks, and then there's no room left for the call. We allow 2,000 for each round. Treat that as a starting value, and check it with your own tools.

**[SCREEN: descriptions]**

The descriptions can stay the same. Anthropic recommends very detailed ones, at least three or four sentences for each tool. Ours are shorter. So this is a good place for your test questions from lesson 10. Run them with both models, before you change a single word.

**[SCREEN: one-text]**

And if one of them needs a different sentence? Then try to find one text that works for both. Two versions of every description means that you have to test everything twice. I'd only do that if the numbers really show that it's worth it.

**[SCREEN: runner]**

Maybe you've seen that the SDK can run the whole loop for you. It's called a tool runner, and it's a good choice for a small project with one provider. We write the loop ourselves, because we want one loop, with our own limits, for two providers.

**[SCREEN: fake-title]**

Let's talk about the tests, because this lesson depends on them. How can you test an adapter for a provider that you can't call? We use the real SDK, and replace only the network. So everything that we send goes through the original code.

**[SCREEN: fake-code]**

Our fake does two jobs. It gives the answers that we prepared. And before that, it reads our request, and checks it against the documented rules. If we forget a result, the fake answers with status 400, just like the real one should. A fake that accepts everything would prove nothing.

**[SCREEN: fake-limits]**

But let's be honest about what that proves. It proves that our requests follow the rules that I know. It doesn't prove that Claude chooses the right tool. It doesn't prove how fast it is, or how well it writes. For that, you need real calls.

**[SCREEN: tests-run]**

The server now has 103 tests, and 10 of them are new. While I was writing them, I also found two older tests that sometimes stopped too early. They waited for a tool that never ends, and Node simply went home. That's fixed now, and the fix is part of lesson 10.

**[SCREEN: live-command]**

If you have a key from Anthropic, there's a command for you, and it's called live. It runs the same question with the real model. I haven't run it. So if you do, please write in the comments what you got. I'd really like to know.

**[SCREEN: compare-table]**

Let's put everything into one table. The arguments: a string, or an object. The result: its own item, or a block in a user message. Errors: only in the text, or with a flag. Number limits: in the schema, or in the description. And the sign for a call: completed, or tool use.

**[SCREEN: where-it-lives]**

And now look at where these differences live. All five of them are inside the two providers. The loop doesn't know them. The tools don't know them. And Angular has no idea that there are two providers at all. That's what we built the contract for in lesson 6.

**[SCREEN: leak]**

How do you notice that a contract is leaking? Search for the name of a provider outside of its own file. If your loop says "if Claude, do this", then the translator isn't doing its job. One such line is quickly written. Ten of them are a second application.

**[SCREEN: common-mistakes]**

These are the mistakes I'd look for in a review. Trusting the input because it's already an object. Running calls without looking at the stop reason. Throwing the thinking away. Sending every result in its own message. And switching the provider in the middle of an answer.

**[SCREEN: interview-1]**

Interview questions. Question one: how do you send a tool result to Claude? As a tool result block, in a message with the role user, directly after the call, and with the same ID. If there are several calls, all the results go into that one message.

**[SCREEN: interview-2]**

Question two: when is it safe to run a call? Only when the stop reason is tool use, and when our own schema accepts the input. Question three: why keep the thinking blocks? Because a loop with tools is one single answer, and the model needs its own reasoning to continue.

**[SCREEN: challenge]**

Your challenge. Take the tool that you wrote in the last lesson, and add a number to its input, with a minimum and a maximum. Then look at what's sent to each provider. You're done when both requests are valid, and when a value that's too big is refused by your own check.

**[SCREEN: checkpoint]**

You'll find the checkpoint in the course repository. Start with the command mistakes, and then the one called stops. Neither of them needs a key. The commands both and swap make real calls to OpenAI, so for those two you need your own key.

**[SCREEN: recap]**

Let's recap. Claude sends blocks, and our results go back in a user message. What the model sent goes back whole. We only run a call when the reason is tool use. Our own check stays, because every provider enforces something else. And one answer stays with one provider.

**[SCREEN: next]**

Next, lesson 12: authorization, and tools that are safe to repeat. Until now, our tools could only read. Soon they'll be able to change something. So we'll answer two questions first. Who is allowed to do this? And what happens if it runs twice?

**[SCREEN: brand-ending]**

If this lesson helped you, give it a like, subscribe to AI Learning Stack, and ask your questions in the comments. I'll see you in lesson 12.

---
