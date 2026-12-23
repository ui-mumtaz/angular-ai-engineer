# Lesson 6 voiceover script — Provider abstraction: one interface, two providers

Runs: `lab/runs/l06-*` (2026-12-23). Code: commit `4d5149b`. The live Claude API was not called: Claude's side uses Anthropic's real SDK with a fake network.

## Narration script

**[SCREEN: cold-switch]**

I changed one word in a config file, from openai to claude, and I sent three support tickets. An export button that doesn't work. A customer who wants to delete their account. And a simple question: do you have an API? All three came back with status 200. And all three said the same thing: this customer was charged twice, and wants a refund.

**[SCREEN: cold-why]**

None of them had said that. No error, no crash, and a green status in the log. My code was built to make switching providers easy. And it was easy. It just wasn't safe. Today, we fix that.

**[SCREEN: brand-intro]**

Welcome to AI Learning Stack, and to lesson 6 of Angular AI Engineer.

**[SCREEN: title]**

Provider abstraction: one interface, two providers. In short: how to make a change of provider a decision, and not a rewrite, and not a surprise either.

**[SCREEN: objectives]**

By the end, you'll be able to do four things. Hide two different APIs behind one small contract. Translate the places where they really differ. Prove with one set of tests that both of them keep the same promises. And add a backup provider that helps when it should, and stays quiet when it shouldn't.

**[SCREEN: what-happened]**

First, what happened in that cold open? I had no key for Claude. So, back in the first lessons, I wrote a small mock, a stand in that always returns the same sample answer. And I added a helpful rule: if the key is missing, use the mock. On my laptop, that was practical. On a live system, it means that a missing key turns into made-up answers.

**[SCREEN: mock-word]**

And to be fair, there were hints. The summary started with the word mock, in brackets, and one line in the startup log said it too. But no customer reads our log. And the code that uses the category doesn't read the summary. A hint isn't a safeguard.

**[SCREEN: fix-mock]**

The fix is small. The mock is now a provider with its own name, and you have to ask for it: claude mock. If you ask for the real Claude and there's no key, the server doesn't start. It tells you which variable is missing, and why it's needed. Failing at the start is annoying for one developer. Failing quietly is a problem for every customer.

**[SCREEN: why-abstract]**

So why do we want two providers at all? There are three good reasons. One of them can be down, and your support desk still has to work. Models and prices change, and next year, another one may suit you better. And some customers have a contract that names the provider they accept.

**[SCREEN: without]**

Without a plan, this is what happens. The import of one SDK is in 12 files. Its error classes are in your routes. Its field names are in your database, and even in your Angular templates. Then switching isn't a decision any more. It's a project, and nobody wants to start it.

**[SCREEN: contract]**

Our answer is one interface, called AI provider. It has three methods. The first one is generate text. Then generate structured, and stream text. That's it. Everything above this line speaks our own language. Everything below it speaks the language of one vendor. We've been building it since lesson 3, and today we find out how good it really is.

**[SCREEN: whose-words]**

One detail decides whether this works. The words in the contract are ours. We say finish, and not stop reason. We say max output tokens, and we explain what it means. If you simply copy the names and the ideas of your first provider, you don't have an abstraction. You have the first provider, with an extra file.

**[SCREEN: requests]**

Let's look at the differences, starting with the request. This is one call in our app, and these are the two requests that the real SDKs send. OpenAI gets instructions and input. Claude gets system, and a list of messages. The limit is called max output tokens on one side, and max tokens on the other. And for Claude, that limit isn't optional.

**[SCREEN: store]**

There's one more line on the OpenAI side: store, false. If you leave it out, the default is true, and the response is kept, so that you can load it again later. We don't need that, so we say no. The adapter is the right home for a line like this. No route should have to remember it.

**[SCREEN: answers]**

Then the answer comes back. OpenAI's SDK gives you the text in one field, called output text. Claude returns a list of content blocks, and a block can be text, or something else, like a request to use a tool. So our Claude adapter keeps the text blocks, and joins them. The app gets one string, both times.

