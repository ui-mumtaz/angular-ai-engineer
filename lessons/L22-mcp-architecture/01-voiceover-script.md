# Lesson 22 voiceover script — Model Context Protocol: what really goes over the wire

Runs: `lab/runs/l22-*` (2026-12-25), the official `@modelcontextprotocol/server-filesystem` 2.5.0 on this computer with one small folder, Node 22.23.4 (the package asks for 24 or newer). `ask` and `cost` are live OpenAI calls with `gpt-6-luna`. All others run without a model. Sources, read 2026-12-25: MCP specification revision 2026-07-28 (architecture, basic, versioning, stdio, tools, resources, multi round-trip requests, changelog, deprecated), and the README of the filesystem server. Code: commit `cb47bc8`.

## Narration script

**[SCREEN: cold-ask]**

I asked a model: how long can I get a refund for a yearly plan? It looked into a folder, opened the right file, and answered: 30 days. Nothing special? Well, I didn't write the tools for that. They come from a program that other people wrote, and I didn't change one line in it.

**[SCREEN: cold-price]**

And here's the other side of it. That program offers 18 tools. If I show all of them to the model, my short question grows from 18 tokens to 2,774. Before anybody has done anything. So today, we look at how this works, what it costs, and who's responsible for what.

**[SCREEN: brand-intro]**

Welcome to AI Learning Stack, and to lesson 22 of Angular AI Engineer.

**[SCREEN: title]**

Today's topic is the Model Context Protocol. Most people only say MCP. We won't start with a framework. We'll write the messages by hand, send them to a real server, and read what comes back.

**[SCREEN: objectives]**

By the end, you'll be able to do four things. Explain what a host, a client, and a server are. Read the messages between them. Tell the difference between a tool and a resource. And check what a server from somebody else can do, before you connect it to a model.

**[SCREEN: problem-tools]**

Let's start with the problem. In lesson 10, we gave our model tools. We wrote the description, the schema, and the function. That works well. But all of it lives inside our own application. If another program wants the same tools, somebody has to write them again.

**[SCREEN: problem-count]**

Now imagine a company with three AI applications: a chat, a code editor, and a bot for the team. And there are five systems that they all need, like orders, files, and the calendar. Without a common language, that's up to 15 connections. Each one is a bit different, and each one can break.

**[SCREEN: plug-idea]**

You know this from your desk. In the past, every phone had its own charger. Then came one plug for many devices. MCP is that idea for AI applications. Each system gets one server, and each application learns the language once. Then it's three plus five, and not three times five.

**[SCREEN: not-a-model]**

One thing first, because it's often mixed up. MCP is not a model, and it's not an agent. It doesn't think, and it doesn't decide. It only describes how two programs talk to each other: which messages exist, and what's inside. You could use it completely without AI, and most of my runs today do exactly that.

**[SCREEN: three-roles]**

There are three roles. The host is the application that the person uses, for example a chat or an editor. The server is the program that offers something. And inside of the host, there's a client. One client talks to exactly one server. So with three servers, the host has three clients.

**[SCREEN: office-idea]**

Think of a company with a reception desk. The host is the company. The clients are the phone lines, one for each partner. And the servers are the partners outside. A partner knows only their own line. They can't listen to the others, and they can't walk through the building.

**[SCREEN: host-duty]**

That comparison also shows who's responsible. The specification says that the host controls the connections, asks the user for consent, and enforces the security rules. The complete conversation stays with the host. A server should only get what it needs for its answer. In our course, the host is our backend.

**[SCREEN: where-model]**

And where's the model in this picture? It's not in the protocol at all. The model talks to the host, and the host talks to the server. The model says: I'd like to read this file. Then our code decides if that happens. It's the same loop as in lesson 10. Only the end of the line is new.

**[SCREEN: three-things]**

What can a server offer? Three things. Tools: that's something to do. Resources: that's something to read. And prompts: those are prepared texts that a user can choose, like a template. Today, we'll see tools and resources. This server has no prompts, and we'll see what it answers when we ask anyway.

**[SCREEN: who-decides]**

The important difference is who decides. A tool is chosen by the model. A resource is chosen by the application. And a prompt is chosen by the user. So if you know exactly which document belongs to this screen, you don't have to hope that the model asks for it.

**[SCREEN: pick-server]**

