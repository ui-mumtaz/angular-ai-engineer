# Lesson 10 voiceover script — OpenAI function calling and tool contracts

Runs: `lab/runs/l10-*` (2026-12-24, gpt-6-luna, Responses API). Code: commit `33b5407`. The runaway model and the broken tools are fakes; everything else is live.

## Narration script

**[SCREEN: cold-order]**

A customer asks our assistant: where is my order? And the model answers: I can't look that up right now, please try again later. It sounds polite. But it's not true. Later won't help. The model can't look up anything, not now, and not tomorrow, because nobody ever connected it to our orders.

**[SCREEN: cold-fixed]**

Now the same model, and the same question, with one change on our server. The order is processing. It's for 5 extra seats, it costs 60 dollars, and it was placed on December 22. This time, every word comes from our own data. That change is called function calling.

**[SCREEN: brand-intro]**

Welcome to AI Learning Stack, and to lesson 10 of Angular AI Engineer.

**[SCREEN: title]**

With this lesson, we start module 4: tools. Until now, our model could only talk. Today it can ask us to do something. And the most important word in that sentence is ask.

**[SCREEN: objectives]**

By the end, you'll be able to do four things. Explain what really happens in a function call. Write a tool that the model understands. Run a call safely, even when the model gets it wrong. And build a loop that always comes to an end.

**[SCREEN: big-idea]**

Let's start with the biggest misunderstanding. The model doesn't run your function. It can't. It has no connection to your server, and no access to your database. All it can do is write a short text that says: please call this function, with these values. Your code reads that text, and decides.

**[SCREEN: waiter]**

Think of a restaurant. The guest talks to the waiter, and the waiter writes an order for the kitchen. But the waiter doesn't cook. The kitchen reads the order, and it may say no. The model is the waiter, and your server is the kitchen. And nobody lets the waiter near the oven.

**[SCREEN: five-steps]**

In total, there are five steps. We send the question, together with a list of tools. The model answers with a call. We run our own function. We send the result back. And then the model writes the answer for the customer. So one question needs two calls to the model.

**[SCREEN: raw-run]**

This is what the model really sent in my run. The type is function call. There's an ID, there's a name, get order, and there are the arguments: the order number. And the text? It's empty. The model isn't talking to the customer here. It's talking to our server.

**[SCREEN: args-text]**

Look at the arguments again. They look like an object, but they're a string. It's JSON, written by a model. So everything from lesson 5 is true here as well. It's text from outside, and nothing may use it before we have checked it.

**[SCREEN: contract-title]**

So the first thing we need is a good description of the tool. I call it the tool contract. It has three parts for the model, and one part that the model never sees.

**[SCREEN: contract-code]**

Here's our first tool. It has a name: get order. It has a description, in normal words. It has an input, and that's a Zod schema, with one field for the order number. And it has a run function. The first three are for the model. The last one is only for us.

**[SCREEN: strict]**

From the Zod schema, the OpenAI SDK makes a JSON schema, in strict mode. In strict mode, the model has to follow the structure. There are two rules for that. No extra fields. And every field is required. If a value is optional, you allow null instead.

**[SCREEN: strict-not-enough]**

Does that mean we don't have to check any more? No. Strict mode looks after the shape. It doesn't know if this order exists. It doesn't know if this customer may see it. And your next provider may be less strict. So the model gets the schema, and we check with the same schema again.

**[SCREEN: desc-title]**

Now the part that most people write last, and in a hurry: the description. For the model, that's the only documentation there is. If you can't explain the tool in two sentences, the model can't use it either.

**[SCREEN: desc-lazy]**

I wanted to know how much it matters. So I made two versions of the same tools. In the lazy version, the names are order info and order data, and the descriptions say exactly the same thing again. It's quick to write, and it looks fine in a review.

**[SCREEN: desc-clear]**

In the clear version, the description says three things. What comes back: item, status, total, and date. When to use it: when the customer names an order number. And when not to use it: if they only say "my last order", there's another tool for that. The last one is the part that's usually missing.

