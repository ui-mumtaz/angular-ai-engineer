# COURSE PLAN — Angular AI Engineer

Playlist: **Angular AI Engineer — From Angular UI Lead to Full-Stack AI Engineer**
Plan created: 2026-12-20. Technology facts are from `research/TECH-VERIFICATION-2026-12-20.md`, and get re-verified before each lesson.

## How the course is built
- **Lessons 1–33: the course lab** (`lab/`) is a Node/TypeScript backend plus an Angular 22 client, grown one lesson at a time. It starts as the support-desk slice shown in the intro. That way every lesson has real code and real runs even before the capstone repo is inspected.
- **Lessons 34–36: PulseDesk AI capstone.** PulseDesk AI is a new project in `capstone/pulsedesk/`, started on 2026-12-26 at the user's request (ADR-0004). The lab's modules (provider layer, RAG, tools, MCP, agents, evals) were joined into one application there. The lab stays as it was in Lesson 33.
- The provider order is fixed: OpenAI is implemented first in every capability. Claude follows behind the same contract, mocked until a live key is genuinely needed.

## Lesson sequence (36 lessons, 12 modules, each ≥18 min)

| # | Module | Lesson | Build in the lab | Target |
|---|---|---|---|---|
| 0 | — | **Course intro**: what you'll build, the architecture, how the course works | Intro demo slice (provider contract, `/api/triage`, `/api/chat` SSE, mock Claude) | ~10 min |
| 1 | M1 AI Engineering Foundations | From Angular UI Lead to AI Engineer: the complete application stack | Repo layout, trust boundaries, `.env` handling, health endpoint | 18–22 |
| 2 | M1 | LLM fundamentals: tokens, context windows, inference, limitations, trade-offs | Token/cost counter utility, context-budget experiment (real runs) | 18–22 |
| 3 | M1 | OpenAI and Claude APIs: secure backend architecture and first integration | First Responses API call, Claude mock, config-driven model IDs | 18–22 |
| 4 | M2 Prompt Eng & Structured AI | System and user prompts, context engineering, prompt versioning | Versioned prompt registry, prompt snapshot tests | 18–22 |
| 5 | M2 | Structured outputs, JSON Schema, runtime validation | Ticket triage with `zodTextFormat` + Zod re-validation, failure tests | 18–22 |
| 6 | M2 | Provider abstraction: OpenAI first, Claude second | `AiProvider` contract, OpenAI adapter, Claude adapter (`output_config.format`), contract tests | 18–22 |
| 7 | M3 Production AI UX | Streaming responses with SSE and backend streaming | Normalized stream events, `/api/chat` SSE, abort on disconnect | 18–22 |
| 8 | M3 | Angular AI chat interface with Signals and RxJS | Angular chat component, stream service, accessible live region | 18–22 |
| 9 | M3 | History, cancellation, retries, loading and error states | Conversation store, AbortController, bounded retry, error UX | 18–22 |
| 10 | M4 Function Calling & Tools | OpenAI function calling and tool contracts | Tool registry, `function_call` / `function_call_output` loop | 18–22 |
| 11 | M4 | Claude tool use and provider-specific behaviour | `tool_use` / `tool_result` adapter, behaviour comparison | 18–22 |
| 12 | M4 | Secure tool execution, schema validation and authorization | Server-side authZ per tool, narrow schemas, audit events | 18–22 |
| 13 | M5 RAG | RAG architecture: ingestion, retrieval, generation, citations | End-to-end skeleton with an in-memory index | 18–22 |
| 14 | M5 | Document parsing, chunking, metadata, embeddings | Chunker plus `text-embedding-3-small`, metadata model | 18–22 |
| 15 | M5 | PostgreSQL and pgvector semantic search | Docker Postgres plus pgvector, migrations, similarity query | 18–22 |
| 16 | M6 Advanced RAG | Document-based knowledge assistant | Upload → ingest → ask with citations in Angular | 18–22 |
| 17 | M6 | Hybrid search, metadata filtering, reranking | Full-text plus vector fusion, filters, rerank step | 18–22 |
| 18 | M6 | Citations, permission-aware retrieval, RAG evaluation | Tenant/role filters in SQL, citation checks, RAG eval set | 18–22 |
| 19 | M7 Agentic AI | Agent fundamentals: planning, execution, tool loops, state | Minimal agent loop with explicit state machine | 18–22 |
| 20 | M7 | Bounded support agent with OpenAI and Claude | Support agent on both providers behind the contract | 18–22 |
| 21 | M7 | Memory, persistence, retries, budgets, timeouts, stop conditions | Step/token/time budgets, persisted runs, stop reasons | 18–22 |
| 22 | M8 MCP | MCP architecture: hosts, clients, servers, tools, resources | Spec walkthrough (rev. 2026-07-28), inspect a real server | 18–22 |
| 23 | M8 | Build a custom TypeScript MCP server | `@modelcontextprotocol/server` v2 server for support data | 18–22 |
| 24 | M8 | Connect AI apps to MCP securely: authorization and auditing | MCP client in the backend, allow-lists, audit log | 18–22 |
| 25 | M9 Multimodal | Image understanding and visual workflows | Screenshot-of-error triage (image input) | 18–22 |
| 26 | M9 | Voice: speech-to-text and text-to-speech | `gpt-transcribe` STT; TTS path re-verified (old TTS models retire 2027-01-06) | 18–22 |
| 27 | M9 | Multimodal document and conversation workflows | PDF/image document Q&A in the chat | 18–22 |
| 28 | M10 Security & Governance | Prompt injection, data leakage, sensitive-data protection | Injection test suite, PII redaction, output filters | 18–22 |
| 29 | M10 | AuthN/Z, tenant isolation, secure retrieval | JWT auth, tenant scoping everywhere, isolation tests | 18–22 |
| 30 | M10 | Human approval, audit logs, responsible actions | Approval queue for consequential tools (refunds), audit trail UI | 18–22 |
| 31 | M11 Production | Eval datasets, quality metrics, regression testing | Eval runner, golden set, CI gate | 18–22 |
| 32 | M11 | Tokens, cost, latency, caching, rate limits, reliability | Usage ledger, budgets, cache, fallback provider | 18–22 |
| 33 | M11 | Logging, tracing, monitoring, deployment, readiness | OpenTelemetry traces, Docker, deploy, runbook | 18–22 |
| 34 | M12 Capstone | Design and implement the complete architecture | PulseDesk AI: tables, one list of routes, one place that joins everything, Angular app | 18–22 |
| 35 | M12 | Integrate OpenAI, Claude, RAG, tools, MCP, bounded agents | PulseDesk AI: one question through all layers, provider switch, crash, MCP | 18–22 |
| 36 | M12 | Launch, security audit, evaluation, cost review, portfolio | PulseDesk AI: image, audit, gate, bill, portfolio | 18–22 |

