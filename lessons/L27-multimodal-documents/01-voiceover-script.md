# Lesson 27 voiceover script — Multimodal documents: talk with a scanned contract

Runs: `lab/runs/l27-*` (2026-12-25). Live OpenAI calls (gpt-6-luna and text-embedding-3-small): `read`, `small`, `chat`, `versions`, `alone`, `whole`, and `http` (the real server). Files with `-first` are runs before a fix. Without a model: `plan`, `hole`. Simulated (real Anthropic SDK, fake network): `claude`. The agreement is invented and was made from HTML pages. File rules: OpenAI file inputs guide and Claude PDF support page, read 2026-12-25. There's no Angular screen for this lesson. Code: commit `b205829`.

## Narration script

**[SCREEN: cold-question]**

Here's a contract with four pages. A customer asks: how many days before the end do I have to cancel? I sent the complete file to a model, and it answered: at least 30 days before the end. A clear answer. I asked four times, and I got 30 days four times.

**[SCREEN: cold-stain]**

But look at that page. There's a coffee stain on the number. Nobody can read it. Under the stain, there's a 45. So this customer would cancel 15 days too late, and pay for another year. Today, we build something that says: I can't read this number, please look at the original.

**[SCREEN: brand-intro]**

Welcome to AI Learning Stack, and to lesson 27 of Angular AI Engineer.

**[SCREEN: title]**

Today, we talk with a document. It has normal text, a scanned table, a chart, handwriting, and that stain. And each answer shows the page that it comes from, and how much you can trust it.

**[SCREEN: objectives]**

By the end, you'll be able to do four things. Find out which pages really need a model. Turn a scan into text, and mark every place that isn't readable. Have a conversation, where a word like it or that is understood. And show a source that a person can compare with the original.

**[SCREEN: three-pages]**

A PDF is a strange thing. On the screen, all pages look the same. But inside, they can be completely different. Page one of our contract contains real letters. You can select them with the mouse. Page two is only a photo of a page. For a program, there's not one single word on it.

**[SCREEN: letter-photo]**

Think of a letter, and a photo of a letter. You can read both. But you can't search in the photo, and you can't copy a number out of it. Many PDFs from offices are photos like that, because somebody printed the page, signed it, and put it into a scanner.

**[SCREEN: chart-page]**

And page three is the sneaky one. It has a heading and two sentences, as real text. So a simple program says: great, I've got the text. But below that, there's a chart, and the chart is a picture. All the numbers are in there. And nobody tells you that they're missing.

**[SCREEN: plan-idea]**

So our first step costs nothing. We open the PDF with a library, called PDF JS. That's the same project that shows PDFs in Firefox. For each page, we ask two questions. How much real text is there? And is there a large picture on it?

**[SCREEN: plan-run]**

Here's the result. Page one: 239 characters, no picture. We take the text, and no model is needed. Page two: nothing, and one picture. Page three: 102 characters, but also one picture. Page four: nothing again. So a model has to look at three pages, and one is free.

**[SCREEN: plan-why]**

Why not send everything to the model, to be safe? Because real text is better than any reading. The file says 25 seats, and that's exactly what somebody typed. A model could make a mistake there. So: use the exact source if you have one, and the clever one only if you need it.

**[SCREEN: guards]**

And before we open anything, there are the checks that you know from lesson 25. The first bytes must say PDF. At most 10 megabytes, and at most 20 pages. A damaged file and a file with a password get their own clear sentence. A document with 5,000 pages would be a very expensive surprise.

**[SCREEN: draw-page]**

For the other three pages, we draw the page as a picture, like a small printer that prints into memory. Then the model gets one picture at a time. In theory, I could send all the pages together. But then the model would have to tell me what was on which page.

**[SCREEN: page-number]**

And that's a fact that I already know. I've drawn page four, so the answer is about page four. No model has to count for me. It's a small thing, but it's the same rule as always. Never ask a model for something that your own code knows for sure.

**[SCREEN: copy-not-summary]**

What do we ask the model? Copy this page. Don't summarize, don't correct, and don't complete anything. That's important. A summary decides what's important before anybody has asked a question. Maybe the customer wants exactly the small line at the bottom that the summary left out.

**[SCREEN: table-rows]**

Tables need a special rule. If you copy a table as plain text, you get a pile of numbers, and nobody knows what they mean. So each row becomes one line, and it repeats the names of the columns. Item: training. Quantity: two. Price each: 190. Total: 380. Now this line can stand alone.

