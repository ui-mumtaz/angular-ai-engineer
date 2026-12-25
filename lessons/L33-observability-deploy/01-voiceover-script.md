# Lesson 33 voiceover script — Observability and deployment: see what happens, and stop without breaking anything

Runs: `lab/runs/l33-*` (2026-12-25). `trace` is a live run (gpt-6-luna, text-embedding-3-small). `slow` uses the real SDK with a fake network. `log`, `docker` and `grace` use fixed answers or a made-up slow model, without a key. `ready` uses the real database through a connection that I broke on purpose. The container was built and run locally with Docker 29.10.2; nothing was deployed to the internet. Sources, read 2026-12-25: OpenTelemetry (SDK 3.2, conventions for generative AI), Docker reference for stop, Kubernetes probes, Node.js container best practices.

## Narration script

**[SCREEN: cold-stop]**

A customer reads an answer. In the middle of the sentence, it stops. No error in our code, no problem with the model. What happened? Somebody deployed a new version. The old server got the message: please stop. And it did. At once. In my test, the customer saw three pieces of the answer, and then the line was dead.

**[SCREEN: cold-manual]**

So I repaired that. The server should finish its answers first, and it has time for that. In the documentation, it's 10 seconds. I measured it on my computer, and it was three. Then Docker pulled the plug. Today is about things like that: what your application really does, when you aren't looking.

**[SCREEN: brand-intro]**

Welcome to AI Learning Stack, and to lesson 33 of Angular AI Engineer.

**[SCREEN: title]**

Today, we make our application visible from the inside, and we pack it, so it can run somewhere else. It's the last step between works on my computer, and works for our customers.

**[SCREEN: objectives]**

By the end, you'll be able to do four things. Follow one question through your whole system, and see where the time goes. Write logs that help you, and don't tell secrets. Build a small container, and stop it without cutting off a customer. And write a page that helps you at three in the morning.

**[SCREEN: the-call]**

Imagine this. A customer calls: yesterday at three, your assistant was so slow. You look at your server now, and everything is fast. Without any records, that conversation is over. You say sorry, and you hope. With good records, you can look at exactly that one question. So let's build that.

**[SCREEN: three-kinds]**

There are three kinds of records. A log is a diary: one line for each thing that happened. A metric is a number over time, like the temperature of a patient. And a trace is the story of one single request, step by step. You need all three, because each one answers a different question.

**[SCREEN: which-when]**

Metrics tell you that something is wrong: since two o'clock, the answers are slower. A trace shows you where: it's the search, and not the model. And the log tells you what happened around it. So you go from the number, to the story, to the detail. If you begin with a million log lines, you'll get lost.

**[SCREEN: otel]**

For that, we use OpenTelemetry. It isn't a product with a nice screen. It's a standard way to record these things. Many tools can read it, so you can change your tool later, and your code stays the same. That's the same idea as our provider contract. Don't tie your whole application to one company.

**[SCREEN: trace-title]**

Let's start with the trace. It consists of steps, and each step is called a span. A span has a name, a beginning, and an end. And it can have smaller steps inside. Think of a delivery that you track. Picked up, on the truck, in the warehouse, delivered. For each part, you see how long it took.

**[SCREEN: trace-code]**

In our code, that's a small helper. You give it a name and some work, and it takes the time. If something goes wrong inside, it marks the step as failed. And our providers get another wrapper, like in the last lesson, with the same contract. The service that answers questions doesn't know that it's being watched.

**[SCREEN: trace-run]**

This is a real run. How can my coworker join us? The whole thing took 2.3 seconds. The search needed 0.6 of that, and the model 1.7. You see it at one look: the long bar is the model. I could spend a week on making my database faster, and nobody would notice.

**[SCREEN: trace-search]**

And look into the search. 580 milliseconds, and 561 of them are one request to OpenAI, for the vector of the question. The comparison itself takes almost no time. So if I want a faster search, I have to save that vector for questions that come again. Without the picture, I'd have guessed something else.

**[SCREEN: slow-before]**

Now a mystery. One model call takes 3.2 seconds. Usually, it's about one. The tokens are normal, the answer is normal, and there's no error anywhere. In this picture, you see one long bar, and that's all. So what would you say to the customer? The model was slow today?

**[SCREEN: slow-after]**

I added one more level: a span for every single request that leaves our server. And now you see it. The first try came back after 0.4 seconds, with the status 429: too many requests. Then there's a hole of about two seconds. And then a second try, and that one worked. The model wasn't slow at all.

