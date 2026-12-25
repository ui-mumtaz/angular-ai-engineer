# Lesson 19 voiceover script — Agent fundamentals: plan, act, observe, and stop

Runs: `lab/runs/l19-*` (2026-12-25). `first-run`, `investigate`, `blind`, `plan` and `simple` are live OpenAI calls (gpt-6-luna). `runaway` uses a simulated model, `map` uses no model. The exports, the storage and the services are invented demo data. Workflow and agent: Anthropic, "Building effective agents", read 2026-12-25. Price 0.10 USD input and 0.50 USD output per 1M tokens: OpenAI pricing page, checked 2026-12-25. Code: commit `9bd2900`.

## Narration script

**[SCREEN: cold-two-paths]**

Two customers write almost the same sentence. My export failed, what can I do? For the first one, the storage was full. For the second one, a service was down. To find that out, you have to look at different things. So which steps would you write into your code, before you know the cause?

**[SCREEN: cold-found]**

I didn't write any steps. I gave the model four small tools and a goal. For the first customer, it checked the storage. For the second one, it checked the service. It found its own way, and both causes were right. But in my very first run, one number in the answer was wrong. We'll look at that, too.

**[SCREEN: brand-intro]**

Welcome to AI Learning Stack, and to lesson 19 of Angular AI Engineer.

**[SCREEN: title]**

With this lesson, we start module 7: agents. It's a big word, and there's a lot of noise around it. Today, we make it small. You'll see that an agent is mostly a loop that you already know.

**[SCREEN: objectives]**

By the end, you'll be able to do four things. Explain what an agent is, in one sentence. Decide when you don't need one. Build the loop as a small state machine. And make sure that every run comes to an end, with a reason that you can read.

**[SCREEN: what-is-agent]**

So, what is an agent? Here's my sentence for it. In a normal program, your code decides what the next step is. In an agent, the model decides what the next step is, and your code decides if that step is allowed. That's really the whole difference.

**[SCREEN: recipe-idea]**

Think about cooking. A recipe tells you each step, and it's always the same. That's a normal program. Now imagine a cook who opens your fridge, looks at what's there, and decides. That's an agent. The cook is more flexible. But with the recipe, you know what's for dinner.

**[SCREEN: workflow-word]**

Anthropic has a useful article about this, and they use two words. A workflow follows a path that was written in code. An agent chooses its own path. Both can use a model, and both can use tools. And their advice is to start with the simplest thing that works. I agree with that.

**[SCREEN: already-had]**

And maybe you're thinking: wait, didn't we build that in lesson 10? The model asks for a tool, we run it, and it can ask again. You're right! That was already the heart of an agent. So what's missing? Four things: a goal, a state, a limit for everything, and a clear ending.

**[SCREEN: when-title]**

But before we build it, let's talk about when you shouldn't. I think that's the more important question. Because an agent costs more, it's slower, and it's harder to test. You should get something for that.

**[SCREEN: simple-question]**

Here's a question that we know well. Where is my order, number 1042? There's no puzzle in it. Read the number, load the order, write a sentence. I know the steps before the customer has finished typing. So I built it both ways, and compared them.

**[SCREEN: simple-run]**

With fixed steps, it's one model call, and 73 input tokens. The agent needs two calls, and 469 input tokens. That's more than six times as much, for the same answer. The fixed steps took 1.1 seconds, and the agent took 1.6. These are averages of only five runs, but the direction is clear.

**[SCREEN: simple-lesson]**

And money isn't even the main point. The fixed version always loads the order. Always. It can't forget it, and it can't choose the wrong tool. If you can draw the way as a simple flowchart, then write it as code. You don't get extra points for using an agent.

**[SCREEN: when-yes]**

So when is an agent a good idea? When you can't draw the way before you start. When the next step depends on what you find. And when there are so many possible ways that nobody wants to write them all down. Finding the cause of a problem is a perfect example.

**[SCREEN: three-questions]**

I ask three questions before I build one. Does the path really change from case to case? Can we check the result, or repair a mistake? And is it okay if it takes a few seconds and a few more tokens? If one answer is no, I look for something simpler.

**[SCREEN: example-title]**

So let's take our example. A customer creates an export of a project. That's a big file with all the data. Sometimes, the export fails. The customer sees a red label, and nothing else. They ask our assistant: why, and what can I do now?

**[SCREEN: four-tools]**

