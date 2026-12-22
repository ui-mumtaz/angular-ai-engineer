# Lesson 3 — The OpenAI and Claude APIs: secure backend architecture and first integration
**Module:** M1 AI Engineering Foundations · **Target runtime:** 18–22 min · **Voice:** M (cloned, `voice/ref_main.wav`), `--para-pause 0.7`, narration only (no music).
**Prerequisites:** Lessons 1 and 2; the lab with your own OpenAI key in `lab/server/.env`.
**Evidence:** real gpt-6-luna runs on 2026-12-22 in `lab/runs/l03-*`; SDK behaviour read from the installed source (openai 7.80.0, @anthropic-ai/sdk 1.23.0). Claude's live API was not called: there is no Anthropic key. Code is quoted from commit `a471bfe`.

## Narration script

**[SCREEN: cold-key]**

I gave my backend a wrong API key on purpose, then asked it a question. The provider answered with a 401. And this is what the browser saw. A 502, a short message, and one more field: retryable, false. No key, no provider name, no stack trace. Nothing an attacker could use, and nothing that confuses a user.

**[SCREEN: cold-log]**

Meanwhile, the server log says exactly what happened. Kind: auth. Status: 401. And the provider's own request ID. The same failure, told in two different ways, to two different audiences. That's what a real integration looks like, and today we're building one.

**[SCREEN: brand-intro]**

Welcome to AI Learning Stack, and to lesson 3 of Angular AI Engineer.

**[SCREEN: title]**

The OpenAI and Claude APIs: a secure backend architecture, and your first integration, with both providers behind one contract.

**[SCREEN: objectives]**

By the end, you'll be able to do four things. Make a first call to the Responses API and read everything that comes back. Hide two different providers behind one interface. Turn every failure into something your app can act on. And test all of it without a network, a key, or a bill.

**[SCREEN: naive]**

Here's the version most tutorials show you. Create a client, send a prompt, return the text. Five lines, and it works. The trouble is everything it leaves out. What if the answer was cut off? What if the provider is slow, or busy? What if your key expired last night? On a live system, those questions aren't rare. They're a normal Tuesday.

**[SCREEN: architecture]**

So here's the shape we want. Angular talks to your backend, and only to your backend. A route checks the input. A service decides what to ask, and how often. An adapter speaks one provider's language. And the key lives at the very end of that chain, as far from the browser as possible.

**[SCREEN: layers-why]**

Each layer has one reason to change. New endpoint? The route. New product rule? The service. New SDK version? The adapter. If a provider renames a field tomorrow, you fix one file, and your Angular app never finds out.

**[SCREEN: first-call]**

Let's start at the bottom, with the call itself. OpenAI's main interface for this is the Responses API. We send a model, some instructions, the user's input, a limit on the output, and a setting called store. Five fields, and each of them is a decision.

**[SCREEN: field-model]**

The model comes from configuration, never from the browser and never typed into the code. Models change often. Moving to a new one should be a config change and a test run, not a search through your source files. And log the name of the model that answered. If quality drops one morning, that's the first thing you'll want to check.

**[SCREEN: field-instructions]**

Instructions and input are separate on purpose. Instructions are yours: they say how the assistant should behave. Input is the customer's text. Keep them in separate fields, and never paste customer text into your instructions. It isn't a perfect wall, as we saw last time, but it's the first one.

**[SCREEN: field-cap]**

The output limit is the lesson from last time. It covers everything the model generates, including the reasoning you never see. We use a thousand tokens for a three-sentence answer. That's a safety net, not a target.

**[SCREEN: field-store]**

And then there's store. If you leave it out, OpenAI saves the response so you can fetch it again later. The SDK's own documentation says it's kept for at least 30 days. Our app never reads those copies back, and the text can contain customer details, so we set it to false.

**[SCREEN: store-honest]**

Be precise about what that means. It turns off storage for later retrieval. It does not promise that the provider keeps nothing at all. Retention for things like abuse monitoring is a separate policy, so read your provider's data page before you promise anything to a customer.

