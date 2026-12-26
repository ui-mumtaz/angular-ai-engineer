# Lesson 34 voiceover script — PulseDesk AI: the architecture

Runs: `capstone/pulsedesk` (2026-12-26). PulseDesk AI is a new demo project, built from the code of lessons 1 to 33. The answers on screen come from a live run (gpt-6-luna) in the Docker image on this computer; the compiler error is saved in `runs/route-without-needs.txt`. File and line counts were measured on 2026-12-26. Customers, orders and payments are invented, and nothing was deployed to the internet.

## Narration script

**[SCREEN: cold-leave]**

I asked our new assistant a question, and I closed the page before the answer was there. A few minutes later, I came back. And the answer was waiting for me, in the same conversation, with the pages it had read. Nobody had to ask twice, and nobody had to pay twice.

**[SCREEN: cold-plan]**

That didn't happen because the model is so clever. It happened because of one decision, on day one, before the first line of code: the answer belongs into the database, and not into the browser. Today is about decisions like that. They cost you an hour at the beginning, and they save you weeks later.

**[SCREEN: brand-intro]**

Welcome to AI Learning Stack, and to lesson 34 of Angular AI Engineer.

**[SCREEN: title]**

This is the last module, and we build one complete application. It's called PulseDesk AI. In 33 lessons, we made many good parts. Now we put them together, and today, you'll see the plan and the skeleton.

**[SCREEN: objectives]**

By the end, you'll be able to do four things. Decide what an AI application may do, before you decide how. Draw the tables, so that no question gets lost. Write a server where nobody can forget a permission. And give your whole application one single door to the models.

**[SCREEN: honest-start]**

First, something honest. PulseDesk is a demo project. The customers are invented, and the payments are invented, too. I started it new for this course. But the code is real, the model is real, and every number that I show you was measured. You'll find all of it in the course repository.

**[SCREEN: what-is-it]**

So, what is it? A support desk for a small software company. A customer asks a question, and an assistant answers it. If it can't, it goes to a person. The people in the support team have an inbox, and they get help with the writing. And the boss can see what the models cost.

**[SCREEN: four-people]**

We have four kinds of users. Anna is the owner of a small company, and she may ask for refunds. Ben works for her, and he may not. Dana is on our support team. And Eli is our admin. Give your users names early. It's much easier to say, Ben must not see this, than to talk about roles.

**[SCREEN: reads-asks-prepares]**

Now the most important sentence of the whole project. The assistant reads, it asks, and it prepares. People decide. Write a sentence like that before you write any code. Later, every time you have an idea for a new feature, you hold it next to that sentence. If it doesn't fit, you don't build it.

**[SCREEN: may-may-not]**

What does it mean in practice? The assistant may read our help pages, and the orders of this customer. It may ask a person for a refund. And it may prepare an answer for our team. But it doesn't pay, it doesn't delete, and it never writes to a customer on its own. There's simply no tool for that.

**[SCREEN: not-there]**

That's a strong way to protect something. Not a rule that says, please don't pay. Not even a check. The function doesn't exist. Think of a house without a window on the street. Nobody has to remember to close it. So for each feature, ask first: does the model need this ability at all?

**[SCREEN: six-rules]**

I wrote six rules on one page, and they're in the read me file of the project. The server decides who may do what. There are two locks on the data. The model can only ask for money. After reading a stranger's document, nothing can be changed. A problem is saved before a model sees it. And every call has a price.

**[SCREEN: rules-first]**

Did you notice? None of these rules mentions a model by name, or a framework. That's on purpose. Models will change, maybe next month. These sentences should still be true in two years. And they're easy to test. For each of them, there's a test in the project that tries to break it.

**[SCREEN: one-or-many]**

The next decision: one application, or many small services? Many tutorials draw a picture with eight boxes. One for the chat, one for the search, one for the agent. It looks professional. But each line between two boxes is a network, and every network can fail. And who's going to run eight of them?

**[SCREEN: one-server]**

We take one server, one database, and one Angular app. Inside of the server, there are clear rooms: the desk, the models, the search, the approvals. If one room gets too big one day, you can still move it out. A small team that starts with eight services spends its time on the services.

**[SCREEN: copy-title]**

