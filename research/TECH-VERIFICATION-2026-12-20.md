# Technology verification — 2026-12-20

Checked against official docs, plus `npm view` run locally on 2026-12-20. Re-check before each lesson. Anything marked UNVERIFIED must not be taught as fact.

## Versions (from `npm view`, 2026-12-20)
| Package | Latest | Node engines |
|---|---|---|
| openai | 7.80.0 | >=22.0.0 |
| @anthropic-ai/sdk | 1.23.0 | — |
| @angular/core | 22.3.4 | ^22.22.3 \|\| ^24.15.0 \|\| >=26.0.0 |
| @angular/cli | 22.3.2 | same |
| @modelcontextprotocol/server / client (v2) | 2.6.0 | >=20 |
| @modelcontextprotocol/sdk (v1, legacy) | 1.32.3 | >=18 |
| zod | 4.6.7 | — |
| express | 5.3.0 | >=18 |
| typescript | 7.1.2 (latest), but Angular 22 needs `>=6.0.0 <6.1.0` | — |
| tsx | 4.23.16 | >=18 |
Local machine: Node v22.23.4. Node current LTS is v26 (Lithium), and v24 and v22 are also LTS (nodejs.org/en/about/previous-releases).

## OpenAI (developers.openai.com/api/docs; platform.openai.com redirects there)
- New apps should use the Responses API, which the docs recommend over Chat Completions. Call it with `client.responses.create({ model, instructions, input })` and read `response.output_text`.
- Streaming: pass `stream: true`, then `for await` over the events. The events are `response.output_text.delta` (`event.delta`), `response.output_text.done`, `response.completed`, `response.failed`, `response.incomplete` and `error`.
- Structured outputs: `text: { format: { type: "json_schema", name, schema, strict: true } }`. With the Zod helper, `zodTextFormat(Schema, "name")` comes from `openai/helpers/zod`, and you read the result from `client.responses.parse(...)` → `output_parsed`, which is null if the response is incomplete. The root must be an object, and every field is required (use nullable fields, not optional ones).
- Function calling: tools are defined as `{ type: "function", name, description, parameters, strict: true }`. The model returns a `function_call` item `{ call_id, name, arguments: "<json string>" }`. Reply with `{ type: "function_call_output", call_id, output: "<string>" }`.
- Models (models page): `gpt-6.3-astra` is the flagship, `gpt-6.2-sol` is balanced, `gpt-6-luna` is the cost-sensitive option, and `gpt-6.1-terra` is also listed. Prices per 1M tokens (input/output): astra $8/$40, sol $2/$10, terra $1/$5, luna $0.10/$0.50.
- Embeddings: `text-embedding-3-small` (1536 dims, $0.02/1M) and `text-embedding-3-large` (3072 dims, $0.13/1M).
- Speech-to-text: use `gpt-transcribe` ($0.0045/min). `whisper-1` and `gpt-4o-*-transcribe` are deprecated and shut down on 2027-02-26.
- Text-to-speech: `tts-1`, `tts-1-hd` and `gpt-4o-mini-tts` are deprecated and shut down on 2027-01-06. The migration path is `gpt-realtime-2.1-mini` via the Realtime API. Lesson 26 must re-verify this.
- UNVERIFIED: the exact TypeScript usage of `client.responses.stream(...)`.

