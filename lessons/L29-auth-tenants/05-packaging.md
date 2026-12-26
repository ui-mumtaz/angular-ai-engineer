# Packaging — Lesson 29: Sign-in, sessions and tenants: who is really asking?

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE29-Auth-Tenants.mp4` ({{RUNTIME}})
**Thumbnail:** `lessons/L29-auth-tenants/thumbnail/AAE29_thumb.png` (1280×720, from `t_l29.html`)
**Thumbnail text:** "ONE MISSING LINE LEAKED ORDERS" (real run with demo data: `lab/runs/l29-forgot.txt`; the query on the card is shortened)

## Title
Angular AI Engineer: One Missing WHERE Leaks Your Customers' Data | Lesson 29

## Tags
multi tenant, row level security, postgres rls, angular authentication, session vs jwt, httponly cookie, password hashing, scrypt, idor, csrf, saas security, node js auth, angular ai, angular ai engineer, full stack ai engineer, ai engineering course, llm interview questions, typescript, node js, openai api, ai learning stack

## Description
Somebody forgot one line in a query. The words where customer is, they're missing. And now a customer sees the orders of a company that she's never heard of.

Lesson 29 of Angular AI Engineer gives our support desk a real sign-in, and a second net for the day when somebody forgets that line.

What you'll see, from runs on 25 December 2026 with a real PostgreSQL and demo users:
• The same query without where: 4 orders, then 2, then 0
• A sign-in that told a secret by its speed: 1,002 against 2 milliseconds
• One session: allowed, then forbidden, then signed out, without waiting
• Our own attacks: another number, a made-up header, SQL text, another website
• Why the safety net did nothing for an administrator

🧱 In this lesson
• Passwords that nobody can read, also not us
• A session that can be stopped at any moment
• Every route is closed by default
• Row-level security, with the right role

⚠️ Honest note: no registration, no password reset and no second factor in this lab, and everything ran on localhost. For a real product, think about a ready-made service first.

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint 5ac0466). Start without a key: npm run l29 -- setup (it needs the course database)

⏱️ Chapters
{{CHAPTERS}}

#Authentication #PostgreSQL #RowLevelSecurity #Angular #AIEngineering

## Pinned comment
🔑 Session or JWT: what do you use, and can you stop it at once?
Your challenge is in the video. The runs need the course database, but no API key.
Next: Lesson 30, a person decides, and the refund runs exactly once. 🔔

## Community post (AI Learning Stack only)
🔑 How do you keep the data of two customers apart?

🔹 A where in every query
🔹 Row-level security
🔹 One database each
🔹 Two of these

Lesson 29 of Angular AI Engineer is live: who is really asking?