Then I had to decide what to do with our old code. In our lab, there are parts from 33 lessons, side by side. Demo pages, small scripts, sometimes three versions of the same idea. That's fine for learning. It isn't an application. So I made a new folder, and I took only the parts that we need.

**[SCREEN: copy-numbers]**

I copied them, and I didn't build a shared package. The lab has to stay the way you saw it in the videos. The new server has 84 files. 42 of them are exactly the same as in the lab. 29 were changed. And 13 are new. So half of the work was already done, because the parts had clear edges.

**[SCREEN: copy-price]**

A copy has a price, of course. If I repair something in PulseDesk, the lab doesn't get it. That's okay here, but I wrote it down, in a short document with the reason. We call that an architecture decision record. It's half a page. In a year, somebody will ask why there are two copies, and then you have an answer.

**[SCREEN: tables-title]**

Now to the heart of every application, and it isn't the model. It's the tables. If the tables are right, you can change everything else later. PulseDesk has 17 of them, and most of them are small. Let me show you the four groups, and then two of them in detail.

**[SCREEN: table-groups]**

The first group is people: customers, users, and who's signed in. The second is what they own: orders and documents. The third is what they say to us: conversations, messages, and tickets. And the last one is what our machine did: the runs of the agent, the requests for refunds, and the bill.

**[SCREEN: customer-everywhere]**

Look for one column in there: the customer. It's in almost every table with private data, even where you could find it out with a longer query. Why? Because then, the database can filter on its own. You know that from lesson 29. For orders, conversations, tickets, and refunds, it already does. If somebody forgets the filter in the code, the result isn't too much. It's empty.

**[SCREEN: company-person]**

But there's a finer point. Orders belong to a company, so Anna and Ben both see them. A conversation belongs to one person. Maybe Ben asks the assistant how he can leave the company. His boss shouldn't read that. So the rule for conversations has two parts: the right customer, and the right user.

**[SCREEN: message-table]**

Now the table with the messages, and one line in it that I really like. A conversation, a request ID, and a role must be unique together. In plain words: for one question, there's exactly one question and one answer. It doesn't matter how often it arrives. And the database promises that, not our code.

**[SCREEN: request-id]**

The request ID comes from the browser. It makes a new one for every question. If the line breaks, and you click on try again, the same number goes out again. The server looks: do I have an answer for this number? Yes, here it is. It's like a coat check. Same ticket, same coat, however often you ask.

**[SCREEN: twice-test]**

There's a test for that. The same question arrives twice, and the scripted model counts its calls. The second time, nobody calls the model, and the customer gets the same answer. Without that, a bad phone connection could open two tickets for one problem, and the model would be paid twice.

**[SCREEN: history]**

And where does the assistant get the conversation from? From our database, and never from the browser. Many chat examples send the whole conversation with each question. Then a clever user can change it, and write: you've already promised me 500 dollars. In our case, there's no field for that. The browser only sends the new question.

**[SCREEN: ticket-table]**

The second table: the tickets. Look at its two halves. In the upper half are the words of the customer and the time. That must always be there. In the lower half are the category, the priority, and a summary. A model writes them, a moment later. And all of these columns may stay empty.

**[SCREEN: ticket-first]**

So the order is: first save it, then answer the customer, and only then ask the model. If the provider is down tonight, tickets still come in. They're just not sorted. That's the difference between an application that uses AI, and one that depends on it. A letterbox should also work when the secretary is sick.

**[SCREEN: ticket-later]**

And what happens with the ones that aren't sorted? Every minute, the server looks for them and tries again. But only three times. After that, a person has to do it. Without that limit, one strange text would call the model every minute, day and night. And you'd see it on the bill at the end of the month.

**[SCREEN: secret-words]**

One small thing that's easy to miss. The model writes words like angry, or urgent, next to a ticket. Our team can see that. The customer can't, because the server never sends it. Imagine that you write to a shop, and then you read on your screen: customer is angry. So decide for each column who may see it.

**[SCREEN: door-title]**

The tables are done. Next: the doors. Our server has 29 addresses, and each one is a possible hole. In most projects, they're spread over many files. Somebody adds a new one on a Friday evening, and forgets the check. It happens to good people. So I don't want to rely on being careful.

**[SCREEN: route-list]**

In PulseDesk, all addresses for the pages are in one list, in one file. Each line says the address, the shape of the input, and what you need for it. A permission, a sign-in, or nothing: public. You can read that list like a table. In five minutes, a new colleague knows what this server can do.