Now let's take a real server. I chose the file server from the official project. It can list folders, and read and write files. That's easy to understand, and it's also dangerous enough to be interesting. Because a program that can write files is something that you should look at twice.

**[SCREEN: own-folder]**

So here's how I installed it. It gets its own folder in our project, with its own list of packages. The version is fixed: 2.5.0, and not latest. And I told the package manager not to run any install scripts. It's somebody else's program, and it will run on my computer, with my rights.

**[SCREEN: small-folder]**

When I start it, I tell it which folder it may use. That's one small folder, with two demo files. Not my home folder, and not the project. I also made a second folder next to it, with a note about a salary. That one is not allowed. We'll use it later, to test the fence.

**[SCREEN: node-note]**

A small honest note. This package asks for version 24 of Node, and I have version 22. The package manager showed a warning. The calls that I made all worked, but I can't promise the rest. For a real project, use the version that the package asks for.

**[SCREEN: stdio]**

How do two programs on one computer talk? In the simplest way that you can imagine. My program starts the server, and writes one line of text into its input. The server writes one line into its output. That's all. No port, no network, no web address. This way is called standard I/O.

**[SCREEN: http-way]**

There's a second way, for servers that run somewhere else: HTTP. The messages are the same, only the transport is different. Then you need an address, and you need to know who's calling. So that's a topic for lesson 24. Today, everything stays on one computer.

**[SCREEN: hello-out]**

Here's the first message, written by hand. It's JSON. There's an ID, there's the name of a method, and there are parameters. The method is called server discover. In normal words: hello, who are you, and what can you do? This form of message has a name: JSON-RPC.

**[SCREEN: hello-meta]**

And look at this block inside. It says which version of the protocol I speak, the name of my program, and what my program can do. This block travels with every single message. Yes, that's a lot of text for a hello. We'll see later why it's there.

**[SCREEN: hello-in]**

And here's the answer. It has the same ID, so I know which question it belongs to. The server says which versions it supports. It has tools, and it has resources. It doesn't mention prompts. And it tells us its name and its version.

**[SCREEN: ids]**

Why is the ID so important? Because answers can come in a different order. If I ask two questions, the second one can be faster. I have a test for exactly that. A slow question goes out first, a fast one second, and the fast answer comes back first. The ID brings everything together again.

**[SCREEN: by-hand]**

The code for this is about 60 lines. It starts the program, writes a line, and waits for a line with the right ID. I wrote it only to see what's going on. For a real project, there's an official library, and we'll use it in the next lesson. But now it won't be magic any more.

**[SCREEN: by-hand-limits]**

Even this small version needs some care. What if the server never answers? Then there's a time limit. What if it crashes? Then every open question has to fail at once, and not wait forever. On my busy laptop, one start took longer than 10 seconds, and my first limit stopped it. So measure before you choose a number.

**[SCREEN: list-title]**

Next question: which tools do you have? The method is called tools list. And the answer isn't small. 18 tools, and more than 22,000 characters of JSON. That's the text that your model would have to read, again and again, in every round.

**[SCREEN: one-tool]**

Let's look at one of them. There's a name. There's a description. There's a schema for the input. Does that look familiar? It's what we wrote in lesson 10, with the same three parts. So a tool in MCP is no new idea. It's the same thing, but it comes from outside.

**[SCREEN: description-is-prompt]**

And this is the point where I'd like you to stop for a moment. The description is a text for the model. In lesson 10, I said that it's a part of your prompt. So if you connect a server, somebody else writes into your prompt. That's useful. And it's also a door. We'll come back to it in lesson 24.

**[SCREEN: hints]**

Each tool can also have hints. For example: I only read, or: I can destroy something. In our list, 10 tools say that they only read. The other 8 can change files, and some of them can overwrite or delete. An application can use that to ask the user first.

**[SCREEN: hints-trust]**

But who writes these hints? The server does. It's like a dog with a sign that says: I don't bite. The specification is very clear here. You must treat the hints as not trusted, unless the server is one that you trust. So they're fine for a nice screen. They're not a security check.

**[SCREEN: cost]**

I measured what the list costs. My question alone has 18 tokens. With the two tools that I need, it's 411. With the 10 reading tools, it's 1,612. With all 18, it's 2,774. This is paid in every round of the loop, although a provider may give you a discount for repeated text.

**[SCREEN: cost-lesson]**

