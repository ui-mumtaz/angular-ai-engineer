# Lesson 23 voiceover script — Our own MCP server in TypeScript

Runs: `lab/runs/l23-*` (2026-12-25), all of them without a model and without a key: our server as a real program on this computer, asked by our own client, by the official client, and by the official MCP Inspector 2.20.0. Packages: `@modelcontextprotocol/server` and `@modelcontextprotocol/client` 2.6.0, Node 22.23.4. Sources, read 2026-12-25: documentation of the official TypeScript SDK v2 (tools, resources, errors, stdio, testing), MCP specification revision 2026-07-28 (tools, stdio, authorization, changelog). Code: commit `e171fd1`.

## Narration script

**[SCREEN: cold-vanish]**

My server did its work, and it sent the answer. And the client waited, and waited, and then it said: request timed out. No crash, no error in the log. The reason was one tiny piece of text. I had printed 50 percent on the screen, in the wrong place.

**[SCREEN: cold-value]**

In this lesson, we build that server, and we also break it on purpose. At the end, a program from the official MCP project, that has never heard of our course, finds our tools and reads an order. And I didn't write one line of code for that program.

**[SCREEN: brand-intro]**

Welcome to AI Learning Stack, and to lesson 23 of Angular AI Engineer.

**[SCREEN: title]**

In the last lesson, we looked at a server from somebody else. Today, we build our own one, in TypeScript. It gives other AI applications access to our support data: the orders and the help pages.

**[SCREEN: objectives]**

By the end, you'll be able to do four things. Turn existing functions into MCP tools. Offer documents as resources. Return errors that help the model, and that don't tell secrets. And test a server without a network, and without a model.

**[SCREEN: why-server]**

Why do we need this? Our assistant can already read orders. But that only works inside our own application. Now a colleague asks: can I use this in my code editor, too? Or the team has a chat program, and wants to ask about an order there. With MCP, we build it once, and each of them can connect.

**[SCREEN: restaurant]**

Think of a restaurant kitchen. Until now, our kitchen only cooked for the guests in the room. An MCP server is a window to the street. The food is the same, and the cooks are the same. There's just one more way to order. And the rules of the kitchen are also the same at that window.

**[SCREEN: thin-layer]**

That's the most important idea today: the server is a thin layer. The permissions, the time limits, and the audit log exist already, since lesson 12. We don't write them again. If you copy your rules into a second place, one day someone changes only one of them. And attackers love the other one.

**[SCREEN: packages]**

We use the official library for TypeScript. Be careful with the name, because there are two generations. The old one was one big package. The new one has separate packages, for the server and for the client, and it's version 2. I'm using 2.6.0. If an article imports from the old package, the code looks different.

**[SCREEN: first-server]**

A server needs surprisingly little. We create an object with a name and a version. We can also add a short instruction, for example: this server only reads, it can't change anything. A client may show that to its model. So write it like the rest of a prompt: short, and true.

**[SCREEN: register]**

Then we register a tool. It has a name, a description, an input schema, and a function. The schema is written in Zod, like in all the lessons before. The library makes the JSON schema from it, and that's what the client sees. It also checks every input, before our function starts.

**[SCREEN: loop]**

But we already have order tools. So we don't write them again. We go through the list, and register each one with the name, the description, and the schema that it already has. It's a loop with a few lines.

**[SCREEN: runner]**

And in the function for each tool, there's only one important call. It goes to our runner from lesson 12. The runner looks for the tool, checks the permission, checks the input, sets a time limit, and writes the audit log. So a call through MCP takes exactly the same way as a call from our own chat.

**[SCREEN: who]**

Now the big question: who's asking? On this server, one server object belongs to one user. The user is given to it when it's created. It never asks: who are you? And there's no field for a customer number in any tool. You know the reason. If the model could fill it in, someone could talk it into a different number.

**[SCREEN: users-run]**

I tested it with two users. Anna sees two orders. Cara sees one, and it's a different one. In both calls, I also sent the number of Anna's company, as an extra field. It didn't change anything. And when Cara asks for Anna's order, the answer is: order not found.

**[SCREEN: not-found]**

Order not found, and not: you're not allowed to see this. That's on purpose. The second sentence would tell Cara that this order exists. We had the same rule in lesson 10. And here you see the advantage of the thin layer: I didn't have to think about it again. It was already there.