### Capstone target capabilities (targets, not claims about the repo)
Angular streaming chat · OpenAI primary and Claude secondary with backend switching · ticket classification, extraction, prioritization, summarization · reply drafts · document upload and ingestion · RAG with citations · permission-aware retrieval and tenant isolation · secure tools · custom TS MCP server and client · bounded agents with budgets · human approval for refunds and account changes · ≥1 multimodal feature · evals, security tests, observability, cost tracking · deployment, docs, runbook.

## Progress tracker

| # | Script | Code verified | Tests | Narration QC | Render | Thumbnail | Package | Exported | Notes |
|---|---|---|---|---|---|---|---|---|---|
| 0 Intro | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | v2 2.5D motion graphics + kinetic captions, 11:36, −14 LUFS; exported 2026-12-21 as AAE00-Course-Intro.mp4 |
| 1 | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | 18:19, −14.2 LUFS; exported 2026-12-22 as AAE01-Application-Stack.mp4 |
| 2 | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | video done, exported as AAE02-*.mp4 |
| 3 | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | video done, exported as AAE03-*.mp4 |
| 4 | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | video done, exported as AAE04-*.mp4 |
| 5 | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | video done, exported as AAE05-*.mp4 |
| 6 | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | video done, exported as AAE06-*.mp4 |
| 7 | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | video done, exported as AAE07-*.mp4 |
| 8 | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | video done, exported as AAE08-*.mp4 |
| 9 | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | video done, exported as AAE09-*.mp4 |
| 10 | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | video done, exported as AAE10-*.mp4 |
| 11 | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | video done, exported as AAE11-*.mp4 |
| 12 | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | video done, exported as AAE12-*.mp4 |
| 13 | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | video done, exported as AAE13-*.mp4 |
| 14 | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | video done, exported as AAE14-*.mp4 |
| 15 | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | video done, exported as AAE15-*.mp4 |
| 16 | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | video done, exported as AAE16-*.mp4 |
| 17 | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | video done, exported as AAE17-*.mp4 |
| 18 | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | video done, exported as AAE18-*.mp4 |
| 19 | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | video done, exported as AAE19-*.mp4 |
| 20 | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | video done, exported as AAE20-*.mp4 |
| 21 | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | video done, exported as AAE21-*.mp4 |
| 22 | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | video done, exported as AAE22-*.mp4 |
| 23 | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | video done, exported as AAE23-*.mp4 |
| 24 | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | ☑ | video done, exported as AAE24-*.mp4 |
| 25 | ☑ | ☑ | ☑ | ☑ | ☐ | ☑ | ☑ | ☐ | lab at 1e71657; voice recorded 2026-12-25, word check passed, render queued |
| 26 | ☑ | ☑ | ☑ | ☐ | ☐ | ☐ | ☐ | ☐ | lab at 1bcff15; voice recorded 2026-12-26, slides and package written |
| 27 | ☑ | ☑ | ☑ | ☐ | ☐ | ☐ | ☐ | ☐ | lab at 7c416a9; voice recorded 2026-12-26, slides and package written |
| 28 | ☑ | ☑ | ☑ | ☐ | ☐ | ☐ | ☐ | ☐ | lab at b30fc1b; voice recorded 2026-12-26, slides and package written |
| 29 | ☑ | ☑ | ☑ | ☐ | ☐ | ☐ | ☐ | ☐ | lab at 5ac0466; voice recorded 2026-12-26, slides and package written |
| 30 | ☑ | ☑ | ☑ | ☐ | ☐ | ☐ | ☐ | ☐ | lab at ec1f1d6; voice recorded 2026-12-26, slides and package written |
| 31 | ☑ | ☑ | ☑ | ☐ | ☐ | ☐ | ☐ | ☐ | lab at 5c79f83; voice recorded 2026-12-26, slides and package written |
| 32 | ☑ | ☑ | ☑ | ☐ | ☐ | ☐ | ☐ | ☐ | lab at dcba501; voice recorded 2026-12-26, slides and package written |
| 33 | ☑ | ☑ | ☑ | ☐ | ☐ | ☐ | ☐ | ☐ | lab at caeac83; voice recorded 2026-12-26, slides and package written |
| 34 | ☑ | ☑ | ☑ | ☐ | ☐ | ☐ | ☐ | ☐ | `capstone/pulsedesk`; script and reading text ready 2026-12-26, waiting for the recording |
| 35 | ☑ | ☑ | ☑ | ☐ | ☐ | ☐ | ☐ | ☐ | `capstone/pulsedesk`; script and reading text ready 2026-12-26, waiting for the recording |
| 36 | ☑ | ☑ | ☑ | ☐ | ☐ | ☐ | ☐ | ☐ | `capstone/pulsedesk`; script and reading text ready 2026-12-26, waiting for the recording |