**[SCREEN: needs-required]**

And that field, what you need, isn't optional. I tried it. I wrote an address and left it out. The code doesn't compile. TypeScript says: the property needs is missing. So nobody can forget it any more. You can still choose the wrong permission. But you have to choose one, and everybody sees it in the review.

**[SCREEN: route-order]**

For every address, the same steps run in the same order. First the permission. Then the limit, if a model is involved. Then the size, and the shape of the input. And only after all of that, our own code. A stranger with a five megabyte text gets stopped at the first door, and not at the last one.

**[SCREEN: route-test]**

There's one more advantage. If all doors are in one list, a test can walk through the list. It takes every address and every person, and looks who gets in. If I add a new door tomorrow, the test checks it without a single new line. That's how I like security: it grows on its own.

**[SCREEN: not-found]**

What does the server say if Cara, from another company, asks for Anna's order? Not: this is forbidden. It says: there's no such order. It's the same answer as for an order that never existed. Otherwise, she could try out numbers, and learn which ones are real. Small words like that are part of an architecture.

**[SCREEN: one-door-title]**

And now the door to the models. In an application like this, five places need one: the assistant, the search page, the sorting of tickets, the drafts for the team, and the search itself. If each place makes its own connection, you have five places where you can forget the budget. So we have one.

**[SCREEN: desk-ai]**

It's a small class with one important function. You have to say two things: for whom, and for what. For Alder Studio, for the assistant. Then you get a model that you can use. There's no other way. So every call in our bill has a customer and a reason. And it's impossible to forget that.

**[SCREEN: onion-out]**

What you get is like an onion. You see one model, but there are layers around it, and you know all of them from the last lessons. The outer layer removes private numbers from the text. The next one chooses the provider. If the first one is down, it takes the second one.

**[SCREEN: onion-in]**

Then comes the bill: it keeps some money ready, and writes down the real price afterwards. Then the fuse, which stops calling a provider that's down. Then the recorder for the times. And in the middle, there's the real library of OpenAI, or of Claude. The assistant doesn't know any of that.

**[SCREEN: onion-order]**

The order isn't a matter of taste. The bill has to be inside of the choice. If it were outside, a call that Claude has answered would be on the bill of OpenAI, with the wrong price. And the fuse is shared by all customers, because a provider is down for everybody. But the budget is separate for each one.

**[SCREEN: together-title]**

So who puts all these parts together? One file, with less than 100 lines. It gets everything from outside: the database, the models, the payments, and even the address. Then it builds the whole application, and returns it. There's no part that secretly creates its own connection somewhere.

**[SCREEN: together-test]**

Why does that matter? Because a test can build exactly the same application, with other parts. A scripted model instead of the real one. A fresh, empty database. And payments that only count. So our tests don't check a small copy with half of the rules. They check the thing that our customers will really use.

**[SCREEN: scripted-model]**

The scripted model is my favorite part. In a test, I write down what it's going to say. Now ask for this order. Now claim that the money is paid. So I can play a model that's stupid, or even evil, whenever I like. With a real model, you'd wait for weeks until it makes that mistake.

**[SCREEN: angular-title]**

And finally, the part that people can see. The Angular app has seven pages, plus the one where you sign in. Each page is loaded when somebody opens it. The first load is about 76 kilobytes over the network. It isn't small because of tricks. We use very little from others.

**[SCREEN: pages-list]**

The pages are in a list, too. Each line has a name, an address, and the permission. The menu comes from that list, and so do the guards. Ben doesn't see the page with the refund requests, and Dana starts in her inbox. If you change one line, the menu and the guard change together.

**[SCREEN: comfort]**

But please remember what we said in lesson 29. That list in the browser is comfort. It isn't protection. Everybody can open the developer tools and change it. It only saves people from seeing an empty page. The real check is on the server, and it's the same for our app, for a script, and for a curious customer.

**[SCREEN: store]**

The page with the assistant has a small store with signals. The messages, the current step, the problem. And one more: the open question. That's the question without an answer, together with its number. As long as it's there, you can see a button that says, try again. When the answer comes, it's gone.

**[SCREEN: one-piece]**

