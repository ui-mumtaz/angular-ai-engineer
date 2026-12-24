# Lesson 14 voiceover script — Chunks, metadata and embeddings: search by meaning

Runs: `lab/runs/l14-*` (2026-12-24). Embeddings are live OpenAI calls (text-embedding-3-small); `ask` also uses gpt-6-luna. `chunks` needs no key. Price 0.02 USD per 1M tokens: OpenAI model page, checked 2026-12-24. The documents are invented demo content. Code: commit `a6194be`.

## Narration script

**[SCREEN: cold-coworker]**

How can my coworker join us? Our help page has the perfect answer. But it says: invite a colleague. So in the last lesson, our search found nothing. Not one single result. For the customer, it looked as if we had forgotten to write that page.

**[SCREEN: cold-score]**

I asked 12 questions like that, in the words of real people. The word search found 3 of them. Today, we change one class, and we ask the same 12 questions again. This time, it's 11. And we'll also look at the one that's still missing.

**[SCREEN: brand-intro]**

Welcome to AI Learning Stack, and to lesson 14 of Angular AI Engineer.

**[SCREEN: title]**

Today, we do two things. We teach our search to compare the meaning, and not the letters. And we learn how to cut long documents, so there's something good to find.

**[SCREEN: objectives]**

By the end, you'll be able to do four things. Explain what an embedding is, without any math. Build a search with it. Cut a long document without breaking it. And measure both, so you know if it really got better.

**[SCREEN: map-idea]**

Let's start with embeddings. Imagine a very big map. Every sentence gets a place on it. Sentences that mean something similar are close together. Invite a colleague, and add a coworker, live in the same street. Download a receipt lives in another city.

**[SCREEN: numbers]**

A place on a normal map has two numbers. For meaning, two aren't enough. The model that we use gives us 1,536 numbers for each text. You can't read them, and no single number means something that you can name. Only the distance between two texts is interesting.

**[SCREEN: numbers-run]**

Here's our question. Eight tokens go in, and a long list of numbers comes out. That's all. This model doesn't write an answer. It doesn't talk at all. It only says where this text lives on the map.

**[SCREEN: similarity]**

And how do we compare two places? With a small function that returns one number. One means: the same direction. Zero means: nothing in common. It's called cosine similarity, and in our code, it's one small loop. You don't have to love the math to use it.

**[SCREEN: pairs-good]**

Let's test it with our question. How can my coworker join us? Compared with: how can my colleague join us, it's 0.88. That's very close. With: invite a colleague, it's 0.59, and there's no important word in common. With: download a receipt, it's only 0.12.

**[SCREEN: pairs-german]**

And here's something nice. I wrote a similar question in German, and it got 0.59 as well. The map doesn't care so much about the language. So a customer can ask in one language, and find a page in another one. But please test that with your own languages, before you promise it.

**[SCREEN: pairs-trap]**

But look at this one. How can my coworker leave us? That's the opposite. And it got 0.68. That's more than the correct answer! For the map, both sentences are about a coworker, and about coming or going. So similar doesn't mean the same. It means: this is about the same thing.

**[SCREEN: trap-lesson]**

That's why the search never has the last word. It brings three candidates. Then the model reads them, and decides if one of them really answers the question. And then our own check looks at the quote. Each step repairs a weakness of the step before.

**[SCREEN: own-words]**

There's one more limit that you should know. The model has never seen your company. If your team calls the new release Bluebird, the map doesn't know that. For the map, that's an animal. So if you use names like that inside your company, write one normal sentence next to them in your documents: Bluebird is our release in March.

**[SCREEN: embedder-code]**

Now the code. We have a small interface, called embedder. Texts go in, and lists of numbers come out. Behind it, there's one call to OpenAI. We send many texts in one request, because 25 single requests would take much longer.

**[SCREEN: shift]**

There's one check in there that I don't want to skip. We compare the number of texts with the number of answers, and we sort them by their index. If one is missing, we stop. Why so strict? Because if the list moves by one place, every text gets the numbers of its neighbor. Nothing crashes. The search is just wrong, everywhere.

**[SCREEN: vector-index]**

And this is the new search. When we build it, every passage gets its numbers. When a question comes in, the question gets its numbers, too. Then we compare it with every passage, sort the list, and take the best three. That's really the whole idea of a vector search.

**[SCREEN: two-texts]**