**[SCREEN: slow-lesson]**

We were waiting. The SDK reads how long it should wait, and it does that quietly for us. That's nice of it. But nobody told us. This run is simulated, but the SDK is the real one. So record the attempts, and not only the result. A retry that nobody sees is a problem that nobody repairs.

**[SCREEN: genai-names]**

How do you name all these values? There's a list for generative AI, too. The model, the tokens, the reason why it stopped. I use those names. But be careful. This part of the standard is still changing, and it has already moved to another place. So keep the names in one file, and be ready to change them.

**[SCREEN: content-title]**

And now the most dangerous part of this lesson. When you debug an AI application, you want to see the question and the answer. Of course you do! So people write everything into their logs. And then, the private messages of all customers are in a system that half of the company can open.

**[SCREEN: content-example]**

Think about what people write to a support desk. Names, addresses, health problems. Sometimes even a password or a card number. In your database, you protect all that. You have permissions, and you delete it when a customer leaves. In a log, there's nothing like that. And it's copied to three other places.

**[SCREEN: content-rule]**

So our rule is simple: no question, no answer, and no error text. We only write down the size, the time, the model, and how it ended. In the standard, the content of the messages is switched off by default, too. You have to turn it on. If you ever do that, treat that place like your customer database.

**[SCREEN: error-text]**

Why no error text? Because errors like to repeat things. A provider may answer: I can't read this input, and then comes the input. So a span only gets the kind of the error, like timeout, or rate limit. That's enough to find the reason. And for the rest, we have the request ID of the provider.

**[SCREEN: allow-list]**

In our log function, there's a list of allowed fields. The status, the route, the time, and a few more. Everything else is dropped. It's the guest list at a party: if you're not on it, you don't get in. The other way around doesn't work. You can never write a complete list of everything that's private.

**[SCREEN: leak-test]**

And because I don't trust my own promises, there's a test. A customer writes a sentence with a card number. The model repeats it in the answer. The provider repeats it in an error. Then the test collects every log line and every span, and looks for that number. It must not be there. Not once.

**[SCREEN: log-line]**

This is what one line looks like. The time, the route, the status, 185 milliseconds, and two IDs. The first one is the request ID from lesson 1. The browser gets it, too, so a customer can read it to you. And the second one is the ID of the trace. From a phone call to the complete story in two steps.

**[SCREEN: unmatched]**

Look at the third line in this run. Somebody asked for a file called dot env. That's not a customer. Bots do that all day long, because they hope to find keys. In our log, the route is only: unmatched. I don't write down the address that a stranger invented. It could be very long, or contain something private.

**[SCREEN: metrics-title]**

Next, the metrics. We count three things for the model. How long did the calls take? How many tokens went through? And how did they end? For the web part, we take the time of each request. That's really enough for the beginning. You can always add more, but nobody looks at 200 charts.

**[SCREEN: labels]**

Each number has a few labels, like the route, or the model. But there's a trap. For every new value of a label, the system starts a new series of numbers. With three models, that's three. If you use the customer as a label, and you have 50,000 customers, that's a problem. Details like that belong in the trace, or in our ledger.

**[SCREEN: metrics-port]**

You read these numbers on their own port, and never on the public one. They tell a lot about your business. And here, I found something in the types of the package. If you don't say anything, it listens to the whole network. So in our settings, the default is: only this computer. Always check what a tool opens for you.

**[SCREEN: alarms]**

And when should your phone ring? Only if a person has to do something now. Too many errors for five minutes. The first word takes too long, for 10 minutes. No server is ready. Or most of the daily money is gone before noon. If an alarm rings and nobody has to act, people learn to ignore it.

**[SCREEN: quality-signal]**

One thing is special for us. An AI application can be fast, cheap, and green everywhere, and still give bad answers. No chart shows you that. So count how often we said: I couldn't find that. Count how often people press try again. And run the eval from lesson 31 once in a while. Quality needs its own signal.

**[SCREEN: health-title]**

Before we pack all of this, our server has to answer two questions for the platform. They sound almost the same. Are you alive? And: can you work? If you mix them up, a small problem becomes a big one. So let's look at the difference, with a database that goes away.

**[SCREEN: health-difference]**