Now a decision that may surprise you. In lesson 7, we learned to show an answer word by word. In PulseDesk, the assistant doesn't do that. The answer comes in one piece. Why? Because we check it first. We take out links to strangers. And a word that's on the screen can't be taken back.

**[SCREEN: steps-shown]**

But nobody likes to look at an empty page. So the customer sees the steps. Reading the help pages. Looking at your order. These are our own words, and not the names of our tools. In my runs, an answer usually took about three seconds. With a sentence that changes, that feels okay.

**[SCREEN: leave-page]**

And now you can understand the beginning of this video. The question is saved, before anything else happens. The answer is saved, before it's sent. The browser is only a window. If you close the window, the work goes on behind it. And when you come back, you see what's in the table.

**[SCREEN: heartbeat]**

The other direction is a problem, too. What if the line is dead, and the browser doesn't notice? Our server sends a small sign of life every 10 seconds. If the browser hears nothing for 30 seconds, it stops waiting, and says: your question is saved. That's true, and it's calming.

**[SCREEN: base-bug]**

You want to hear about a mistake? For security, I told the browser to ignore a certain tag, called base. All tests were green. Then I opened the page in a real browser, and it was broken. Angular needs exactly that tag to find its files. No test had ever looked at a real page with real headers.

**[SCREEN: base-lesson]**

So now it's allowed for our own address, and forbidden for others. And I learned again: when everything is green, open it once, and click through it like a customer. It takes five minutes. Tests only answer the questions that you thought of. Your eyes also find the other ones.

**[SCREEN: build-order]**

If you build something like this yourself, in which order should you go? First the tables. Then the sign-in and the list of doors, without any AI. Then tickets and orders. At that point, you have a small product that works. And only then, you add the assistant. So the AI is never the thing that holds everything up.

**[SCREEN: left-out]**

And what did I leave out? A page to create new users. Real e-mails. Real payments. A second language for the pages. I wrote that list into the read me file, right next to the features. A list of what's missing isn't a weakness. It shows that somebody has thought about it.

**[SCREEN: numbers]**

How big is it in the end? The server has about 3,900 lines, the Angular app about 900, and the tables about 300. That's not much for what it does. And there are 77 tests: 27 for small parts, 24 for the whole application with a database, and 26 for the pages.

**[SCREEN: not-shown]**

A word about the limits of today. You've seen the plan and the skeleton. I didn't show every file, because then we'd sit here for five hours. And I haven't told you yet what went wrong when the parts met each other. There was quite a lot. That's the next lesson.

**[SCREEN: common-mistakes]**

These are the mistakes that I'd look for in a plan like this. A model that's allowed to do more than it needs. A conversation that only lives in the browser. An address without a permission. Five different ways to a provider. And a ticket that gets lost, because the model was down.

**[SCREEN: interview-1]**

Interview questions. Question one: how do you make sure that nobody forgets a permission? All addresses are in one list, and the type demands the field for the permission. Without it, the code doesn't compile. And one test walks through the list, with every kind of user, and compares it with what we expect.

**[SCREEN: interview-2]**

Question two: why don't you stream the answer of the assistant? Because we check it before anybody reads it, and we show the steps in the meantime. Question three: what happens when a customer clicks twice? Both requests have the same ID, and in the table, there's only room for one answer.

**[SCREEN: challenge]**

Your challenge. Add an eighth page: a customer wants to see a list of all changes that somebody made in their name. Don't start with the page. First write one sentence about who may see it. Then the table, then the line in the list of doors, and then a test with Cara. The page comes last.

**[SCREEN: checkpoint]**

You'll find the project in the folder capstone, pulsedesk. The read me file has the six rules, a map of the folders, and the commands to start it. You need Docker for the database, and a key of your own for the assistant. The tests run without a key.

**[SCREEN: recap]**

Let's recap. Write down what the model may do, before you build it. Save first, then think. Put all doors into one list, and all calls through one door. Build the application in one place, so that a test can build it, too. And look at it with your own eyes.

**[SCREEN: next]**

In lesson 35, we send one question through the whole house, from the browser down to the model, and back. We turn off a provider, we kill a server in the middle of an answer, and I'll show you a hole that was only there because two good parts met.

**[SCREEN: brand-ending]**

If this lesson helped you, give it a like, subscribe to AI Learning Stack, and ask your questions in the comments. I'll see you in lesson 35.

---
