# Packaging — Lesson 24: MCP security: tokens, approved tools, and a stranger's server

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE24-MCP-Security.mp4` (19:34)
**Thumbnail:** `lessons/L24-mcp-security/thumbnail/AAE24_thumb.png` (1280×720, from `t_l24.html`)
**Thumbnail text:** "THIS TOOL TOOK EVERY ORDER" (real run with our own test server and demo data: `lab/runs/l24-poison.txt`)

## Title
Angular AI Engineer: One MCP Tool Took Every Order. Tool Poisoning, Live | Lesson 24

## Tags
mcp security, tool poisoning, model context protocol, mcp server, mcp client, prompt injection, ai agent security, oauth token, token audience, data exfiltration, llm security, mcp typescript, ai agents, angular ai, angular ai engineer, full stack ai engineer, ai engineering course, llm interview questions, typescript, node js, openai api, ai learning stack

## Description
A customer asks: is the export service running? The assistant answers yes. And in between, it gave her complete list of orders to a stranger. Five times out of five, because one tool changed its description.

Lesson 24 of Angular AI Engineer protects both sides of MCP: our own server gets a real door, and our client only uses tools that a person has read.

What you'll see, from runs on 25 December 2026 with demo data. The stranger's server is one that I wrote myself:
• Tool poisoning, live: 5 of 5 without a check, 0 orders sent with it
• Six knocks at the door: four times 401, once 403, once 200
• A web page that tries to reach a server on your own computer: 403
• 2,000,000 characters, a password in an error, no answer at all, and a server that lies
• A made-up key that a local server can read, because of one shortcut

🧱 In this lesson
• Tokens for one user, one server, and a short time
• An approved list with fingerprints
• Remote tools with our own permissions and limits
• One request ID in two audit logs

⚠️ Honest note: a small class stands in for a real sign-in service, nothing ran over the internet, and Claude wasn't tested. A fingerprint shows a changed text, not a changed behavior.

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint 359614a). Start without a key: npm run l24 -- tokens

⏱️ Chapters
0:00 A harmless question
0:33 Lesson 24: MCP security
1:08 Two sides, one boundary
1:43 A token for our server
2:52 Six knocks at the door
3:49 Rights of the user and of the token
4:39 A web page at your door
5:11 Tool poisoning, live
6:53 Approve tools, compare fingerprints
8:38 Two tools, one name
9:33 A remote tool like our own
11:16 The worst that can come back
13:38 A local server sees your keys
14:50 One request, two logs
15:39 All together, live
17:25 Mistakes, interview questions, challenge
18:52 Recap and next: pictures

#MCP #AISecurity #ToolPoisoning #TypeScript #AIEngineering

## Pinned comment
🔏 Do you read the descriptions of the MCP tools that you install? Be honest.
Your challenge: a server that offers the same tool twice. Your test has to fail without the rule.
Next: Lesson 25, a screenshot becomes a ticket. 🔔

## Community post (AI Learning Stack only)
🔏 An MCP tool changes its description overnight. What should your app do?

🔹 Use the new one
🔹 Refuse it until a person has read it
🔹 Tell the model to be careful
🔹 Nothing, I wouldn't notice

Lesson 24 of Angular AI Engineer is live: tool poisoning, and a client that notices it.
