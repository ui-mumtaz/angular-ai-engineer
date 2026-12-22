# Lesson 2 — LLM fundamentals: tokens, context windows, inference, limitations and trade-offs
**Module:** M1 AI Engineering Foundations · **Target runtime:** 18–22 min · **Voice:** M (cloned, `voice/ref_main.wav`), `--para-pause 1.1`, narration only (no music).
**Prerequisites:** Lesson 1; the lab with your own OpenAI key in `lab/server/.env`.
**Evidence:** every measured number comes from real gpt-6-luna runs on 2026-12-22, saved in `lab/runs/l02-run1..7`. Projections are arithmetic on those runs and are labelled as calculated. Code is quoted from commit `5dafe97`.

## Narration script

**[SCREEN: cold-empty]**

I asked a model for five common causes of duplicate card charges. It ran, it used 64 output tokens, and I paid for all of them. And this is the answer I got back. Nothing. An empty string. No exception, no error status from the network, just a blank space where the answer should be.

**[SCREEN: cold-why]**

That isn't a bug in the model. It's what happens when you treat a language model like a normal function call. To see why that answer was empty, and to make sure your users never see it, you need four ideas: tokens, context, inference, and limits.

**[SCREEN: brand-intro]**

Welcome to AI Learning Stack, and to lesson 2 of Angular AI Engineer.

**[SCREEN: title]**

LLM fundamentals: tokens, context windows, inference, limitations and trade-offs. Not theory for its own sake. Everything here ends up as code, a number, or a decision.

**[SCREEN: objectives]**

By the end, you'll be able to do four things. Count the tokens in a request before you send it. Turn those tokens into a real cost. Keep a growing conversation inside a budget you choose. And explain why the same prompt can give different answers, and what that means for your design.

**[SCREEN: next-token]**

Let's start with what the model actually does. A large language model does one thing. It takes a sequence of tokens and produces a score for every possible next token. One is picked, it's added to the sequence, and the whole process runs again. An answer is just that loop, repeated until the model signals that it's finished, or until it hits a limit you set.

**[SCREEN: loop-consequences]**

Three facts fall out of that loop. The answer arrives piece by piece, which is why streaming is possible. A longer answer takes longer and costs more, because every token is another trip around the loop. And the model isn't looking up a fact in a table. It's producing a likely continuation, and likely is not the same as true.

**[SCREEN: what-is-token]**

So what's a token? It's a chunk of text from the model's fixed vocabulary. A common English word is often a single token. A rare word gets split into several pieces. Spaces, punctuation and code symbols count too. The model never sees your letters. It sees a list of numbers.

**[SCREEN: count-endpoint]**

You'll often hear that a token is about four characters. That's a rough average for English, and it breaks quickly. So let's measure instead of guessing. OpenAI has an endpoint that counts input tokens for exactly the request you're about to send, and the Node SDK exposes it as responses.inputTokens.count.

**[SCREEN: run-count]**

Here's the real output for gpt-6-luna. An English sentence of 78 characters is about 13 tokens. That's 6 characters per token. A line of TypeScript, almost the same length, takes 27 tokens. Twice as many. A small JSON object sits in between, with 22.

**[SCREEN: run-count-worst]**

Now look at the bottom of the table. A UUID, only 36 characters long, costs 30 tokens. That's 1.2 characters per token, because random characters don't match common patterns. And a short row of emoji costs more tokens than it has characters.

**[SCREEN: count-lesson]**

That gives you a practical rule. If you're filling a prompt with IDs, hashes and deeply nested JSON, you're paying for noise. Send only the data that the model needs, and use short references instead of long identifiers. Your backend can map them back afterwards.

**[SCREEN: hindi]**

And if your product is multilingual, measure your own languages. In this run, a Hindi sentence took about 3 characters per token, where English took 6. Similar meaning, more tokens. A budget that looks generous in English can be tight somewhere else.

**[SCREEN: framing]**

One more detail. A message with a single letter in it counted as 7 tokens, not 1. The extra tokens are the structure around your message: who's speaking, where it starts, where it ends. Small for one message, but it's there for every message in a long conversation.

