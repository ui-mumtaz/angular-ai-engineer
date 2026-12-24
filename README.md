# Angular AI Engineer — From Angular UI Lead to Full-Stack AI Engineer

Course workspace for the AI Learning Stack playlist: **Build Production-Grade GenAI, RAG and Agentic Applications with Angular**.

| Path | What |
|---|---|
| `00-MASTER-PROMPT.md` | Working rules for producing the course (provider strategy, verification, delivery standard) |
| `01-COURSE-PLAN.md` | 36 lessons / 12 modules, progress tracker, decisions, open issues |
| `adr/` | Architecture decision records |
| `research/` | Dated technology verification notes and reference-video notes |
| `lab/` | Course lab: Node + Express backend (OpenAI primary, Claude secondary) and Angular 22 client. See `lab/README.md` |
| `lessons/` | Per-lesson scripts, scene sources, thumbnails, packaging |
| `capstone/` | PulseDesk AI inspection notes (repo not yet provided) |

## Lessons
| # | Lesson | Folder | Code checkpoint | Status |
|---|---|---|---|---|
| 0 | Course intro | `lessons/L00-intro/` | `9322e51` | video done |
| 1 | The complete application stack | `lessons/L01-application-stack/` | `a660ba5` | video done |
| 2 | LLM fundamentals: tokens, context windows, inference, limits | `lessons/L02-llm-fundamentals/` | `5dafe97` | video done |
| 3 | OpenAI and Claude APIs: secure backend architecture and first integration | `lessons/L03-provider-integration/` | `a471bfe` | video done |
| 4 | System prompts, user prompts, context engineering and prompt versioning | `lessons/L04-prompts-and-context/` | `0435050` | video done |
| 5 | Structured outputs, JSON Schema and runtime validation | `lessons/L05-structured-outputs/` | `ee9ccb4` | video done |
| 6 | Provider abstraction: OpenAI first, Claude second | `lessons/L06-provider-abstraction/` | `4d5149b` | video done |
| 7 | Streaming with SSE: model, backend, Angular | `lessons/L07-streaming-sse/` | `4144faf` | video done |
| 8 | Angular AI chat interface with Signals and RxJS | `lessons/L08-angular-chat/` | `aa1eef3` | code and script done, video in production |
| 9 | History, cancellation, retries, loading and error states | `lessons/L09-history-retries/` | `907ab50` | code and script done, video in production |
| 10 | OpenAI function calling and tool contracts | `lessons/L10-function-calling/` | `0cf9f99` | code and script done, video in production |
| 11 | Claude tool use and provider-specific behavior | `lessons/L11-claude-tools/` | `3ce6d8f` | code and script done, video in production |
| 12 | Secure tools: permissions, safe repeats, audit log | `lessons/L12-secure-tools/` | `5820d6a` | code and script done, video in production |
| 13 | RAG architecture: search, answer, checked citations | `lessons/L13-rag-architecture/` | `966afbf` | code and script done, video in production |
| 14 | Chunks, metadata and embeddings: search by meaning | `lessons/L14-chunks-embeddings/` | `a6194be` | code and script done, video in production |
| 15 | PostgreSQL and pgvector: a real home for the search | `lessons/L15-pgvector/` | `3e5ab02` | code and script done, video in production |

## Quick start
```bash
git clone https://github.com/ui-mumtaz/angular-ai-engineer.git
cd angular-ai-engineer/lab/server
cp .env.example .env     # then add your own OPENAI_API_KEY
npm install && npm test  # 93 tests, no network, no keys
npm start                # API on http://localhost:3100
```

Provider keys are never committed: each developer puts their own key in `lab/server/.env` (see `.env.example`).
