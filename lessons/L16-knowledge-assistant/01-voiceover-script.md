# Lesson 16 voiceover script — A knowledge assistant: upload, ask, and open every source

Runs: `lab/runs/l16-*` (2026-12-25), on one laptop that was also busy with other work. Live OpenAI calls (text-embedding-3-small, gpt-6-luna): `load`, `table`, `ask`, and the browser run. Without a model: `naive`, `parse`, `bad` and the tests. The documents are invented demo content; the PDF was printed by a browser, the Word file was made by a small program. Sources, read 2026-12-25: mammoth README (no sanitizing), PDF.js package page (Node versions), OWASP File Upload Cheat Sheet, angular.dev (`isActive`).

## Narration script

**[SCREEN: cold-wrong-answer]**

I uploaded a contract, and I asked a question about it. How much time do we have if you change the contract? The answer came fast. It had a source, and the quote was real. And it was completely wrong for my question. It told me when a bigger plan starts.

**[SCREEN: cold-why]**

Why? I was too fast. The server was still reading my contract. So the search took the best page that it had, and that was a page about plans. A moment later, the same question got the right answer, from page three of the contract. Today, we build that assistant, and we look at everything that can go wrong.

**[SCREEN: brand-intro]**

Welcome to AI Learning Stack, and to lesson 16 of Angular AI Engineer.

**[SCREEN: title]**

Today, all the parts of the last module get a real screen. You upload a document, you ask a question, and you click on a source to see where the answer comes from.

**[SCREEN: objectives]**

By the end, you'll be able to do four things. Accept a file from a stranger without trusting it. Get clean text out of a PDF and a Word file. Build the page for it in Angular. And show a source in a way that a person can really check.

**[SCREEN: where-we-are]**

Let's look at what we have. In lesson 13, we built the path from a question to an answer with a proof. In lesson 14, we cut documents into passages. In lesson 15, we saved them in PostgreSQL. But all of that ran in a command window, and only with files that I wrote myself.

**[SCREEN: whole-path]**

So this is the new path. The browser sends a file. The server checks it, reads the text, and cuts it into passages. Then the passages get their numbers, and go into the database. That's the same code as before, from that point on. The new part is everything in front of it.

**[SCREEN: upload-title]**

Let's start with the upload. An upload is a special moment. Until now, people could only send us a sentence. Now they send us a complete file, and we open it on our server. That's like a package from somebody that you don't know.

**[SCREEN: body]**

How does the file travel? Many examples use a form with several parts, and then you need one more library to take it apart. We only send one file. So the file itself is the body of the request, and nothing else. That's one line in Express, and it has a limit for the size.

**[SCREEN: file-name]**

But where does the name of the file go? Not into the address. Addresses end up in logs, in the browser history, and in many tools in between. And a file name can say a lot. Think of a file with the name: dismissal, Mr. Smith. So the name travels in a header.

**[SCREEN: own-log]**

And here I have to be honest. I had that rule in my head, and then I looked into my own log. There was the name of the file. Not from the upload, but from the click on a source, because the ID of a passage starts with the file name. Now the log only has the pattern of the address, and not the value.

**[SCREEN: checks]**

Now the server has a file. Before we open it, we ask a few cheap questions. Is it bigger than 5 megabytes? Then we stop right there. Is it empty? And do we know this kind of file? We accept Markdown, PDF, and Word. Everything else is refused.

**[SCREEN: allow-list]**

Notice the direction. We don't have a list of bad files. We have a list of good ones. A list of bad files is never complete, because tomorrow somebody finds a new one.

**[SCREEN: first-bytes]**

But the ending of a name is only a claim. Everybody can rename a program and call it a PDF. So we also look at the first letters inside of the file. A PDF starts with the letters PDF. A Word file is really a ZIP archive, and starts with the letters P K. Both have to fit together.

**[SCREEN: first-bytes-limit]**

Is that enough? No. The security guide from OWASP says it clearly: this check is easy to trick, so never use it alone. For us, it's only the first filter. It gives an honest person a clear message, and it saves us some work. The real protection comes in the next step.

**[SCREEN: browser-check]**

And what about the browser? Angular checks the size, too, before it sends anything. That's friendly, because nobody waits for nothing. But it's not a protection. Everybody can call our server without our page. So the rule is the same as always: the browser helps, and the server decides.