## Anthropic (platform.claude.com/docs; docs.claude.com redirects there)
- Basic call: `client.messages.create({ model, max_tokens, messages, system? })`. `system` is optional.
- Streaming: `client.messages.stream(...)` or `stream: true`. The events are `message_start`, `content_block_start`, `content_block_delta` (`delta.type: "text_delta"`), `content_block_stop`, `message_delta` and `message_stop`.
- Tools: defined as `{ name, description, input_schema, strict? }`. The model returns `stop_reason: "tool_use"` with `tool_use` blocks `{ id, name, input }`. Reply in a user message with `tool_result { tool_use_id, content, is_error? }`.
- Structured outputs are stable: `output_config: { format: { type: "json_schema", schema } }`, or the helper `client.messages.parse` with `zodOutputFormat` from `@anthropic-ai/sdk/helpers/zod` → `parsed_output`. The old `output_format` is deprecated.
- Models: `claude-opus-5-5` ($4/$20), `claude-sonnet-5-5` ($2/$10), `claude-haiku-5-5` (from $0.10/$0.50) and `claude-fable-5-2` ($8/$40). They have a 1M-token context and 128K max output.
- Anthropic has no embeddings model. The docs recommend Voyage AI (`voyage-4`, `voyage-4-lite`, `voyage-4-large`). Course decision: embeddings stay on OpenAI (see ADR-0003).

## Angular (angular.dev)
- Stable is 22.3.4. v22 is in active support until 2027-06 and LTS until 2028-06. v22.4 is planned for about January 2027.
- Signals, signal forms and zoneless change detection are stable, and zoneless with OnPush is now the default. `resource()` and `httpResource()` are marked "developer stable" on the roadmap.

## MCP (modelcontextprotocol.io)
- The latest spec revision is 2026-07-28. It covers hosts, clients and servers. Servers expose tools, resources and prompts. Clients expose elicitation. Sampling and roots are deprecated in 2026-07-28. The protocol is JSON-RPC 2.0. HTTP transports SHOULD use the authorization framework; stdio gets credentials from the environment.
- The TypeScript SDK v2 is `@modelcontextprotocol/server` and `@modelcontextprotocol/client` (2.6.0). A server is `new McpServer({name, version})`, then `server.registerTool(name, {description, inputSchema: z.object(...)}, handler)`, and it runs over `StdioServerTransport` from `@modelcontextprotocol/server/stdio`. v1 (`@modelcontextprotocol/sdk`) only gets fixes now.
- UNVERIFIED: the transport and authorization spec pages themselves (re-read them before Lessons 22–24).

## Data
- pgvector: v1.0.0 per the README (supports Postgres 15+). The release date is UNVERIFIED.

## Re-check before Lesson 1 (2026-12-21)
Run with `npm view <pkg> version` on 2026-12-21:
- openai 7.80.0 · @anthropic-ai/sdk 1.23.0 · @angular/core 22.3.4 · zod 4.6.7 · express 5.3.0 · tsx 4.23.16 — unchanged.
- typescript latest is now **7.1.2**, but `@angular/compiler-cli@22.3.4` declares the peer range `typescript >=6.0 <6.1`. The lab stays on TypeScript 6.0.
- Local Node used for the runs: v22.23.4 (inside Angular 22's supported `^22.22.3` range).
- Node's `--env-file-if-exists` does not overwrite variables already set in the shell. That is how `l01-run2-failfast.txt` blanked the key for one run without editing `.env`.

## Re-check before Lesson 2 (2026-12-22, developers.openai.com)
- `gpt-6-luna`: context window 1,050,000; max input 922,000; max output 128,000. Reasoning effort none/low/medium (default)/high/xhigh/max.
- Price per 1M tokens: input $0.10, cached input $0.01, cache write $0.125, output $0.50. Above 272K input tokens the whole request is billed at 2x input and cache rates and 1.5x output.
- Token counting: `POST /v1/responses/input_tokens`, Node `client.responses.inputTokens.count({ model, input, ... })`. Whether it is billed: **not stated in the guide (unverified)**.
- `max_output_tokens` covers reasoning, visible and formatting tokens. When hit: `status: "incomplete"`, `incomplete_details.reason: "max_output_tokens"`.
- Prompt caching: on by default, minimum 1,024-token prefix (documented for GPT-5.6 and later), cached reads at 0.1x.
- **Unverified:** the tokenizer encoding of gpt-6-luna, the `truncation` default, the context-overflow error code, temperature support. The lesson does not state these as facts.
