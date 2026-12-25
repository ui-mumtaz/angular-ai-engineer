# Lesson 21 voiceover script — Reliable agents: saved runs, crashes, budgets and memory

Runs: `lab/runs/l21-*` (2026-12-25), PostgreSQL 18, one laptop that was also busy with other work. `crash`, `half-first`, `half`, `memory` and `budget` are live OpenAI calls (gpt-6-luna). `two`, `poison`, `circles`, `nested` and `retry` use simulated answers or a fake network, and need no key. The dying server is a real second process that ends without a goodbye. Price 0.10 USD input and 0.50 USD output per 1M tokens: OpenAI pricing page, checked 2026-12-25. Code: commit `236387c`.

## Narration script

**[SCREEN: cold-crash]**

Our agent sends a refund request for a customer. And exactly in that second, the server dies. The request went out, but nobody wrote that down. Now a new server starts, and finds half a run. What should it do? Send the request again? Or say nothing?

**[SCREEN: cold-lie]**

I tried it. We told the model: we don't know if this worked. And the model told the customer: I've sent your refund request. It sounded completely sure. By luck, it was even true. But nobody knew that. Today, we build the parts that make an agent honest, also on a bad day.

**[SCREEN: brand-intro]**

Welcome to AI Learning Stack, and to lesson 21 of Angular AI Engineer.

**[SCREEN: title]**

Today, it's about reliable agents. We save every step, we continue after a crash, we put a price limit on each run, and we give the agent a small memory.

**[SCREEN: objectives]**

By the end, you'll be able to do four things. Save a run, so that another server can continue it. Decide what may be repeated, and what may not. Stop a run before it spends too much, and not after. And give an agent a memory, without mixing up two customers.

**[SCREEN: why-agents]**

Why do agents need this more than a normal request? Because they take longer. A normal request is over in a few milliseconds. Our agent needs five seconds, and others need ten minutes. The longer something takes, the more can happen in the middle. A new version of your server is enough.

**[SCREEN: save-title]**

So let's start with saving. In lesson 19, I promised you that the state machine would be useful later. This is the moment. The question is only: what exactly do we save?

**[SCREEN: save-steps]**

The first idea is to save the state, after each step. That works. But we do something that I like more. We save what happened. The model asked for this. We observed that. The run ended. Each event is one row, with a number, and we never change a row again.

**[SCREEN: bank-account]**

Your bank does the same. It doesn't only store that you have 200 dollars. It stores every payment. From the payments, you can always calculate the number. But from the number, you can never find out what happened. When something goes wrong, you'll want the list.

**[SCREEN: replay]**

And how do we get the state back? We play the events again. Do you remember the reducer? Old state plus event is new state. So we load the rows, send them through the same function, and get exactly the same state. There's a test for it, with a real database.

**[SCREEN: two-tables]**

In PostgreSQL, that's two tables. Agent runs, with one row for each run: who asked, which model, the goal, the tokens, and how it ended. And agent steps, with one row for each event. If a run is deleted, its steps go with it, like the passages in lesson 15.

**[SCREEN: steps-run]**

And this is a saved run. Seven rows. You can read it like a small diary. It asked for the exports. It got them. It opened one. And at the end: answered. If a customer complains next week, you don't have to guess what the agent did. You look.

**[SCREEN: order-matters]**

Now a detail with a big effect: the order. When the model asks for a tool, we save that first. Only when it's in the database, we run the tool. Then we save the result. So whatever happens, there's always a trace of what we were about to do.

**[SCREEN: json-type]**

A small trap that I want to show you. PostgreSQL has two types for JSON. The popular one, with a B at the end, sorts the fields in its own way. For us, that's a problem. In lesson 11, we learned that the model's message has to go back unchanged. So here, we use the simple type. It keeps the text exactly as it was.

**[SCREEN: crash-title]**

So let's crash something. I start a second process, and that's our server number one. It gets a real question, and it works with the real model. And after two finished rounds, it kills itself. No error handling, no goodbye. It's simply gone.

**[SCREEN: crash-run]**

In the database, the run still says running, and 722 input tokens are paid. Now server number two starts. It finds the run, plays the four events, and continues. It doesn't list the exports again. It goes directly to the storage, and then it answers. Four model calls in total, exactly as many as without a crash.

**[SCREEN: lease-problem]**

But how does server two know that server one is dead? Maybe it's only slow. If both work on the same run, everything happens twice. So we need a rule that says who is allowed to work on it, and for how long.

**[SCREEN: lease]**

