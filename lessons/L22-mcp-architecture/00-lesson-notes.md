# Lesson 22 — Model Context Protocol: what really goes over the wire

| | |
|---|---|
| Module | M8 · Model Context Protocol |
| Prerequisites | Lessons 10 and 12; your own OpenAI key only for `ask` and `cost` |
| Verified on | 2026-12-25 (specification revision 2026-07-28, `@modelcontextprotocol/server-filesystem` 2.5.0, Node 22.23.4, gpt-6-luna) |
| Checkpoint | `cb47bc8` |

## Objectives
1. Explain host, client and server. 2. Read the messages between them. 3. Tell a tool from a resource. 4. Check a server before you connect it to a model.

## Acceptance criteria
- [x] A real official server answers messages that we wrote by hand.
- [x] It can't leave the one folder that we gave it (three simple tries).
- [x] A model answers a question with two tools of that server, with our program in the middle.
- [x] The server gets no copy of our environment variables.
- [x] 6 new tests, without the real server and without a network.

## Architecture
`user → host (our backend) → client → one line of JSON → server → one folder` · the model talks only to the host

## Decisions
| Question | Choice | Why |
|---|---|---|
| Which server to inspect | the official filesystem server | easy to understand, and dangerous enough to be interesting |
| How to install it | own folder, own lock file, exactly 2.5.0, `--ignore-scripts` | it's somebody else's program, with our rights |
| Client | written by hand, only for this lesson | see the messages; lesson 23 uses the official SDK |
| Environment | only `PATH` and `SystemRoot` | the keys of our backend are in there |
| Tools for the model | 2 of 18 | 411 tokens and not 2,774, and fewer wrong choices |

## Files (commit `cb47bc8`)
`lab/server/src/mcp/wire.ts` · `wire.test.ts` · `scripts/l22-mcp-wire.ts` · `lab/experiments/l22-mcp/` (package, lock file, `folder/`, `outside/`)

## Commands
```bash
cd lab/experiments/l22-mcp && npm ci --ignore-scripts
cd ../../server
npm run l22 -- hello      # no key; also: tools, call, outside, resource, delete, readonly, old, versions
npm run l22 -- cost       # your OpenAI key; also: ask
```

## Verified output (`lab/runs/l22-*`)
| Run | Result |
|---|---|
| `hello` | `server/discover`: revision 2026-07-28, tools and resources |
| `tools` | 18 tools (10 say `readOnlyHint`), 22,403 characters |
| `cost` | question 18 tokens; 2 tools 411; 10 tools 1,612; 18 tools 2,774 |
| `ask` | 3 rounds, 1,712 tokens: "within 30 days" |
| `outside` | three ways out: `Access denied`; wrong argument: `isError`; unknown tool: protocol error -32602 |
| `readonly` | 10 tools; `write_file` is not found |
| `delete` | nobody to ask: nothing deleted; `input_required`; decline: file still there; accept: gone |
| `versions` | 2099-01-01: error -32022 with the supported versions |
| `old` | the same server also answers `initialize` with 2025-11-25 |
| `resource` | empty list, one address pattern, reading works; `prompts/list`: method not found |

**Limits:** the package asks for Node 24 or newer, and I used 22. One server, only over stdio. The confirmation in `delete` was answered by a script. The fence was only tested with three simple tries; the server's own README lists limits, for example on Windows.

## Common errors
| Mistake | Instead |
|---|---|
| Start a server with the version `latest` | A fixed version and a lock file |
| Allow the complete home folder | One small folder |
| Give all tools to the model | Only the few that the application needs |
| Trust `readOnlyHint` | Start the server read only; decide on your own side |
| Pass on all environment variables | Only what the program needs to start |

## Interview Q&A
1. **What are host, client and server?** The host is the application with the user and the model, and it decides. A client is one connection inside of it, to exactly one server. The server offers tools, resources and prompts.
2. **A tool or a resource?** The model chooses a tool, the application chooses a resource.
3. **Why does every message carry the version and the capabilities?** Since revision 2026-07-28, the protocol is stateless: any copy of a server can answer any request.

## Challenge
Start the server with a second folder that is read only (`--read-only-dir`), and try to write into both. **Done when** the first one works, the second one refuses it, and you can say which program said no.

**Sources (read 2026-12-25):** [specification 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28), its changelog and list of deprecated features, and the [README of the filesystem server](https://www.npmjs.com/package/@modelcontextprotocol/server-filesystem).

**Next, Lesson 23:** our own MCP server for support data.