Alive means: my process runs, and I can answer you. If not, please restart me. Ready means: I have everything that I need. If not, don't send me any customers right now, but let me live. A cook without gas isn't dead. He just can't cook. You don't need a new cook. You need gas.

**[SCREEN: health-run]**

I broke the connection to the database, and looked at both. Alive: yes, all the time. Ready: no. Then I repaired the connection, and one moment later, ready says yes again. Nobody had to restart anything. If alive had asked for the database, all our servers would restart again and again, and that helps nobody.

**[SCREEN: health-model]**

And what about the model provider? Should ready check that, too? I decided against it. If the provider is down, it's down for all our servers. Then no server is ready, and the customers don't even see a friendly message. We already have the fuse and the second provider for that case.

**[SCREEN: docker-title]**

Now we pack it. You know containers from lesson 15, there we opened somebody else's lunch box. Today, we make our own. It's described in a file with a few steps: take a small Linux with Node, copy our things into it, and say how it starts. Then it runs the same way everywhere.

**[SCREEN: two-stages]**

We do it in two stages. The first one is the kitchen. There's the compiler, there are the tests, and there's flour on the floor. The second one is the box that we give away. It starts empty, and we only copy the finished meal into it. That's called a multi-stage build.

**[SCREEN: image-size]**

On my disk, the kitchen has 551 megabytes, and the box has 449. That's not such a big difference, because most of it is the Linux with Node, and it's in both. Our own part is about 107. But size isn't the main point for me. There's no compiler and no test file in there, so there's less that somebody can misuse.

**[SCREEN: dockerignore]**

And how do you make sure that your key doesn't slip in? Many people write a list of files that they don't want. I do it the other way around again. First, everything is forbidden. Then, a few folders are allowed. If somebody creates a new private file tomorrow, it's already outside, and nobody has to think of it.

**[SCREEN: env-test]**

I tested that. I put a file with a fake key into the folder, and built the image. Then I looked inside, and found zero files like that. That's important, because an image is copied to many places. And if a key was in one of the steps, it can still be found there, even if you delete it in the next step.

**[SCREEN: secrets-runtime]**

So the key comes from outside, when the container starts. Every platform has a place for secrets. And our server still has the rule from lesson 1. I started the container without a key, and it stopped at once, with a clear message, and with an exit code that says: this went wrong. It's better than a server that fails at the first customer.

**[SCREEN: not-root]**

Two more details. In a container, your program is often the administrator, and nobody notices. We switch to a normal user. It's one line. And the version of Node has a fixed number, like the database in lesson 15. Look for a new one regularly, because old versions get security problems, too.

**[SCREEN: stop-title]**

And now back to the beginning, to the server that stops. Every deployment does that. A new version starts, and the old one gets a signal, a polite message: please finish. Many applications never listen to it. If you deploy once a week, few people notice. If you deploy 10 times a day, some customer always gets half an answer.

**[SCREEN: stop-steps]**

What should a good server do? The same as a waiter at the end of the day. First, tell the door: no new guests, please. So ready says no. Then finish the tables that are still eating. After that, send the last records away, and close the database. And only then, turn off the light.

**[SCREEN: stop-before]**

First, without any code for it. The answer needs eight seconds, and I stop the container in the middle. The customer gets three pieces, and no end. That's our beginning. If node is the very first process in the container, it's different. It ignores the message, until the time is up and Docker ends it by force. The answer was complete, but only by luck.

**[SCREEN: stop-after]**

And now with our code. The customer gets all eight pieces, and a proper end. After that, the server stops with the code zero, and that means: everything is fine. It took five and a half seconds from the message to the end. Nobody waited longer than necessary, and nobody was cut off.

**[SCREEN: stop-limit]**

But what if an answer needs a whole minute? We can't wait forever. After eight seconds, our server cuts the line itself. Is that better than being killed? Yes, because we still write it into the log, and we still send the last records. If you see that line at every deployment, you know that you need more time.

**[SCREEN: grace-surprise]**

And here's the surprise from the beginning. The documentation says that Docker waits for 10 seconds. My first tests looked very strange, until I measured it. With my installation, it was three. Twice in a row. With an option that says 10, it was 10. I don't know why. But now I know that I have to set it myself. Never build on a default that you haven't measured.

**[SCREEN: keepalive-bug]**

My own code had a mistake, too, and a test found it. The answer was finished, but the server didn't stop. It waited until the limit. Why? A browser keeps its line open after an answer, because it may need it again. So our server was waiting for a guest who only sat there. Now, it closes lines like that.

