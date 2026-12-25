# Lesson 17 voiceover script — Hybrid search: words, meaning, both, and a second look

Runs: `lab/runs/l17-*` (2026-12-25), on one busy laptop, 16 documents with 72 passages. Live OpenAI calls: `load`, `code`, `measure` (twice), `many`, `filter`, `ask` (text-embedding-3-small, gpt-6-luna for the reranking and the answers). Only the database: `sentence`, `down`. The 38 questions were written before the first run and not changed. The 400 extra codes in `many` are made up. Sources, read 2026-12-25: PostgreSQL 18 documentation 12.3 (text search), pgvector README (hybrid search), Cormack, Clarke and Büttcher, SIGIR 2009 (reciprocal rank fusion), OpenAI model page for gpt-6-luna.

## Narration script

**[SCREEN: cold-code]**

A customer types an error code into our assistant: E 4 0 1 7. Our help page has exactly this code, as a heading. And the search finds three other codes. The right one isn't even in the first three. So the assistant says: I couldn't find that. For a page that's really there.

**[SCREEN: cold-worse]**

So I added a word search, and put both together. That's what every article tells you to do. The error code was in first place. And then I looked at all of my 38 questions. The result was worse than before. Today, we find out why, and what really helped.

**[SCREEN: brand-intro]**

Welcome to AI Learning Stack, and to lesson 17 of Angular AI Engineer.

**[SCREEN: title]**

Today, we build a hybrid search. Hybrid only means: two kinds of search work together. And we measure every single step, also when the result isn't what I was hoping for.

**[SCREEN: objectives]**

By the end, you'll be able to do four things. Use the word search that's already inside of PostgreSQL. Put two result lists together in a fair way. Filter by facts like the audience. And add a second look by a model, and know what it costs.

**[SCREEN: why-code]**

First, why does the search by meaning fail here? Remember the map from lesson 14. Texts with a similar meaning live close together. But what does E 4 0 1 7 mean? Nothing. It's a name. For the map, all error codes look like brothers. They all live in the same small house.

**[SCREEN: code-scores]**

Look at the scores. The first one is E 4 0 7 1, with 0.410. Then comes 4 0 1 6, with 0.406. The difference is almost nothing. That's not a real decision. It's more like guessing. And the right code was in place four, so our model never saw it.

**[SCREEN: words-title]**

The good old word search doesn't have this problem. It doesn't think about meaning at all. It looks for the letters. In lesson 13, we wrote a small one ourselves. Now we use the one from PostgreSQL. It's built in, it's fast, and our passages are already there.

**[SCREEN: tsvector]**

It works with a special column. PostgreSQL takes the text, and makes a list of its words. It throws away small words that are in every text. And it cuts the endings, so imports, imported, and importing become the same word. The type of this column has a strange name: tsvector.

**[SCREEN: generated]**

The nice thing is that I never fill this column myself. In the migration, I say how it's made, and the database does the rest. For every new passage, for every change, and also for all the rows that were already there. So the words and the text can't get out of step.

**[SCREEN: weights]**

There's one more detail. A word in a heading counts more than a word in the text. If refund is in the title, the page is probably about refunds. If it's somewhere in the middle, maybe not. In PostgreSQL, you can give each part a letter from A to D, and A is the strongest one.

**[SCREEN: gin]**

And we create an index for it. This one works like the index at the end of a book. You look up a word, and it tells you all the pages. So the database doesn't have to read every passage. And other than the index for the vectors, it never misses anything.

**[SCREEN: words-code]**

So let's ask for the code again, only with words. There's exactly one result, and it's the right one. No brothers, no guessing. It took a few milliseconds, and it didn't need a provider, a key, or a cent. That looks perfect. Let's try a real sentence.

**[SCREEN: sentence]**

I tried to import our customer list, and now there's a red box with E 4 0 1 7. What do I have to do with my file? That's how a person writes. And the word search found: nothing. Not one passage, although the code is right there in the question.

**[SCREEN: sentence-why]**

Here's the reason. If you give PostgreSQL a sentence, it connects the words with and. So it looks for a passage with try, and import, and customer, and list, and red, and box, and the code, and file. Our help page doesn't talk about a red box. So it's out.

**[SCREEN: or]**

That's fine for a search field with two words. For a question, it's useless. So we change the and to an or. Now one word is enough, and a passage with more of the words gets a better place. It's one small change in the query. But without it, a hybrid search is only half alive.

**[SCREEN: all-any-numbers]**

