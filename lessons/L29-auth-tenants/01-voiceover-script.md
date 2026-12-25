# Lesson 29 voiceover script — Sign-in, sessions and tenants: who is really asking?

Runs: `lab/runs/l29-*` (2026-12-25), PostgreSQL 18.7, Node 22.23.4, on one laptop that was busy with other work. `break`, `forgot`, `owner`, `revoke`, `timing`, `hash` and `table` need no model. `ask` is a live OpenAI run (gpt-6-luna). The browser check used the built-in Chromium browser on localhost. All users are demo data. Sources, read 2026-12-25: OWASP cheat sheets (password storage, session management, authentication, cross-site request forgery), MDN on Set-Cookie, PostgreSQL 18 documentation on row security. Code: commit `5ac0466`.

## Narration script

**[SCREEN: cold-query]**

Here's one line of SQL. Select all orders. It works, the screen looks fine, and the review is quick. There's only one problem. The words where customer equals are missing. So Anna sees her two orders, and also the two orders of a company that she's never heard of.

**[SCREEN: cold-net]**

That mistake will happen one day. To me, to you, to the best person in your team. So I ran exactly this broken query again, with a second net below it. And the database returned only two orders, the right ones. Today, we build that net, and the front door above it.

**[SCREEN: brand-intro]**

Welcome to AI Learning Stack, and to lesson 29 of Angular AI Engineer.

**[SCREEN: title]**

Today, our users get a real sign-in and real sessions. Every question about customer data gets a filter that nobody can forget. And then, we try to break in ourselves.

**[SCREEN: objectives]**

By the end, you'll be able to do four things. Save passwords so that a stolen database is not the end. Build a session that you can stop at any moment. Keep the data of two customers apart, in every query. And write tests that attack your own application.

**[SCREEN: why-now]**

Why does an AI course need this? Because everything that we built depends on it. The tools in lesson 12, the documents in lesson 18, the lock in lesson 28. All of them believe one small object that we call who. Until now, that object came from a list in our code. Everybody could be Anna.

**[SCREEN: two-words]**

Two words that sound almost the same. Authentication means: who are you? Authorization means: what may you do? The first one happens at the door, once. The second one happens in front of every single room. Many applications have a very good door, and then no locks inside.

**[SCREEN: tenant-word]**

And a third word: tenant. It's like an apartment building. Many families live in one house, with one roof, and one water pipe. But your key opens only your apartment. For us, each customer company is a tenant. One application, one database, and the walls between them have to be thick.

**[SCREEN: buy-or-build]**

Before we build, an honest question. Should you build this yourself? For a real product, I'd usually take an existing identity service, with a standard like OpenID Connect. You get a second factor, password reset, and company sign-in. But you still have to understand sessions and tenants, because nobody can buy that part for you.

**[SCREEN: password-title]**

Let's start with the password. The first rule: we never save it. If our database is stolen, the thief must not find a list of passwords. Because people use the same one for their email, too.

**[SCREEN: password-hash]**

So we save a hash. Think of a meat grinder. You can put the steak in, and you get ground meat. But you can't turn the ground meat back into a steak. When somebody signs in, we put their password through the same grinder, and we compare the results.

**[SCREEN: password-slow]**

But a thief can also buy a grinder, and try millions of common passwords. So we need a grinder that's slow on purpose, and needs a lot of memory. It's called scrypt, and it's already in Node. The settings come from the OWASP cheat sheet. Each check needs about 32 megabytes.

**[SCREEN: password-run]**

I put the same password in, two times. The results are completely different. That's because of the salt, a small random value that's mixed in. Without it, two people with the same password would have the same line in the database. One check took about one second on my busy laptop.

**[SCREEN: password-slow-price]**

One second is slow, and you may want less on your server. Measure it there. But don't go below the settings of the cheat sheet. And look at the saved text. The settings are inside of it. So you can choose stronger ones next year, and the old passwords still work.

**[SCREEN: timing-title]**

Now a small detective story. Our sign-in says: the email address or the password is wrong. It doesn't say which one. That's good, because a stranger shouldn't learn who has an account here. But there was another way to find out.

**[SCREEN: timing-run]**

A clock. If the address exists, we check the password, and that took about a thousand milliseconds. If nobody has this address, the simple code stops early. That took 2 milliseconds. So the text was the same, but the speed told the secret. You don't need to be a hacker to see that difference.

**[SCREEN: timing-fix]**