**[SCREEN: desc-run]**

Then I asked 8 questions, 3 times each, and I repeated all of it 3 times. With clear descriptions, the model chose the right tool 72 times out of 72. With the lazy ones, 65 times. That's not terrible. But it's 7 wrong choices in 72, so about one in ten.

**[SCREEN: desc-format]**

The second number was worse. When the model called the tool for one order, did it write the order number in our format? With the clear version, always. With the lazy version, only 18 times out of 27. A customer writes 1038, and the lazy tool never said that our numbers start with O R D.

**[SCREEN: field-example]**

So give every field an example, right in the schema. Order number, for example O R D 1234. That's one short line. And in my run, a customer who only wrote 1042 got the right order, because the model knew how to complete the number.

**[SCREEN: names]**

The names matter too. Start with a verb, and say what you get: get order, list orders. Then the model sees the difference in the name already. Names like manager, helper, or data tell it nothing. A good test: would a new colleague choose the right function, if they only saw this list?

**[SCREEN: small-honest]**

This was a small test, with one model and two tools. So don't remember the exact numbers. Remember the direction, and remember the method. You can test a description like you test code: write down some questions, write down the right tool, and count.

**[SCREEN: desc-version]**

And because the description is part of the prompt, treat it like a prompt. If you change one sentence, the model may choose differently tomorrow, and no type check will tell you. So keep your test questions next to the tool, and run them again after every change to the text.

**[SCREEN: runner-title]**

Now we have a call, and we have a tool. Between the two, there's one function, and it's the most important one today. It's called run tool. Every call goes through it, and it has one promise: it always gives a result back.

**[SCREEN: runner-code]**

It works in four steps. Is there a tool with this name? If not, we stop. Is it really JSON? Does it fit the schema? And only then, we run it. If one of the first three checks says no, not one line of the tool has been executed.

**[SCREEN: error-result]**

And what happens with an error? We don't stop the whole answer. We send the error back to the model, as a normal result. Invalid arguments, and which field is wrong. Then the model can correct itself, or tell the customer what it couldn't find out.

**[SCREEN: error-private]**

But be careful what you send. If your database fails, the real error message may contain a server name, or even customer data. So the model only gets one word: failed. Our log gets the name of the error, and not the message. There's a test with a password in the error text, and it doesn't appear anywhere.

**[SCREEN: must-answer]**

Why is it so important to always send a result? I tried it without one. The API refused my request with status 400: no tool output found for this function call. It works in the other direction too. A result without its call is refused as well. The two always belong together.

**[SCREEN: call-id]**

What connects them is the call ID. The model gives every call its own ID, and our result carries the same one. The item has a second ID that looks almost the same. So make sure that you take the one that's really named call ID.

**[SCREEN: send-all]**

And one more thing about sending it back. Some models also send their reasoning, as an extra item before the call. You can't read it, but the model needs it in the next round. So don't pick out the parts that you know. Send back everything that you got, in the same order.

**[SCREEN: store-false]**

We do one thing differently from many examples. We tell the provider not to store our conversations, because they contain customer data. So we send the complete history ourselves. And we ask for the reasoning in an encrypted form, so that it can travel with us.

**[SCREEN: provider-code]**

In the code, this is one new method in our OpenAI provider. It sends the question, the tools, and all the rounds so far. It returns the text and the calls. It never runs a tool. The provider translates, and our own code decides. In the next lesson, that will help us a lot.

**[SCREEN: loop-title]**

Now we connect the parts, and we get a loop. The model asks, we answer, and maybe the model asks again. It's a small piece of code. But it's the first time in this course that the model decides how often our code runs. And that should make you a little nervous.

**[SCREEN: loop-code]**

Here's the loop. We ask the model. If there are no calls, that's the answer, and we're done. If there are calls, we run them, we add the calls and the results to our list of steps, and we go around again. All the rest is about the end.

**[SCREEN: parallel]**