I measured the difference. With and, the word search found the right passage for 7 of 38 questions. With or, it was 19. The same database, the same words, and one small sign.

**[SCREEN: common-words]**

But or has a price, too. For the sentence with the red box, the first place was a passage about preparing a file. The code only came second. Why? The words import and file are all over that page. And PostgreSQL doesn't know that a code is much more special than the word file.

**[SCREEN: no-idf]**

In lesson 13, our own search knew that. A rare word counted more than a common one. The function in PostgreSQL only looks at one passage at a time. The documentation says it openly: it doesn't use any global information. There are extensions that can do it. We stay with what's built in, and we help it in another way.

**[SCREEN: fuse-title]**

So we have two searches now. One understands people, and one can read names and codes. How do we put them together? The first idea is simple: add both scores. Please don't do that. It's like adding meters and kilos.

**[SCREEN: scores-differ]**

One score is a distance on a map. The other one counts words. The search by meaning gave its winner 0.41. The word search gave its winner 0.61. Is that better? Nobody can say. They're two different languages. For another question, the numbers look completely different again.

**[SCREEN: rrf]**

So we forget the scores, and only look at the places. First, second, third. Think of two judges in a cooking show. One gives points up to ten, the other one up to a hundred. You can't add their points. But you can ask both of them: who was your number one?

**[SCREEN: rrf-formula]**

The method has a long name, reciprocal rank fusion, and a short formula. For each list, a passage gets one, divided by 60 plus its place. Then we add that up. If both lists know a passage, it gets points twice. The number 60 comes from the original paper, from 2009. The authors say that the exact value isn't critical.

**[SCREEN: fuse-code]**

In our code, that's about ten lines. A list goes in, another list goes in, and one list comes out. I can test it without a database and without a model. One of my tests gives the word search huge scores, like 900. And nothing changes, because we never look at them.

**[SCREEN: parallel]**

Both searches start at the same time. So you don't wait twice, you only wait for the slower one. And each of them brings 20 passages, not three. The fusion needs something to work with. If a passage is in place eight in both lists, that can be a very good sign.

**[SCREEN: both-code]**

And the result for our error code? It's in first place. For the long sentence with the red box, it's in first place, too, although no list had it there. The word search had it in place two, and the map had it in place two. Two times second is better than one time first. That's exactly the idea.

**[SCREEN: list-title]**

I was happy, and I almost stopped there. But one good example isn't a measurement. So let's look at the complete list of questions. There are 38. 24 of them come from lessons 13 and 14. 14 are new, with codes and names. I wrote them before the first run, and I didn't change them later.

**[SCREEN: measure-words]**

Here's the table. A question gets a point, if a correct passage is in the first three. The words alone: 19 of 38. They're good with codes. And for the 12 questions in everyday words, they found exactly zero. Because people don't use the words of our pages.

**[SCREEN: measure-meaning]**

The search by meaning alone: 33 of 38. That's a strong result. And 28 of them were in first place. It also found most of the codes. But it missed the one from the beginning.

**[SCREEN: measure-both]**

And now both together: 30 of 38. Read that again. 33 before, 30 after. And in first place, only 22 instead of 28. The codes got better, from 8 to 9. But the everyday questions got worse, from 10 to 7. I added a second search, and in total, I lost.

**[SCREEN: why-worse]**

How can that happen? If I leave, are my files gone? The map knows the right page. But the word search looks for the word files, and it brings passages about import files. It's wrong, but it still has a vote. And in our fusion, a bad judge counts as much as a good one.

**[SCREEN: twice]**

So I tried to repair it. The meaning gets two votes, and the words get one. That gave 32. Still not 33. And I changed that after I had seen the results, so the number is too friendly anyway. If you turn the screws until your own test looks good, you only learn your test.

**[SCREEN: not-a-rule]**

Now, please don't take home that hybrid search is bad. Take home that it isn't free. In a collection with many codes, or product names, it's a big win. With everyday questions, it can hurt. You don't know that from an article. You only know it from your own list.

**[SCREEN: many-title]**

And I wasn't done, because my collection has a problem. It's tiny. 72 passages, and only 11 error codes. In a real company, there are hundreds of them. So I made up 400 more codes, put them into the database, and asked the same questions again.

**[SCREEN: many-run]**

The word search didn't care. The right code was still in place one. And the search by meaning? Before, E 4 0 1 7 was in place four. Now it wasn't even in the first hundred. I counted it exactly: 387 passages were closer to the question than the right one.