The agent gets four tools. One lists the exports. One shows the details of a single export, with an error code. One shows how much storage is used. And one tells us if a service is working. They're demo data, and every one of them only reads. Nothing in this lesson can change anything.

**[SCREEN: tool-hints]**

And the descriptions connect them. The first one says: this doesn't tell you why an export failed, use the other tool for that. The storage tool says: use it when an error is about storage. So the map is already in the descriptions. We don't write the way, but we do put up the signs.

**[SCREEN: loop-idea]**

Now the loop. It has three words, and you'll see them in every article about agents. Think: what do I need next? Act: call a tool. Observe: read the result. And then think again, with a little more knowledge than before.

**[SCREEN: atlas-run]**

Here's the real run for the project Atlas. First, the agent lists the exports. Then it opens the one that failed. The error says: storage full, and it needs 4 gigabytes. So now it checks the storage. And then it answers: free up at least 1.5 gigabytes, and try again.

**[SCREEN: borealis-run]**

And here's the second customer, with the project Borealis. The first two steps are the same. But now the error says: service unavailable, and it names the service for files. So the agent never looks at the storage. It checks that service, and sees that the problem is over. The answer is: try it again.

**[SCREEN: ground-truth]**

Look at how each step stands on a fact. The model doesn't guess that the storage is full. It reads it. After every action, there's something real from our system. If an agent only talks to itself for five rounds, without a result from outside, it can drift away from the truth, and nobody notices.

**[SCREEN: cost-run]**

And the price? Each of these runs needed four model calls, about 1,800 input tokens, and around 5 seconds. In money, that's about 0.03 cents. So one run is really cheap. But notice the 5 seconds. In a chat, you have to show the customer that something is happening.

**[SCREEN: growing]**

Why so many input tokens for such a short question? Because each call sends everything again. The instructions, the tools, and all the results so far. The fourth call carries the results of the first three. So a run with twice as many steps costs more than twice as much. Short runs are good runs.

**[SCREEN: state-title]**

Now we build it. In lesson 10, our loop had a few variables: a list of steps, a counter, and a trace. That works. But you can't look at it from outside, and you can't stop it and ask: where are you right now?

**[SCREEN: state-machine]**

So this time, we write it as a state machine. That sounds like a lot of theory, but you use one every day. A traffic light is red, green, or yellow. It's always exactly one of them. And from red, it can't go anywhere it wants.

**[SCREEN: phases]**

Our agent has four phases. Planning, thinking, acting, and done. Thinking means that we're waiting for the model. Acting means that our tools are running. And observe isn't a phase of its own. It's the moment when the results arrive, and we go from acting back to thinking.

**[SCREEN: events]**

Between the phases, there are events. The model asked for tools. We observed the results. The run ended. An event is a small piece of data, and nothing else. You can print it, you can put it into a test, and you can send it to the screen.

**[SCREEN: transition-code]**

The heart of it is one function. It takes the old state and one event, and returns the new state. There's no model in there, no network, and no clock. If you've worked with a store in Angular, you know this idea. It's called a reducer.

**[SCREEN: allowed-map]**

And at the top of it, there's a small table. For each phase, it lists the events that may happen. While the agent is acting, results can arrive. While it's thinking, they can't. And when it's done, nothing can happen any more. If something else comes, we throw an error, because then we have a bug.

**[SCREEN: map-run]**

I ran it without any model, just to see it. Thinking. The model asks, and we're acting. The results come, and we're thinking again. It ends, and we're done. Then I tried one more call after the end. The answer was: this can't happen while the agent is done.

**[SCREEN: why-worth]**

Is that worth the extra file? I think so, for three reasons. You can test it in a millisecond. Every step has a name, so the log reads like a story. And the state is plain data, so we could save it. We'll need exactly that in lesson 21, when the server crashes in the middle of a run.

**[SCREEN: run-agent]**

Around it, there's the function run agent. It's surprisingly small. As long as we aren't done, it does the work of the current phase, and gets an event back. The event goes into the reducer, and we have the next state. That's the complete loop.

**[SCREEN: reuse]**

And the dangerous part, running a tool, isn't new at all. It's still the same function from lessons 10 and 12. It checks the name, the permission, and the input. It writes the audit log. An agent doesn't get its own way into our system. It has to use the same door as everyone else.

**[SCREEN: trust-boundary]**

Let me say this very clearly, because it's the most important line of this module. The model may choose the next step. It may never choose what it's allowed to do. The permissions come from our server, for the user who's signed in. An agent for Anna can do what Anna can do, and not one thing more.