**[SCREEN: usage-trap]**

The next one is sneaky. Both report a number called input tokens, and it doesn't mean the same thing. With OpenAI, tokens from the cache are part of that number. With Claude, they're counted in separate fields, next to it. We don't use Claude's cache yet, so our numbers are fine today. But the day we do, the cost report would be wrong, without any error.

**[SCREEN: same-name]**

Remember that one, because it's the most dangerous kind of difference. When two fields have different names, your editor complains. When they have the same name and a different meaning, nobody complains. So when you write an adapter, don't only check that the types fit. Read what each field means, for both providers.

**[SCREEN: stop-question]**

Now the biggest difference: why did the model stop? Did it finish, or was it cut off? Did the provider refuse? In lesson 5, this was the very first check before we read an answer. So the translation has to be right. And mine wasn't.

**[SCREEN: before-stops]**

I tested every reason that I could find, against my old code. Look at the red lines. Claude pauses its turn: complete. Claude wants to use a tool: complete. OpenAI cancels the response: complete. A reason that doesn't even exist yet: complete. In 5 out of 14 cases, an answer that wasn't finished was treated as finished.

**[SCREEN: why-default]**

Why? Because of one small habit. My code checked for the bad reasons that I knew, and called everything else complete. That's an optimistic default. It works on the day you write it. Then the provider adds a new reason, and your code says: never heard of it, so it must be fine.

**[SCREEN: unknown]**

So the contract got a fourth word. We had complete, length, and blocked. Now there's also unknown. It means: the provider told us something that we don't understand. And there's one rule for it. Unknown is never treated as a finished answer. Only the reasons that we know are good count as good.

**[SCREEN: record-type]**

In TypeScript, we can get some help with that. This table lists every stop reason that the SDK knows, and the type says that no reason may be missing. If a new version of the SDK adds one, our project stops compiling, until somebody decides what it means. That's a good kind of error. You see it at your desk, and not at three in the morning.

**[SCREEN: newer-api]**

But types aren't enough, and I can show you why. Anthropic's documentation describes a reason called schema enforcement failed, for newer models. The SDK version in our lab doesn't have it in its types yet. So the API can be ahead of your types. That's why we need both: the table for what we know, and unknown for everything else.

**[SCREEN: after-stops]**

And here's the same test with the new code. Finished means complete. If the answer was cut off, we call it length. Refused means blocked. And the strange ones, like a pause or a cancelled response, are now unknown. If a structured answer isn't complete, it becomes an error, exactly as in lesson 5. And in the chat, the user sees one extra sentence: the answer may be incomplete.

**[SCREEN: errors]**

Errors need the same treatment. When Claude has too much traffic, it can answer with status 529. That number isn't in most lists of HTTP codes, so a simple check could miss it. Our app never sees it. Both adapters translate their errors into one short list of our own words, like auth, timeout, bad request, and unavailable. And the routes only know those words.

**[SCREEN: contract-tests]**

So now we have a contract, and two adapters that claim to follow it. How do we know that they really do? A TypeScript interface only checks the shape of the methods. It can't check what they do. My old code passed the compiler every single time, and it still called a cancelled answer complete.

**[SCREEN: one-list]**

The answer is a contract test. You write your promises down once, as tests. Then you run the same list against every provider. A cut off answer is always length. A broken object is always an error. A wrong key is always auth. If a third provider joins one day, it gets the same list. When all of it is green, the provider is ready to join.

**[SCREEN: loop-code]**

In code, it's just a loop. Here's a list of providers, and here are the tests, inside the loop. Nothing in the test knows which provider it's looking at. If you ever need an if for one vendor in here, then stop, because the difference has just escaped from its adapter.

**[SCREEN: fake-net]**

And these tests don't call the internet. We use the real SDKs, and we replace only the network function, so we decide what the provider says. That's how you can test an outage, a refusal, and a brand new stop reason, in a few seconds, for free. What it can't tell you is how good the model's answers are. That's a different test.