**[SCREEN: response-anatomy]**

Now, what comes back? Not just text. You get a status, which says whether the answer is finished. You get usage, which is what you'll pay for. You get the model that actually answered. And you get a request ID. If you only return the text, you throw away everything you need when something goes wrong.

**[SCREEN: claude-call]**

Here's the same call for Claude, with Anthropic's Messages API. Same idea, different words. The instructions go in a field called system. The input goes into a list of messages. And the output limit is called max_tokens, and here it's required. You can't forget it, because the code won't compile without it.

**[SCREEN: differences]**

Put them side by side. OpenAI gives you output text, ready to use. Claude gives you a list of content blocks, and you keep the ones that hold text. OpenAI reports a status and a reason. Claude reports a stop reason. Neither one is better. But if both leak into your app, every feature you build has to know about both.

**[SCREEN: contract]**

So we write down what our application needs, in our own words. A text request has instructions, an input, and a maximum number of output tokens. A text result has the text, the provider, the model, the usage, the request ID, and one field called finish. Nothing in here belongs to a vendor.

**[SCREEN: finish]**

That finish field has three values. Complete: the model said everything it wanted to say. Length: it ran out of room. And blocked: the provider refused or filtered the answer. Three words that your backend, your logs, and your Angular templates can all share.

**[SCREEN: finish-map]**

Each adapter translates. For OpenAI, a status of incomplete becomes length, unless the reason is a content filter, and then it becomes blocked. For Claude, a stop reason of max_tokens becomes length, and a refusal becomes blocked. The translation is a few lines long, and it lives in exactly one place per provider.

**[SCREEN: small-contract]**

Keep that contract small. It's tempting to add every option that either provider offers, and then you've built a third SDK that nobody asked for. Add a field when your product needs it, and not before. And if you need something only one provider can do, make that visible, instead of pretending that both can.

**[SCREEN: select]**

And which adapter runs? One function decides, from validated configuration. If the provider is OpenAI, build that adapter. If it's Claude and there's a key, build that one. It's also the only place in the whole codebase where a key is revealed, and that makes it very easy to review.

**[SCREEN: config-check]**

And if the key is missing? With OpenAI selected, the server doesn't start at all. It checks its configuration first, and names the missing variable, without printing any value. That's much better than finding out from your first customer. With Claude selected and no key, it starts with the mock, and the health check tells you that.

**[SCREEN: why-not-browser]**

You might ask: why not let the browser choose the model? It seems harmless. But the browser belongs to the user, and so does everything it sends. If the request can name a model, someone will name the most expensive one, on your bill.

**[SCREEN: sdk-browser]**

The SDKs agree with me. If you create either client inside a browser, it throws an error, unless you set an option called dangerouslyAllowBrowser. When a library puts the word dangerously in an option name, that's not a feature to switch on. It's a sign that you're building in the wrong place.

**[SCREEN: strict]**

So the route accepts one field, a question, with a maximum length. The schema is strict, which means that any extra field is an error, not something to ignore quietly. I sent it a request with an extra model field. It answered 400, in 8 milliseconds, and the provider was never called.

**[SCREEN: run-answer]**

Time for the real thing. I asked how to download last month's invoice. The answer came back complete, on the first attempt, with 39 tokens in and 119 tokens out. A good, short, helpful answer.

**[SCREEN: run-answer-honest]**

And look closer, because this is important. The answer describes a settings page, a billing page, and a download button. The model has never seen this product. It's guessing, politely, from what most products look like. The integration is correct, and the content is still not grounded. That's exactly why retrieval comes later in this course.

**[SCREEN: http-view]**

This is what the browser gets over HTTP. The text, and whether it's complete. That's all. Our own request ID is in a header, so a user can quote it to support. The model name, the token counts, and the provider's ID stay in the server log.

**[SCREEN: errors-many]**

Now for the part that separates a demo from a product. Failure. A key can be revoked. You can hit a rate limit. The network can stall. The provider can have a bad day. Each SDK has a whole family of error classes for this, more than ten of them, and your routes shouldn't import any.