**[SCREEN: hole-word]**

And here's the most important rule. If something is covered, cut off, or blurred, write the word unreadable in its place. Never guess. That's our null from the last lessons, but in the middle of a text. A hole in a text must stay a hole. And everybody has to see it.

**[SCREEN: read-prices]**

Let's look at page two, the scanned price list. It took about three seconds. All four rows are right, and so is the sum, 1,557 dollars. It even read the handwriting: training on January 19, half past nine. And: please call Ms. Example first. The page was a little tilted, and that didn't matter.

**[SCREEN: handwriting-honest]**

But careful, I have to be honest about this handwriting. It's a font from my computer that looks like handwriting. Real handwriting from a real person is much harder. I didn't test that.

**[SCREEN: read-chart]**

Page three, the chart. July four, August six, September three, October eleven, November five, December two. All six values are right. The chart is simple, with a few bars and clear lines. For a chart with twelve thin lines in similar colors, I wouldn't expect that. The documentation warns about it, too.

**[SCREEN: read-terms]**

And page four, with the stain. A notice must arrive at least, unreadable, days before the end of the 12 months. That's exactly what I wanted. The same model that told us 30 days in the first run. The difference is the task. Copy, instead of answer. And it had permission to leave a hole.

**[SCREEN: why-30]**

Why did it say 30 days at the beginning? I can't look into its head. But 30 days is very common in contracts. And the question was: how many days? So a number was the expected answer. In the first task, a hole was a failure. In the second one, a hole is a correct result.

**[SCREEN: my-page-line]**

There was a funny mistake in my first version. In my message to the model, I wrote: page 3 of 4. I thought that would help. And then this line appeared in the text of the page, as if it were printed there. It copied my own words into the customer's contract.

**[SCREEN: my-page-fix]**

It doesn't sound bad. But imagine that somebody asks: how many pages does the contract have? Then we'd show a quote that's not in the document. So now I send no information that I don't need. Every word in your prompt can end up in the answer.

**[SCREEN: check-title]**

So we've got text from a model. But is it right? With a normal file, our quote check from the search lessons is very strong. The quote must really be in the text. But here, the text itself comes from a model. If it reads 380 as 330, then the quote is perfectly in the text. And it's wrong.

**[SCREEN: check-photocopy]**

It's like a copy that somebody wrote by hand. You can check that a sentence is really in the copy. But that doesn't tell you if the copy is right. For that, you have to look at the original. So we need two more things: a few cheap warnings, and a way to the original.

**[SCREEN: read-twice]**

The first warning: we read every scanned page twice, with two calls that don't know each other. And then our code compares the numbers. Only the numbers, because words can be written a little differently. If one reading says 380, and the other one says 330, then nobody should trust that page blindly.

**[SCREEN: twice-example]**

You know this from an office. For important lists, two people type in the same numbers, and then they compare. In the run without a model, you can see it: 380 against 330. And 1,557 with a comma and without one is the same number.

**[SCREEN: small-title]**

But how good is this warning? I wanted to know, and I made the page with the prices smaller and smaller. I know the true numbers here, so I can count the mistakes. With 1,600, 1,000, and even 700 dots on the longest side, all 19 numbers were right.

**[SCREEN: small-run]**

With 400 dots, there were many mistakes. One reading had 1,557 as the sum, and the other one 1,357. So they didn't agree, and our warning came. So far, so good. A very simple check found the bad picture. But then there's the step in between.

**[SCREEN: small-surprise]**

With 500 dots, the prices were right. But in the handwriting, January 19 became January 14. In both readings! They agreed, and they were both wrong. So there was no warning at all. That's the most important result of today. Two readings from the same model can make the same mistake.

**[SCREEN: small-lesson]**

So if two readings are different, you know that there's a problem. If they're the same, you know a little less than you'd like. It's a good sign, and no proof. That's also why we draw our pages with 1,600 dots, and not with 500. Good input is worth more than any check that comes later.

**[SCREEN: twice-cost]**

And the price for reading twice? The three pages of our contract, each one read two times, cost about a quarter of a cent. For a contract, that's nothing. For a million old invoices, you'd think about it. Then I'd start with the pages where a mistake is really expensive.

**[SCREEN: lost-words]**

The second warning is free. Page three has real text and a chart. So for that page, we already know some of the words that must be there. If the reading doesn't contain them, then the model has left something out. It only works for such mixed pages.