One detail in that code. For each passage, there are two texts. One is for the map: the headings, and then the text. The other one is for people: only the text, exactly as it stands in the document. Please keep them apart. If you change the text for the map, the quotes that we show and check must not change with it.

**[SCREEN: same-interface]**

Do you remember the interface from the last lesson? One method, called search. The new class has the same one. So the prompt, the check of the quotes, and all the outcomes stay as they are. We only changed which index goes in.

**[SCREEN: recall-run]**

So, the same test as before. With the words from our pages, both searches find 12 out of 12. But with the words of real people, the word search finds 3, and the new one finds 11. And 8 of them are in first place. Before, it was only 1.

**[SCREEN: recall-examples]**

Some of them really surprised me. My script gets blocked when it's too fast. The answer is on the page about limits, and the word script isn't on it. Is anybody there on Sunday? It found the opening hours, and the page never says Sunday.

**[SCREEN: recall-missed]**

And the one that's missing? You said yes, but nothing is on my account yet. Why? A person understands that this is about a refund. But look at the sentence. It never says refund, and it never says money. Without the rest of the conversation, even I would have to guess.

**[SCREEN: missed-fix]**

So what could we do? We could give the search more context, for example the last question of the chat. Or the assistant could simply ask: do you mean a refund? That's often the best solution. A short question is better than a long wrong answer.

**[SCREEN: collect]**

And there's a habit that I'd like you to start today. Each time a customer asks something, and you find out later that the answer was there, put that question into your list. In their words, with all the mistakes. After a few months, this list is worth more than any test that you could invent.

**[SCREEN: ask-run]**

And here's the complete path, with the real model. How can my coworker join us? The search finds the page about inviting a colleague. And the model explains the steps, with the exact lines as proof. Yesterday, this customer got: I couldn't find that.

**[SCREEN: look-first]**

If an answer is strange, look at the three passages before you do anything else. Print the ID, the score, and the first line. In ten seconds, you can see if the search was wrong, or the model. That's why the command ask prints the passages and their scores first, and the answer after that.

**[SCREEN: no-zero]**

But we also lost something. Do you remember that the word search sometimes found nothing? Then we didn't call the model at all. The new search always finds something. There's always one passage that's the closest one, even if it's far away.

**[SCREEN: weather-run]**

I asked about the weather tomorrow. The first result was the page about quiet hours, with a score of 0.18. So, can we just say: everything below 0.3 is nothing? Look at the question about Sunday. It was correct, and it had only 0.26.

**[SCREEN: weather-trap]**

And it works in the other direction, too. I asked for the refund limit of our competitor. We can't answer that. But the score was 0.44, higher than many correct ones. So one simple limit would throw away good results, and keep bad ones.

**[SCREEN: who-says-no]**

So who says no? In our version, the model does. It read the passages about the weather question, and answered: not found. That costs a few hundred tokens. A very low limit can still make sense, to save money. But never use it as your judge.

**[SCREEN: chunk-title]**

Now to the second part. So far, our documents were short and tidy. Real ones are not. So I wrote a longer one, a security handbook with about 700 words. It has headings, smaller headings below them, and sections of very different sizes.

**[SCREEN: chunk-why]**

How should we cut that? If the pieces are too big, one piece talks about five topics, and its place on the map is somewhere in the middle of all of them. If the pieces are too small, the answer is torn apart. The word for such a piece is chunk, and you'll see it everywhere.

**[SCREEN: scissors]**

Think of a recipe book. If you cut out complete recipes, each piece is useful. If you cut the book into strips that all have the same length, you get the end of a soup and the beginning of a cake. Both pieces are full of text. But nobody can cook with them.

**[SCREEN: naive-cut]**

The simplest way is to cut after a fixed number of characters. You'll find that in many tutorials, because it's one line of code. But a pair of scissors that only counts doesn't read. It cuts through the middle of a sentence, or even through a word.

**[SCREEN: our-cut]**

Our way has two steps. First, we cut at the headings, because the author already told us where a topic ends. And only if a section is still too long, we cut it again. But then only between sentences, and never inside of one.

**[SCREEN: overlap]**

When we have to cut a long section, the next piece starts with the last sentence of the piece before. That's called overlap. Think of a TV series, with a short scene from the last episode at the start. Without it, a sentence that begins with "this" has lost what it's talking about.

**[SCREEN: sentence-end]**