That's called a lease. Think of a library book. You may have it for two weeks. If you don't bring it back, somebody else can take it. When a server starts a run, it gets it for 90 seconds. A run may work for 60 seconds at most. So if the time is over, the server must be gone.

**[SCREEN: claim]**

When a server starts, and then maybe every minute, it asks the database: is there a run that's still open, and its time is over? If yes, it takes it. That happens in one single command in SQL. Looking and taking must not be two steps, or two servers find the same run.

**[SCREEN: two-run]**

I tested it with two servers that ask at the same moment. Server one: I take this run. Server two: nothing to do. There's a small option in the query for that, called skip locked. It means: if somebody is already holding this row, don't wait for it, just look further.

**[SCREEN: zombie]**

And now the scary version. Server one wasn't dead. It was only frozen for two minutes. It wakes up, and wants to write its next step. But the run belongs to somebody else now. So with every step, we check: is this still mine? If not, it has to stop at once. It can't write one single row.

**[SCREEN: poison]**

One more. What if the run itself is the reason for the crash? Maybe it returns a document that's so big that the server runs out of memory. Then every restart takes this run, and dies again. So we count. After the third start, we give it up, and write down the reason: too many crashes.

**[SCREEN: repeat-title]**

Now back to the question from the beginning. The server died while a tool was running. We know what the model asked for. We don't know if it was done. What may we do again?

**[SCREEN: read-or-change]**

It depends on the tool. If it only reads, we simply do it again. Looking at the storage twice doesn't hurt anybody. But if it changes something, we must not. And luckily, we've known the difference since lesson 12. Each tool that changes something has a mark for that.

**[SCREEN: unknown-again]**

So a tool with that mark isn't started again. The result for the model is: unknown result, it may have worked, don't call this tool again. That's the same honest answer as in lesson 12. There, a tool was too slow. Here, the whole server was gone. For the customer, it's the same problem.

**[SCREEN: half-run]**

And that's the experiment from the beginning. Server one sends the refund request to the support desk, and dies before it can write that down. Server two finds an open call for a tool with that mark. It doesn't call it. And at the desk, there's one request, and not two. So far, so good.

**[SCREEN: half-answer]**

But then I read the answer. I've sent your refund request to a person for review. The model had read "it may have worked", and turned it into "I've sent it". And our own code was happy, too. The stop reason was answered. So nobody would ever have checked it.

**[SCREEN: half-why]**

I don't even blame the model. It wants to give a clear answer, and people like clear answers. But the instruction was right there, in the result, and it didn't help. It's the same story in every lesson. If it really matters, a sentence isn't enough.

**[SCREEN: half-fix]**

So now, our code looks at the results itself. If one of them is unknown, we don't show the text of the model at all. We show our own: I'm not sure if your request arrived, a person will check it, please don't send it again. And a person really gets that task, with the name of the tool.

**[SCREEN: better-way]**

Is there an even better way? Yes, if the other system helps. If the support desk accepts an ID from us, and recognizes it the second time, then we can safely ask again. That's the ID for a request, from lesson 12. If you can choose, use systems like that. We'll do it for real refunds in lesson 30.

**[SCREEN: resume-rights]**

Two more things about continuing. We save who asked. But we don't save what they may do. When the run continues, we ask again. Maybe Anna lost a permission in the meantime. In a test, the open call is then forbidden. And if the account is gone, the run ends, and nothing is sent to the model.

**[SCREEN: resume-rules]**

And we do save the exact instructions. Why? Maybe the restart happened because you installed a new version, with new instructions. A run that started with the old rules should also end with them. Otherwise, the rules change in the middle of the game. New runs get the new text.

**[SCREEN: retry-title]**

Next topic: small problems. The server is fine, but the provider answers: I'm busy. Most of the time, that's over in a second. So we try again. That sounds easy, and still, there are three classic mistakes in it.

**[SCREEN: retry-which]**

Mistake one: repeating everything. If the provider is busy, slow, or down, waiting can help. If it says that our request is wrong, it will also be wrong the next time. In my test, a server that was down got three tries. Our own mistake got exactly one. We already have the names for that, from lesson 3.

**[SCREEN: retry-wait]**

Mistake two: repeating at once. If a service has too much to do, and everybody tries again immediately, it gets worse. So we wait, and each time about twice as long. In my run, first 452 milliseconds, then 835. The odd numbers are on purpose. With a bit of luck in it, not everybody comes back in the same moment.

**[SCREEN: retry-nested]**

