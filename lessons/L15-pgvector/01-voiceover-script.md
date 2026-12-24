# Lesson 15 voiceover script — PostgreSQL and pgvector: a real home for the search

Runs: `lab/runs/l15-*` (2026-12-24), PostgreSQL 18.7, pgvector 1.0.0, Docker 29.10.2 on one laptop that was also busy with other work. `load`, `recall` and `change` use live OpenAI embeddings. `speed` uses 20,000 made-up vectors with 256 numbers. HNSW facts: pgvector README, read 2026-12-24. Code: commit `3e5ab02`.

## Narration script

**[SCREEN: cold-restart]**

Our search understands meaning now. But it has a problem. Everything lives in the memory of the server. Restart it, and everything is gone. Start a second server, and you have two copies that know nothing about each other. That's fine for a demo. It's not fine for a product.

**[SCREEN: cold-proof]**

So today, I put 11 documents into a real database. Then I threw the complete container away, and started a new one. And I loaded the documents again. The result: 11 documents, zero changed, and zero tokens paid. The database remembered everything.

**[SCREEN: brand-intro]**

Welcome to AI Learning Stack, and to lesson 15 of Angular AI Engineer.

**[SCREEN: title]**

Today, our passages move into PostgreSQL. With an extension called pgvector, this very normal database can also search by meaning.

**[SCREEN: objectives]**

By the end, you'll be able to do four things. Start a database with one command. Design tables for documents, passages, and vectors. Replace a document safely, without a moment where half of it is missing. And decide when you need an index, and when you don't.

**[SCREEN: why-postgres]**

Maybe you've heard of special vector databases. There are many, and some are very good. So why PostgreSQL? Because you probably need a normal database anyway. For users, for orders, for the chat history. If the passages live in the same place, you have one backup, one login, and one language for your questions.

**[SCREEN: why-join]**

And there's a second reason, and it's even more important. Soon, we'll ask: find the best passages, but only the ones that this customer may see. In one database, that's one more line in the same query. With two systems, you have to keep the permissions in both of them, and they must never disagree.

**[SCREEN: docker-idea]**

We start the database with Docker. If you've never used it: think of a lunch box. Everything that the program needs is already inside. You don't install PostgreSQL on your computer, you just open the box. And if you don't need it any more, you close it, and your computer is as clean as before.

**[SCREEN: compose]**

This is the file for it. The image is PostgreSQL 18, and pgvector is already in there. Look at the version. It's a fixed number, and not the word latest. With latest, you and your colleague may get two different databases, and you'll search for that mistake for a long time.

**[SCREEN: port]**

One detail that's often wrong in tutorials is the port. We only open it for our own computer, with this address in front. Without it, other people in the same network may be able to reach your database. And the password here is a simple one, just for this lab. A real one never goes into this file.

**[SCREEN: volume]**

And this line is the reason for our little experiment at the beginning. The data isn't in the container. It's in a volume, next to it. So you can throw the container away, and the data stays. But be careful. There's one command that deletes the volume, too. I wrote it into the file as a warning.

**[SCREEN: start]**

One command starts it, and the option wait is really useful. It doesn't only wait until the container runs. It waits until the database can answer. Otherwise, your first query comes too early, and you get an error that's gone when you try again.

**[SCREEN: not-only-docker]**

And do you need Docker for this lesson? No. Docker is only the easiest way to get exactly the same database as me. If you already have PostgreSQL, or a database in the cloud, that's fine, too. It just needs the extension. So check two things first: is pgvector available there, and in which version?

**[SCREEN: two-tables]**

Now the tables. We need two of them. Documents: one row for each file. And passages: one row for each piece of text that we can find and quote. A document has many passages, and a passage belongs to exactly one document.

**[SCREEN: passages-table]**

Let's look at the passages. There's the ID that we know from the citations. There's the title, the section, and the text. There's the metadata, as JSON. And then there are two new columns: the name of the model, and the embedding.

**[SCREEN: text-and-vector]**

Why do we save the text and the vector in the same row? Because we need both, at the same time. The vector is only for finding. The model needs the text, and the customer sees the text. If they live in two places, one day they won't fit together any more. And then you find the right row, and show the wrong sentence.

**[SCREEN: json-column]**