How does our code find the end of a sentence? It looks for a dot, then a space, and then a capital letter. So the dot in TLS 1.3 isn't an end. There's a test for that. But it's a simple rule, and it's not perfect. With an abbreviation like Dr. Miller, it would cut in the wrong place. For our documents, that's good enough.

**[SCREEN: long-sentence]**

And what if one single sentence is longer than our limit? Then it stays whole. The limit is a wish, and not a law. I'd rather have one piece that's a bit too long than two pieces that nobody understands.

**[SCREEN: path]**

And every chunk knows its path. Security handbook, access to your account, passwords. Later, that's the line that the customer sees as the source. And it tells the model something, too. Blocked for 15 minutes means nothing, if you don't know that it's about the sign-in.

**[SCREEN: metadata]**

The document also has a few facts about itself, at the very top. When it was updated, and who it's for. We don't put that into the text. We read it, and save it with every chunk. That's called metadata, which means: information about the information.

**[SCREEN: metadata-why]**

What's it good for? Today, you can show the date below an answer. In lesson 17, we use it to filter, for example only pages for customers. And in lesson 18, it decides who may see what. You can't add that later without reading everything again. So save it from the first day.

**[SCREEN: lists]**

Be careful with lists and tables. A table with prices is useless if the first line is in another chunk, because then nobody knows what the numbers mean. Our handbook has no tables, so our code doesn't handle them yet. If your documents have many, that's the first thing that I would add.

**[SCREEN: chunks-run]**

Here's the result for our handbook. 11 chunks. The longest one has 575 characters, and each one is about exactly one topic. By the way, our limit is 600. So in this document, the headings were enough, and the second step had nothing to do. That's a compliment to the author.

**[SCREEN: cut-test]**

But is that really better? Let's measure it. I wrote 12 questions for this handbook. And for each one, I noted the piece of a sentence that proves the answer. A search only gets the point if that proof is complete, in one of the first three chunks.

**[SCREEN: cut-200]**

First, the cut after every 200 characters. It found 10 of 12. The other two couldn't be found at all, because the scissors went right through the proof. No search in the world can repair that. The answer didn't exist any more, in any piece.

**[SCREEN: cut-1000]**

Then, a cut after every 1,000 characters. That found all 12. And the whole document as one single piece also found all 12, of course. So are bigger pieces simply better? Look at what we send to the model. With pieces of 1,000 characters, it's about 2,800 characters for each question.

**[SCREEN: cut-ours]**

And our cut? It also found 12 out of 12, and 11 of them in first place. But it sends only about 1,060 characters. So it has the same result as the big pieces, with less than half of the text. That's cheaper, and it's easier to read for the model.

**[SCREEN: cut-fair]**

Please be careful with that result. It's one document, and 12 questions. For your documents, 300 characters may be better, or 1,500. What you should take with you isn't the number 600. It's the test. With it, you can try four versions in one minute, and then you know.

**[SCREEN: big-small]**

There's also a trick that uses both sizes. You search with small pieces, because they're exact. But then you give the model the complete section around the piece, because it's easier to understand. We don't need that today, because our sections are short. But remember it for long contracts.

**[SCREEN: surprise]**

And now something that I expected to work, and it didn't. I thought: if we put the headings into the text before we create the numbers, the search gets better. So I tested it with and without. Without the headings, 9 were in first place. With them, only 8.

**[SCREEN: surprise-why]**

So on our small pages, the headings didn't help. The difference is only one question, so I wouldn't say that they hurt, either. I still keep them, because in long documents, a section often doesn't repeat its topic. But you see how easy it is to believe in something, and never check it.

**[SCREEN: cost]**

What does all of that cost? Our 25 passages have 827 tokens in total. This model costs 2 cents for a million tokens. So it's far less than one cent, for everything. The question needs its numbers too, every time, but that's only a few tokens.

**[SCREEN: cost-real]**

The price is almost never the problem here. Time can be. Every question now needs one more request, before the search can start. So keep an eye on how long that takes. And if the service for the embeddings is down, your search is down, too.

**[SCREEN: cache]**

And you should never pay twice for the same text. We take the text and the name of the model, and create a short fingerprint. If we already know that fingerprint, we use the saved numbers. It's like a coat check. You show the ticket, and you get the same coat back.

**[SCREEN: cache-run]**

In the first run, we paid for 827 tokens. In the second run, nothing had changed, so it was zero. Then I changed one sentence about refunds. Only this one passage was new, and it cost 30 tokens. With 25 passages, that's nice to have. With 100,000, you really need it.