**[SCREEN: parse-title]**

Now we have to open the file. For the PDF, I use PDF.js, that's the reader from Mozilla. For Word, I use a library called mammoth. I also looked at a smaller one for PDFs. But its newest version needs Node 24, and this course runs on 22. So check that before you install something.

**[SCREEN: thread]**

And here's the real protection. We don't open the file in our server. We open it in a separate thread, with a limit for the memory and a limit for the time. Think of a small room with a strong door. If something explodes in there, you lose the room, and not the house.

**[SCREEN: thread-why]**

Why is that so important in Node? Because Node does one thing at a time. If a strange file keeps our code busy for one minute, every other customer waits for one minute. They only wanted to read a page, and nothing happens. With a separate thread, they don't notice anything.

**[SCREEN: thread-test]**

There's a test for it. One thread runs a loop that never ends. After the time limit, we close it from outside, and the person gets a normal message: reading this file takes too long. A second thread kills itself in the middle. That's also only a message, and the server is still there.

**[SCREEN: zip-bomb]**

Word files have one more trap. It's called a ZIP bomb. A file with a few kilobytes can become many gigabytes when you unpack it. So we look at the list of contents first. It says how big everything will be. If that's more than 50 megabytes, we never start to unpack.

**[SCREEN: zip-honest]**

Of course, that list can lie, too. Then we still have the time limit, but the memory limit of a thread doesn't count every kind of memory. So for a public service, I'd put the reader into its own small container, with a hard limit. We don't do that today, and you should know it.

**[SCREEN: bad-run]**

I tried it with seven bad files. A scan, a program with the name of a PDF, a photo, half a PDF, a bomb, an empty file, and a text with an old encoding. All seven were refused, and each one got its own sentence. No crash, and nothing in the database.

**[SCREEN: messages]**

Look at these sentences for a moment. The content of this file doesn't fit its name. This PDF needs a password. We found no text in this file, is it a scan? A person knows what to do now. Upload failed would be true for all of them, and it would help nobody.

**[SCREEN: pdf-title]**

Now to the interesting part, the PDF. Most people think that a PDF is a text file with a nice design. It isn't. A PDF is a drawing. It says: put this letter here, and that letter there. It doesn't know what a heading is, or where a paragraph ends.

**[SCREEN: naive-run]**

So I took all letters out of my contract, one page after the other, and looked at the end of page two. There's the heading for section eight. And directly behind it, without any space, comes the name of the company, from the top of page three. Then the footer. And only then the text of section eight.

**[SCREEN: naive-problem]**

For a person, that's a small mess. For our search, it's worse. Every page brings the same header and the same footer, so every passage talks about the company and says: confidential. And section eight has lost its text, because the text is on the next page.

**[SCREEN: header-footer]**

So we rebuild the page. First, headers and footers. We look at the top and the bottom of every page. If the same line is there on more than one page, at the same height, it goes away. But the footer says page 1, and then page 2. So before we compare, we replace each number with a placeholder.

**[SCREEN: headings]**

Next, the headings. The PDF doesn't tell us what a heading is. But it tells us how big each letter is. The size that most letters have must be the normal text. If a line is clearly bigger, we call it a heading. It's a guess. For my contract, it was right every time.

**[SCREEN: hyphens]**

Then there are the small things. A word at the end of a line can be cut in two parts, with a hyphen. We put it back together. And some PDFs use one single character for the letters f and i. It looks perfect, but if you search for the word file, you'll never find it. We repair that, too. It isn't perfect. With PDFs, you choose the mistakes that hurt less.

**[SCREEN: parse-run]**

Here's the result. Ten passages from three pages. Each one has its section, and its page. No header, no footer. And look at section eight. The heading was on page two, the text is on page three, and now they're together again. The rest is the same cut as in lesson 14.

**[SCREEN: pdf-limits]**

But please don't believe that every PDF works like that. I tested one contract with one column. I didn't test two columns, or tables in a PDF, or a brochure with text in the pictures. For those, look at the passages first. Always read ten of them yourself, before you let customers ask.

**[SCREEN: scan]**

And then there are scans. A scan is a photo of a page. There's no letter in it, only colors. So we find no text, and we say so. That's very important. If we saved an empty document, the person would think that everything's fine. In lesson 27, we come back to that.

**[SCREEN: word-title]**

