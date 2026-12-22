# Lesson 1 — From Angular UI Lead to AI Engineer: the complete application stack
**Module:** M1 AI Engineering Foundations · **Target runtime:** 18–22 min · **Voice:** M (cloned, `voice/ref_main.wav`), `--para-pause 1.1`, narration only (no music).
**Prerequisites:** the course intro; Node 22.22.3+ (runs used v22.23.4); Angular 22.3; the lab from `lab/` with `server/.env` holding your own OpenAI key.
**Evidence:** every number and output on screen comes from real runs on 2026-12-21, saved in `lab/runs/`:
`l01-run1-tests.txt`, `l01-run2-failfast.txt`, `l01-run3-health.txt`, `l01-run4-key-leak.txt`, `l01-run5-browser-network.txt`, `l01-run6-layout.txt`, `l01-server.log`.
Code is quoted from `lab/server/src` at commit `a660ba5`. Spoken text with TTS respellings: `audio/narration.txt`.

## Narration script

**[SCREEN: cold-bundle]**

This is a production Angular build. Minified, bundled, 120 kilobytes of JavaScript. And this line, right here, is an API key, sitting in plain text, between a provider URL and a fetch call. I put it there on purpose, a fake one, to show you how little it takes. One grep, and it's out.

**[SCREEN: cold-why]**

Minifying does not hide strings. Bundling does not hide strings. If your Angular app can read a key, so can every person who opens the browser's developer tools. That single fact decides the shape of every AI application in this course.

**[SCREEN: title]**

Welcome to lesson one of Angular AI Engineer. Module one, AI engineering foundations. Today: from Angular UI lead to AI engineer, the complete application stack.

**[SCREEN: objectives]**

By the end of this lesson, you'll be able to do four things. Draw the full stack of an AI application, and say which layer owns which job. Name the trust boundaries, and what must never cross them. Load configuration and secrets so they fail fast and never leak. And prove, with a real network trace, that the browser never talks to a model directly.

**[SCREEN: starting-point]**

We start from the course lab you saw in the intro: an Angular 22 client and a Node and TypeScript backend, with an OpenAI provider and a mocked Claude provider behind one contract. Today we harden the parts every later lesson stands on: the layout, the trust boundaries, the configuration, and a health endpoint you can trust.

**[SCREEN: mindset]**

First, a shift in thinking. As an Angular lead, your job is the experience: components, state, accessibility, performance. That doesn't go away. But an AI feature adds a dependency that's different from any API you've used. It's untrusted, because its output can be wrong or manipulated. It's probabilistic, because the same input can give a different answer. And it's metered, because every token costs money. The AI engineer's job is the system around that dependency.

**[SCREEN: stack]**

So here's the complete stack, as five layers. At the top, the Angular client. Below it, the backend API. Then the AI provider layer. Beside it, data and knowledge. And wrapped around everything, quality and operations. Let's take them one at a time, because the most common mistakes come from putting a job in the wrong layer.

**[SCREEN: layer-client]**

The Angular client owns the experience. The chat, the streaming text, loading and error states, cancel buttons, accessibility. It holds no provider keys. It never decides which model runs, and it never executes a privileged action. Think of it as a very good view of decisions made somewhere else.

**[SCREEN: layer-backend]**

The backend owns trust. Authentication and authorization. Input validation. Rate limits and tenant isolation. Prompt and context assembly, so users can't rewrite your instructions. Tool execution. And usage accounting, so you know who spent what. If a decision costs money, touches data, or changes something, it belongs here.

**[SCREEN: layer-provider]**

The provider layer is where OpenAI and Claude live, behind adapters. Each adapter translates between one application contract and one vendor's SDK. The rest of the app only knows the contract. This is also the only place that ever reads a provider key.

**[SCREEN: layer-data]**

The data layer holds documents, embeddings and conversation history, in PostgreSQL with pgvector from module 5 onward. The rule here is permission-aware access: the model only ever sees data the current user is allowed to see.

**[SCREEN: layer-quality]**

And quality and operations wrap all of it: structured logs, request IDs, traces, evaluation datasets, and cost reports. Without this layer, you can't answer the two questions every manager eventually asks: does it work, and what does it cost?

**[SCREEN: placement]**

Let's practise placing jobs, because you'll do this in every design review. Showing a typing indicator while the answer streams: that's the client. Choosing which model handles a request: the backend, from configuration, never a dropdown the browser can tamper with. Removing an email address from text before it goes into a prompt: the backend, before the provider ever sees it. Checking that a user may read a document before it's retrieved: the data layer, enforced in the query itself. And counting tokens per customer: quality and operations, fed by the backend. If you're ever unsure, ask one question: what happens if the browser lies about this? If the answer is anything bad, it doesn't belong in the browser.

**[SCREEN: boundaries]**