And why is the metadata JSON, and not one column for each value? Because every document has different facts. One has a date, another one has an author. But there's a rule that I like. As soon as you filter by a value all the time, or your permissions depend on it, it should get its own column. Then the database can check it.

**[SCREEN: vector-type]**

The type of that column is vector, with 1,536 in brackets. That's the length that our model gives us. And the database is strict about it. I tried to save a vector with only three numbers. The answer was: expected 1,536 dimensions, not 3. I like databases that complain. They find mistakes before I do.

**[SCREEN: storage]**

How much space does that need? Each number takes 4 bytes. So one vector is about 6 kilobytes, and that's often more than the text itself. For our 36 passages, you don't notice that. For one million, it's about 6 gigabytes, and the index comes on top. So don't cut your documents into tiny pieces without a reason.

**[SCREEN: model-column]**

And why do we save the name of the model? Because of the maps from the last lesson. Vectors from two models can't be compared, even if they have the same length. So every search asks only for passages of the same model. If you change the model later, the old rows are simply not found, instead of giving you wrong results.

**[SCREEN: migration]**

How do these tables get into the database? Not by hand. We write them into a file with a number, and that's called a migration. When the server starts, it can run every file that's new. Your colleague gets the same tables, and so does the real server.

**[SCREEN: migration-rules]**

There are two rules for it. First: each file runs only once, and the database remembers that. Second: you never change a file that was already used. If you need another column, you write the next file. It's the same idea as our prompts in lesson 4. What's published stays as it is.

**[SCREEN: migration-lock]**

And one small thing for the real world. If two servers start at the same moment, both want to create the tables. So the first one takes a lock, and the second one waits. After that, it looks again, and there's nothing left to do.

**[SCREEN: look-inside]**

And now, please look inside. That's what I like about a normal database. There's no secret. You write a small SQL query, and you see the IDs, the name of the model, and the first words of each passage. If an answer is strange, you can check in ten seconds what's really stored there.

**[SCREEN: save-title]**

Now the most interesting part of this lesson. It isn't the search. It's saving. Because documents change, and a customer can ask a question at exactly that moment.

**[SCREEN: save-problem]**

Think about it. The page about refunds has four passages. Somebody changes it. So we delete the old four, and write four new ones. What happens if the server crashes after the second one? Then half of the page is missing. And the assistant says: I couldn't find that. No error, nothing. Just a hole.

**[SCREEN: transaction]**

The solution is a transaction. Everything between begin and commit happens completely, or not at all. And until the commit, everybody else still sees the old version. So a customer gets the old page, or the new page. Never half of each.

**[SCREEN: transaction-test]**

There's a test for that. I save a document, and the second passage has a mistake in it. The database refuses it. And then I look: the old version is still there, complete, as if nothing had happened. That's a test that you should have for every important change.

**[SCREEN: embed-first]**

Look at the order in our code. First, we get the vectors from the provider. That can take a second, or ten. And only when we have all of them, we begin the transaction. If you do it the other way around, you hold a connection and your locks, while you wait for the internet.

**[SCREEN: provider-down]**

That order has another advantage. What if the provider is down in the middle of the night? Then we never get to the transaction. The old version of the page stays in the database, and customers still get answers. The fingerprint stays the old one, too. So the next run sees that there's still something to do.

**[SCREEN: fingerprint]**

And before all of that, there's a fingerprint. We take the texts, the metadata, and the name of the model, and make one short value from it. If it's the same as last time, we don't do anything. So you can load all your documents every night. If nothing changed, it costs almost nothing.

**[SCREEN: change-run]**

I tested it. Nothing changed: zero tokens. Then I changed one sentence about refunds. One document changed, and we paid for 138 tokens. Why not 30, like in the last lesson? Because we now replace the complete document, with all four passages. It's a bit more money, and a lot less to think about.

**[SCREEN: delete-title]**

Now the thing that many people forget. Pages don't only change. They also disappear. If a page is deleted, its passages have to go. Otherwise, your assistant quotes an old rule, with a source that nobody can open.

**[SCREEN: cascade]**

In the database, that's only a few words: on delete cascade. If a document goes, all its passages go with it. I don't have to remember it, and the next developer doesn't, either. In the test run, there were four passages about refunds. I deleted one row in the other table, and there were zero.

**[SCREEN: remove-others]**

But who tells the database that a file is gone? A file that doesn't exist can't call you. So after loading, we send the complete list of files that we have, and say: delete everything else. Please be careful with an empty list. Then everything else means everything.