**[SCREEN: context-window]**

Next, the context window. That's the maximum number of tokens the model can handle in one request. Your instructions, the conversation history, any documents, any tool results, and the answer being generated all share that same space. For gpt-6-luna, the documented window is 1,050,000 tokens, with up to 128,000 of output.

**[SCREEN: stateless]**

Here's the part that surprises people. The context window isn't memory. By itself, the model remembers nothing between requests. When a chat feels like it remembers you, it's because the earlier messages were sent again, or because the provider stored them and added them back. Either way, they count as input every single time.

**[SCREEN: growth]**

So a conversation gets more expensive as it goes on. Turn 1 sends one message. Turn 20 sends all the earlier ones as well. The user types ten words, and you pay for the entire history. That's the most common surprise on an AI bill.

**[SCREEN: big-window]**

With a million tokens available, why not just send everything? Three reasons. You pay for every token you send. More input usually means more waiting. And relevant facts get harder to find when they're buried in irrelevant text. A big window is a limit, not a target.

**[SCREEN: long-context-price]**

There's a pricing edge as well. For this model, once a request goes over 272,000 input tokens, the whole request is charged at a higher rate: double for input, and one and a half times for output. Not just the part above the line. One extra token can double your input cost, and one of our tests checks exactly that boundary.

**[SCREEN: budget-idea]**

So you set your own budget, far below the model's limit. The simplest strategy is a sliding window. Always keep the instructions. Always keep the latest message. Then keep as many recent messages as will fit, and drop the oldest first.

**[SCREEN: budget-choose]**

How do you choose the number? Work backwards. Start with what one request is allowed to cost, and how long a user will wait. Leave space for the answer, including its reasoning. Subtract your fixed instructions. What's left is the space for history and documents. Write that number in configuration, not in the middle of a function, because you'll change it after you see real traffic.

**[SCREEN: budget-code]**

Here's the real function, fitToBudget. It receives a counting function as a parameter, so the tests can use a fake one with no network. If the whole history fits, it's returned untouched. If it doesn't, a binary search finds the largest recent slice that fits. That matters, because every count is a network request.

**[SCREEN: count-where]**

You may find libraries that count tokens on your own machine. They're fast, but they have to match the model's tokenizer exactly, and I couldn't confirm which one this model uses. So we ask the provider, and accept a short wait. If counting ever becomes too slow, keep the numbers you've already measured, and count only what's new.

**[SCREEN: budget-throw]**

And notice what it does when the latest message is too big on its own. It throws a clear error. It doesn't quietly cut the user's message in half, because half a question gives you a confident answer to something nobody asked.

**[SCREEN: run-budget]**

Here's a real run. 41 messages, 2,225 tokens in total, and a budget of 1,000. The function kept the newest 18 messages, dropped 23, and landed on 961 tokens. It needed only 7 counting requests to find that, not 41. And the last message, the actual question, is still there.

**[SCREEN: budget-tradeoff]**

Is this perfect? No. If the customer gave their order number in the first message, we just dropped it. Later in the course we'll do better, with summaries and with retrieval, where you fetch the facts you need instead of carrying everything along. But an honest, tested sliding window is the right first version.

**[SCREEN: inference]**

Now, inference. That's simply the word for running the model to get an answer. Let's follow one real call from start to finish. How do I reset my password, with a one-line instruction. Before the call, the counting endpoint said 29 input tokens. After the call, the usage report said 29. The count was exact.

**[SCREEN: usage-object]**

But look at the output. 61 tokens, for one short sentence. And of those 61, 28 are listed as reasoning tokens. Those are tokens the model generated while working on the answer, before writing it. You don't see that text, but you do pay for it, at the output price.

**[SCREEN: mystery-solved]**

And that solves the mystery from the start of the lesson. The limit you set on output tokens covers everything the model generates, including reasoning. With a limit of 64, the model spent all 64 on reasoning, and there was nothing left for the answer.

**[SCREEN: run-limit]**

