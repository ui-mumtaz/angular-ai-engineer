# Lesson 32 voiceover script — Cost and latency: know what every answer costs

Runs: `lab/runs/l32-*` (2026-12-25). `cache`, `latency`, `effort`, `parallel`, `similar` and `report` are live OpenAI calls (gpt-6-luna, text-embedding-3-small). `race` uses the real database and a timer instead of a model. `retries` and `breaker` use the real SDKs with a fake network; Claude is simulated. `flood` uses our real server with fixed answers. Sources, read 2026-12-25: OpenAI prompt caching guide, gpt-6-luna model page, rate limits guide and latency guide; Anthropic pricing, prompt caching and Claude Haiku 5.5 pages.

## Narration script

**[SCREEN: cold-cache]**

I turned my help pages into one long text, and sent it with every question. The provider has a cache for that. The same text again costs only a tenth. So I asked five questions, and looked at the bill. Read from the cache: zero. Zero, zero, zero, and zero. And I paid 25 percent more than without a cache.

**[SCREEN: cold-fixed]**

Then I moved one small mark in my request. The same pages, the same five questions. Now, the first question costs the same as before. And from the second one on, the input costs less than a tenth. One mark, in the right place. I'd never have noticed it without writing the numbers down.

**[SCREEN: brand-intro]**

Welcome to AI Learning Stack, and to lesson 32 of Angular AI Engineer.

**[SCREEN: title]**

Today is about money and time. What does one answer cost? Who used it? Why is it slow? And how do you make sure that one customer, or one bug, can't empty your account in a single night?

**[SCREEN: objectives]**

By the end, you'll be able to do four things. Write down the price of every call, for each customer and each feature. Stop a call before the budget is gone. Make answers faster, and know why they're faster. And use caches, limits, and a second provider, without new problems.

**[SCREEN: ledger-title]**

So first, we need a meter. In lesson 2, we wrote a small function that calculates the price from the tokens. Today, we use it for every call, and we save the result in the database. I call this table the ledger, like the book where a shop writes down every sale.

**[SCREEN: ledger-row]**

Each call gets one row. Which customer, and which feature. The provider, and the model. How many tokens went in, and how many came out. The price, the time, and how it ended. And please notice what's not in there: no question, and no answer. For the bill, we don't need to know what somebody wrote.

**[SCREEN: feature-name]**

The name of the feature is the column that people forget. If you only know that you've paid 300 dollars, you can't do anything with it. If you know that most of it comes from the chat, and almost nothing from the triage, then you know where to look. So give every call a name.

**[SCREEN: wrapper]**

And how do we do that without changing every place in our code? Since lesson 6, all calls go through one contract. So I wrote a small class with the same contract. It looks like a provider from outside. Inside, it opens a row, calls the real provider, and writes down what happened. Nobody else has to know.

**[SCREEN: who-context]**

The customer in that row comes from our server, from the session. Never from the browser, and of course never from the model. Think about it: if I could send the name of another customer with my request, then somebody else would pay for my questions. This is our trust boundary again, only with money.

**[SCREEN: count-differently]**

There's a trap when you use two providers. OpenAI gives you the number of all input tokens, and the cached ones are a part of it. Claude gives you only the rest, and the cached ones come on top. So if you use the same formula for both, a big Claude request looks almost free. That's in their documentation, and I have a test for it.

**[SCREEN: report-run]**

So let's use it. I made 10 real calls for two demo customers, and then I asked the database with one query. Who, what for, how many tokens, and how much. With these prices, 1,000 tickets in the triage would cost about nine cents. Those are really small numbers.

**[SCREEN: report-surprise]**

But look at the first row, the most expensive one. It's the chat, with only two calls. Why? Because in one of them, the reader left after the first word. The provider doesn't tell us the price then. So we keep the highest possible price in our book. The answer that nobody has read is the most expensive line.

**[SCREEN: report-honest]**

Is that the correct price? No. It's surely too high. But a zero would be wrong in the other direction, and it's the dangerous one. If a stopped answer costs nothing in our book, then somebody can start and stop answers all day, and the budget never notices. I'd rather be a bit too careful.

**[SCREEN: budget-title]**

And that brings us to budgets. In your account at the provider, you can look at the usage, and that's good. But it doesn't know your customers. So we give every customer a limit for each day. And it's our own server that says no, before the call, and not after it.

**[SCREEN: budget-naive]**