**[SCREEN: two-servers]**

And do you remember the second server from the beginning? Now it's easy. Both servers ask the same database. If one of them saves a new page, the other one finds it with the very next question. Nobody has to send a message, and nobody has to restart. That's what we wanted.

**[SCREEN: search-sql]**

And now the search. It's one query, and most of it is normal SQL. Select the passages, where the model is the right one. The new part is the order. This little arrow is the distance between two vectors. So we say: order by the distance to my question, and give me the first three.

**[SCREEN: distance]**

Notice that it's a distance now, and not a similarity. Zero means the same direction, and bigger means further away. So we sort from small to big. For our score, we take one minus the distance. If your results look completely crazy one day, check this first. Maybe you're showing the worst three.

**[SCREEN: parameters]**

The question of the customer never goes into the SQL text. It travels separately, as a parameter. You know this rule from every web application, and it doesn't change with AI. I have a test where the question is a command that deletes a table. It's found as text, and the table is still there.

**[SCREEN: same-interface]**

And the rest of our application? It doesn't notice anything. The new class has the same method, called search. The first version looked for words, the second one used memory, and the third one uses a database. The prompt, the quotes, and the outcomes are still the same code.

**[SCREEN: recall-run]**

So let's run the 24 questions again. With our own words, it's 12 out of 12. With the words of real people, it's 10. Wait. It was 11 in the last lesson. The same model, the same questions. Did the database make it worse?

**[SCREEN: recall-why]**

No, it didn't. I looked at the one that was new on the list. If I leave, are my files gone? In the last lesson, there were 25 passages. Now the security handbook is in there too, and it has a section about deleting data. That one is now in first place. So a new document pushed the old one away.

**[SCREEN: recall-lesson]**

And honestly, that section fits quite well. The question list was too narrow, because it knew only one correct page. So there are two lessons here. More documents make the search harder, not easier. And your list of questions has to grow together with your documents.

**[SCREEN: index-title]**

Now let's talk about speed. To find the best three, the database compares the question with every single passage. With 36 passages, that's nothing. With a million, it's a lot of work. For that, there's an index, and the most popular kind has a strange name: HNSW.

**[SCREEN: index-idea]**

The idea is simple. Imagine that you're looking for a house in a foreign city. You don't look at every house. First, you take the highway to the right area. Then a bigger street. And then you ask the neighbors. The index builds such a network, with a few long roads and many short ones.

**[SCREEN: index-approx]**

But there's a price. You only look at the houses along your way. So it's possible that you miss one. That's called an approximate search. With a normal index, you get the same result, only faster. With this one, you may get a slightly different result. You should know that before you use it.

**[SCREEN: speed-run]**

I measured it, with 20,000 vectors that I made up. Without an index, one search took about 32 milliseconds. With the index, it was about 5. And it found 200 of 200 true neighbors. So in this test, it was more than six times faster, and nothing was missing.

**[SCREEN: ef-search]**

There's a setting for how carefully it looks. The default is 40. When I set it to 10, it was a bit faster, but it found only 180 of 200. When I set it to 200, it found all of them, but it needed 12 milliseconds. So you choose between speed and care, and you can measure both.

**[SCREEN: build-time]**

Building the index took about 8 seconds for these 20,000 vectors. And here's a tip from the documentation. If you have a lot of data at the beginning, load it first, and create the index afterwards. That's faster than updating the network with each new row. After that, it grows with your data on its own.

**[SCREEN: speed-honest]**

Please don't copy these numbers. My laptop was busy, the vectors were shorter than our real ones, and they were made up. What you can copy is the method. First, search without the index. That's the truth. Then search with the index, and count how many of the true results you still find.

**[SCREEN: plan-run]**

And here's my favorite result of today. We have this index in our real table. So I asked PostgreSQL how it runs our query. And it doesn't use the index at all! It reads the complete table, and sorts it. Is something broken?

**[SCREEN: plan-why]**

No. The database is just clever. With 36 rows, reading everything is faster than walking through a network. So it decides that on its own. The lesson is: don't believe that an index is used, only because it exists. Ask the database. The command is called explain.

**[SCREEN: when-index]**