More tools also mean more choices that can go wrong. This list has three tools with almost the same job, and one that's already out of date. So please don't connect ten servers just because it's easy. Choose the few tools that your application really needs.

**[SCREEN: call]**

Now we call one. The method is tools call, with a name and arguments. I ask for the list of files in the folder. The answer has a content part, and that's text for the model. And there's a second part with structured content. That's the same answer as data, for our code.

**[SCREEN: circle]**

And that's how the run from the beginning worked. We ask the server for its tools, and give two of them to the model. The model wants the list of files. Our program calls the server, and gives the result back. Then the model wants to read one file, and we do the same again.

**[SCREEN: circle-numbers]**

After that, it had what it needed, and it answered in one sentence. Three rounds, and 1,712 tokens in total. The model never talked to the server. The server never saw my question. Between them, there's always our program, and there we can say no.

**[SCREEN: fence-title]**

So let's test the fence. A server that can read files should only read the right ones. I tried three ways to get out of the folder. And please do this with every server that you connect. Don't believe the description. Try to break the rule, and look at what happens.

**[SCREEN: fence-run]**

First, I asked directly for the note about the salary. Access denied. Then I started in the allowed folder, and went one step up from there. Access denied. And then I asked for a list of the folder above. Denied again. So for these three tries, the fence was closed.

**[SCREEN: fence-honest]**

Is it safe now? I tested three simple ways, and there are more. The documentation of this server describes some of them itself, for example a limit on Windows, when another program changes a folder in the middle of an operation. If it's really important, don't use only one fence. Use the rights of the operating system, too.

**[SCREEN: two-errors]**

In the same run, I made two mistakes on purpose. First, I used a wrong argument. The answer was a normal result, with a flag that says: this is an error. Then I asked for a tool that doesn't exist. That was a real protocol error, with a code. Why are there two kinds?

**[SCREEN: two-errors-why]**

Because they're for two different readers. The first one is for the model. It can read the message, correct the argument, and try again. The second one is for us, the programmers. A tool with that name doesn't exist, so something in our program is wrong. If you mix them up, your loop will behave in a strange way.

**[SCREEN: readonly]**

This server has a very good option. You can start it as read only. Then there aren't 18 tools any more, but 10. I tried to write a file anyway. The answer was: this tool doesn't exist. That's much stronger than a sentence in a prompt. A line in the prompt can be talked away. A missing tool can't.

**[SCREEN: delete-title]**

Now my favorite part. What happens if the model really wants to delete a file? I made a copy of one file, and asked the server to delete it. By hand, with no user in front of it. The answer was: nothing was deleted, because I can't ask anybody for a confirmation.

**[SCREEN: delete-ask]**

So I sent the message again, and this time I said: my program can show a question to a person. And now something new came back. Not a result, and not an error. The server said: I need some input first. And it sent the question: delete this file? This cannot be undone.

**[SCREEN: delete-answer]**

Then my program answers, and sends the complete request once more, together with the answer. First, I said no. The file was still there. Then I started again and said yes. And only then it was gone. This is called a multi round-trip request.

**[SCREEN: delete-trust]**

But be careful with your conclusion. Who answered the question here? My script did. For the server, it looked the same as a person. So this question protects you only if the host really shows it to somebody. And if the server is a bad one, it won't ask at all. We build a real approval in lesson 30.

**[SCREEN: stateless]**

Did you notice that I had to send the complete request again? That's the biggest change in this version of the protocol. MCP is stateless now. In the versions before, there was a greeting at the beginning, and then the server remembered you. Now there's no greeting any more. Every message says everything that's needed to understand it.

**[SCREEN: stateless-why]**

Why is that good? Imagine that your server runs three times, behind one address. With a memory, every message of one client has to go to the same machine. Without it, any of the three can answer. And if one of them restarts, nothing is lost. That's why this block is in every message. It's the price for that freedom.

**[SCREEN: version]**

The version of the protocol is a date. The current one is the 28th of July, 2026. I checked that on the official page today. What happens if you ask for a version that doesn't exist? I tried it, with a date in the year 2099. The answer was an error, with a list of the versions that the server supports.

**[SCREEN: old]**

And do old programs still work? I sent the greeting of the version from November 2025 to the same server. It answered, in the old language. So this server speaks both. But that's a decision of this server, and not a law. There will be old and new programs next to each other for a while.

**[SCREEN: old-articles]**