It sounds simple. Read how much was used today. If there's something left, make the call. And then write down the price. I tested exactly that. There's a budget for three calls, and 10 requests arrive at the same moment. How many of them got through? All 10. We spent three times the budget.

**[SCREEN: budget-why]**

Why? Because all 10 looked at the same moment, and all of them saw an empty book. It's like 10 friends with one bank card. Each one checks the balance, each one sees enough money, and then all of them go shopping. Nobody made a mistake. But together, they've spent too much.

**[SCREEN: budget-reserve]**

The solution is what a hotel does with your card. When you arrive, they put some money aside. When you leave, you pay the real price, and the rest is free again. So before each call, we write down the highest price that it can have. And after it, we replace that with the real one.

**[SCREEN: budget-max]**

How do we know the highest price before the call? The output is easy, because every call has a maximum since lesson 3. And for the input, we count the characters, and guess on the safe side. Without that maximum, there's no highest price, and no budget works. So this small number was more important than it looked.

**[SCREEN: budget-lock]**

And a small lock makes sure that the requests of one customer look at the book one after the other. The lock is only there for two short queries, and never while we wait for the model. You know that rule from lesson 15. Other customers don't notice anything, because each one has their own lock.

**[SCREEN: budget-run]**

The same test again. Ten requests, a budget for three. Three calls went through, and seven were refused. We spent 0.0015 dollars, and the limit was 0.0016. The database does this work, so it's also true when you have five servers. A counter in the memory of one server can't promise you that.

**[SCREEN: budget-message]**

What does the customer see? A clear sentence: the daily limit is used up, it starts again tomorrow. There's no button to try again, because that wouldn't help. And our second provider isn't asked, either. An empty budget is our own decision, and not a problem of the first provider. I have a test for that, too.

**[SCREEN: latency-title]**

Now to the second topic: time. What makes a call slow? Many people think it's the long prompt. So they remove an example here, and a sentence there. Let's measure that, before we do any work. Three kinds of requests, six calls for each one, and the model doesn't think before it answers.

**[SCREEN: latency-run-in]**

First, a very short question with a one-word answer. That took about half a second. Then the same, but with more than 6,000 tokens in front of it. That's like 10 pages of text. The time? Also half a second. In this test, reading was almost free. I hadn't expected that it's so clear.

**[SCREEN: latency-run-out]**

And then a short question with a long answer, about 550 tokens. That took three seconds. Six times longer. The model reads everything at once, but it writes one piece after the other. So if you want to be faster, make the answer shorter, and not the question. A clear maximum of three sentences is a speed feature.

**[SCREEN: latency-first]**

But look at the first text. It came after about 0.4 seconds in all three cases. That's why we did all the work with streaming in lesson 7. The complete answer needs three seconds, but the customer starts reading after less than half a second. For a person, that's a big difference. For a program that needs the complete JSON, it isn't.

**[SCREEN: percentiles]**

And please don't work with the average time. Say, nine people wait one second, and one waits 20. The average is about three seconds, and nobody had that. So we use two other numbers. Half of the calls are faster than the first one. And 95 percent are faster than the second one. The second one shows you the people who complain.

**[SCREEN: effort-idea]**

There's another part that you pay for, but never see: the thinking. Many models write notes for themselves first, and those are output tokens, too. You can set how much effort they put into it. Less thinking is cheaper and faster. But is it still good enough? Before lesson 31, that was a feeling. Now, we can measure it.

**[SCREEN: effort-run]**

So I ran our 24 tickets with three settings. With the normal one, 107 output tokens for each ticket. Without thinking, 62. The price for 1,000 tickets fell from about 7.8 cents to 5.6. And the slowest ones got faster: 95 percent were done in 1.2 seconds, and not in 1.7.

**[SCREEN: effort-quality]**

And the quality? Refunds: 100 percent, with all three. The category fell from 100 to 96. That's one ticket, and we know that this number moves on its own. So for this task, less thinking looks fine. But I wouldn't switch it on today. First, I'd run it with more cases. That's what the list is for.

**[SCREEN: parallel]**

Another easy one: do things at the same time. If you need a summary, a translation, and the mood of a customer, those three don't need each other. One after the other, it took 2.8 seconds. At the same time, 0.9. The price is the same.

**[SCREEN: cache-title]**

Now to caches, and there are two very different ones. The first one is at the provider, and it's called prompt caching. It doesn't save answers. It saves the work of reading the beginning of your request. The model still writes a new answer for every question. So it can't give you an old or a wrong one.