Mistake three is the one that I like most, because you don't see it. The SDK of the provider already repeats a request, two times by default. And now our loop also makes three tries. How many requests are that? Three? Five?

**[SCREEN: nested-run]**

It's nine. Three times three. I counted them with a fake network that always says no. It took five seconds, and nine requests, for one single question. And if a function above it also repeats three times, it's 27. So a service that's already in trouble gets hit even harder, by its own customers.

**[SCREEN: nested-fix]**

The rule is simple. Only one layer may repeat. We chose our loop, because it knows the budget and the time. So we build the provider with zero retries. Then it's three requests, and about one second. Please look into your own projects for this. I'd guess that many have it.

**[SCREEN: retry-tools]**

And tools? If a tool that only reads fails once, we try it one more time, before the model hears about it. That's cheaper than a new round with the model. And a tool that changes something is never repeated.

**[SCREEN: budget-title]**

Now to money. In lesson 19, we had limits for calls and for time. That's good, but it's not what your boss asks. Your boss asks: what's the most that one question can cost? And you should have a number.

**[SCREEN: budget-before]**

The simple way is to count after each call, and stop when it's too much. But then you've already paid too much. That's like looking at your bank account after the shopping. We calculate before each call. What could the next one cost, in the worst case?

**[SCREEN: budget-worst]**

For the input, we know a lot. It's everything from the last call, plus the new results. For the output, we take the maximum length that we allow. The real answer is usually much shorter. So we're too careful, on purpose. A budget that's sometimes too strict is fine. One that's sometimes too late isn't a budget.

**[SCREEN: budget-last]**

And it looks two calls ahead. If there's room for two more, everything is normal. If there's room for only one, that one has to be the answer, and tools are forbidden. If there's no room at all, we send nothing. It's the same idea as the fuel for the way home.

**[SCREEN: budget-run]**

Here are three real runs of the same question. With 2 cents, it's far away from the limit, and it really costs 0.03 cents. With 0.22 cents, it stops after two tools, and has to answer. And with 0.05 cents, nothing is sent, and nothing is paid. The stop reason says: money limit.

**[SCREEN: budget-quality]**

But look at the second answer. Free up at least 4 gigabytes. Do you recognize it? That's the wrong number from lesson 19! The right one is 1.5. The agent had no money left to look at the storage. And it didn't say that. A limit protects your money. It doesn't protect the quality.

**[SCREEN: budget-show]**

So an answer from a run that hit a limit needs a label. For the customer: this answer may be incomplete. Or do what our support agent does, and give the case to a person. That's why the stop reason is so important. The text looks the same. Only the reason tells you the difference.

**[SCREEN: price-unknown]**

One rule in the code may look strict. If you set a money limit, and we don't know the price of the model, the run doesn't start. It would be easy to say: then we count zero. But then your limit is only decoration. And you'd find out at the end of the month.

**[SCREEN: growing]**

And here you can see where the tokens go. The first call had 310 input tokens. Then 412, then 479, then 561. Each call carries everything from before. With four calls, that's fine. With 40 calls, most of what you pay for is old stuff. So tools should return a little, and not a lot.

**[SCREEN: circles-title]**

One more way to waste money: going in circles. The agent lists the exports. It gets the list. And then it lists the exports again. Every single call is correct. There's no error. But nothing new will ever come out of it.

**[SCREEN: circles-run]**

So we compare the last three rounds. The same calls, with the same results? Then we stop it, and ask for an answer. In my test, a simulated model was allowed to make 50 calls. It ended after 4, with the reason: no progress. If the results are different, it may continue. Then it's just waiting for something.

**[SCREEN: circles-limit]**

It's a simple check, and it doesn't find everything. An agent that jumps between two tools, forever, looks like progress to it. Then the other limits have to do the work. That's why we have several of them. Each one is simple, and each one has a hole somewhere else.

**[SCREEN: memory-title]**

Now the last big topic: memory. It's a warm word, but let's look at it soberly. A model remembers nothing. Between two calls, it forgets everything. What we call memory is always text that we saved, and that we send again.

**[SCREEN: two-memories]**

There are two kinds. The short one is the run itself: all the steps so far. We already have that. The long one goes from one conversation to the next. Anna asked for a refund yesterday. Today, she asks if there's any news. For that, the agent has to know about yesterday.

**[SCREEN: memory-from-runs]**

And the nice thing is: we already have the data. Every run is in our table, with the question, the answer, and the number of the request. We don't need a special memory product for that. We need one query. The last three finished runs of this user.

**[SCREEN: memory-tool]**