Now the trust boundaries. There are three, and each one has a rule. Between the browser and the backend, user input is untrusted. Between the backend and the provider, model output is untrusted, and every call is metered. Between the backend and the data, every read must respect permissions. Secrets cross none of these boundaries. Not toward the browser, not into logs, and not into model prompts.

**[SCREEN: leak-code]**

Let's prove the first rule wrong, the way it usually goes wrong. Here's the anti-pattern, kept in the lab under experiments. An injectable Angular service with a key in a constant, calling the provider's endpoint directly with fetch. The key is a fake marker, but the code is exactly what people ship.

**[SCREEN: leak-build]**

I injected it into the app and ran a normal production build. Angular finished in about 1.7 seconds. One initial chunk, main.js, 120.3 kilobytes raw, about 36 kilobytes over the wire.

**[SCREEN: leak-grep]**

Then I searched the output. The fake key came back on the first try. And with a little context, you can read the minified code around it: a variable holding the key, and a fetch to the provider right after it. That's what an attacker sees. It took one command.

**[SCREEN: leak-consequences]**

What happens next isn't theoretical. Someone copies the key and runs their own workload on your bill. They skip your rate limits, because those only existed in your UI. They bypass your prompts, your validation, and your tenant rules, because they're talking to the provider directly. And you can't rotate fast enough, because the new key ships in the next build too. Environment files in Angular are compiled into the bundle. They're configuration, not a secret store.

**[SCREEN: right-path]**

So here's the path we use instead. The browser calls its own origin, slash API. The backend receives it, checks it, builds the prompt, and calls the provider with a key that only the server process can read. The answer comes back through the same door. One origin for the browser, one place for secrets.

**[SCREEN: bff]**

You might know this backend shape by another name: a backend for frontend. It isn't a generic proxy that forwards whatever the browser sends. It exposes application operations, like triage this ticket, or answer this question, and it decides the instructions, the model, the limits, and the format. The browser asks for an outcome. It never gets to send a raw prompt, or to choose raw parameters. That one decision closes a whole class of attacks before we write any security code.

**[SCREEN: proxy]**

In development, Angular's dev server makes that one origin possible. This small proxy file forwards every request that starts with slash API to the backend on port 3100. So the browser on port 4300 never needs cross-origin requests, and never learns where the backend really is. In production, a reverse proxy or a single deployment does the same job.

**[SCREEN: layout]**

Here's the lab as it stands after this lesson. Client holds the Angular app and its proxy file. Server holds the backend: an AI folder for the provider contract and adapters, HTTP for routes and middleware, triage for the first feature, and a config file at the root of source. Experiments holds the leak demo. And runs keeps every real output you see in these videos, so you can check them yourself.

**[SCREEN: env-files]**

Configuration starts with two files. The .env.example file is committed. It lists every variable with a placeholder and a comment, so a new developer knows what to set. The .env file holds your real values, and it's in .gitignore, so it can never be committed. The server starts with Node's --env-file-if-exists flag, which loads the file without any extra library.

**[SCREEN: env-prod]**

That's development. In production, the same variables come from your hosting platform's secret store, injected into the server process at start. Use separate keys for development, staging and production, so a leaked development key can't touch production traffic or budgets. Keep the list of people who can read production secrets short. And plan rotation before you need it: if changing a key means a code change, you'll be slow on the worst day of the year. And where your provider supports it, give each key its own spending limit, so a mistake costs you an afternoon and not a month's budget.

**[SCREEN: config-secret]**

Now the code. This is the new config file. The first thing in it is a tiny class called Secret. It stores the value in a private field. If you put it in a string, you get redacted. If you put it in JSON, you get redacted. If you console.log it, you get redacted. Only one method, reveal(), returns the real value, and only the provider adapters call it, once, when they build their client.

**[SCREEN: config-schema]**

Below it, a Zod schema for the whole environment. The provider must be OpenAI or Claude, defaulting to OpenAI. Keys are trimmed, and an empty key counts as missing. Model names have defaults. The port number is coerced to a number, and range-checked. And one rule connects them together: if the provider is OpenAI, the OpenAI key is required.

**[SCREEN: config-load]**

loadConfig parses the environment once, at startup. If anything is wrong, it throws one error that lists every problem, with the variable name and the rule, and never the value. That's the difference between a server that refuses to start with a clear message, and a server that starts fine and fails on the first customer request.

**[SCREEN: run-failfast]**

Here's that, for real. I started the server with the key blanked in the shell. Node doesn't overwrite a variable that's already set, so the .env file couldn't fill it in. The server printed one clear line: OpenAI API key, required when the provider is OpenAI, put it in server/.env. Exit code one. No stack trace, and no half-started server.

**[SCREEN: health-code]**

Next, observability you can actually expose. describeConfig turns the configuration into presence only: key set, or key missing, plus model names and the port. The health endpoint returns that, along with the provider, the model, and the uptime. A health check is reachable from outside, so it must never contain a secret, and now it structurally can't.

**[SCREEN: run-health]**