**[SCREEN: cache-rules]**

For the model that we use, it works from about 1,000 tokens. Reading from the cache costs a tenth of the normal price. But saving isn't free: it costs 25 percent more. That's new for many people. So a cache that's written and never read makes your bill higher. And that's what happened to me at the beginning.

**[SCREEN: cache-why]**

Look at my first request. Help pages, and at the end of the same text, the question. The provider puts its mark at the end of the message, so it saves everything, including the question. The next customer has another question. So the saved text never fits again. We've paid for a perfect copy that nobody will ever need.

**[SCREEN: cache-picture]**

Imagine that you photocopy a form. If you copy it empty, everybody can use it. If you fill it in first, and copy it then, you have a nice copy, but it's only useful for one person. So the mark belongs at the end of the part that's the same for everyone. In front of the question, and not after it.

**[SCREEN: cache-fix]**

In our code, a request now has an optional field for the stable part. Both adapters know what to do with it. For OpenAI, that's a breakpoint, and for Claude, it's a small cache control entry. It's the same idea with another name. The rest of our application only says: this part doesn't change.

**[SCREEN: cache-run]**

And now the numbers. For one million questions like that, I calculated about 217 dollars for the input without the mark, and 174 if there were no cache at all. With the mark in the right place, it's about 18. That's calculated from five real calls, and only if the cache is always warm. But the direction is clear.

**[SCREEN: cache-speed]**

Did it also get faster? In my run, no. The times were between 0.7 and 1.2 seconds, with and without the cache. That fits with our other test. If reading 6,000 tokens is already fast, there's not much to save. With very long prompts, that may look different. I didn't test it.

**[SCREEN: cache-details]**

Two details. The entry lives for about 30 minutes at OpenAI, and for five at Claude, if you don't choose something longer. And everything in front of the mark has to be exactly the same. If you put the current time in your first line, the cache never finds anything. It's a very popular mistake.

**[SCREEN: answer-title]**

The second kind of cache is our own, and it does save the answer. Many people ask the same question. So if somebody asks it again within an hour, we show the same answer. No call, no tokens, and it's there at once. It sounds great, and it's also the more dangerous one.

**[SCREEN: answer-key]**

A saved answer has a key, like a locker at the station. And everything that can change the answer has to be a part of that key. The prompt and its version. The model. The version of our documents. And, very important: who may see it. Forget one of them, and somebody gets a wrong answer, very quickly.

**[SCREEN: answer-leak]**

Imagine that Anna asks: how many seats do we have left? The answer is saved. Then Ben from another company asks the same question, with the same words. And he gets the number of Anna's company. No attack, no model error. Only a key that was too short. A leak like that is really hard to see in a test with one user.

**[SCREEN: answer-scope]**

That's why the scope is required in our code. You have to say it: this answer is for everyone, or it's for this customer. There's no default. If you forget it, the code doesn't compile.

**[SCREEN: answer-not-saved]**

And some things never go in there. Errors, of course. And the answer: I couldn't find that. Maybe a colleague adds the missing page one minute later. Then you don't want to say for an hour that you don't know. So we only save answers that were found and checked.

**[SCREEN: similar-idea]**

And now you may have a clever idea. We have embeddings. So why not reuse the answer when a question is almost the same? People call that a semantic cache. Before you build one, please look at these five pairs of questions, with their similarity from the real model.

**[SCREEN: similar-run]**

How do I turn on two-step sign-in, and how do I turn it off? 0.91. That's the highest number of all. Yearly plan, and monthly plan: 0.89, but the time limits are different. And two questions that really mean the same, only with other words? 0.60. The wrong pairs are closer than the right one!

**[SCREEN: similar-lesson]**

So there's no good line that you could draw here. If you're strict, you save almost nothing. If you're not strict, you tell people how to turn off their security, when they wanted to turn it on. We've seen this in lesson 14: similar isn't the same. For a search, that's fine. For a saved answer, it's not.

**[SCREEN: rate-title]**

Next: limits for the number of requests. The provider has some for you, and you need some for your users. A budget stops the money. A rate limit stops the speed. Think of a script with a mistake in it, that asks your server 100 times per second. You don't want to find that out through the bill.

**[SCREEN: rate-bucket]**

Our limit works like a bucket with 20 tokens. Each request takes one out. And over time, new ones fall in, 20 per minute. So a person who asks five quick questions doesn't notice it at all. And a script in a loop is soon standing in front of an empty bucket.