That's also a warning about articles and videos. Many of them explain MCP with the greeting and with sessions. A year ago, that was correct. And a few features are now marked as deprecated, for example one that let a server use the model of the client. So look for the date before you copy something.

**[SCREEN: resources]**

Now the resources. I asked for the list, and it was empty. Is something broken? No. This server says: I don't list your whole disk. Instead, it gives us a pattern for an address. If you know the path of a file, you can put it in there, and read the file directly.

**[SCREEN: resources-read]**

I did that with the page about refunds. The same text came back, with the type: this is Markdown. And there was no model involved. So your application can say: this ticket is about refunds, so I put this page into the context. That's one round less, and one decision less that can go wrong.

**[SCREEN: prompts]**

And the prompts? I asked for the list, although the server never said that it has some. The answer was a protocol error: method not found. So first read what the server can do, and then ask for exactly that. A good library does this check for you.

**[SCREEN: when-yes]**

So when should you use MCP? When the same data is needed in more than one AI application. When another team, or another company, takes care of the server. Or when you'd like to use your own system in a program that you didn't write, like a code editor.

**[SCREEN: when-no]**

And when not? If there's one application, and the tools live in the same code, a normal function is easier. It's faster, there's no second program that can crash, and your editor finds every mistake in the types. Our order tools from lesson 10 are still a good solution. A protocol is only useful between two sides.

**[SCREEN: not-api]**

People also ask me: does it replace our normal API? No. Our Angular application still talks to our backend, with normal requests. Angular never talks to an MCP server directly in this course. The connection, the keys, and the decisions belong to the backend.

**[SCREEN: check-list]**

So before you connect a server, ask five questions. Who wrote it, and which version is it? What can it reach on my computer? Which tools do I need, and can I leave out the others? What do the descriptions really say? And what does the server send to other places? The last one is the hardest.

**[SCREEN: env]**

One thing in my little client is easy to miss. If you start a program, it normally gets a copy of all your environment variables. And in our backend, that's where the API key is. So I only pass on what the program needs to start. There's a test for it, with a fake secret.

**[SCREEN: tests]**

This lesson adds 6 tests, and they don't need the real server. They start tiny programs that answer slowly, or in the wrong order, or that end in the middle. One of them writes a line that isn't a message at all. My client ignores it, and still finds the right answer after it.

**[SCREEN: not-shown]**

What didn't we do today? We didn't use HTTP, and we didn't sign in anywhere. We looked at one server, and the others may behave differently. I didn't test its search, and I didn't test every way around the fence. And the live run was one model, with one question.

**[SCREEN: common-mistakes]**

These are the mistakes I'd look for in a review. A server that starts with the version latest. A complete home folder as the allowed folder. All tools for the model, because it's easy. Trust in a hint that the server wrote about itself. And a program that gets all of our environment variables, including the keys.

**[SCREEN: interview-1]**

Interview questions. Question one: what are host, client, and server? The host is the application with the user and the model. It makes the decisions. A client is one connection inside of the host, to exactly one server. And the server offers tools, resources, and prompts.

**[SCREEN: interview-2]**

Question two: a tool or a resource? The model chooses a tool, the application chooses a resource. Question three: why is every message so long now? Since July 2026, the protocol is stateless. Each request carries its version and its capabilities, so any copy of a server can answer it.

**[SCREEN: challenge]**

Your challenge. Start the server with a second allowed folder, but make this one read only. There's an option for it in the documentation. Then try to write into both folders. You're done when the first one works, the second one refuses it, and you can explain in one sentence which program said no.

**[SCREEN: checkpoint]**

You'll find the checkpoint in the course repository. Install the file server in its own folder first. Then run hello, tools, call, and outside. None of them needs a key. And please read the output slowly. After that, the documentation is much easier.

**[SCREEN: recap]**

Let's recap. MCP is a common language between AI applications and other systems. The host decides, the client connects, and the server offers. Every message explains itself. The descriptions become a part of your prompt, and they cost tokens. And a server is a program from somebody else, so give it as little as possible.

**[SCREEN: next]**

Next, lesson 23, and we change sides. We take our own support data, the orders and the help pages, and build an MCP server for it in TypeScript. With the official library, with the permissions that we already have, and with a very small mistake that makes an answer disappear.

**[SCREEN: brand-ending]**

If this lesson helped you, give it a like, subscribe to AI Learning Stack, and ask your questions in the comments. I'll see you in lesson 23.

---