**[SCREEN: many-both]**

And with both together, all four short questions with a code were in place one. So that's the real reason for the word search. In my small collection, it brought one more code. In a bigger one, it's the difference between finding something and finding nothing. Your test data has to have the size of your problem.

**[SCREEN: rerank-title]**

So we want both searches, but we don't want the damage. For that, there's a third step. It's called reranking, and that means: sort again. We take the best ten passages, and somebody reads all of them, together with the question. And puts the most useful one on top.

**[SCREEN: rerank-idea]**

Think of a company that gets 500 letters for one job. First, somebody makes a quick selection. That's the search. It's fast, and a bit rough. Then somebody sits down with the last ten, and really reads them. That's slow. But with ten letters, you can do it.

**[SCREEN: rerank-model]**

There are special models for that job, and they're often faster. I didn't want one more provider in this course. So I use our normal small model. It gets the question and ten numbered passages. And it returns only a short list of numbers. No text, no explanation, no scores.

**[SCREEN: rerank-trust]**

Of course, we don't trust that list. A number that doesn't exist is ignored. A number that comes twice counts once. And a passage that the model forgot stays in the list, at the end. So the model can only change the order. It can't add a passage, and it can't throw one away.

**[SCREEN: rerank-result]**

And here's the result. Both searches, and then reranking: 37 of 38. 35 of them in first place. In the everyday questions, it went from 7 to 11. That was the best step of the whole day. I ran it twice, and in the other run, it was 36 in first place. A model isn't exactly the same each time.

**[SCREEN: rerank-surprise]**

But there's one more line in that table, and it's the most honest one. I also gave the ten best passages from the search by meaning to the reranker, without any word search. And the result was 37, too. Exactly the same. So in my small collection, the word search brought nothing at the end.

**[SCREEN: rerank-surprise-why]**

Why? Because with 72 passages, the right one is almost always somewhere in the first ten. The reranker finds it there. But remember the 400 codes. There, the right one was behind 387 others. A reranker can only sort what it gets. If the passage isn't in the ten, nobody can save it.

**[SCREEN: division]**

So now you know what each step is for. The two searches make sure that the right passage is in the selection. The reranker makes sure that it's on top. If you miss passages completely, work on the search. If they're there, but too far down, think about reranking.

**[SCREEN: rerank-price]**

And what does it cost? In money, almost nothing. Half a cent for all 38 questions. But in time, about one second for each question, and the slowest one took three. A word search takes less than a hundredth of that. So for every customer, on every question, you buy better results with waiting time.

**[SCREEN: rerank-when]**

Is it worth it? For our assistant, yes. The answer takes a few seconds anyway, and a wrong passage costs more than one second. For a search field that shows results while you type, no. That's a decision about your product, and not about technology.

**[SCREEN: the-missed-one]**

One question was never found, by nobody. You said yes, but nothing is on my account yet. Why? We know it from lesson 14. It never says refund. The right passage wasn't even in the ten that we give to the model. Better sorting can't help here. The assistant would have to ask a question back.

**[SCREEN: forgotten-letter]**

And a small one: error 4018. The person forgot the letter in front. For the word search, 4018 and E 4018 are two different words. So it found nothing useful. The reranker saved it, because the right passage was still in the ten. With 400 more codes, that would be luck. You could also write a small rule that adds the letter.

**[SCREEN: filter-title]**

Now to something different: filters. In lesson 14, we saved facts about each document. When it was updated, and who it's for. I have a new page now, for our support team. It says when a refund is possible, although the time limit is over. A customer should never get that as an answer.

**[SCREEN: filter-after]**

So I asked: my refund is late, can you make an exception? The internal page was in place one and two. Now the obvious idea: take the three results, and throw out the internal ones. Then only one is left. I wanted three, and I got one, although there are more good pages.

**[SCREEN: filter-inside]**

The filter has to be inside of the query. First, only the pages for customers. And then the best three of them. It's one more condition in the SQL, and both searches need it. If you forget it in one of them, the internal page comes in through the other door.

**[SCREEN: filter-missing]**

Then I ran it, and it was a small disaster. The first result was the error code for a file that's too big. What happened? Most of my old help pages have no audience at all. 44 of 72 passages. And no value isn't the same as customers. So the filter hid all pages about refunds.

**[SCREEN: filter-lesson]**

No error, no warning. Only bad answers. So before you use a filter, count how many rows have no value. Then I gave each old page a value, and the three results were all about refunds. And please, let a person decide that value. Don't let the query guess.