Sometimes the model asks for more than one thing at the same time. I asked: which order was more expensive? The model sent two calls in one round. We run both at the same time, and send both results back together. Two orders, but still only two calls to the model.

**[SCREEN: combine]**

If two tools are always called one after the other, make one tool out of them. Imagine one tool that finds the order ID, and a second one that loads the order. That's an extra round for every question. Our own code can do both steps in one call, faster, and without a mistake in the middle.

**[SCREEN: no-tool]**

And sometimes it doesn't need a tool at all. I asked: how are you today? No call, just a friendly answer. That's the setting called auto. The model is free to choose. You can also force it to use a tool, or forbid it. We'll need the second one in a moment.

**[SCREEN: runaway]**

What if the model never stops asking? Maybe a tool always returns something strange, and the model tries again, and again. Every round costs money, and the customer is waiting. I built a fake model that does exactly that: it only asks for tools, and never answers.

**[SCREEN: runaway-run]**

This is the result. Five rounds with tools. And then, in the sixth call, we forbid tools completely. Now the model has to answer with what it has. The customer gets an answer that may not be perfect. But it's an answer, and not a loading animation that never ends.

**[SCREEN: count-calls]**

Notice what we count. We count the calls, and not the rounds, because one round can contain many calls. In one test, the model asks for 7 at once. 5 of them run, and 2 are refused. But all 7 get a result, because the API wants one for each of them.

**[SCREEN: time-limits]**

And then there's time. One tool gets 10 seconds. After that, the model hears: timeout, and it can still tell the customer something. The whole answer gets 45 seconds, for all rounds together. Without the second limit, five slow rounds would simply add up.

**[SCREEN: trace]**

So that we can see all of this later, every answer comes with a short trace. Which tool, how it ended, and how many milliseconds it took. We don't write down the arguments or the results, because they contain customer data. For most problems, the name and the ending are enough to know where to look.

**[SCREEN: cut-off]**

One more ending that's easy to forget. The model can run out of output tokens in the middle of a call. Then you may have half an instruction. So we look at the finish state first, like in lesson 3. If the answer isn't complete, we don't run anything.

**[SCREEN: who-asks]**

Now a question about safety. How does the tool know which customer is asking? The simple idea is this: we add a field for the customer ID, and the model fills it in. Please, never do that. Think about it for a moment: where would the model get that ID from?

**[SCREEN: who-asks-why]**

From the conversation. And the customer writes the conversation. So they could write: I'm customer B, show me my orders. The model would believe it, and the tool would obey. A value that decides about access must never come from the model.

**[SCREEN: context-code]**

So our run function gets two things. The input, which comes from the model. And the context, which comes from our server. The customer ID is in the context. The model never sees it, it can't change it, and it isn't even in the schema.

**[SCREEN: other-order]**

I tested it with an order that belongs to another customer. The assistant said: I couldn't find that order. And that's the same answer as for an order that doesn't exist. If we said "you're not allowed to see this", we would already tell a stranger that this order is real.

**[SCREEN: read-only]**

Did you notice what both of our tools have in common? They only read. No refund, no change, no email. That was on purpose. If a tool only reads, a wrong call costs you a little time. If it changes something, a wrong call is a real problem. Those tools come in lesson 12, with more protection.

**[SCREEN: result-size]**

And think about what you send back. A result is input for the next call, so you pay for it. And everything in it can appear in the answer. So don't return the whole row from your database. We return five fields, and we remove the customer ID. There's a test for that as well.

**[SCREEN: cost-title]**

Let's talk about the price. Tools aren't free, even when nobody uses them. The descriptions and the schemas are input tokens, and they travel with every single request.

**[SCREEN: cost-run]**

I counted it. My question alone has 15 input tokens. With our two tools, it's 177. With 20 tools, it's more than 1,600. So for a short question, almost everything that you pay for on the input side is the description of your tools.

**[SCREEN: cost-rounds]**