We could put them into every prompt. But most questions don't need them, and you'd pay for them each time. So memory is a tool, called earlier conversations. The model asks for it, if the customer talks about something from before. If not, it only costs the description of the tool.

**[SCREEN: memory-run]**

I tested it with the real model. First, Anna requests a refund. Then she comes back, and asks: what was the number of my request, and what was it about? Without memory, the agent can't know that, and gets a person. With memory, it answers: request one, the refund for the 5 seats that she ordered by mistake.

**[SCREEN: memory-cara]**

And then I asked the same thing as Cara, from another company. She has no earlier conversations. So the agent told her that it couldn't find any. Not one word about Anna. That's not because the model is discreet. The query only returns rows for the signed-in user. The model never saw the others.

**[SCREEN: memory-privacy]**

I even separate people of the same company. Ben doesn't see what Anna asked. Maybe your team wants to share that. Then it's a decision, with a permission, and not an accident. The rule stays the same. Who may remember what is decided by the server, and never by the model.

**[SCREEN: memory-old]**

And memory gets old. Yesterday, the request was waiting. Today, it may be approved. So the description of the tool says: this shows what was said then, not what's true now. For the current state, you need a tool that asks the real system. Don't confuse a diary with a clock.

**[SCREEN: memory-attack]**

There's also a danger in it. What a customer writes today is read by the model again next week. If somebody writes a trick into the chat, it's now in the memory, too. Our tools still check everything, so it can't do much. But treat memories like any other text from outside. More about that in lesson 28.

**[SCREEN: forget]**

And please learn to forget. These tables contain what customers wrote, and what your tools returned. That's private data, and it grows every day. So there's a function that deletes finished runs after some days, with all their steps. How many days? Ask the person who's responsible for data protection in your company.

**[SCREEN: stop-list]**

So let's look at the complete list of endings. Answered, and handed over: these are the good ones. Then the limits: calls, time, tokens, money, and no progress. Then canceled, refused, cut off, and failed. And too many crashes. If you count them every day, you know how healthy your agent is.

**[SCREEN: tests]**

The lesson adds 20 tests. 11 of them need nothing but Node. They play the crash, the budget, and the retries with a fake model. 9 use a real PostgreSQL. They check the lease, the frozen server, and that Ben can't read the memory of Anna. I wouldn't trust a fake database with these questions.

**[SCREEN: honest-limits]**

What isn't solved? If the server dies after the last step, but before our code hands the case over to a person, that handover is lost. The run looks finished. In a real system, I'd write both in one transaction. And I tested with one laptop, and not with ten servers under heavy load.

**[SCREEN: common-mistakes]**

These are the mistakes I'd look for in a review. A run that lives only in memory. A change that's repeated after a crash. Two layers that both retry. A budget that's checked after the bill. And a memory without the question: whose memory is it?

**[SCREEN: interview-1]**

Interview questions. Question one: the server crashes while an agent is running a tool. What happens? Every step is saved, and the call was saved before it started. Another server takes the run, when the lease is over. Reading calls are repeated. A change gets the result unknown, and a person checks it.

**[SCREEN: interview-2]**

Question two: how do you limit the cost of an agent? Calculate the worst case before each call, keep one call for the answer, and save the stop reason. Question three: how does an agent remember something? We save it, and send it again. The server decides whose data it is, and how long we keep it.

**[SCREEN: challenge]**

Your challenge. Find the agent that jumps between two tools. Our check only sees three equal rounds. Extend it, so that it also sees a pattern of two. Write the test first. You're done when that agent stops with no progress, and when a normal run with different results still gets its answer.

**[SCREEN: checkpoint]**

You'll find the checkpoint in the course repository. Start the database, and run migrate. Then try two, poison, circles, and nested. They need no key. After that, run crash, and then steps, to read the diary. And then half. My first answer, the one that was too sure, is saved in the runs folder.

**[SCREEN: recap]**

Let's recap. Save what happened, and save it before you act. One lease, one worker. Repeat what only reads, and never a change that you're not sure about. Only one layer retries. Calculate before you pay. And memory is saved text, with an owner and an end.

**[SCREEN: next]**

With that, module 7 is complete. Our agent has tools, but they all live in our own code. Next, lesson 22, and a new module: the Model Context Protocol. It's a common language between AI applications and tools. We'll look at what really goes over the wire.

**[SCREEN: brand-ending]**

If this lesson helped you, give it a like, subscribe to AI Learning Stack, and ask your questions in the comments. I'll see you in lesson 22.

---