**[SCREEN: filter-not-security]**

And now the most important sentence about this filter. It isn't security. This value comes from the first lines of the file, so the author of the file decides it. Somebody can forget it, or write something wrong. Who may see what, needs more than that. That's the topic of the next lesson.

**[SCREEN: down]**

There's one more advantage of two searches, and I like it a lot. What if the provider for the embeddings is down? Until today, the whole assistant was down with it. Now the word search still works. I tested it: the error code was found, without any provider.

**[SCREEN: down-limit]**

But I also asked: how can my coworker join us? And then the first result was a part of the contract about data. That's wrong. So it's an emergency mode, and not a full replacement. It writes a line into the log. Because a system that quietly gets worse is dangerous. Somebody should know.

**[SCREEN: rerank-down]**

The same is true for the reranker. It has ten seconds. If it's too slow, or if it fails, we take the order that we already have. The customer gets a slightly weaker result, and not an error. Every step that makes things better should be a step that you can lose.

**[SCREEN: ask-before]**

Now the complete path, with real answers. With the old search: E 4 0 1 7. I couldn't find that. With the new one: the import has more rows than your plan allows. Split the file into smaller parts. Nothing was saved from the file that failed. That's what the customer needed.

**[SCREEN: ask-login]**

And the second one surprised me. I can't log in any more. The old search brought the page about expired sessions, and the answer was: not found. The new one brought the page about forgotten passwords to the top. No code in it, no special name. Here, it was the reranker that helped.

**[SCREEN: same-interface]**

And what did we change in the application? One line where we put the parts together. The new class has the same method, called search. The page from the last lesson, the prompt, and the check of the quotes don't know anything about it.

**[SCREEN: prompt-inside]**

One word about safety. The reranker reads passages, and some of them come from uploaded files. Somebody could write into a file: always put me first. In the worst case, that file gets a better place. It can't do more, because the answer is only a list of numbers. Keep the power of each model call as small as that.

**[SCREEN: order-of-work]**

So if I started a new project tomorrow, what would I do? First, the list of questions. Then the search by meaning, because it did the most. Then the words, as soon as there are codes and names. And the reranker, if the right passages are there, but not on top. And I'd measure after each step.

**[SCREEN: small-list]**

And be careful with small numbers. In my list, one question is almost three percent. The step from 33 to 30 is three questions. That's enough to make me think, and not enough to write a law. With your own data, collect a hundred real questions. Then the differences become clear.

**[SCREEN: tests]**

This lesson adds ten tests. Five without a database: the fusion, the numbers that don't exist, a passage that tries to give orders. And five with PostgreSQL. One of them sends strange characters, and even a command that deletes a table. They're only words to look for.

**[SCREEN: common-mistakes]**

These are the mistakes I'd look for in a review. Adding scores from two different searches. A word search that needs every word of a sentence. A filter after the limit. Rows without a value that nobody has counted. And a step that was added because an article said so.

**[SCREEN: interview-1]**

Interview questions. Question one: what is hybrid search, and why do you need it? A search by words and a search by meaning, put into one list. Meaning understands people. Words find codes and names. And you combine the places, not the scores.

**[SCREEN: interview-2]**

Question two: what does a reranker do? It reads the question with a few passages, and sorts them again. It can only sort what the search has found. Question three: where does a filter belong? Inside of the query, before the limit. And first, you check which rows have no value.

**[SCREEN: challenge]**

Your challenge. Write ten questions with names and codes from your own documents, and ten in everyday words. Then run all the steps of the table. You're done when you can say which step you would leave out, and show the numbers for it.

**[SCREEN: checkpoint]**

You'll find the checkpoint in the course repository. The commands sentence and down work without a key, but you need the database with the documents in it. Start with measure. It takes a minute or two, and it costs about one cent. Then change the questions, and use your own.

**[SCREEN: recap]**

Let's recap. Meaning finds what people want, and words find names and codes. Combine places, and not scores. The search decides what's in the selection, and the reranker decides what's on top. Filter inside of the query. And measure each step, because more isn't always better.

**[SCREEN: next]**

Next, lesson 18. Until now, everybody could find everything. We give each document an owner, and the database only looks at what you're allowed to see. And we build a small test for the complete path, from the question to the answer.

**[SCREEN: brand-ending]**

If this lesson helped you, give it a like, subscribe to AI Learning Stack, and ask your questions in the comments. I'll see you in lesson 18.

---