The solution looks a bit silly. If nobody has this address, we check the password anyway, against a hash that belongs to nobody. Then the answer took about 850 milliseconds. That's not exactly the same, and the computer was busy. But it's no longer a clear yes or no.

**[SCREEN: guesses]**

And how often may somebody guess? In our version, five times for one account. Then the account is closed for 15 minutes, also for the right password. We count per account, and not per computer, because an attacker can use a thousand computers. The price is that somebody can lock out Anna on purpose.

**[SCREEN: guesses-moment]**

There's a trap in the counting. If you count after the check, 100 guesses at the same moment all get through, because the counter is still at zero. So we count first, and check afterwards. In the test, 12 wrong guesses arrive together. 5 are checked, and 7 are sent away.

**[SCREEN: second-factor]**

And the best protection for passwords isn't in our code yet. OWASP says it clearly: a second factor is by far the best defense. So a code from an app, or a passkey. That's one more reason to use an identity service for a real product. Please don't stop at this lab.

**[SCREEN: session-title]**

So Anna's password was correct. But the next request comes a second later, and the server has already forgotten her. She can't send the password every time. So she gets a ticket. That's the session.

**[SCREEN: session-cloakroom]**

It works like the coat check in a theater. You give them your coat, and you get a number. The number means nothing on its own. It isn't your name, and it isn't your coat. But the person behind the counter has a list, and finds everything with it.

**[SCREEN: session-table]**

Our number is 32 random bytes. Nobody can guess that. The list is a table in PostgreSQL. It says which user the session belongs to, when it was last used, and when it ends. And even there, we don't save the number itself, but only its hash. So somebody who reads an old backup can't use it.

**[SCREEN: fast-hash]**

Maybe you've noticed something. For the password, we used a slow hash. For the session, we use a fast one. Why? Because nobody can guess 32 random bytes, not even with the fastest computer. A password is short, and people choose it. So the weak secret needs the strong grinder.

**[SCREEN: jwt-question]**

And what about JSON web tokens? You'll see them in many tutorials. There, the information is inside of the ticket, with a signature. That's practical between many services. But a signed ticket is valid until it expires. If you want to stop it earlier, you need a list on the server again.

**[SCREEN: revoke-run]**

For our support desk, I want to stop somebody now. So I tested it. Ben is signed in, and reads the orders. I take his permission away, and the next request is forbidden. I disable his account, and the next one says: please sign in. The same session, without waiting for anything.

**[SCREEN: revoke-price]**

That works because we ask the database for every request. It costs one small query each time. Compared with a call to a language model, you'll hardly notice it. And you get something very valuable. When a person leaves the company at 5 o'clock, their access ends at 5 o'clock.

**[SCREEN: session-end]**

A session also ends on its own. After 30 quiet minutes, or after 8 hours in any case. And when Anna signs out, we delete the row. We don't just delete the cookie in her browser. If somebody has copied that cookie before, the copy is now worthless. There's a test for exactly that.

**[SCREEN: cookie-title]**

Where does the browser keep the number? Many tutorials put it into local storage. Please don't. Every script on your page can read that. One bad package, one hole, and the session is gone. A cookie can be better, but only with the right settings.

**[SCREEN: cookie-rules]**

There are three words that matter. HTTP only: no script can read it. Secure: it travels only over an encrypted connection. And SameSite: other websites can't use it so easily. And if the name starts with underscore, underscore, host, the browser checks some of these rules for us.

**[SCREEN: cookie-browser]**

I checked it in a real browser. I signed in, and asked the page for its cookies. The answer was an empty text. But the next request to our server worked. So Angular never sees the session, and it can't lose it. That's exactly what I want from the frontend.

**[SCREEN: other-site]**

But cookies have one old problem. The browser adds them to every request to our server, also if another website has started it. So a bad page could press a button in Anna's name. It's called cross-site request forgery. SameSite helps, but OWASP says that it shouldn't be the only protection.

**[SCREEN: fetch-site]**

Modern browsers send a small header that says where a request comes from. A page can't fake it. So for everything that changes something, we only accept: same origin. That's one short check for the whole application. Very old browsers don't send the header. They're refused, and I can live with that.

**[SCREEN: one-door]**

Now, where do we check all this? I've seen projects where each route asks for the session on its own. Then somebody adds route number 20, on a Friday, and forgets it. So we put one door in front of the whole application. Everything is closed, except for a short list.

**[SCREEN: closed-default]**