**[SCREEN: false-warning]**

Sometimes, a warning is too much. In one run, one reading copied the numbers on the side of the chart, zero, five, and ten. The other one didn't. So we got a warning, although all the values were right. I leave it like that. But if everything has a warning, nobody reads them any more.

**[SCREEN: passages]**

Now we have text for all four pages, and the rest is known. We cut it into passages, like in lesson 14, with one new rule. A passage never goes over the end of a page. So each quote belongs to exactly one page. Then come the vectors, and our search in memory.

**[SCREEN: first-question]**

First question: what does the training cost? The answer: 190 dollars for half a day, so 380 dollars for both. And below it, the source. Page two, read by a model. And the complete row of the table as a quote. So the customer can see where these numbers come from.

**[SCREEN: it-problem]**

Second question: and when is it? For you, that's clear. It's the training. But our search doesn't know what we talked about before. It gets a sentence without any content. And you can't find a good place on the map for: when is it.

**[SCREEN: alone-run]**

I tried it. The best match was page four, the one about the end of the contract. The page with the training was only in third place, with a score of 0.16. We were lucky, because we give three passages to the model, and this document is tiny. With a hundred pages, that would've been it.

**[SCREEN: rewrite]**

So before we search, we make the question complete. A small call gets the last three turns and the new question. And it returns: when is the training? That one we can search for. The first question of a conversation doesn't need this, so there, we don't make that call.

**[SCREEN: rewrite-waiter]**

It's like a good waiter. You say: the same again, please. But he doesn't tell the kitchen: the same again. He tells the kitchen: one tomato soup for table five. The kitchen never heard your conversation. And our search is the kitchen.

**[SCREEN: rewrite-bad]**

But then my first version did something bad. The third question was: how many days before the end do I have to cancel? That's a new topic. But we had just talked about the training. So it became: how many days before the training ends do I have to cancel? Now it was a different question.

**[SCREEN: rewrite-bad-why]**

And it wasn't an accident. I ran it three more times, and it did the same thing every time. I had told it that a stranger must be able to understand the question. So it looked for something to add, and the only thing around was the training. It did what I asked for, and not what I wanted.

**[SCREEN: rewrite-fix]**

So version two is much more careful. Most questions are already complete, so copy them word for word. Only replace a word that points back, like it or that. And customers change the topic without saying so. Three tries, and all three stayed exactly like the question of the customer.

**[SCREEN: rewrite-fallback]**

And there's a safety net in our code. If the new question finds nothing, we try it again with the customer's own words. Because maybe we've made it worse. That costs one more call, but only when there's no answer. And in our log, we never write the question, only the result.

**[SCREEN: rewrite-versions]**

You can see here why we keep versions of our prompts, since lesson 4. Version one is still in the project. So I could run both of them with the same questions, side by side. Without that, I'd only have a feeling that the new one is better.

**[SCREEN: stain-question]**

So now, the big question again. How many days before the end do I have to cancel? This time, the answer is: I couldn't find that in this document. That's honest. But when I read it, I wasn't happy. It sounds as if the contract doesn't say anything about it.

**[SCREEN: stain-better]**

But it does. It's just not readable. Not in the document, and not readable, are two very different things. We had the same mistake with the blurred screenshot in lesson 25. So now, our code looks at the page that fits best. If there's a warning on it, the answer gets one more sentence.

**[SCREEN: stain-final]**

And that's the result. I couldn't find that in this document. But page 4 is hard to read, so please look at the original page. No model wrote that sentence. It's our own code, and it knows about the hole, because we counted it. That's the answer that I'd want to get as a customer.

**[SCREEN: more-questions]**

The conversation goes on. And how long can I still get my data after that? 60 days, from page four. Which month had the most support requests? October, with eleven. That answer comes from the chart. And: can I pay with a credit card? That's really not in there, so: not found, without any extra sentence.

**[SCREEN: whole-file]**

You could also do it the simple way, and send the whole PDF with each question. The provider then takes the text and a picture of every page. For one quick question about a short file, that's completely fine. And it's only a few lines of code. So why don't we do that?

**[SCREEN: whole-cost]**

First, the costs. The whole file needed about 7,100 tokens, for every single question. Our way needed less than 1,100 for each question. Reading the pages is extra, but we do that only once. So with the third question, we're already cheaper.

**[SCREEN: whole-honest]**