**[SCREEN: error-vocab]**

So we do the same thing again, and write our own vocabulary. Auth. Rate limit. Timeout. Bad request. Unavailable. Aborted. And one more, for output we can't use. Every provider error becomes one of these kinds.

**[SCREEN: error-map]**

The mapping is short, because both SDKs give their errors a numeric status, and the same names for timeouts and aborts. 401 and 403 mean auth. 429 means rate limit. Any other four hundred is a bad request. Everything else is unavailable. Notice the order: specific cases first, and a safe default at the end.

**[SCREEN: error-no-message]**

There's one deliberate omission. We don't copy the provider's error message. A vendor's message can repeat part of your input, or even part of your key. The kind, the status and the request ID are enough to find the problem, and none of them is a secret.

**[SCREEN: error-http]**

Then a second function decides what the browser hears. Busy, timed out, or unavailable: please try again. But a wrong key or a bad request is our fault. The user can't fix it by clicking a button again, so retryable is false, and the message says only that the assistant couldn't answer.

**[SCREEN: why-not-401]**

Why a 502, and not the original 401? Because in your Angular app, a 401 means that the user isn't signed in. An interceptor might see it and send them to the login page. The user's session is fine. It's your server's key that isn't. Never forward a provider's status code blindly.

**[SCREEN: retries-sdk]**

Next, retries. Both SDKs already retry for you, twice by default, on connection problems, rate limits and server errors. They wait about half a second, then about a second, with a little randomness added, and they respect the provider's retry header. So don't write your own retry loop around that. You'd multiply the two.

**[SCREEN: retry-safe]**

And is it always safe to retry? Here, yes. Generating text changes nothing in your system, so the worst case is paying twice. That stops being true when the model can take actions, like issuing a refund. Then a retry could do it two times, and you'll need protection against duplicates. We'll build that in the lesson on tool calling.

**[SCREEN: timeout-trap]**

But here's a trap. The default timeout in both SDKs is ten minutes. So most people lower it. We use 30 seconds. And they believe that a user will wait 30 seconds at most. That's wrong. The timeout applies to each attempt.

**[SCREEN: timeout-math]**

Do the math. 30 seconds, then a retry, then another retry. Three waits, plus the pauses in between. More than 90 seconds, staring at a spinner. I tested it with a fake provider that never answers, and two retries. Three calls went out, exactly as the source code says.

**[SCREEN: deadline]**

The fix is one deadline for the whole operation. We create an abort signal that fires after 45 seconds, and we pass the same signal to every call. It doesn't matter whether the time goes on a slow answer, an SDK retry, or our own second attempt. When the deadline passes, everything stops, and the caller gets a timeout.

**[SCREEN: cancel]**

The same signal helps in a second place. If a user closes the chat while an answer is streaming, our server aborts its call to the provider, instead of reading an answer that nobody will see. One small idea, the abort signal, covers both a deadline and a user who has left. So accept a signal in every adapter method that calls a provider.

**[SCREEN: run-timeout]**

Here's a real timeout, with the limit set to an impossible 50 milliseconds. The adapter reports the kind: timeout. And the browser would see a 504, with a clear message, and retryable set to true. Because this time, trying again actually makes sense.

**[SCREEN: guard]**

Now let's keep a promise from lesson 2: the guard against empty answers. If the finish is length, and the text is empty, we try once more with four times the room. Once. Not in a loop. If the text is only partly there, we return it, marked as incomplete, and we don't pay a second time without asking. And show that partial text to the user, with a clear note that it was cut off. Half an answer that looks finished is worse than an error.

**[SCREEN: run-retry]**

I forced it, with a limit of just 24 tokens. The first attempt spent all of them and returned nothing. The second had 96, and it produced a real answer that stops in the middle of a sentence. So the final result says two attempts, and finish: length. The guard helped, and it still told the truth.

**[SCREEN: usage-bug]**

This run also caught a bug in my own code. My first version reported 96 output tokens. But we paid for 120, because the empty attempt was billed too. If you retry, add up the usage from every attempt. Otherwise your cost report is wrong in the most dangerous direction: it looks cheaper than it is.