Here are all three runs. A limit of 16: status incomplete, 16 reasoning tokens, zero characters of text. A limit of 64: the same story. A limit of 2,000: status completed, and the model only needed 103 tokens. A higher limit didn't make it use more. It just gave the model enough space to finish.

**[SCREEN: limit-rule]**

So here are the two rules. Set the limit as a safety cap, with plenty of space above what you expect. And always check the status before you use the text. Incomplete is not an exception. It arrives as a perfectly successful HTTP response, so if you don't check, nobody will.

**[SCREEN: status-code]**

In code, that's one small guard. If the status is incomplete, read the reason. If the reason is max_output_tokens, show the user an honest message, or try again once with a higher limit. What you never do is render an empty bubble in your Angular app and hope that nobody notices.

**[SCREEN: retry-cost]**

One warning about that retry. The first attempt already cost you money. If you retry with the same limit, you'll probably pay for a second empty answer. So raise the limit, retry once, and then stop. A loop that keeps retrying is how a small bug becomes a large invoice.

**[SCREEN: effort]**

Reasoning is something you can control. This model accepts an effort setting, from none up to max, with medium as the default. More effort means more reasoning tokens, which can help on hard problems, and is wasted on easy ones.

**[SCREEN: run-effort]**

I ran a small refund calculation at four levels. The answer was 23 dollars and 20 cents every time, and it's correct. But the output went from 8 tokens with no reasoning, up to 93 on high. More than eleven times the output, for the same answer. On this task, the extra effort bought nothing.

**[SCREEN: effort-caution]**

Be careful with that result, though. It's one easy question, run once per level. It doesn't prove that low effort is always enough, and the timings from single calls are too noisy to compare. What it does prove is the method: try the cheaper setting on your own examples, and measure, before you pay for the bigger one.

**[SCREEN: cost-code]**

Now let's turn tokens into money. Here's the pricing table in our lab. Input, 10 cents per million tokens. Cached input, 1 cent. Output, 50 cents. So output costs five times as much as input. And next to the prices there's a date, because prices change, and an old price that looks current is worse than none at all.

**[SCREEN: cost-unknown]**

One design choice to copy. If somebody switches to a model that isn't in the table, the function throws. It doesn't return zero. A cost report that says zero looks like good news, and you'd only find out the truth from the invoice.

**[SCREEN: cost-project]**

Let's do the arithmetic. The ticket triage from the intro used 207 input tokens and 122 output tokens. That's about 8 thousandths of a cent. At 100,000 tickets a month, it's roughly 8 dollars. These are calculated numbers, at the prices we checked on the 22nd of December, not a bill I received.

**[SCREEN: cost-levers]**

Notice where the money goes, though. The output is the smaller number of tokens, but about three quarters of the cost. So your first lever is asking for shorter answers. The second is a smaller model. The third is sending less history. And the fourth is caching.

**[SCREEN: caching]**

Caching works on the beginning of your prompt. When a new request starts with the same long prefix as a recent one, the provider can reuse that work, and for this model you pay a tenth of the price for those tokens. So put stable things first, like instructions and examples, and put things that change last. It only starts at around 1,000 tokens, which is why every run today shows zero cached.

**[SCREEN: cost-habit]**

Here's a habit to start today. Log the tokens and the cost for each feature, not only for the whole app. A monthly bill tells you that you spent money. A cost per feature tells you where. When ticket summaries suddenly cost three times more than last week, you'll see it the same day, and you'll know which prompt to open first.

**[SCREEN: varies]**

Next, a limitation you have to design around. I sent exactly the same prompt three times. Two answers came back identical, and one was different. Same model, same words, same minute. Generation involves choosing between likely tokens, so you can't promise that you'll get the same text twice.

**[SCREEN: varies-tests]**

For a developer, that changes testing. You can't assert that a sentence equals an exact string. You assert the things that must always hold: the structure is valid, the category is one of the allowed values, the refund flag is set. And you measure quality over many examples, instead of trusting a single run.

**[SCREEN: limits]**