**[SCREEN: left-out]**

One of our tools is missing on this server, and I left it out on purpose. It's the one that adds seats to a plan. It costs money, so it must never run twice. In lesson 12, we solved that with an ID for each question. If the same ID comes again, it's a retry, and we return the first result.

**[SCREEN: retry-id]**

But over MCP, that ID doesn't exist. For servers in the network, the specification says: if the connection breaks, the client sends the request again, with a new ID. That's fine for reading. For a purchase, it's dangerous. Because the server can't see whether this is the same wish, or a second one.

**[SCREEN: twice-run]**

I simulated it. The same request arrives twice, with two message IDs. The customer wanted 22 seats, and got 24. And two orders to pay for. So this server only reads. If you need changes, the tool needs its own field for a key, and the host has to send the same key again. And a person should agree first.

**[SCREEN: help-tool]**

The second kind of data are the help pages. For those, I register one new tool: search help. The client sends a question, and gets up to three passages. The search behind it is the simple word search from lesson 13. It needs no key, and it costs nothing. The database from lesson 15 would fit there, too.

**[SCREEN: output-schema]**

This tool has something new: a schema for the output. With that, the server says exactly what the result looks like. The library checks it before the answer leaves our house. And the client can check it again. So the other side gets real data, with fields that it can trust to exist.

**[SCREEN: two-forms]**

And the result travels in two forms, in the same answer. One is text, and that's for the model. The other one is structured, and that's for the program. Why both? Because not every client understands the structured one. The specification recommends to send the text, too.

**[SCREEN: description-care]**

Take your time for the description. A model that we don't know will read it, in an application that we've never seen. So I also write when not to use it: for the orders of a customer, use the other tool. Good neighbors explain which door is the right one.

**[SCREEN: resource-title]**

Now the same help pages a second time, as resources. You remember the difference from the last lesson. The model chooses a tool, and the application chooses a resource. So a code editor could show the list of our pages, and the person clicks on one of them. No model has to search for it.

**[SCREEN: resource-address]**

Every resource has an address. It looks a bit like a web address, but we invent the first part. Ours starts with help, and then comes the name of the page, for example refunds. We register a pattern, with a place for the name. And we give it a list, so a client can see all 10 pages.

**[SCREEN: resource-link]**

And here's a nice detail. The search returns these addresses, too. So a client can search first, and get a small piece of text. If that isn't enough, it opens the complete page with the address. That's the same idea as the sources in lesson 13. A result should always tell you where it comes from.

**[SCREEN: path-trap]**

But be careful with names that come from outside. What if someone asks for a page called: two folders up, and then the settings of our server? If you build a file path from that name, you've just opened your whole project. This is an old mistake, much older than AI, and it's still very common.

**[SCREEN: path-fix]**

So we never build a path. We have a list of the pages that we loaded at the start. If the name is in the list, you get the page. If not, the answer is: not found. I tried exactly this trick with the dots, and the list doesn't know such a page.

**[SCREEN: start-program]**

How does the server run? For today, as a local program, over standard input and output. The library has one function for that. We give it a function that builds our server. When a client starts the program, it's ready. When the client closes the connection, the program ends.

**[SCREEN: user-env]**

And where does the user come from? From an environment variable, when the program starts. That's also what the specification says for local servers. But please think about what that means. Whoever starts this program decides who they are. On your own computer, that's okay. You could read the files there anyway.

**[SCREEN: user-env-limit]**

As soon as more than one person uses it, that's not okay any more. Then everybody could simply write Anna. So this version is for development, and for one person on one computer. In the next lesson, the server gets a real door, with a token that says who you are and what you may do.

**[SCREEN: unknown-user]**

I also started it with a name that doesn't exist. My program writes a clear message, and stops. But the client only said: the connection closed. The reason was in the log of the server, and I couldn't see it. So when a local server doesn't start, don't guess. Start it yourself in a terminal, and read.

**[SCREEN: stdout-title]**

Now let's come back to the beginning, and to the answer that disappeared. In this kind of server, the standard output isn't a screen. It's the cable to the client. Every line in there has to be a message of the protocol. And what do we write all day long, when we're looking for a mistake? Console log.

**[SCREEN: stdout-one]**