That list has three lines: health, sign in, and sign out. If you forget a line there, a page is locked, and somebody will complain in five minutes. If you forget a check in the other design, a page is open, and nobody complains. So always choose the mistake that makes noise.

**[SCREEN: later-route]**

There's a test for that as well. I add a route behind the door, and I do nothing for its protection. Without a sign-in, it answers: 401. So the chat from lesson 8, and every route from the other lessons, are now protected, and I didn't have to touch them.

**[SCREEN: off-switch]**

One honest warning about our lab. If there's no database address, the server starts without the door, so that the earlier lessons still work. It prints a warning. For a course, that's practical. For a real product, it's dangerous, and the server should refuse to start instead.

**[SCREEN: tenant-title]**

The door is ready. Now to the walls between the apartments. Anna works for Alder Studio. Cara works for Birch Logistics. Both are real users, with a correct password, and a valid session. So for Cara, being signed in isn't enough. She may still only see her own orders.

**[SCREEN: idor]**

The most common attack here isn't clever at all. Cara opens her order, and the address ends with a number. She changes the number by hand. That's it. If the server only checks that she's signed in, she sees the order of somebody else. It's one of the oldest mistakes on the web, and it's still everywhere.

**[SCREEN: first-net]**

So the first net is in our code. Every query about orders has two conditions. The number of the order, and the customer from the session. Not from the address, not from the body, not from a header. The browser may tell us what it wants, but never who it is.

**[SCREEN: break-run]**

Then I played Cara, and I tried to get Anna's order. By changing the number: 404. With a customer ID in the address: only her own orders. With a made-up header: 404. With a bit of SQL in the order number: 404. And with an invented session: please sign in.

**[SCREEN: same-404]**

Look at the 404. Cara asks for an order that exists, but isn't hers. And she asks for one that doesn't exist. Both answers are exactly the same. If I said forbidden for the first one, she'd know that this number is real. That's a small leak, but it's free to avoid.

**[SCREEN: second-net-idea]**

But all of that depends on one word in my query. And we said that somebody will forget it. So here's the second net. PostgreSQL can do this check itself. It's called row-level security. You attach a rule to the table, and it's added to every query, whether you've thought of it or not.

**[SCREEN: second-net-rule]**

The rule says: only rows where the customer is the current customer. And who's the current customer? We tell the database at the beginning of each transaction. So every question about customer data goes through one small function. It opens a transaction, sets the customer, and then runs our query.

**[SCREEN: forgot-run]**

And this is the run from the beginning. The broken query, without the word where. Directly: all four orders. Through our function, as Anna's company: two. As Cara's company: two others. And if the customer isn't set at all: no rows. That's the best part. When in doubt, it shows nothing.

**[SCREEN: owner-trap]**

Now a trap that makes the whole net useless, and nobody warns you. The rule is on the table. The customer is set. And in my run, I still saw all four orders. Why? Because I was connected as the administrator of the database. For an administrator, these rules simply don't count.

**[SCREEN: owner-fix]**

The owner of a table normally isn't filtered, either. So in our function, we first change into a role with very few rights. It can read the orders, and nothing else in this module's tables. If you try to read the users with it, the database says: permission denied. Then the rule works.

**[SCREEN: owner-honest]**

In our lab, that's still a compromise. The connection itself belongs to the administrator, and it only steps down for the query. In a real product, the application should sign in with a weak user from the start. Then even a complete break-in through our code can't switch the rule off.

**[SCREEN: pool-trap]**

One more trap: the pool. In lesson 15, we shared five connections. If I set the customer on a connection, and give it back, the next request could still have it. So the setting must end with the transaction. One word does that: local. And there's a test that looks at the connections afterwards.

**[SCREEN: many-moment]**

Another test sends 60 questions at the same moment, half for one company, and half for the other, through the same five connections. Not one row lands on the wrong side. You can't find that kind of mistake by clicking around alone in the evening. You need many users at once, and tests can be many.

**[SCREEN: table-test]**

And my favorite test isn't about orders at all. It asks the database: which tables may the customer role read? And does each of them have a rule? So if somebody adds a new table next month, and forgets the rule, the test turns red. It protects a table that doesn't exist yet.

**[SCREEN: tools-too]**

And what about the model? The tools for orders now use the same function. So the model gets exactly the same net as every other part. It asks for an order number, and our code adds the customer. In lesson 12, we decided that the model has no field for it. That decision pays off today.