### Decisions log
- 2026-12-20: the course lab is the build vehicle for L1–33, and PulseDesk is used for L34–36 (ADR-0001).
- 2026-12-20: OpenAI Responses API is the primary integration, and Claude is mocked until a key exists (ADR-0002).
- 2026-12-20: embeddings use OpenAI for both providers, because Anthropic has no embedding model (ADR-0003).
- 2026-12-26: PulseDesk AI starts new in `capstone/pulsedesk/` (ADR-0004).

### Repository
- GitHub: https://github.com/ui-mumtaz/angular-ai-engineer (public since 2026-12-20, branch `main`; commits use the GitHub noreply email). Secrets, reference videos and large media are git-ignored.

### Branches / tags
- `lab`: tag `intro` once the intro demo is verified. One tag per lesson after that (`lesson-01`, …).

### Outstanding issues
- PulseDesk AI has never run on the public internet, and never with the real Claude. Its README lists what is missing for real customers.
- An Anthropic key is assumed absent. Ask only when a lesson needs a live Claude call (L11 or L20 at the earliest).
- Re-verify OpenAI TTS before L26 (deprecations on 2027-01-06).
- Angular 22 requires TypeScript 6.0.x, while the npm `latest` TypeScript is 7.1.2. Pin the Angular client to Angular's supported range.