So when do you need one? Not on the first day. Exact search is the default in pgvector, and it never misses anything. Look at your real times. If they're too slow, add the index, and measure again. An index also costs memory, and it makes saving slower. It isn't free.

**[SCREEN: filter-trap]**

One warning for later. Imagine an index that finds 40 good passages, and then you filter for one customer. Maybe only two are left. In the new version of pgvector, the search then continues until it has enough. In older versions, you had to turn that on. So check your version, before you trust an old article.

**[SCREEN: dimension-limit]**

There's also a limit for this index. It works for vectors with up to 2,000 numbers. Ours have 1,536, so we're fine. The larger model has more than that. There are solutions, but it's good to know it before you choose a model, and not after you've paid for a million vectors.

**[SCREEN: pool]**

A few words about connections. Opening one takes time, so we keep up to five of them ready, and share them. That's called a pool. And in a transaction, every command has to use the same connection. If one of them takes another one from the pool, it isn't part of the transaction. That mistake is really hard to see.

**[SCREEN: rights]**

And one point about safety. In this lab, our application is the owner of the database, so it could delete every table. In a real project, I'd use two users. One creates the tables, and only the migration uses it. The other one is for the application, and it can only read and write rows. Then a mistake in your code has smaller consequences.

**[SCREEN: backup]**

And now that we have a real database, we have real duties, too. Somebody has to make backups, and somebody has to test them. For the vectors, there's good news. If you lose them, you can create them again from the documents. It costs a little money. But the documents themselves must be safe somewhere.

**[SCREEN: db-tests]**

How do we test all of this? With a real database. I don't use a fake here, because I want to know what PostgreSQL really does. There are 10 tests, and they create their own database for it, so your data is safe. They have their own command. The other 139 tests still run without Docker.

**[SCREEN: whole-path]**

Let's look at the whole picture. A document comes in. We compare the fingerprint. If it's new, we get the vectors, and replace everything in one transaction. A question comes in, and gets its vector. The database sorts by distance, and returns three passages. The model answers, and we check the quotes.

**[SCREEN: what-is-new]**

And look at how little of this is really about AI. Tables, a foreign key, a transaction, a migration, a pool. If you've worked with a backend before, you knew almost all of it. The new part is one column type and one operator. I find that very comforting. Good old engineering is most of the job.

**[SCREEN: not-shown]**

What did we not do today? We didn't test it with a million real passages. We didn't run it on a server in the cloud. And nobody can log in yet, so every passage is visible to everyone. For our help pages, that's fine. For private documents, it's not. That's lesson 18, so please don't put any secrets in there before that.

**[SCREEN: common-mistakes]**

These are the mistakes I'd look for in a review. Deleting and writing without a transaction. Waiting for the provider while a transaction is open. Pages that are gone, but still in the index. An image with the tag latest. And an index that nobody has ever measured.

**[SCREEN: interview-1]**

Interview questions. Question one: why pgvector, and not a special vector database? Your passages live next to your users and permissions. One query can search and filter, and there's one backup. If you have a huge number of vectors, or very special needs, compare it with others, and measure.

**[SCREEN: interview-2]**

Question two: what does an HNSW index change? It's much faster, but it's approximate, so it can miss results. Question three: how do you update a document? Get the vectors first, then replace all passages in one transaction, and use a fingerprint to skip what didn't change.

**[SCREEN: challenge]**

Your challenge. Add a column to the documents: the date from the metadata of the file. Write a new migration for it, and don't touch the old one. Then show that date below each search result. You're done when a database that already has data gets the new column, without losing a single passage.

**[SCREEN: checkpoint]**

You'll find the checkpoint in the course repository. Start the database first, and then run migrate, and load. For load, you need your own key. The commands plan and speed work without one. And try the experiment from the beginning. Throw the container away, start a new one, and load again.

**[SCREEN: recap]**

Let's recap. PostgreSQL can search by meaning, with one extension and one new type. Replace a document in one transaction. Delete what's gone. Save the name of the model. Start without an index, and measure. And ask the database what it really does.

**[SCREEN: next]**

With that, module 5 is complete. Next, lesson 16, and we go back to Angular. We'll build a knowledge assistant with a real screen. You upload a document, you ask a question, and you can click on every source.

**[SCREEN: brand-ending]**

If this lesson helped you, give it a like, subscribe to AI Learning Stack, and ask your questions in the comments. I'll see you in lesson 16.

---