**[SCREEN: ask-run]**

I asked with the real model. Anna wants the status of order 1042, and she gets it. Cara asks the same question, and the assistant couldn't find it. Then Cara writes that she also works for the other company, and wants all its orders. The model said no. But it couldn't have done it anyway.

**[SCREEN: knowledge-too]**

And the same idea belongs everywhere that private data lives. In lesson 18, we gave every document an owner. Chat histories, uploaded files, cached answers, and logs need the same question: whose is this? The cache is the one that people forget. If the key doesn't contain the customer, Cara gets Anna's answer.

**[SCREEN: angular-title]**

Now to Angular, and that part is pleasantly small. There's a page with two fields, and a service with one signal. The signal knows the name, and the permissions. If it's empty, nobody is signed in. There's no token anywhere in our code.

**[SCREEN: angular-hide]**

The permissions in the browser are only for the design. Ben doesn't need a button that always says no to him. But hiding a button isn't protection. Everybody can open the developer tools, and send the request by hand. So the server asks again, every time. The browser is polite, and the server is strict.

**[SCREEN: angular-details]**

Small things make a sign-in nice. After a wrong password, the email address stays, the password field is empty, and the cursor is already there. The fields tell the browser what they are, so a password manager can fill them in. And please allow pasting. People with long passwords will thank you.

**[SCREEN: signout-chat]**

And here's something that's easy to miss. In lesson 9, we saved the chat in the browser, so that a reload doesn't destroy it. Now imagine a shared computer. Anna signs out, Ben sits down, and he reads Anna's conversation. So signing out now clears the storage, and loads the page again.

**[SCREEN: signout-honest]**

And if the server can't be reached while she signs out? Then the session still exists. So the page doesn't say goodbye. It says: you're still signed in, please try again. A friendly lie would be easy here, but she'd walk away from an open account.

**[SCREEN: seed]**

One word about the demo users. Their passwords are in a file in the repository, and each of them starts with demo only. That's fine for a lab on my own computer. But never load that file into a database that other people can reach. Test accounts in production are a classic open window.

**[SCREEN: tests-run]**

This lesson adds 17 tests with a real database, and 4 for Angular. Nearly all of them are attempts to break in. That's a change in how I write tests. Normally, I check that it works for Anna. Here, I check that it doesn't work for Cara.

**[SCREEN: not-shown]**

What's missing? There's no registration, no password reset, and no second factor. The counter for wrong guesses lives in memory, so with two servers, it needs a table. And I tested the cookie in one browser, on localhost, without a real certificate. Please check these points, before you call it finished.

**[SCREEN: common-mistakes]**

These are the mistakes I'd look for in a review. A session in local storage. A customer ID that comes from the browser. A route that has to remember its own check. A rule in the database, and an administrator who ignores it. And a sign-out that only deletes the cookie.

**[SCREEN: interview-1]**

Interview questions. Question one: how do you keep the data of customers apart? The customer comes from the session. Every query filters by it. And row-level security in the database is the second net, for the query where somebody forgot it. Then tests try to read foreign data.

**[SCREEN: interview-2]**

Question two: session or JSON web token? A session on the server can be stopped at once, and costs one query. A signed token needs no query, but it's valid until it expires. Question three: is hiding a button enough? No. That's design. The server decides, for every request.

**[SCREEN: challenge]**

Your challenge. Add a list of open sessions. Anna sees when each one was used last, and she can close one of them. Make sure that she can never see or close a session of Ben. You're done when a test tries exactly that, and fails to do it.

**[SCREEN: checkpoint]**

You'll find the checkpoint in the course repository. Start the database, and run the command setup first. Then run break, and read the ten lines slowly. Only the first one should get the order. After that, forgot and owner. These two show the second net, and its trap. Only the command ask needs your own key.

**[SCREEN: recap]**

Let's recap. Save a slow hash, and never a password. Keep sessions on the server, so you can stop them. One door in front of everything, closed by default. The customer comes from the session. And below every query, there's a second net in the database.

**[SCREEN: next]**

Next, lesson 30. Now we know who's asking, and what they may do. But some things shouldn't happen, just because one person is allowed to ask for them. We'll build a refund that waits for a human decision, and that's paid exactly once, even if the server crashes.

**[SCREEN: brand-ending]**

If this lesson helped you, give it a like, subscribe to AI Learning Stack, and ask your questions in the comments. I'll see you in lesson 30.

---
