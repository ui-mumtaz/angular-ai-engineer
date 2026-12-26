# Packaging — Lesson 23: Our own MCP server in TypeScript

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE23-MCP-Server.mp4` (19:01)
**Thumbnail:** `lessons/L23-mcp-server/thumbnail/AAE23_thumb.png` (1280×720, from `t_l23.html`)
**Thumbnail text:** "ONE LOG LINE BROKE IT" (real run: `lab/runs/l23-stdout.txt` (the card is redrawn))

## Title
Angular AI Engineer: Build an MCP Server in TypeScript. One Log Line Broke It | Lesson 23

## Tags
mcp server, build mcp server, mcp server typescript, model context protocol, mcp tutorial, mcp sdk, mcp inspector, mcp tools, mcp resources, mcp stdio, zod schema, tool calling, ai agents, angular ai, angular ai engineer, full stack ai engineer, ai engineering course, llm interview questions, typescript, node js, openai api, ai learning stack

## Description
My server did its work and sent the answer. The client said: request timed out. No crash, no error in the log. The reason was a small “50%” that I had printed in the wrong place.

Lesson 23 of Angular AI Engineer turns our existing tools into an MCP server with the official TypeScript SDK, breaks it on purpose, and lets a program that never heard of our course read an order.

What you'll see, from runs on 25 December 2026, without a model and without a key:
• Two users, two lists of orders, and “order not found” for the order of somebody else
• The MCP Inspector finds three tools and reads ORD-1042
• Four kinds of errors, and an exception that gives away the name of the database
• 22 seats wanted, 24 bought: why the tool with the money stays out

🧱 In this lesson
• A thin layer over tools that already exist
• Help pages as resources, without a way out of the folder
• Why standard output is the cable
• Tests with a real client and a real server in one process

⚠️ Honest note: no code editor is shown, and I didn't measure how well models choose between the tools. This server is for one person on one computer; tokens come in Lesson 24.

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint e171fd1). Start without a key: npm run l23 -- list

⏱️ Chapters
0:00 The answer that disappeared
0:32 Lesson 23: our own MCP server
1:03 A thin layer over our tools
2:13 The server and its tools
3:17 Who is asking?
4:10 The tool that stays out
5:05 A search with an output schema
6:13 Help pages as resources
7:37 Start it as a program
8:46 Standard output is the cable
10:10 Four kinds of errors
12:07 Time limit and audit log
12:57 Three clients, and the Inspector
14:26 Tests, versions, limits
16:48 Mistakes, interview questions, challenge
18:18 Recap and next: MCP security

#MCP #ModelContextProtocol #TypeScript #NodeJS #AIEngineering

## Pinned comment
🪵 Search your own project for console.log. How many did you find?
Your challenge: a fourth tool, support_hours, with an output schema. Write the test first.
Next: Lesson 24, a stranger's server gets our orders. 🔔

## Community post (AI Learning Stack only)
🪵 A local MCP server works, but sometimes an answer never arrives. What do you check first?

🔹 The network
🔹 The model
🔹 console.log
🔹 The time limit

Lesson 23 of Angular AI Engineer is live: our own MCP server, broken on purpose.