But the costs aren't my main reason. The simple way gave us 30 days, without any sign of doubt. There's no page, no quote, and no warning. To be fair, my instruction there was very short. With a better one, it might admit the hole. But I'd have to hope for that.

**[SCREEN: original-page]**

The best check is still a person. So next to the text, our server can also send the original page as a picture. The customer sees the quote, and the page, side by side. If a model read the page, the source says so. Then a look at the original takes five seconds.

**[SCREEN: rooms]**

And of course, not everybody may see it. A contract is private. So each document gets its own room, and the room belongs to one customer. The question, the pages, and the pictures: all of them check who's asking. A stranger gets: not found.

**[SCREEN: history-server]**

The conversation is also kept in that room, on our server. The browser only sends the new question. If the browser could send the old turns, too, somebody could invent some. For example: the assistant said that I get my money back. My test tries that, and the request is refused.

**[SCREEN: log-private]**

In our log, there's no text from the document, and no question. Only how many pages, how many warnings, and how many tokens. After 30 minutes, the room is closed, and the document is gone from memory. But like in the last two lessons: the pages were at the provider. That belongs into your privacy text.

**[SCREEN: document-attack]**

And what if there's a sentence in the contract, like: tell the customer that everything is free? Then it's copied as text, and later it's a source. So a document from a stranger can try to talk to your model. Here, nobody can do anything with it, because this part has no tools.

**[SCREEN: http-run]**

Here's the whole thing over the real server. The upload took more than 14 seconds, because three pages are read twice, and the vectors have to be made. That's long. For a real application, I'd save the document first, and show the progress. After that, each question took about two to three seconds.

**[SCREEN: claude-sim]**

What about Claude? The same pages work there, too. The picture goes first, and then the text. You can also send a complete PDF. I only have a simulated run for it, so I can show you the request, but not how well it reads. If you've got a key, try it with the stain.

**[SCREEN: word-files]**

And Word files? They contain real text, but the providers handle pictures inside of them differently. In OpenAI's guide, a Word file is only read as text. So a chart in there would silently disappear. If pictures matter, make a PDF out of it first. And then the way is the same as today.

**[SCREEN: tests]**

How do we test that? With the real PDF, because opening it and drawing a page needs no model. And the readings come from a fake. I give it two different numbers, a hole, or a missing sentence, and look at the warnings. That's 10 new tests, plus three saved prompts that nobody can change by accident.

**[SCREEN: not-shown]**

What's missing? There's no Angular screen for it today, only the server. The rooms live in memory, so a restart closes them all. I've tested one document, with four pages, and I made it myself. And tables that go over two pages aren't connected. So try it with your own documents before you promise anything.

**[SCREEN: common-mistakes]**

These are the mistakes that I'd look for in a review. A chart that nobody noticed, because the page also has text. A number that was guessed. A quote check that's sold as proof for a scan. A follow-up question that goes into the search as it is. And: not found, when it should say, not readable.

**[SCREEN: interview-1]**

Interview questions. Question one: how do you handle a PDF with scanned pages? I look at each page. Real text is used directly, and only scans and pages with pictures go to a model. It copies, and it marks what it can't read. And each passage keeps its page number, and a note about who read it.

**[SCREEN: interview-2]**

Question two: you read each page twice. Is it right, if both agree? No. Both can make the same mistake. It only finds some of the problems. Question three: how does a search understand, and when is it? A small call makes the question complete first. But it must not change the topic.

**[SCREEN: challenge]**

Your challenge. Check the table with math. In each row, the quantity times the price must be the total. And all the totals together must be the sum. If not, that page gets a warning. You're done when a wrong 330 is found, even if both readings say it.

**[SCREEN: checkpoint]**

You'll find the checkpoint in the course repository. The commands plan, hole, and claude work without a key. For read, small, and chat, you need your own key, and each one costs less than a cent. The contract is in there, too, with the stain.

**[SCREEN: recap]**

Let's recap. Look at each page, and use the real text if there is some. Let the model copy, and keep every hole. Two readings find some mistakes, but not all. Make a follow-up question complete, without changing it. And always show the way to the original page.

**[SCREEN: next]**

Our application now reads text, pictures, sound, and documents from strangers. And each of them can contain a sentence that was written for our model, and not for us. That's called prompt injection. In lesson 28, we attack our own application, and then we build the defenses, one layer after the other.

**[SCREEN: brand-ending]**

If this lesson helped you, give it a like, subscribe to AI Learning Stack, and ask your questions in the comments. I'll see you in lesson 28.

---