**[SCREEN: log-line]**

And that's why the log line matters. Provider, finish, tokens in, tokens out, attempts, and the provider's request ID. One line for each answer. It never contains the question or the answer, because those belong to your customer. But it does tell you what you paid, whether the answer was cut off, and which ID to send to support.

**[SCREEN: testing]**

So how do you test all this, without calling a provider? Many people mock their own adapter. But then the adapter itself, the part most likely to break, is never tested. We go one level lower. We keep the real SDK and replace only the network.

**[SCREEN: fake-fetch]**

Both SDKs accept a custom fetch function. Ours records the request, and returns a response in the provider's documented format. Everything in between is real code: building the request, reading the answer, throwing the errors. No network, no key, no cost.

**[SCREEN: contract-tests]**

And because both adapters follow one contract, they share the same tests. A finished answer has the same shape. A cut-off answer is a result, not an exception. A 401 becomes auth, a 429 becomes rate limit, and the key never appears in the error. Write it once, and run it for every provider.

**[SCREEN: run-tests]**

30 tests, 30 passing. 12 of them are new today. And they'll be there on the day an SDK update changes something, which is when you'll really be glad you wrote them.

**[SCREEN: claude-honest]**

Let me be clear about what that proves for Claude, and what it doesn't. Our adapter sends the right request, and it reads a documented response correctly. But I haven't called the live Claude API in this lab, because there's no Anthropic key here yet. Without a key, the app uses a mock, and the mock says so in its name.

**[SCREEN: run-mock]**

Here's the same command, this time with Claude as the provider. One environment variable changed. The provider says claude-mock, the model says no Anthropic key, and there's no usage, because nothing was used. A mock should never be able to pass for the real thing.

**[SCREEN: angular]**

What changes in Angular? Very little, and that's the point. The done event now carries finish. If it's length, we tell the user that the answer was cut off. If it's blocked, we say so. The component has no idea which provider answered, and it doesn't need to know.

**[SCREEN: mistakes]**

Four mistakes to avoid. Returning the provider's raw error to the browser. Wrapping your own retry loop around an SDK that already retries. Setting a timeout per attempt, and calling it a deadline. And treating every successful HTTP response as a finished answer.

**[SCREEN: interview-1]**

Three interview questions. One: how would you support two model providers? Define a contract in your application's own terms, write one adapter for each, select it from configuration, and run the same contract tests against both. The skill isn't in the interface. It's in mapping finish reasons and errors, so that they really mean the same thing.

**[SCREEN: interview-2]**

Two: your timeout is 30 seconds, but users report waiting much longer. Why? The timeout is per attempt, and the SDK retries. Add one deadline across all attempts. Three: the provider returns a 401. What does the browser get? A generic failure that isn't retryable, because it's our key and not the user's session. And an alert goes to us, not to them.

**[SCREEN: challenge]**

Your challenge. When you hit a rate limit, the provider can tell you how long to wait. Pass that number through: add an optional retry-after value to our provider error, and send it to the browser as a header. You're done when a test shows it arriving, for both providers, with no vendor type in the route.

**[SCREEN: checkpoint]**

The checkpoint is in the course repository, together with every run you saw. Try the answer, the retry, and the timeout with your own key. Then put a wrong key in your environment for a minute, and watch what your browser is told.

**[SCREEN: recap]**

Let's recap. The key and the choice of model stay on the server. One contract, one adapter per provider. Finish tells you whether an answer is really an answer. Errors get one vocabulary, and the browser hears only the safe part. One deadline covers every attempt. And you test the real SDK, with a fake network.

**[SCREEN: next]**

Next, lesson 4: system prompts, user prompts, and context engineering. We'll stop treating prompts as strings, and start treating them as code, with versions and tests.

**[SCREEN: brand-ending]**

If this lesson helped you, give it a like, subscribe to AI Learning Stack, and ask your questions in the comments. I'll see you in lesson four.

---
