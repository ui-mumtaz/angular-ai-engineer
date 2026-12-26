# Packaging — Lesson 22: Model Context Protocol: what really goes over the wire

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE22-MCP-Architecture.mp4` (19:38)
**Thumbnail:** `lessons/L22-mcp-architecture/thumbnail/AAE22_thumb.png` (1280×720, from `t_l22.html`)
**Thumbnail text:** "WHAT MCP REALLY SENDS" (real run: `lab/runs/l22-cost.txt`)

## Title
Angular AI Engineer: MCP Explained With the Real Messages | Lesson 22

## Tags
mcp, model context protocol, mcp explained, mcp server, mcp client, mcp tutorial, mcp tools, json rpc, mcp stdio, mcp architecture, mcp security, ai agents, tool calling, angular ai, angular ai engineer, full stack ai engineer, ai engineering course, llm interview questions, typescript, node js, openai api, ai learning stack

## Description
MCP is in every second headline. So let's look at the real messages, line by line, and at the price: a question of 18 tokens becomes 2,774 tokens when 18 tools come along.

Lesson 22 of Angular AI Engineer writes a small client by hand and connects it to the filesystem server of the MCP project, in one small folder.

What you'll see, from runs on 25 December 2026:
• Discovery, tools and calls in the revision 2026-07-28, and what an older client sends
• A model that reads a policy file through MCP: 3 rounds, 1,712 tokens
• Three ways out of the folder: denied each time
• A delete that asks first, and what happens if nobody is there to answer

🧱 In this lesson
• Host, client, server: who does what
• Tools, resources, prompts: who decides
• Hints aren't a promise
• When MCP helps, and when a function is enough

⚠️ Honest note: one server, only over stdio, and three simple tries against the fence. The package asks for Node 24, and I used 22.

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint cb47bc8). Start without a key: npm run l22 -- hello

⏱️ Chapters
0:00 A model reads a file
0:36 Lesson 22: MCP architecture
1:08 Which problem does it solve?
2:19 Host, client, server
3:29 Tools, resources, prompts
4:03 A server and one small folder
5:46 The first messages
7:29 The list of tools, and its price
9:26 A tool call, and the full circle
10:15 Can it leave the folder?
12:00 Delete, but ask first
13:07 No memory, versions, old clients
14:38 Resources and prompts
15:28 When to use MCP, and when not
17:22 Mistakes, interview questions, challenge
18:52 Recap and next: our own server

#MCP #ModelContextProtocol #AIAgents #TypeScript #AIEngineering

## Pinned comment
🔌 Which program would you like to connect with MCP first?
Your challenge: a second folder that is read only. Say which program said no.
Next: Lesson 23, our own MCP server. 🔔

## Community post (AI Learning Stack only)
🔌 Your question has 18 tokens. You connect an MCP server with 18 tools. How many tokens go out?

🔹 About 20
🔹 About 400
🔹 About 1,000
🔹 Almost 3,000

Lesson 22 of Angular AI Engineer is live: MCP, with the real messages.