Word files are nicer. If the author used the heading styles, Word really knows what a heading is. The library gives us simple HTML, with headings and paragraphs, and we turn that into the same form as all the others. After that, nobody asks any more if it was a PDF or a Word file.

**[SCREEN: word-html]**

One warning about that HTML. The page of the library says very clearly that it doesn't clean anything. A document from a stranger can contain dangerous links. So we never send this HTML to a browser. We take the text out of it, and throw the rest away.

**[SCREEN: tables]**

And now tables. In lesson 14, I said that they're a problem, and that we'd have to do something about them. My guide has a table with the columns of an import file. One row says: due, date in the form year, month, day. Without the first line of the table, that means nothing.

**[SCREEN: table-rows]**

So we take the names of the columns into every row. Now it says: column, due. What it means, date in the form year, month, day. Example, and then the example. It isn't beautiful, but it's complete. Everybody can understand this row, also when it stands alone.

**[SCREEN: table-fail]**

I was quite happy with that, and I asked: how do I have to write the date in my import file? And the answer was: I couldn't find that. The information was there, clean and complete. But the search had brought three other passages. The table wasn't one of them.

**[SCREEN: table-why]**

Why? Look at the scores. The passage with the table got only 0.39, and three others were clearly closer. It talks about titles, dates, people, and states, all at once. So on our map of meaning, it stands somewhere in the middle, and it's not really close to anything.

**[SCREEN: table-fix]**

So I gave each row its own small passage. The complete table is still there, for questions about all of it. The row about the date alone got 0.50, and that was the first place. And now the assistant says: write the date as year, month, day.

**[SCREEN: table-lesson]**

What do I like about this story? No test was red. The parser worked, the database worked, the model was honest. Only a real question showed the hole. So when you add a new kind of document, don't stop at: it was uploaded. Ask three questions that you know the answer to.

**[SCREEN: name-title]**

Next, a small mistake with big consequences. In our database, the name of the file is the key. If you upload the same file again, the new version replaces the old one. That's what we want. But what happens if somebody uploads a file with the name of our own refund page?

**[SCREEN: name-fix]**

Then it replaces our refund page. And the assistant tells every customer that they have ten years for a refund, with a perfect source. So uploads get their own folder in front of the name. They can only replace other uploads. There's a test for it, and it really tries ten years.

**[SCREEN: name-open]**

But look closer. Two people can still replace each other's files, if the names are the same. And everybody can see every document. We don't know who's asking yet. That comes in lesson 18. Until then, this page is only for your own computer, so please don't put it on the internet.

**[SCREEN: limits]**

There are more limits, and they're about money. A PDF can have up to 200 pages, and a document up to 500 passages. And the server reads only two files at the same time. Without these limits, one person with one big file can spend your budget, or keep your server busy all day.

**[SCREEN: angular-title]**

Now the screen. We add the Angular router, because we have a second page now. The page is loaded when somebody opens it, so the start of the application stays small. On the left, you see the documents. On the right, you ask. And below the answer, there are the sources.

**[SCREEN: api-service]**

There's one small service for the four calls to our server. And it has one job that's easy to forget. Every problem becomes a sentence for people. If the server has a message, we show it. If the server isn't there at all, we say that it can't be reached. I saw that one in my own test, because I was faster than my server.

**[SCREEN: resource]**

For the list of documents, I use a resource from Angular. You give it a function, and it knows the state: loading, there, or failed. After an upload, one call loads the list again. I like that, because I don't write three signals by hand for each thing that I load.

**[SCREEN: resource-race]**

It also solves a problem that you know from lesson 8. Click on the first source, and quickly on the second one. What if the first answer comes later? Then you see the wrong source. The resource knows which request is the newest one, and it forgets the others.

**[SCREEN: same-file]**

And a small trap with the file button. You choose a file, and it fails. You repair it, and choose the same file again. And nothing happens. Why? For the browser, nothing has changed. So after each upload, we empty the button.

**[SCREEN: sources]**

Now my favorite part, the sources. Below the answer, you see each quote and the title of its document. And the title is a real button. In many products, a source is only a small number that nobody can click. That's decoration. A source is only useful if you can open it.

**[SCREEN: open-source]**

When you click on it, the server sends the passage, with the one before and the one after it. Why the neighbors? Because a sentence can mean something else when you see what stands around it. And the quote is marked. You don't have to search. You see it in one second.

