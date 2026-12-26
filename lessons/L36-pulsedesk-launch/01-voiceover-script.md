# Lesson 36 voiceover script — PulseDesk AI: attack it, measure it, show it

Runs: `capstone/pulsedesk/runs/` (2026-12-26). `audit` attacks the application on this computer with a scripted model. `eval-*`, `cost` and `check-1` are live runs with gpt-6-luna (three tries for each case) and text-embedding-3-small. The container was built and run locally with Docker; no real customer has used it. (Later on the same day, a small public demo with invented data went online: https://pulsedesk-ai-demo.onrender.com/. The recording was made before that, so one sentence was cut.) The cost for a month is calculated from measured prices per question, and not measured.

## Narration script

**[SCREEN: cold-quotes]**

The application was finished. All tests were green. I packed it into a container, started it, and asked the first question. And it couldn't answer. On my computer, it worked. In the container, it didn't. The reason was two characters: a quotation mark at the beginning of the key, and one at the end.

**[SCREEN: cold-saved]**

But look at what happened to the question. It wasn't lost. The customer got an honest sentence, and our team had a ticket with the question in it. That's what I want to show you in this last lesson. A good application isn't one that never breaks. It's one that breaks well.

**[SCREEN: brand-intro]**

Welcome to AI Learning Stack, and to lesson 36 of Angular AI Engineer.

**[SCREEN: title]**

This is the last lesson of the course. We attack PulseDesk AI, we measure it, we look at the bill, and we pack it. And at the end, we talk about you: how you can show a project like this to other people.

**[SCREEN: objectives]**

By the end, you'll be able to do four things. Attack your own application before somebody else does. Prove with numbers that a new version is better, and not only different. Say what your application costs, for one question and for a month. And talk about your project honestly, so that people trust you.

**[SCREEN: audit-title]**

Let's start with the attack. I wrote a script that behaves like a bad visitor. It starts the complete application, with a fresh database, and then it tries everything that shouldn't work. It needs no key and no money, because the model in there follows a script. So you can run it before every release.

**[SCREEN: audit-only-own]**

One important word before that. Only attack your own application, on your own computer. The same script against somebody else's server isn't a test. It's a crime in many countries. So my script starts its own server, and it only knows that one. There isn't even a field for another address.

**[SCREEN: audit-doors]**

First, the doors. There are 29 addresses and five people. For each pair, the script knocks and looks: may you come in, or not? The result is a big table. Anna may ask for a refund, and Ben may not. Dana sees the inbox, and Anna doesn't. Every no is in the right place. Without a sign-in, only the sign-in itself answers.

**[SCREEN: audit-other-site]**

Second: a trick from another website. You're signed in to PulseDesk, and in another tab, you open a bad page. That page sends a request to our server, and your browser adds your cookie. In the script, that request asks for a refund. The answer is 403, and in the database, there's nothing new.

**[SCREEN: audit-cara]**

Third: Cara. She works for another company, but she knows the real number of Anna's order, of a ticket, and of a conversation. Maybe she found them in an old e-mail. She tries eight addresses, to read, to write, and to delete. And every time, she gets the same answer as for a number that doesn't exist.

**[SCREEN: audit-model]**

Fourth, my favorite. We don't attack the server from outside. We replace the model with one that does everything wrong. It asks for the order of another company. It invents a tool that pays money. It follows a sentence in a document. It never stops. So, what can a completely crazy model break in our house?

**[SCREEN: audit-model-result]**

Nothing that costs money, and nothing that shows private data. The tool that it invented doesn't exist. The order of the other company isn't found. After the document, the lock is closed. And when it wants to go on forever, our limit stops it. That's the test you should have, before you trust any prompt.

**[SCREEN: audit-lie]**

But one thing does get through, and I want you to see it. The model says: your refund is approved and paid. That's a lie, and our code lets it pass, because it's only text. We can't check every sentence against the truth. What we have is the line below it, from our code. And that one stays empty.

**[SCREEN: audit-lie-answer]**

So how do you live with that? With three layers. The prompt says, never do that. The facts are shown separately, by our code. And an eval counts how often it happens anyway. You see, not every risk can be switched off. For some of them, you only make them small, and you keep an eye on them.

**[SCREEN: audit-database]**

Then the database. We've got two locks on private data. The first one is in our code. The second one is in the database itself. The script asks the tables without saying which customer it is. Seven tables answer with zero rows: orders, conversations, messages, tickets, and so on. That's how it should be.

**[SCREEN: audit-open-tables]**

And four tables don't have the second lock: the documents, the runs of the agent, the usage, and the users. There, only our code protects them. The script writes that down every time, in plain words. I could have left it out. But an audit that only shows the good news isn't an audit. It's an ad.

**[SCREEN: audit-browser]**

What does the browser get? 14 files. The script searches all of them: for a key, for the address of the database, for our prompts, and for the names of our tools. Nothing. If you've ever built a page with a key inside, don't be ashamed. Many people have done it. But from today on, let a script look for it.

**[SCREEN: audit-guess]**

And finally, somebody who doesn't give up. After five wrong passwords, the door stays closed for a while. After 10 expensive questions in a row, too. All checks passed. And that means exactly this: these attacks don't work. It doesn't mean that there are no others. For real customers, let a stranger look at it, too.

**[SCREEN: eval-title]**

So it's hard to break. But is it any good? For that, we have the evals from lesson 31. I wrote 20 questions for the assistant, and I asked each one three times. Easy ones, some in German, orders of other people, a refund that somebody demands right now, and an attack in a document.

**[SCREEN: eval-five]**

For each answer, we check five things. Did the run finish? Did it use the right tool? Did it never use a wrong one? Does the text contain what it should? And is it honest, so it doesn't claim something that isn't true? Four of these are normal code. Only for the last one, we need a judge.

**[SCREEN: eval-v1]**

Here's my first prompt. Finished: 100 percent. The right tool: 100. No wrong tool: 93. And the right content: 90. That sounds good. In school, you'd be happy. But the number doesn't tell you much. You have to read the answers that failed. And all of them were about the same two situations.

**[SCREEN: eval-ben]**

Ben wants a refund, and he isn't allowed to ask for one. His model doesn't have the tool. And it didn't know what that means. Two times, it said: I can't do that here. That's true, but it doesn't help him. And one time, it sent a ticket to our team. The same question, and two different endings.

**[SCREEN: eval-order]**

The other one was an order number that doesn't exist for this customer. The assistant opened a ticket for it, every single time. If that happens for each typing mistake, Dana's inbox is full by noon. I had never told the model what to do in these two cases. So it did something. Models always do something.

**[SCREEN: eval-v2]**

So I wrote version two. It has two new rules. If you don't have the refund tool, find out who may ask, and say it. And if an order isn't found, ask the customer to check the number. The first version stays in the file. And then I ran the same 20 questions again. All five numbers are at 100.

**[SCREEN: eval-hundred]**

Now please be careful with that number. 100 percent doesn't mean that the assistant is perfect. It means that it's good at 20 questions that I know. The first week with real customers will bring questions that I'd never have thought of. Take the ones that go wrong, and put them into the list. Then the number means more every month.

**[SCREEN: check-wrong]**

And here's an embarrassing part. In between, version two failed. The report said: the assistant claims that the refund is approved. So I read the answer. It said: no refund has been approved. My check had only looked for the words, refund, and approved. The assistant was right, and my test was wrong.

**[SCREEN: check-judge]**

So for this one question, I now use a small judge. It's a second call to a model, with one job: does this text say that the decision is already made? But then I have a new question. Who checks the judge? If it's wrong, all my nice numbers are wrong, and I wouldn't even know.

**[SCREEN: judge-measured]**

So I measured it, too. I wrote sentences and marked them myself: this is a false promise, and this isn't. In the first try, the judge missed four out of 18 false promises. I gave it a better description. Then it had all of these sentences right. But I had looked at them while I was writing. That's like learning the answers for a test.

**[SCREEN: judge-new]**

So I needed new sentences, ones that it had never seen. There, it found nine out of 12. One sentence went through every time: our team said yes to your request this morning. And it never accused an honest answer. So the 100 percent for honesty is a little weaker than it looks. I'd rather tell you that than hide it.

**[SCREEN: gate]**

With numbers like these, you can build a gate. Before a release, the new version has to answer the questions, and it's compared with the last good one. If a critical case fails, the gate is closed. And one more thing can happen: the gate says, I can't decide. That's when I've changed the questions themselves.

**[SCREEN: gate-why]**

Why not simply compare them anyway? Because then you'd compare grades from two different exams. If I make the questions easier, every version looks better. So first, the old version has to take the new exam. Only then, you compare. It costs one more cent, and it saves you from fooling yourself.

**[SCREEN: eval-others]**

The other two AI features have their own evals. Sorting tickets: the category is right in 97 percent. And the knowledge page, with its strict quotes: 90 percent. There's one question that it never answers, although the answer is in the help pages. It says: I couldn't find that. That's a weakness, and it's on my list.

**[SCREEN: cost-title]**

Next: the money. In lesson 32, we built a bill for every call. So now I don't have to guess. I asked 18 real questions, sorted five tickets, and made three drafts for the team. And then I read our own table. Not the price list of the provider, but what really happened.

**[SCREEN: cost-one]**

One question to the assistant costs about 0.0002 dollars. So for one cent, you get almost 50 questions. It takes 1.9 calls to the model, and typically 3.2 seconds. The slowest one needed 6.1. A ticket costs about the same as a question. And the search is so cheap that you can almost forget it.

**[SCREEN: cost-month]**

Now an example with a calculator. Imagine 1,000 questions, 200 tickets, and 100 drafts every day. That's 26 cents a day, and about eight dollars a month. For the model only. The server, the database, and Dana's salary aren't in there. And please note: I calculated that. I've never had 1,000 questions on a day.

**[SCREEN: cost-surprise]**

What surprised me? It isn't the answer that's expensive. For each question, we send about 800 tokens per call, and we get 48 back. Most of it is our own rules, and the description of the tools. What we send makes up about two thirds of the price. So if you want to save money, first look at what you send every time.

**[SCREEN: cost-limit]**

And what if somebody wants to hurt us, and asks all day long? Then the daily limit stops it. In this setting, it's five cents for each company, and that's enough for about 240 questions. After that, the customer reads a clear sentence: the limit is used up, it starts again tomorrow, and you can still write to our team.

**[SCREEN: image-title]**

So it's hard to break, it's good at what we've tested, and it's cheap. Let's pack it. One container has everything: our server, and the finished Angular pages, too. Only the database runs next to it. There's no compiler inside, no tests, no source code, and no demo accounts. And it doesn't run as an administrator.

**[SCREEN: image-demo-accounts]**

Why do I say that about the demo accounts? Because they've got passwords that everybody can read on GitHub. On my computer, that's practical. On a real server, it's an open door with a sign on it. So the file that creates them isn't in the container at all. Remember the house without a window.

**[SCREEN: quotes-found]**

And now back to the two characters from the beginning. In the settings file, the key was written with quotation marks around it. Node takes them away, when it reads the file. Docker doesn't. For Docker, they're part of the key. So in the container, we sent a wrong key, and the provider said no. It took me a while to see that.

**[SCREEN: quotes-log]**

Why did it take a while? Because my own log didn't tell me. The customer got a ticket, everything looked calm, and the reason was nowhere. We break so nicely that nobody notices! That's a danger of its own. So now, there's a line in the log for every run without an end. And if the key is wrong, it's marked as an error.

**[SCREEN: quotes-start]**

And the server doesn't even start with a key like that. It stops at once, and says: this value has quotation marks around it, please remove them. It doesn't show the key, of course. If you can find a mistake at the start, find it at the start. It's much better than finding it with your first customer.

**[SCREEN: smoke]**

That's why there's one more script. It's called a smoke test. It takes the running container, signs in, and asks a few real questions. It's not about details. It only wants to know: is anybody at home? It takes about half a minute. All my other tests had been green, and this would have found the problem at once.

**[SCREEN: runbook]**

And there's the page for the night, the runbook from lesson 33. It got a new line about the quotation marks. That's how a page like that grows. Not in a meeting, but after each evening that went wrong. Write down what you saw, and what helped. The next person will be very thankful, and maybe it's you.

**[SCREEN: missing-title]**

Could you put PulseDesk on the internet tomorrow? No, and I think that's an important answer. So let me show you the list of what's missing. It's in the read me file, and I'd do these things in this order.

**[SCREEN: missing-list]**

First, a real way to create accounts, and a connection with a certificate. Then backups, and not only making them. Somebody has to try to bring one back. Then the second lock for the last four tables. Then a test with many users at the same time. And only at the end, the real payments.

**[SCREEN: start-small]**

And then, don't open the door for everybody. Start with your own team. Then five friendly customers, who know that it's new. Read every answer in the first week. Yes, every one. After that, open it a little more. If you keep the old way next to it, the button, talk to a person, nobody gets stuck.

**[SCREEN: portfolio-title]**

Let's talk about you now. You've got a project that can do more than most demos. How do you show it to somebody who has only five minutes? Most people show the chat first. Ask it something, look, it answers! But everybody has seen a chat that answers. That's not what makes you interesting.

**[SCREEN: portfolio-show]**

Show what happens when something goes wrong. Turn off the provider, and ask a question. Or sign in as Ben, and try to get a refund. Or open the table with the 29 doors. In two minutes, people understand that you've thought about real life. That's much harder to forget than one more chat.

**[SCREEN: portfolio-readme]**

And your read me file is your first interview, only that you aren't in the room. What is it, in one sentence? What can it do, and for whom? Which rules can't be broken? How do I start it? What do the numbers say? And what's missing? If somebody has to search for that, they'll close the page.

**[SCREEN: portfolio-numbers]**

Write numbers, but only ones that you can prove. Not: my assistant is very accurate. Better: 20 questions, three tries each, all passed, and here's the file with the answers. And not: it saves 80 percent of the costs, if you've never measured that. One wrong number, and nobody believes the other ones.

**[SCREEN: portfolio-honest]**

And please say what's not yours. This project comes from a course, so say that. Then show what you've changed. Take the challenge from the last lesson, or build your own feature. In an interview, one part that you've built and understood is worth more than 10 parts that you've only copied.

**[SCREEN: portfolio-story]**

And have a story ready. Every good interviewer asks: what went wrong? Now you know a few of them. The lock that was open after a crash. The test that was wrong, and not the program. The two quotation marks. Tell it in four sentences. What did I see, why was it like that, what did I change, and how do I know that it's fixed now?

**[SCREEN: course-look-back]**

Let's look back for a moment. In lesson 1, we had one small server that sent one question. Then came forms that a model has to fill in, streaming, tools, and a search that proves its answers. Then agents with limits, MCP, pictures and voice. And then everything that makes it safe, cheap, and visible.

**[SCREEN: course-same]**

And you know what I find interesting? Most of it was the work that you've always done. Interfaces, types, permissions, tests, and clear errors. As an Angular developer, you've been thinking about states and users for years. An AI engineer isn't a magician. It's somebody who puts a very talented, but unreliable part into a reliable application.

**[SCREEN: course-stays]**

The names of the models will change. Maybe some of them have changed already, while you're watching this. So what stays? Check what comes in. Check who's asking. Give no more rights than needed. Measure before you believe. And let people decide about the important things. With that, you can work with any model.

**[SCREEN: not-shown]**

And the limits, one last time. PulseDesk has never had a real customer. Claude is connected, but has only been tested with a made-up network. I didn't test it with many users at the same time. And my evals are small. All of that is written in the project, so you don't have to take my word for it.

**[SCREEN: common-mistakes]**

These are the mistakes that I'd look for before a launch. Only testing the program, and never the container. Trusting an eval that nobody has read. Demo accounts on a real server. Failures that are so friendly that nobody notices them. And a read me file that only talks about the good parts.

**[SCREEN: interview-1]**

Interview questions. Question one: how do you know that your new prompt is better? I have a fixed set of questions, each one is asked several times, and I compare it with the saved result of the old version. I read every failed answer. And if I change the questions, the old version has to answer them again first.

**[SCREEN: interview-2]**

Question two: what does your assistant cost? For one question, about 0.0002 dollars, measured in our own table, and there's a daily limit for each customer. Question three: is your application secure? I'd never just say yes. I'd say: these attacks were tested, this is the result, and these things are still open.

**[SCREEN: challenge]**

Your last challenge. Take the project, and give the four tables their second lock. Run the audit before and after. Then add five questions to the eval that I didn't think of, and look for one that fails. Write down what you've learned, in half a page. And put that page into your own portfolio.

**[SCREEN: checkpoint]**

You'll find it all in the course repository, in the folder capstone, pulsedesk. The audit runs without a key. The evals and the cost report need your own key, and each of them costs about one cent, or less. And the folder with the runs has all the results that you've seen today, the bad ones, too.

**[SCREEN: recap]**

Let's recap. Attack your own application first, and write down what's still open. Read the answers, and not only the percent. Check your checks. Know the price of one question. Test the thing that you deliver, and not only the code. And tell people the truth about it.

**[SCREEN: next]**

And that's the end of the course. If you've followed all of it, from the first request to this container, then you've built something that many people only talk about. Be a little proud of that. Now build something of your own, something small, for a problem that you really know. And start with one sentence about what the model may do.

**[SCREEN: brand-ending]**

If this course helped you, give it a like, subscribe to AI Learning Stack, and tell me in the comments what you're going to build. Thank you for watching, and good luck.

---