**[SCREEN: spec]**

So what makes one agent different from another one? Only three things. Its instructions, its tools, and its limits. We put them into one small object. The loop is the same for all of them. In the next lesson, we'll write a second object, and get a completely different agent.

**[SCREEN: instructions]**

Here are the instructions. Work step by step. Facts come only from the tools. Never guess a cause. When you know it, stop and answer. And the last sentence is one that I'd never leave out: if you can't find the cause, say what you checked. You have to give the model a good way to fail.

**[SCREEN: plan-title]**

Now to a word that we haven't used yet: planning. Many agents write a plan first, before they do anything. It sounds clever, and it looks great in a demo. But does it help? I didn't know, so I built it, and measured it.

**[SCREEN: plan-code]**

The plan is one extra model call at the start. We use a structured output, like in lesson 5: a list with one to five short steps. Then our code puts that list below the question of the customer. And next to it, we write: change the plan when a result tells you something new.

**[SCREEN: wrong-number]**

But first, let me show you the mistake from the beginning. In my very first run, the agent did all the right steps. It saw that the export needs 4 gigabytes. It saw that 97.5 of 100 are used. And then it said: free up at least 4 gigabytes. Do you see the problem?

**[SCREEN: wrong-why]**

There are already 2.5 gigabytes free. So 1.5 more would be enough. The path was perfect, and the facts were correct. Only the last small calculation was missing. The customer would have deleted more than twice as much as necessary. And the answer sounded completely sure.

**[SCREEN: experiment]**

So I had two ideas. Maybe a plan helps the model to think more carefully. Or maybe my tool is the problem. It returned used and total, and left the subtraction to the model. So I changed the tool. It now also returns how much is free. Then I ran each version ten times.

**[SCREEN: experiment-run]**

And here's the honest result. All three versions were right, ten times out of ten. Even the old one! I couldn't make the mistake happen again. That's typical for this work. A mistake shows up once, you look for it, and it hides. It isn't gone. It's just rare.

**[SCREEN: plan-verdict]**

So for the plan, I can't show you any advantage here. But I can show you the price. Five model calls and not four. About 2,200 input tokens, and not 1,800. And 7 seconds, where it was 5 before. For a job with three steps, I leave the plan out. In our code, it's off by default.

**[SCREEN: plan-when]**

Does that mean that plans are useless? No. I only tested one short question, with one model. For a job with 20 steps, or if a person should see the plan and agree to it before anything happens, a plan can be really valuable. The rule is only: measure it, before you pay for it.

**[SCREEN: plan-not-permission]**

And one warning about plans. A plan is text from a model. It isn't a permission. If the plan says "step 4, delete the old project", that doesn't mean that anybody allowed it. Every single call goes through our checks, planned or not.

**[SCREEN: better-tool]**

And the better tool? I kept it, even though my test couldn't prove that it helps. Because a subtraction is something that our code can do, every time, for free. That's a rule that I trust: let the model decide where to look, and let the code do the math.

**[SCREEN: blind-title]**

Now I wanted to make it harder. What happens if an important tool is missing? In real projects, that's normal. You never have a tool for everything. So I took the storage tool away, and asked: how much storage do I have to free up?

**[SCREEN: blind-run]**

The agent lists the exports, and opens the failed one. It sees: storage full, needs 4 gigabytes. And then it says: free up at least 4 gigabytes. No doubt, and no warning. It had no idea how much is free. And it didn't tell us that it had no idea.

**[SCREEN: blind-lesson]**

It wasn't a lie. It read a number, and used it. But an agent doesn't know what it can't see. And my instruction, never guess, didn't stop it, because for the model this wasn't a guess. So sentences in a prompt help, but they aren't a guarantee.

**[SCREEN: blind-fix]**

What would I do about it? The best fix is again in the data. The export itself could return how much is missing. Then no path can lead to the wrong number. And before an agent goes live, take its tools away, one after the other, and read what it says. That's a cheap test, and it's a very honest one.

**[SCREEN: limits-title]**

And now to the part that decides if you can sleep at night. The model chooses how often our code runs. So what if it never stops? Every agent needs hard limits, and they have to live in our code. The model can't see them, and it can't change them.

**[SCREEN: four-limits]**

Our agent has these. At most 6 model calls. At most 8 tool calls. Ten seconds for one tool, and 60 seconds for the complete run. And each answer has a maximum length. For our question, we needed four calls. So the limit isn't there for the normal case. It's there for the strange one.