**[SCREEN: switch-run]**

Let's try the switch again, this time with the ticket feature from last lesson. The same function, the same ticket, and once each provider. Both lines say billing, and approval needed. To be clear, the network is fake here, so this doesn't prove anything about quality. It proves that the feature works with both, and that not one line of it had to change.

**[SCREEN: backup]**

And now that both providers look the same, we can do something nice. We can put them in a row. If the first one is down, we ask the second one. That's called a fallback. And because the fallback has the same three methods, it's simply one more AI provider. The rest of the app doesn't even know that it exists.

**[SCREEN: fallback-code]**

This is the heart of it. We call the first provider. If it fails, we translate the error, and then we ask one question: can another provider help here? If the answer is no, the error goes up, unchanged. If the answer is yes, we write a line to the log, and call the second one. Once. There's no third try.

**[SCREEN: when-yes]**

So when can another provider help? In three cases only. The first one is busy. It's too slow. Or it's not available at all. In these cases, our request was fine, and somebody else can answer it.

**[SCREEN: when-no]**

When is a fallback no help at all? If our key is wrong, that's our mistake, and we have to hear about it. If our request is bad, the second provider would only get the same bad request. If the answer didn't match our schema, we want to know that, too. A fallback that hides these errors makes your system look healthy, while the bill for the second provider grows.

**[SCREEN: refusal-shopping]**

A refusal is a special case. The model declined to answer, for safety reasons. Anthropic's documentation says that you can try such a request again on a different Claude model. That's a choice, and you should make it on purpose. For our support desk, I decided against it. A refusal is an answer, and we don't go from provider to provider until somebody says yes.

**[SCREEN: fallback-run]**

Let's see it work. In this run, Claude is down. I faked that, with a real 529 answer. OpenAI is live, and it's a real call. The log shows the switch: from claude, kind unavailable, status 529, to openai. And then we get the right result: billing, a refund was requested, a person has to approve it, and the correct order number.

**[SCREEN: wrong-key]**

Then the same test, but this time the key is wrong. The result: kind auth, status 401, and the fallback isn't used. That's what we want. A wrong key isn't an outage. If the second provider had covered for it, we could have run like that for weeks, and nobody would have noticed.

**[SCREEN: deadline-bug]**

I also have to tell you about a mistake in my first version. Every call in our app has a deadline of 45 seconds. The problem was this. The first provider was allowed to wait for 30 seconds, and then to try again, twice. So when it was slow, it used up all the time. The backup was there, it was tested, and in a real slowdown, nobody would ever have asked it.

**[SCREEN: deadline-run]**

Here's a small version of that. The deadline is 3 seconds. In the first run, the slow provider may take 30, so the request fails after 3 seconds, and the second one never gets a chance. In the second run, the slow one has to give up after 1 second. And we have an answer after 1.2.

**[SCREEN: budget]**

So a backup needs a budget. Our first provider now gets 10 seconds, and one more try. That's about 20 seconds, less than half of the deadline. The rest belongs to the second one. And there's a test that does this little calculation, so nobody can break it by changing a number.

**[SCREEN: no-stream]**

There's one place where we don't use the fallback yet: streaming. When half of an answer is already on the screen, a second model can't continue it. It would start again, in a different style, and maybe with a different opinion. So for now, a stream uses the first provider only. That's a limit, and I'd rather tell you than hide it.

**[SCREEN: cost-of-backup]**

And a fallback isn't free. The second provider has other prices, and other limits. Its answers will sound a little different. And your customer's text now goes to a second company. So ask the people who are responsible for privacy before you turn it on, and not after. In our lab, it's off until you set it.

**[SCREEN: config]**

You set it with two variables. AI provider is the first one. AI fallback is optional. The server checks them at the start: each one needs its own key, they have to be different, and a mock can never be the backup. The browser has no say in this. If a user could choose the provider, they could also choose the most expensive one.

**[SCREEN: prompts-travel]**