**[SCREEN: rate-run]**

I sent 50 requests at once to our real server, with fixed answers. Twenty got an answer. Thirty got the status 429, and a header that says: come back in three seconds. A good client reads that, and waits. In a product, count for each user, and not only for each address, because a whole office can share one address.

**[SCREEN: retry-storm]**

And if you do write one, count. The SDK makes three tries. Your own loop around it makes three, too. That's nine. And then there's a job queue that repeats everything three times. I counted it with a fake network: 27 requests for one single question. At a provider that's already in trouble. So retry in one place only.

**[SCREEN: breaker-problem]**

Now the second provider. In lesson 6, we built a fallback. If the first one doesn't answer, we ask the second one. But I never measured how long a customer waits for that. With a fake network where OpenAI never answers, everybody waited two and a half seconds, and that's with a timeout of one second. Our real one is 10.

**[SCREEN: breaker-idea]**

And the sixth customer waits as long as the first one. That's silly, because by then, we know that it's down. So we add something like the fuse in your house. After three failures in a row, it opens, and we don't ask the first provider at all for 30 seconds. After that, one request may test it again.

**[SCREEN: breaker-run]**

Here's the result. The first three customers still wait two and a half seconds. The fourth one waits eight milliseconds. And then two. They all get their answer from the second provider, which is simulated here. And our own mistakes don't open the fuse. If we send a wrong request, that says nothing about the provider.

**[SCREEN: second-price]**

What does the second provider cost? For our two small models, I compared the official pages today, and the prices per token are the same. But be careful. Each model cuts text into tokens in its own way, so the same text can have more tokens over there. And very long requests get expensive earlier. So compare the price for a finished task.

**[SCREEN: second-quality]**

And please test the second one as seriously as the first. It has the same prompt, but it's another model. I'd run the eval from lesson 31 for both. I couldn't do that here, because I don't have a key for Claude. If you've never tested your fallback, you don't have a fallback. You have a hope.

**[SCREEN: tests]**

This lesson adds 12 tests that need no database and no key, and six more with the real database. Ten requests with a budget for three. A reader who leaves the stream. A customer whose empty budget must not stop another customer. And the bill of two providers, which has to be the same in our book.

**[SCREEN: not-shown]**

What's not finished? The rate limit and the fuse are in our server now. The ledger is ready, but in this code, the chat isn't connected to it yet, because it needs a real customer from the session. The numbers come from my laptop, with a few calls. And the cache at Claude is only tested with a fake network.

**[SCREEN: common-mistakes]**

These are the mistakes I'd look for in a review. A call without a maximum for the output. A budget that's checked after the call. A changing value at the beginning of the prompt. A saved answer without the customer in its key. And retries in three places at the same time.

**[SCREEN: interview-1]**

Interview questions. Question one: your AI feature is too expensive, what do you do? First, measure by feature and customer. Then make the output shorter, use less thinking or a smaller model, and cache the stable part of the prompt. After each step, run the evals, so you see if the quality is still there.

**[SCREEN: interview-2]**

Question two: how do you stop a customer from spending too much? Reserve the highest price before the call, in one transaction, and correct it afterwards. Question three: what's the difference between the two caches? Prompt caching saves the reading, and an answer cache saves the answer. Only the second one can show it to the wrong person.

**[SCREEN: challenge]**

Your challenge. Add a warning for customers: when 80 percent of the daily budget is used, the answer gets a small note about it. Only the server may decide that. You're done when a test shows that the note appears exactly once a day, also when 10 requests arrive at the same time.

**[SCREEN: checkpoint]**

You'll find the checkpoint in the course repository. The runs race, retries, breaker, and flood work without a key. Race needs the database. Start with cache, if you have a key. It costs less than one cent. And then try to break it: put the current time in front of the help pages.

**[SCREEN: recap]**

Let's recap. Write down every call, with a customer and a feature. Reserve before you spend. Shorter answers are faster answers. Put the mark in front of the question. Never forget the customer in the key of a saved answer. And retry in one place.

**[SCREEN: next]**

Now we know what it costs. But when a customer calls and says, yesterday at three, it was slow, can we find out why? In lesson 33, we make our application visible from the inside, with logs, traces, and metrics. We put it into a container. And we write down what to do at night when something breaks.

**[SCREEN: brand-ending]**

If this lesson helped you, give it a like, subscribe to AI Learning Stack, and ask your questions in the comments. I'll see you in lesson 33.

---