There are three more limits to remember. The model can be fluent, and still be wrong, because likely text isn't checked against reality. Its knowledge stops at a cutoff date, which for this model is documented as May 2026. And it knows nothing about your company, your customers or your orders, unless you put that in the context.

**[SCREEN: limits-answers]**

Each of those has an engineering answer. For wrong facts, ground the answer in documents, and show citations. For old knowledge, retrieve current data. For private data, use tools that check permissions first. That's most of this course, in one list.

**[SCREEN: injection]**

And there's a limit that comes straight from how the loop works. Your instructions and the customer's text end up in the same sequence of tokens. The model has no hard wall between them. So a ticket that says ignore your rules is not just data, it can influence the answer. That's prompt injection, and it's why permissions live in your backend code, never in the prompt.

**[SCREEN: two-waits]**

One more number is worth measuring, and that's time. There are two waits in every answer. The first is the wait until the first words appear. The second is the wait until the answer is complete. Streaming only shortens the first one. A shorter answer shortens the second. So log both, because a user who sees words after one second is far more patient than a user who is staring at a spinner.

**[SCREEN: tradeoffs]**

So every AI feature is a balance of three things: quality, speed and cost. A bigger model or more reasoning can raise quality, and it costs time and money. The professional answer to which one is best is always the same. Best for which task, measured on which examples?

**[SCREEN: angular-side]**

What does all this mean on the Angular side? Show progress, because answers take seconds. Handle an incomplete answer as its own state, separate from an error. Tell people when older messages are no longer being used. And never calculate cost or enforce limits in the browser. Those belong on the backend.

**[SCREEN: tests]**

Everything we built is tested. 18 tests pass, and 7 of them are new. They check the cost of cached and uncached input, the price jump at the long context line, the error for an unknown model, and that trimming drops the oldest messages first. None of them need a network or a key.

**[SCREEN: errors]**

Here are the mistakes you'll meet most often. Estimating tokens by dividing characters by four, then being surprised by code and JSON. Setting a tiny output limit to save money, and paying for empty answers. Sending the entire history forever. And logging the text of a response, but not its status and its usage.

**[SCREEN: interview-1]**

Now, interview questions. Question one: what is a context window, and is it memory? It's the maximum number of tokens in one request, shared by the input and the output. It isn't memory. The model keeps nothing between calls, so history has to be supplied again, and paid for again.

**[SCREEN: interview-2]**

Question two: a request succeeds, but the text is empty. What do you check? The status and the incomplete reason first, then the reasoning tokens in the usage report. The output limit was probably spent before the answer began. And question three: how would you cut the cost of an AI feature? Measure first. Then shorten the output, trim the context, order the prompt for caching, and test a smaller model on real examples.

**[SCREEN: interview-3]**

Question four: a test for your AI feature passes on Monday and fails on Tuesday, and nobody changed the code. What do you check first? Check whether the test compares exact text. If it does, then your test is wrong, and the model is fine. Check the structure, the allowed values and the required facts instead, and run several examples, not just one.

**[SCREEN: challenge]**

Your challenge. Extend fitToBudget so that it can pin a message, for example the one with the order number, and never drop it. You're done when a test shows the pinned message surviving while newer ones are dropped, and the total still fits inside the budget.

**[SCREEN: checkpoint]**

The checkpoint is in the course repository: the pricing table, the context budget, the tests, and a script that runs every experiment you saw today. You can repeat all of them with your own key, for a tiny fraction of a cent.

**[SCREEN: recap]**

Let's recap. Tokens are what you send, what you wait for, and what you pay for, so count them. The context window is a shared limit, not a memory. Reasoning tokens are invisible, but you pay for them, and they use up your output limit. Always check the status. And the same prompt can give a different answer, so test the rules and not the wording.

**[SCREEN: next]**

Next, in lesson 3, we use the Claude API, and the OpenAI API. We'll take a first integration apart line by line, on a secure backend, with both providers behind one contract.

**[SCREEN: brand-ending]**

If this lesson helped you, give it a like, subscribe to AI Learning Stack, and ask your questions in the comments. I'll see you in lesson 3.

---