**[SCREEN: exact-quote]**

But the quote comes from the model, and we compare it in a relaxed way. A different line break is okay. So the quote may not be exactly the same as the text, and then we can't mark it. The solution: after the check, the server takes the words out of the document, and sends those. You see the document, and not a copy from the model.

**[SCREEN: no-html]**

How do we mark it? The simple way would be to build a piece of HTML, with the quote inside. Please don't. This text comes from a file that a stranger uploaded. We cut the text into three parts: before, quote, and after. Angular shows all of them as text. If somebody hides a script in a document, you can read it, but it doesn't run.

**[SCREEN: keyboard]**

And think of people who use the keyboard. When a source opens, the focus goes to its title. When you close it, the focus goes back to the button that you came from. Without that, a screen reader stands on a button that isn't there any more. I tested the focus, but not with a real screen reader.

**[SCREEN: ask-run]**

Let's ask the contract something harder. The application was down for half a day last month. Do we get money back? The word credit isn't in my question. The assistant found it: 10 or 25 percent, it depends on the whole month, and you never get it in cash. With four quotes, and I could check every one.

**[SCREEN: back-to-wrong]**

Now back to the beginning. The answer that was wrong for my question. All our checks said yes. The quote was real, and it was in the source. The model even said that it had found the answer. But my contract wasn't there yet, so it took something that sounded similar.

**[SCREEN: what-it-means]**

So please remember this. Our check proves that the quote is real. It doesn't prove that it answers your question. That's why the click is so important. I opened the source, I saw the word plan, and I knew at once: that's not my contract. The person is part of the system.

**[SCREEN: better-ui]**

Can the page help with that? Yes. While a file is being read, the page says so. I could also block the question until the upload is ready. I decided against it, because the other documents still work. But in your product, that may be the better choice.

**[SCREEN: db-down]**

And what if the database restarts? By default, a lost connection in the pool is an error that nobody catches. Then the complete server stops, with the chat, and everything else. One line catches it. Now only the knowledge page says: not available, please try again.

**[SCREEN: time]**

A word about time. In my browser run, the upload took 24 seconds for three pages. That's a lot. My laptop was very busy, and each upload starts a new thread first. So don't take this number. But expect that big files take a while, and then you want a queue, and a page that shows the progress. We don't have that yet.

**[SCREEN: tests]**

This lesson adds 25 tests. 15 for the server, without a key. Four with a real database, and six for the Angular page. The bad files are in there, the endless loop, and the script in a document. If you add a new kind of file, start with the broken version of it.

**[SCREEN: common-mistakes]**

These are the mistakes I'd look for in a review. Trusting the ending of a file name. Reading files from strangers in the main thread. Saving a scan as an empty document. Names of files in the log. HTML from a document on your page. And sources that nobody can open.

**[SCREEN: interview-1]**

Interview questions. Question one: how do you accept documents from users? With a short list of kinds, a limit for the size, and a check of the content. Then you read the file in a separate thread or container, with limits for time and memory. And you save it under a name that you control.

**[SCREEN: interview-2]**

Question two: why is a PDF so difficult? It's a drawing, not a text. You have to find headings and headers yourself. Question three: what does a checked quote prove? That the words are really in the document. It doesn't prove that they answer the question. So make every source easy to open.

**[SCREEN: challenge]**

Your challenge. Add a button that deletes an uploaded document. The passages have to go, too, and our own help pages must be protected. Think about what happens if somebody has a source open at that moment. You're done when the assistant can't quote the deleted file any more.

**[SCREEN: checkpoint]**

You'll find the checkpoint in the course repository. The commands parse and bad work without a key, and without a database. So start there, and put in a PDF of your own. Then look at the passages.

**[SCREEN: recap]**

Let's recap. Check a file before you open it, and open it in a separate room. Turn every format into the same clean text. Give every row of a table its own place. Say clearly why something didn't work. And make every source one click away, because people are the last check.

**[SCREEN: next]**

Next, lesson 17. Our search is good with meaning, but what about an error code? We'll put the old word search next to it, combine both, and sort the results again. And we measure every step, to see which one is really worth it.

**[SCREEN: brand-ending]**

If this lesson helped you, give it a like, subscribe to AI Learning Stack, and ask your questions in the comments. I'll see you in lesson 17.

---