And the real response. Status 200. Provider OpenAI, model GPT-6 Luna, uptime 6 seconds. OpenAI key: set. Anthropic key: missing, so Claude runs as a labelled mock. Notice two headers as well. x-request-id is there, and x-powered-by is gone, because there's no reason to tell the internet which framework you run. A request to an unknown route returned 404.

**[SCREEN: request-log]**

That request ID comes from a small middleware. Every request gets a short random ID. It goes back to the browser in a response header, and when the response finishes, one log line records the ID, the method, the path, the status, and the duration. Metadata only. No bodies, no headers, no ticket text, no keys. That's deliberate. Logs get copied into tickets, dashboards and chat threads, so only write what you'd be comfortable sharing.

**[SCREEN: run-network]**

Now the proof I promised. I opened the real Angular app in a headless browser, recorded every request the page made, typed the support ticket from the intro, and pressed triage. 13 requests in total. One host contacted: localhost, port 4300. Requests to the OpenAI API: zero. Requests to the Anthropic API: zero.

**[SCREEN: run-correlate]**

The one API call was a post to /api/triage, with status 200 and request ID 557be869. And here's the server log line with the same ID: post, triage, status 200, 5,840 milliseconds. Browser and server, joined by one ID. When a user says it was slow, this is how you find out why. You can even show that ID on your Angular error screen. Then the support ticket arrives with the exact request attached, and nobody has to guess when it happened.

**[SCREEN: run-result]**

And the triage itself came back: billing, high priority, frustrated, refund requested. The model call happened on the server, with a key the browser never saw.

**[SCREEN: lifecycle]**

Let's walk that request end to end, because this is the path that every feature in the course will follow. The click becomes a post to /api. The proxy forwards it. The middleware assigns an ID. The route validates the body. The service checks the ticket's size. The provider adapter calls the model, and the response is validated again with our own schema. Then one log line, and the answer goes back. Almost all of those 5.8 seconds were the model. Everything we own took milliseconds.

**[SCREEN: tests]**

All of this is tested. 11 tests pass, with no network and no keys. The new ones check that a missing key fails fast and names the variable. That every config problem is reported at once without echoing values. That a secret never prints, as a string, as JSON, or in the console. That describeConfig reports presence and never values. And that the health endpoint never contains the key, hides the framework header, and logs a line with the same request ID it returned.

**[SCREEN: test-detail]**

Look at the health test, because it uses a technique you'll reuse all course. It loads a configuration with a recognisable fake key, calls the real endpoint, and asserts that the key's text appears nowhere in the response. You don't prove a secret is safe by reading code. You prove it by trying to find it.

**[SCREEN: errors]**

A few errors you'll probably hit. The server says the key is missing, but your .env has it: you started the server from the wrong folder, so the file wasn't found. Your new key is ignored: an old one is still set in your shell, and the shell wins. The browser shows a cross-origin error: something is calling the provider or the backend directly, instead of going through /api. And the most expensive one: .env got committed. Rotate the key first, then clean the history. In that order. Why that order? Because anyone who already cloned the repository still has the old key. Cleaning the history only tidies your side. Rotation is what makes their copy useless.

**[SCREEN: checklist]**

Before you call this layer production-ready, check these. Keys live only in server-side environment or a secret manager. The server refuses to start with invalid config. Health and logs show presence, never values. Every request has an ID that reaches the client. The browser talks to one origin. And a test tries to find your secret in every response that leaves the server.

**[SCREEN: interview-1]**

Here's how this shows up in interviews. Question one: why can't an Angular app call a model provider directly, if the key is restricted? Because the restriction protects the provider, not you. Anyone who has the key can still spend your quota, skip your validation and your tenant rules, and you can't tell their calls from your users'.

**[SCREEN: interview-2]**

Question two: what should a health endpoint return? Enough to tell whether the service can do its job: status, version or uptime, and which dependencies are configured. Presence, not values. And question three: why validate configuration at startup? Because a bad deploy should fail immediately and loudly, not on the first customer request at two in the morning.

**[SCREEN: challenge]**

Your challenge. Add a version field to the health endpoint, read from package.json. Then add a test that starts the app with a fake key and searches every response from every route for it. You're done when the new test fails if you deliberately put the key into any response, and passes once you take it out.

**[SCREEN: checkpoint]**

The checkpoint for this lesson is in the course repository: validated config with redacted secrets, request IDs, the health endpoint, the key-leak experiment, and every run you saw today.

**[SCREEN: recap]**

Let's recap. An AI application is five layers, and the backend owns trust. There are three trust boundaries, and secrets cross none of them. A key in Angular is a key in public. Configuration is validated at startup and never printed. And one request ID connects what the user saw to what the server did.

**[SCREEN: next]**

Next lesson, we look inside the dependency itself: tokens, context windows, how inference works, and the limits that shape every prompt you'll write. We'll count real tokens and measure real costs. Subscribe to AI Learning Stack so you don't miss it, and I'll see you in lesson two.

---