**[SCREEN: flush]**

And don't forget the last records. Traces are collected, and sent in small groups. If the server stops without sending them, the last seconds are missing. And those are the interesting ones, because that's when it broke. There's a test with a small collector that checks that they really arrive.

**[SCREEN: proxy]**

One more trap when you go online. In front of your server, there's usually another one, a proxy. So for our server, all requests suddenly come from the same address. And our rate limit from the last lesson thinks that all customers are one person. You have to tell the server how many proxies there are. But never trust an address without one.

**[SCREEN: described-only]**

Now I have to be honest. I built and started this container on my own computer, and I tested everything you've seen there. I didn't deploy it to the internet. So the next few points are how I'd do it, and not something that I ran for this lesson. Please test them on your platform.

**[SCREEN: deploy-order]**

The order is important. First the database, then the new version. While you deploy, the old and the new version run side by side for a short time. So a new column is fine, but don't rename one. Add the new one first. Remove the old one with the next deployment, when nobody uses it any more.

**[SCREEN: rollback]**

And always know the way back. Give each image a fixed name, for example the number of the commit. If something goes wrong, you start the last good one, and you look for the reason later, with a cup of coffee. For a bad prompt, you don't even need that. Since lesson 4, it's only a setting.

**[SCREEN: angular-side]**

And the Angular part? After the build, it's only files. You can put them on any service for static pages. The browser should still find the API at the same address as the page, so a small proxy sends those requests to our container. And streaming has to pass through it without waiting. Test that first. We saw in lesson 7 why.

**[SCREEN: runbook-title]**

The last part has no code at all. It's called a runbook. It's a page for the person who gets the call at night. And at three in the morning, you aren't very clever. I'm not, either. So the page doesn't explain how the system works. It says: if you see this, do that.

**[SCREEN: runbook-example]**

For example: many timeouts from one provider? Look at its status page, and don't restart anything. The costs jump up? Ask the ledger which customer it is, and lower that budget. A key was leaked? Delete it at the provider right now, and look for the reason later. Each line is one decision that you make today, with a clear head.

**[SCREEN: runbook-practice]**

And then, try it. Take an afternoon, break something on purpose in your test system, and let a colleague repair it, only with that page. You'll find out very quickly what's missing. My own page has never seen a real night.

**[SCREEN: tests]**

This lesson adds 11 tests, and none of them needs a key or a container. No private text in any record. Every attempt is visible. Alive and ready give different answers. A running answer gets its end. And two customers behind a proxy are really two customers.

**[SCREEN: common-mistakes]**

These are the mistakes I'd look for in a review. Questions and answers in the log. A customer ID as a label of a metric. A check for alive that asks the database. A key inside the image. And a server that has never heard of the signal to stop.

**[SCREEN: interview-1]**

Interview questions. Question one: an answer was slow yesterday, how do you find out why? With the request ID, I find the log line, and with that, the trace. There, I see each step with its time: the search, the model, and every single attempt. I don't need the text of the question for that.

**[SCREEN: interview-2]**

Question two: what's the difference between alive and ready? Alive decides about a restart. Ready decides about new customers. Question three: how do you deploy without breaking running answers? The server hears the signal, says that it isn't ready, finishes its answers with a limit, sends its last records, and stops.

**[SCREEN: challenge]**

Your challenge. Add a span around the check of the quotes, from lesson 13, with the number of citations, and if they were correct. No text, of course. Then add that field to the leak test. You're done when you can see in the picture why an answer was refused.

**[SCREEN: checkpoint]**

You'll find the checkpoint in the course repository. The runs slow and log work without a key, and ready needs the database. For the container, there's one command in the first line of the file. Then start it with the fixed answers, and stop it in the middle of a sentence.

**[SCREEN: recap]**

Let's recap. Metrics say that something is wrong, traces say where, and logs say what happened. Keep the words of your customers out of all three. Put nothing secret into an image. Finish your answers before you stop. And measure the numbers that you depend on.

**[SCREEN: next]**

And with that, our support desk is ready for real life, and module 11 is complete. In the next module, we put everything together in one large project, called PulseDesk AI. And we won't begin with code. In lesson 34, we plan the architecture first.

**[SCREEN: brand-ending]**

If this lesson helped you, give it a like, subscribe to AI Learning Stack, and ask your questions in the comments. I'll see you in lesson 34.

---