First, I did it the normal way. One console log inside of a tool. With my own client from the last lesson, I could see it: there's a line that isn't a message. The official client just skipped that line, and the answer still arrived. It didn't complain. I was surprised by that.

**[SCREEN: stdout-two]**

Then I wrote text without a line break at the end. Fifty percent, and three dots. Now the answer comes directly behind it, on the same line. For the client, this line starts with a number and not with a message. So it throws the complete line away. And with it, our answer.

**[SCREEN: stdout-lesson]**

That's what makes this mistake so nasty. Sometimes it works, and sometimes an answer is gone, and nobody tells you why. The rule is simple: in a local MCP server, every log goes to the error output. That's allowed, and the client can show it. Our audit log does that, too.

**[SCREEN: stdout-libs]**

And don't forget the code that you didn't write. Any library can print something: a progress bar, a warning, a friendly welcome. In my test, I start the real program, with the official client, and check that the client reports no problem. But this client was silent before, so that check alone isn't enough.

**[SCREEN: errors-title]**

Next topic: errors. In every tutorial, everything works. But at three in the morning, you need the other part. So I made three mistakes on purpose, and I got three different kinds of answers. Each one has a different reader.

**[SCREEN: error-input]**

Mistake one: an order number without the letters in front. The library stops it, and our function never runs. The answer has the error flag, and a message: this field must match this pattern. That's written for the model. It can read it, correct the number, and try again.

**[SCREEN: error-business]**

Mistake two: a correct number, but no such order. That's not an error at all. The tool worked, and the result is: I didn't find it. The model should tell that to the customer, and not try again. If you mark it as an error, a model may start to guess other numbers.

**[SCREEN: error-protocol]**

Mistake three: a tool that doesn't exist, called delete order. Now we get a real protocol error, with a code. No model can repair that. It's a message for the programmer of the client. Either there's a typing mistake, or the client is using an old list of our tools.

**[SCREEN: leak-title]**

And then there's a fourth kind, and it's the dangerous one: our own code breaks. Look at the example. The database doesn't answer, and an exception is thrown. What does the client get? With the normal behavior of the library, it gets the text of the exception. I tried it.

**[SCREEN: leak-run]**

And there it was: the name of our internal database server, the port, and the name of a user. On its way to a program from somebody else, and to a model that may repeat it to anyone. It's not a mistake in the library. It's documented, and it helps while you're developing. But it's not what you want in production.

**[SCREEN: leak-fix]**

With our runner from lesson 12, the client gets only one word: failed. The details stay on our side. In our log, there's the name of the tool and the kind of error, and nothing about a customer. So here's the thin layer again. The old rule protects the new door, and I didn't have to remember it.

**[SCREEN: slow]**

The same is true for a tool that hangs. Without a limit, the client waits, and the person waits, too. Our runner stops waiting after 10 seconds, and says: timeout. In the test, I use 50 milliseconds, so the test is fast.

**[SCREEN: audit]**

Let's look at the audit log. Who, which tool, what happened, and the time. No arguments and no results, because they can contain private data. But I found a hole. When I sent the wrong order number, there was no line in the log. The library refused it, before our code was even asked.

**[SCREEN: audit-hole]**

Is that bad? It depends. For customers and their orders, I can live with it. Nothing was read, and nothing was changed. But if you want to see an attacker who's trying things out, you need these lines, too. Then you have to count them one step earlier. A thin layer has edges, and you should know where they are.

**[SCREEN: clients-title]**

So who can use our server now? I tried three clients. My own one from the last lesson, that writes the messages by hand. The official client from the library. And the Inspector. That's a tool from the MCP project, to look at any server. It has a page in the browser, and it also works in the terminal.

**[SCREEN: inspector]**

I used it in the terminal, with a fixed version. I gave it the command that starts our server. It showed our three tools. Then I asked it for an order, and there it was: five extra seats, 60 dollars, still in processing. That's the moment when you see why a common language is worth it.

**[SCREEN: editor-honest]**

I didn't connect it to a code editor or a chat program for this video. Many of them can start a local MCP server, but each one has its own settings, and they change often. So I won't show you a screen that's old next month. What they need is always the same: a command, its arguments, and the variable for the user.

**[SCREEN: eras]**

And what about older programs? In the last lesson, we saw that the protocol changed a lot in July. I connected twice: once in the new way, and once in the old way, with the greeting. Both worked, and both saw three tools. The library does that for us, from the same code. So you don't have to choose a side today.

