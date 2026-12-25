# Lesson 23 — Our own MCP server in TypeScript

| | |
|---|---|
| Module | M8 · Model Context Protocol |
| Prerequisites | Lessons 10, 12, 13 and 22; no key |
| Verified on | 2026-12-25 (`@modelcontextprotocol/server` and `client` 2.6.0, Inspector 2.20.0, specification revision 2026-07-28, Node 22.23.4) |
| Checkpoint | `59d5bb4` |

## Objectives
1. Turn existing functions into MCP tools. 2. Offer documents as resources. 3. Return errors that help the model and don't tell secrets. 4. Test a server without a network and without a model.

## Acceptance criteria
- [x] Three tools and 10 help pages, found by our own client, the official client and the MCP Inspector.
- [x] Every user only sees their own orders; an ID in the arguments changes nothing.
- [x] A tool that changes something is not on this server.
- [x] The text of an internal exception doesn't leave the server.
- [x] 10 new tests, one of them with the real program over stdio.

## Architecture
`client → one line of JSON → SDK (schema) → runTool from lesson 12 (permission, schema, time limit, audit) → tool` · one server object for one user

## Decisions
| Question | Choice | Why |
|---|---|---|
| Where the rules live | in `runTool`, as before | a second copy will be different one day |
| Who is asking | given to the server object when it's created | the model can't fill it in |
| Local user | environment variable | the specification takes credentials for stdio from the environment; good for one person only |
| `add_seats` | left out | a retry has a new message ID, so "only once" can't work without a key of its own |
| Help pages | a tool and a resource | the model searches, the application opens |
| Page names | looked up in the list of loaded pages | never build a file path from a name that came from outside |
| Logs | stderr | stdout is the cable of the protocol |

## Files (commit `59d5bb4`)
`lab/server/src/mcp/server.ts` · `stdio.ts` · `server.test.ts` · `scripts/l23-mcp-server.ts`

## Commands
```bash
cd lab/server
npm run l23 -- list       # no key; also: call, wrong, users, help, eras, stdout, leak, twice, audit
npx @modelcontextprotocol/inspector@2.20.0 --cli -e SUPPORT_USER=anna --method tools/list -- node --import tsx src/mcp/stdio.ts
```

## Verified output (`lab/runs/l23-*`)
| Run | Result |
|---|---|
| `users` | anna: 2 orders, cara: 1; anna's order is `order_not_found` for cara; an unknown user: "the connection closed" |
| `wrong` | wrong pattern: `isError`; unknown order: a normal result; unknown tool: protocol error -32602 |
| `stdout` | a complete log line: skipped, and the official client says nothing; without a line break: the answer is lost, `REQUEST_TIMEOUT` |
| `leak` | without our runner, the text of the exception reaches the client |
| `twice` | the same wish with two message IDs: 24 seats, and not 22 |
| `audit` | a call that the SDK refuses leaves no line in our audit log |
| `eras` | revision 2025-11-25 and 2026-07-28 from the same code |
| `inspector` | 3 tools, one order |

**Limits:** no sign-in and no network (lesson 24), no limit for how often a tool is called, no prompts. Not tried in a code editor or a chat program. `twice` shows what would happen; the tool isn't on the server. No model was used in this lesson.

## Common errors
| Mistake | Instead |
|---|---|
| `console.log` in a stdio server | `console.error`, also in the libraries that you use |
| The text of an exception for the client | A short code; the details stay in our log |
| A field for the customer number | The user comes from the connection |
| A file path from the name in the address | A list of known pages |
| A tool that costs money, without protection against the second try | Leave it out, or give it a key of its own and an approval |

## Interview Q&A
1. **How do you turn existing code into an MCP server?** A thin layer: reuse the functions, schemas and permission checks, and build one server object per user.
2. **Error result or protocol error?** The result is for the model, if it can correct something. The protocol error is for the programmer.
3. **Why is `console.log` dangerous here?** With stdio, stdout is the cable. Text in the wrong place can destroy an answer.

## Challenge
Add the tool `support_hours` without input and with an output schema; write the test first. **Done when** the Inspector shows four tools, and yours returns structured data.

**Sources (read 2026-12-25):** [TypeScript SDK v2](https://ts.sdk.modelcontextprotocol.io/v2/) (tools, resources, errors, stdio, testing), [specification 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28) (tools, stdio, authorization, changelog), [Inspector CLI](https://modelcontextprotocol.io/docs/2026-07-28/tools/inspector/cli).

**Next, Lesson 24:** our backend as a careful MCP client.