**[SCREEN: runaway-run]**

I tested it with a simulated model that only ever asks for tools. It asks, we act, it asks again. After five rounds, there's only one call left. And for that one, we forbid the tools. So the model has to say what it knows. And the customer gets an answer, and not an endless spinner.

**[SCREEN: keep-last]**

That's a small trick with a big effect. We always keep the last call for the answer. If you use all of them for tools, and then stop, you've paid for everything, and the customer gets nothing. It's like a long drive. You keep enough fuel to get home.

**[SCREEN: stop-reasons]**

And when a run is over, we write down why. Answered is the good one. Then there's the turn limit, the call limit, and the time limit. Canceled means that the customer left. Refused and cut off come from the model. And failed means that the provider was down, or that we have a bug.

**[SCREEN: one-reason]**

Every run has exactly one reason. That sounds like a detail, but it's the most useful number you'll have later. If 95 of 100 runs end with answered, that's great. If 20 of them end with the turn limit, something is wrong. Maybe a tool description, or maybe the job is just too big.

**[SCREEN: no-exception]**

One decision in the code may surprise you. When a run goes badly, our function doesn't throw an exception. It returns the state, with the reason. Why? Because something was already done. Maybe three tools have run, and we've paid for them. With an exception, all of that is lost.

**[SCREEN: events-ui]**

There's another nice thing about the events. After each step, our loop calls a function, and tells it what happened. Today, it only prints a line. In an Angular app, the same event could become a line on the screen: checking your exports, checking your storage. Then 5 seconds feel a lot shorter.

**[SCREEN: events-careful]**

But don't send the raw events to the browser. They contain the results of the tools, and the internal messages of the model. Send only a short name of the step. The browser is outside of our trust boundary, and that doesn't change because a feature has a cool name.

**[SCREEN: tests]**

The lesson adds 10 tests. They use the real loop and a fake network, so they don't need a key. The first one is my favorite. It sends a list of events through the reducer, two times, and checks that both states are the same. No model could ever give you that promise. But the code around it can.

**[SCREEN: frameworks]**

Maybe you're asking: isn't there a library for this? Yes, several. OpenAI has one, Anthropic has a tool runner in its SDK, and there are many others. They can save you work. I still want you to write this loop once. It's less than 100 lines. After that, you can judge what a library does for you.

**[SCREEN: honest-limits]**

What's still missing? The runs live in memory, so a restart loses them. There's no budget for money yet. This agent only reads, so it can't do any harm, but it can't do much good, either. And I tested it with invented data and one OpenAI model. We'll work on that in the next two lessons.

**[SCREEN: common-mistakes]**

These are the mistakes I'd look for in a review. An agent for a job with fixed steps. A loop without a limit. Limits that are only written in the prompt. Math that the model does, and the code could do. And a run that just stops, and nobody knows why.

**[SCREEN: interview-1]**

Interview questions. Question one: what's the difference between a workflow and an agent? In a workflow, the code decides the next step. In an agent, the model decides it, from the results so far, and the code checks it. If you know the steps before you start, take the workflow.

**[SCREEN: interview-2]**

Question two: how do you make sure that an agent stops? With hard limits in the code, for calls and for time. Keep the last call for the answer, and save one stop reason. Question three: why a state machine? Each step is explicit, wrong steps are refused, and the state is plain data that you can test.

**[SCREEN: challenge]**

Your challenge. Invent a third cause for a failed export. For example, a project that was deleted. Add the demo data, and one new tool, but don't change the instructions. You're done when the agent finds the new cause on its own, and when the two old cases still work.

**[SCREEN: checkpoint]**

You'll find the checkpoint in the course repository. Start with the commands map and runaway, because they don't need a key. Then try investigate, and read it line by line. Blind, plan, and simple make real calls, too. Plan is the biggest one, with 31 runs. In my case, it cost about one cent.

**[SCREEN: recap]**

Let's recap. In an agent, the model chooses the next step, and your code decides if it may happen. If you know the steps, write them as code. Think, act, observe, as a small state machine. Keep the last call for the answer. And every run ends with a reason.

**[SCREEN: next]**

Next, lesson 20, and we build an agent for a real job: customer support. It reads the help pages, it looks at orders, and it knows when to hand over to a person. And we'll run the same agent with OpenAI, and with a simulated Claude.

**[SCREEN: brand-ending]**

If this lesson helped you, give it a like, subscribe to AI Learning Stack, and ask your questions in the comments. I'll see you in lesson 20.

---