What about the prompts? The request format is hidden now, but the behaviour of the model isn't. A prompt that you tuned for one model can do worse on another. So before you really switch, run the comparison from lesson 4 on the second provider: same questions, same checks. And if it needs its own version of the prompt, our registry has a place for it.

**[SCREEN: leaks]**

And please don't hide everything. If one provider has something special that you really need, then use it. Add it to the contract as an option, in your own words, and say what happens when a provider doesn't have it. A contract that only allows what everybody can do will slowly make your product worse.

**[SCREEN: compat]**

Some of you are thinking: why all this work? Anthropic has a compatibility layer, so you can use OpenAI's SDK with Claude. That's true, and it's great for a first test. But Anthropic's own documentation says that it's not a long-term solution for most use cases. For example, the strict setting for function calls is ignored. We use the Responses API, and that isn't possible there at all.

**[SCREEN: gateway]**

There are also libraries and gateways that do this job for you, with many providers. They can be a good choice. But then ask them today's questions. What do you do with a stop reason that you don't know? When exactly do you use the fallback? Does it hide a wrong key? If you can't find the answer, write a contract test, and find out.

**[SCREEN: when-not]**

And do you need a second provider on day one? Probably not. What you need on day one is the contract, because it costs one small file. The second adapter can wait until there's a reason. But write the contract with two sets of documentation open. That's the cheapest moment to find out where they differ.

**[SCREEN: angular]**

What changes in Angular? One line. The chat now knows the word unknown, and shows the same small warning as for a cut off answer. The component doesn't know which provider answered, and it doesn't care. That was the plan from the very first lesson, and now you've seen why it matters.

**[SCREEN: tests]**

There are 16 new tests, and 64 in total, and all of them pass. Nine of them are the same three promises, and each one runs three times: against OpenAI, against Claude, and against the pair with the fallback. That last one is my favorite. Even two providers together have to behave exactly like one.

**[SCREEN: honest-limits]**

What did we not prove? Claude itself still hasn't been called, because there's no key in this lab. Its adapter runs with Anthropic's real SDK, and with a fake network. The outage was fake as well. And I didn't compare the quality of the two models. Before you use this for customers, you have to do that part yourself.

**[SCREEN: mistakes]**

These are the mistakes I'd look for in a review. A mock that turns itself on. A new stop reason that counts as finished. A fallback for every error, even for a wrong key. And a backup that never gets any time, because the first provider used it all.

**[SCREEN: interview-1]**

Interview questions. Question one: how do you support two model providers in one application? One small contract in your own words, one adapter for each provider, and one list of contract tests that runs against all of them. The choice of the provider lives in the backend configuration.

**[SCREEN: interview-2]**

Question two: when should a fallback not be used? For a wrong key, a bad request, a bad answer, or a refusal. And when there's no time left. Question three: what do you do with a stop reason that you don't know? Never call it complete. Give it its own state, and write it to the log.

**[SCREEN: challenge]**

Your challenge. If the first provider is down for ten minutes, we still wait for it on every single request. Change the fallback, so that after three failures in a row, it goes straight to the second provider for 30 seconds. Then it tries the first one again. You're done when the contract tests are still green, and a new test proves both steps.

**[SCREEN: checkpoint]**

You'll find the checkpoint in the course repository, with every run from today. Start with the requests command, and then stops. They don't call a model, so you don't need a key. For the fallback run, you need your own OpenAI key, and it makes one real call.

**[SCREEN: recap]**

Let's recap. Write the contract in your own words. Look for fields with the same name and a different meaning. If you don't know a stop reason, it's not finished. Run one list of tests against every provider. And use a backup only for busy, slow, or down, with enough time left to answer.

**[SCREEN: next]**

Next, lesson 7: streaming. The answer appears word by word, from the model, through our backend, and into the Angular screen. We'll look at what happens when the user presses stop, and when the connection breaks in the middle.

**[SCREEN: brand-ending]**

If this lesson helped you, give it a like, subscribe to AI Learning Stack, and ask your questions in the comments. I'll see you in lesson 7.

---