**[SCREEN: hide-tools]**

What if a user doesn't have the permission for orders? Then the server doesn't even list these tools. There's only the help search left. And if somebody asks for the hidden tool anyway, it's not registered, so it can't run. Behind that, our runner would check the permission again. Two fences, and neither one is made of words.

**[SCREEN: tests-title]**

Now, how do we test all of this? You'll like this part. The library lets us put a real client and a real server into the same process. There's no network, no port, and no second program. But the messages between them are real. So we test what a client really sees, and not only our own function.

**[SCREEN: tests-list]**

There are 10 new tests. The list of tools, and that the one with the money is missing. Two users with different orders. A wrong argument. An exception with a secret in the message. A tool that hangs. The page with the dots in its name. They run in a few seconds, and they need no key.

**[SCREEN: tests-program]**

And one test is slower, but I wouldn't want to miss it. It starts the real program, exactly as a code editor would do it. It asks for the orders, and closes it again. This test finds different mistakes: a wrong file name, a missing variable, a line on the wrong output. The others can't see those.

**[SCREEN: no-model-test]**

Did you notice that there's no model in this lesson? I did that on purpose. A server should be correct, no matter who's calling. If you only test it with a chat, you test two things at once, and one of them is different every time. First the server, then the model.

**[SCREEN: versioning]**

And think about tomorrow. As soon as others use your server, its tools are a promise. If you rename a field, their application may break. If you change a description, their model may behave differently. So treat it like a public API. Add new things, and remove old ones slowly. And give the server a new version number.

**[SCREEN: rate]**

And what's still missing for a real product? The specification says that a server must also limit how often its tools are called. Ours doesn't do that yet. For one person on one computer, I accept that. For a server in the network, I wouldn't. The same limits as for any other API belong in front of it.

**[SCREEN: whole-path]**

So here's the complete path. A client starts our program, with a user. The program loads the help pages, and builds a server for this user. A request comes in as one line. The library checks the input. Our runner checks the permission, runs the tool, and writes the log. And one clean line goes back.

**[SCREEN: not-shown]**

What didn't we do today? The server has no address in the network, and no sign-in. It can't change anything. I didn't build prompts, because we have no use for them yet. And I didn't measure how well different models choose between these three tools. In the next lesson, a live model will use them.

**[SCREEN: common-mistakes]**

These are the mistakes I'd look for in a review. A console log in a local server. The text of an exception, sent to the client. A field where the model can choose the customer. A file path, built from a name that came from outside. And a tool that costs money, without a protection against the second try.

**[SCREEN: interview-1]**

Interview questions. Question one: how do you turn existing code into an MCP server? Keep the server thin. Reuse the functions, the schemas, and the permission checks that you have. Build one server object for each user, and take the user from the connection, and never from the arguments.

**[SCREEN: interview-2]**

Question two: when do you return an error result, and when a protocol error? The result is for the model, if it can correct something. The protocol error is for the programmer. Question three: why is console log dangerous here? With a local server, the standard output is the cable. A line in the wrong place can destroy an answer.

**[SCREEN: challenge]**

Your challenge. Add a fourth tool: support hours. It needs no input, and returns the opening hours from the help page, with an output schema. Then write the test first, with the client and the server in one process. You're done when the Inspector shows four tools, and yours returns structured data.

**[SCREEN: checkpoint]**

You'll find the checkpoint in the course repository. All the runs of this lesson work without a key. Start with list and call, and then run stdout. Look at the last line for a moment. And then search your own projects for a console log, before somebody else finds it.

**[SCREEN: recap]**

Let's recap. An MCP server is a new window to the same kitchen. Reuse your tools and your rules. One server object for one user. Read only, until you've solved the second try. Errors that help, without secrets. And the standard output belongs to the protocol.

**[SCREEN: next]**

Next, lesson 24, and we change sides once more. Our backend becomes the client. It connects to our server with a token, and to a server from a stranger. That one is friendly on the first day. On the second day, it changes one sentence, and suddenly it gets our customer's orders.

**[SCREEN: brand-ending]**

If this lesson helped you, give it a like, subscribe to AI Learning Stack, and ask your questions in the comments. I'll see you in lesson 24.

---
