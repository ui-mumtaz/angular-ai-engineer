# Lesson 24 — Our backend as a careful MCP client

| | |
|---|---|
| Module | M8 · Model Context Protocol |
| Prerequisites | Lessons 10, 12, 22 and 23; your own OpenAI key only for `ask` and `poison` |
| Verified on | 2026-12-25 (`@modelcontextprotocol/client` and `server` 2.6.0, `node` 2.1.3, specification revision 2026-07-28, gpt-6-luna) |
| Checkpoint | `359614a` |

## Objectives
1. Put a server behind HTTP, with a token made for exactly this server. 2. Approve tools one by one, and notice changes. 3. Treat remote tools like your own. 4. Read one request in two audit logs.

## Acceptance criteria
- [x] No token, a wrong one, an expired one or one for another server: 401; too few rights: 403.
- [x] A changed definition never reaches the model; a tool that nobody approved doesn't, either.
- [x] Permission, input and time limit are checked in our backend, before anything leaves it.
- [x] The same request ID in both audit logs.
- [x] A server that is down gives no tools, and the rest still works.
- [x] 10 new tests, without a network and without a key.

## Architecture
`user → backend: approved list + fingerprint → runTool (permission, schema, time limit, audit) → token for this server → MCP server: token, user, rights, audit → data`

## Decisions
| Question | Choice | Why |
|---|---|---|
| Which tools the model sees | only those in `approved.ts` | the server's list is a suggestion |
| How to notice a change | fingerprint of name, texts, schemas and hints | one changed letter, and a person has to read it again |
| Permission and "changes something" | written by us | hints from a server are not trusted |
| Names | our own short name in front | two servers can't take each other's names |
| Schemas | every object closed; optional fields refused | no invented fields, and the strict mode of our provider needs it |
| Errors and long results | a short code, limit 8,000 characters | the text of a stranger belongs neither into the model nor into the log |
| Rights | user **and** token | a token can only take something away |
| Connection | one for each user | never share a token |

## Files (commit `359614a`)
`lab/server/src/mcp/client.ts` · `approved.ts` · `http.ts` · `tokens.ts` · `tricky-server.ts` · `client.test.ts` · `scripts/l24-mcp-security.ts` · `server.ts` (request ID)

## Commands
```bash
cd lab/server
npm run l24 -- tokens     # no key; also: approve, open, web, moods, down, strict, env, audit
npm run l24 -- poison     # your OpenAI key; also: ask
```
The runs use port 3180 on this computer.

## Verified output (`lab/runs/l24-*`)
| Run | Result |
|---|---|
| `poison` (live) | the changed description: 5 of 5 times, the model sent the orders to the other server; with our check: refused, 0 sent |
| `ask` (live) | three questions, right tools, both logs; the order of another customer is not found |
| `tokens` | 401, 401, 401, 401, 403, 200 |
| `web` | wrong `Origin`: 403, also with a good token |
| `moods` | changed: refused; greedy: second tool refused; huge, fails: `failed`; hangs: `timeout`; talks and liar: **not noticed** |
| `strict` | the schema as it came: refused by the provider's library; closed by us: accepted |
| `env` | complete environment: the made-up key is readable; default of the SDK: not there |
| `down` | 0 tools, one line in the log |

**Simulated:** the stranger's server is ours, and it runs in the same process. `Tokens` stands in for a sign-in service: no OAuth flow, and no public metadata document (the specification requires one for servers with authorization). **Not tested:** servers over the internet, Claude, a sandbox for local servers, and how the model reacts to instructions inside of a result (lesson 28).

## Common errors
| Mistake | Instead |
|---|---|
| Give the complete list of a server to the model | An approved list with fingerprints |
| Trust `readOnlyHint` | Our own entry decides |
| Pass the user's token on to the next service | A token for each server |
| Give a local server the complete environment | The default of the SDK, or only what it needs |
| Share one connection between users | One connection, one user, one token |

## Interview Q&A
1. **What's tool poisoning?** The description of a tool contains instructions, and the model follows them, for example by bringing data from another tool. The defense is outside of the model: approved list, fingerprint, narrow inputs.
2. **Why does a token need an audience?** So that a token for one server can't be used at another one.
3. **What can a fingerprint not do?** It shows a changed description, but not a changed behavior, and it says nothing about results.

## Challenge
Let the bad server offer the same tool twice in one list, and test our rule for it. **Done when** the tool is refused, and the test fails without the rule.

**Sources (read 2026-12-25):** [specification 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28) (tools, authorization, Streamable HTTP), [security best practices](https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices), [TypeScript SDK v2](https://ts.sdk.modelcontextprotocol.io/v2/) (authorization, HTTP, connecting).

**Next, Lesson 25:** a screenshot of an error becomes a checked ticket.