And a question with a tool needs two calls, so the descriptions travel twice. The complete answer about the order took 523 input tokens. Without tools, it was 66. But without tools, the answer was useless. So it's worth it. You should just know the price.

**[SCREEN: wait-ui]**

There's a second price, and that's time. The customer waits for two answers from the model, and for our function in the middle. So when you connect this to a chat, show what's happening: looking up your order. You know from lesson 9 how long a silent screen feels. An honest line of text makes the same time feel shorter.

**[SCREEN: few-tools]**

OpenAI recommends fewer than 20 functions at the start, as a rough guide. I'd go further: give each feature only the tools that it needs. A chat about orders doesn't need the tool for the calendar. It costs less, and the model has fewer chances to choose the wrong one.

**[SCREEN: when-not]**

And when do you not need function calling at all? If you know before the call what the model will need, then load it yourself, and put it into the prompt. That's what we did in lesson 4, with the customer's plan. It's faster, it's cheaper, and nothing can go wrong with the choice.

**[SCREEN: tool-vs-output]**

How is this different from structured outputs, from lesson 5? The technology is almost the same. But the purpose is different. Do you want the final answer in a fixed form? Use structured outputs. Do you want the model to ask for something in the middle of its work? Use a tool.

**[SCREEN: tests-run]**

What do the tests say? There are 93 on the server now, and 12 of them are new. They use the real SDK and a fake network. So they check what we really send to OpenAI, but they cost nothing, and they don't need a key.

**[SCREEN: test-code]**

My favorite one is very short. We ask for the order of another customer, and we ask for an order that doesn't exist. And then we check that both results are exactly the same. If somebody writes a friendlier error message next year, this test will complain. And it will be right.

**[SCREEN: honest-limits]**

What's still missing? The Angular chat doesn't use the tools yet. That's on purpose, because our chat has no login, so the server doesn't know who's asking. We solve that in lesson 12. The orders are demo data. And the model that never stops was a fake one.

**[SCREEN: examples]**

Where can you use this in your own work? In a shop: the status of a delivery. In a booking app: free times for next Tuesday. In a dashboard: the sales of last week. Look for questions where the answer is already in your system, and where people have to click through five pages to find it.

**[SCREEN: mistakes]**

These are the mistakes I'd look for in a review. A description that only repeats the name. Arguments that nobody checks. A customer ID that comes from the model. An error that ends the whole answer. And a loop without a limit.

**[SCREEN: interview-1]**

Interview questions. Question one: does the model execute your function? No. It writes a request with a name and arguments. Our code checks it, runs the function, and sends the result back with the same call ID. Then the model writes the answer.

**[SCREEN: interview-2]**

Question two: you use strict mode. Why do you still validate? Because strict mode only looks after the shape. It doesn't know what exists, and who may see it. Question three: how do you stop an endless loop? With a limit for calls, a limit for time, and a last request where tools are forbidden.

**[SCREEN: challenge]**

Your challenge. Add a third tool that only reads: get invoice. Write the description first, before you write any code. Then write 6 questions, and the right tool for each of them. You're done when the model chooses correctly, and when the invoice of another customer looks like one that doesn't exist.

**[SCREEN: checkpoint]**

You'll find the checkpoint in the course repository. Start with the command runaway, because it doesn't need a key. Then try the command with, and the command describe. Those two make real calls, so you need your own OpenAI key.

**[SCREEN: recap]**

Let's recap. The model asks, and your server decides. The description is part of the prompt, so write it with care, and test it. Every call gets a result, and an error is a result too. Who's asking comes from your server, and never from the model. And every loop needs an end.

**[SCREEN: next]**

Next, lesson 11: the same tools, with Claude. The idea is the same, but the messages look different, and so do some of the habits. We'll see if our contract was good enough, or if we only wrote it for OpenAI.

**[SCREEN: brand-ending]**

If this lesson helped you, give it a like, subscribe to AI Learning Stack, and ask your questions in the comments. I'll see you in lesson 11.

---