**[SCREEN: delete-too]**

And please think about deleting. If somebody removes a page, its passages have to leave the index, too. Otherwise, your assistant quotes a page that doesn't exist any more. In our version, we build the whole index again, so that can't happen. With a database, you have to do it yourself. We'll come back to that.

**[SCREEN: model-change]**

Why is the name of the model part of the fingerprint? Because every model has its own map. Your home is in the same place, but on another map, the numbers are different. You can't mix them. If you change the model, you have to create all numbers again, for every document.

**[SCREEN: bigger-model]**

There's also a larger model for embeddings. Is it better? Maybe, for your documents. But I haven't tested it here, so I can't tell you. What I can tell you is how to find out. Run the same 24 questions with both. If the small one already finds 11 out of 12, there isn't much left to win.

**[SCREEN: length-check]**

So we have a small safety check. If two lists don't have the same length, our function throws an error. That finds the worst mixtures. But two models can also have the same length, and then you only get bad results. So save the name of the model next to the numbers.

**[SCREEN: privacy]**

One word about private data. To create the numbers, the text leaves your server and goes to the provider. For public help pages, that's no problem. For contracts, or for customer data, it's a decision, and not only a detail. And don't think that the numbers are anonymous. Treat them like the text itself.

**[SCREEN: words-still]**

So is the old word search useless now? Not at all. Think of an error code, like E 4 0 1 7, or a product name that nobody else uses. Such a word has no meaning, so it has no good place on the map. But the word search finds it immediately. In lesson 17, we use both together.

**[SCREEN: memory-limit]**

And where do our numbers live? At the moment, in the memory of the server. After a restart, they're gone. And we compare the question with every single passage. For a few thousand, that's fine. For a million, it's not. You already know what's coming: a database.

**[SCREEN: pdf]**

And what about PDFs and Word files? There, you first have to get clean text out of them, and that's often the hardest part. Tables fall apart, and headers repeat on each page. We'll do that in lesson 16, when customers upload their own files. But everything after that step stays the same.

**[SCREEN: whole-path]**

Let's put it all together. A document comes in. We read its metadata, cut it at the headings, and then between sentences. Each chunk gets its path, and its place on the map. Then a question comes in, and gets its own place. We take the three closest chunks, the model answers, and our server checks the proof.

**[SCREEN: tests-run]**

The server now has 139 tests, and 10 of them are new. For the tests, I use a toy that only knows three topics. It says nothing about the real model. But it shows that our cutting, our cache, and our sorting work, without a key and without a cent.

**[SCREEN: common-mistakes]**

These are the mistakes I'd look for in a review. Cutting after a fixed number of characters. Chunks without a path and without a date. Numbers from two different models in one index. One magic limit for the score. And a new chunk size, only because an article said so.

**[SCREEN: interview-1]**

Interview questions. Question one: what is an embedding? A list of numbers for a text. Texts with a similar meaning get similar numbers, so you can search without having the same words. But similar isn't the same: an opposite can be very close.

**[SCREEN: interview-2]**

Question two: how do you cut documents? At the headings first, then between sentences, with a small overlap, and with the path and metadata on every piece. Question three: how do you choose the size? With a list of questions, and the proof for each answer. You measure it, for your own documents.

**[SCREEN: challenge]**

Your challenge. Take a long document of your own, and write five questions with their proofs. Then run the cut test with three different sizes. You're done when you can say which size you'd choose, and show the numbers for it.

**[SCREEN: checkpoint]**

You'll find the checkpoint in the course repository. The command chunks works without a key. For all the others, you need your own key, but they cost far less than a cent. Start with pairs, and try your own sentences. That's the best way to get a feeling for the map.

**[SCREEN: recap]**

Let's recap. An embedding is a place on a map of meaning. Close means: about the same thing. It always finds something, so somebody has to be able to say no. Cut where the author stops, and keep the path. Pay only for what's new. And measure, even when you're sure.

**[SCREEN: next]**

Next, lesson 15. We give our numbers a real home: PostgreSQL, with an extension called pgvector. Then the search survives a restart, it works with many more documents, and everything lives in one database.

**[SCREEN: brand-ending]**

If this lesson helped you, give it a like, subscribe to AI Learning Stack, and ask your questions in the comments. I'll see you in lesson 15.

---
