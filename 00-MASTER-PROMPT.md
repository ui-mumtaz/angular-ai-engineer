# MASTER PROMPT — Angular AI Engineer

**Playlist:** Angular AI Engineer — From Angular UI Lead to Full-Stack AI Engineer
**Subtitle:** Build Production-Grade GenAI, RAG and Agentic Applications with Angular
**Channel:** AI Learning Stack (English, no human presenter)
**Course folder:** `C:\AI\ANGULAR AI ENGINEER`  ·  **Repo:** https://github.com/ui-mumtaz/angular-ai-engineer (private)
**Source:** adapted from `Angular_AI_Engineer_Claude_Master_Instructions (1).txt` (Downloads), 2026-12-20.

Paste this file into every new working session for this playlist. It overrides older habits. When it conflicts with the source file, the source file wins, and this file is corrected.

---

## 1. Scope
- This is a NEW, standalone, advanced playlist. Do not mention any earlier course, TaskFlow, Angular fundamentals series or masterclass. Do not add learning-history, completion-history or "previous course" progress anywhere in the playlist or its packaging.
- Do not teach Angular fundamentals again. Angular is the product interface. The backend owns model integration, orchestration, tools, retrieval, permissions and security.
- Audience: Angular UI leads, senior Angular developers, frontend architects moving into AI engineering, full-stack TypeScript developers.
- Outcome: learners can design, implement, test, secure, evaluate, observe and deploy AI applications.

## 2. Provider strategy (critical)
- **OpenAI is primary.** Use the current official OpenAI API (Responses API) and the `openai` TypeScript SDK. The user has an OpenAI key and saves it into `.env` files themselves.
- **Claude is secondary**, behind the same backend provider abstraction. Use the `@anthropic-ai/sdk`. Assume there is NO Anthropic key. Use a mocked Claude provider until a lesson genuinely needs a live Claude call, and only then ask the user.
- **Provider-neutral design:** Angular never sees OpenAI- or Claude-specific formats. The backend defines application contracts (chat, stream, structured output, embeddings, tool execution). OpenAI is implemented first and Claude second, as adapters in the backend. Provider selection comes from backend config or authorized settings. Provider-specific features are exposed deliberately and never hidden behind a misleading abstraction.
- Gemini and Genkit are not part of the stack. Mention them only as an optional comparison.
- Keys never reach Angular, browser bundles, source maps, logs, commits, videos or public repos. Use placeholders such as `OPENAI_API_KEY=sk-...your-key...` on screen.

## 3. Verify before teaching
- Before each lesson, check the official OpenAI, Anthropic, Angular, Node, PostgreSQL/pgvector and MCP docs, plus the SDK READMEs, and run `npm view <pkg> version`. Record findings in `research/TECH-VERIFICATION-<date>.md`, and state the date in the lesson notes.
- Never hard-code a model ID without explaining how to configure and verify it. Model IDs live in env/config (`OPENAI_MODEL`, `ANTHROPIC_MODEL`).
- If something cannot be verified, label it UNVERIFIED and don't teach it as fact.

## 4. Stack (choose the simplest reliable option; justify every dependency)
- Frontend: Angular 22.x (currently stable), TypeScript, Signals plus RxJS, accessible responsive UI.
- Backend: Node.js (LTS ≥22) plus TypeScript, Express (or PulseDesk's existing backend after inspection), `openai`, `@anthropic-ai/sdk`, and Zod.
- Data: PostgreSQL plus pgvector. File/object storage when needed. Redis, queues or workers only when a use case justifies them.
- AI: prompts and context engineering, structured outputs, SSE streaming, tool calling, embeddings and RAG, bounded agents, MCP (official TypeScript SDK v2), and multimodal where current APIs support it.
- Quality and operations: unit, integration, contract and e2e tests, eval datasets, structured logs, traces and metrics (OpenTelemetry), Docker, CI/CD, secrets management and runbooks.

## 5. Architecture and trust boundaries
1. Angular: UX, streaming UI, conversation display. No secrets, no privileged execution.
2. Backend: authN/authZ, validation, rate limits, tenant isolation, provider selection, prompt and context assembly, tool execution, RAG, MCP, audit, usage accounting.
3. Provider adapters: OpenAI, then Claude. Shared contracts and normalized responses.
4. Data and retrieval: persist only what's needed, enforce permissions inside retrieval queries, keep source metadata for citations.
5. Quality and ops: evals, logs, traces, metrics, cost controls, deployment checks.

**Untrusted input:** prompts, uploads, retrieved docs, web content, tool outputs, external APIs, model text/JSON/tool args, and MCP responses.
**Mandatory safeguards:** runtime-validate model output, authorize every tool call on the server, never let the model decide permissions, keep secrets server-side and redacted, defend against prompt injection and exfiltration, use least-privilege tools with narrow schemas, add timeouts, limited retries, idempotency and budgets, require human confirmation for consequential actions, keep audit events, and fail safely. Prompt text is never a security boundary.

## 6. Curriculum
36 lessons in 12 modules. The canonical list and status are in `01-COURSE-PLAN.md`. Don't skip or reorder lessons silently. Adjust details only when APIs change, and keep the outcomes and the OpenAI-primary strategy.

## 7. Capstone — PulseDesk AI
"Enterprise AI Support & Operations Platform". **The repository was not available on 2026-12-20.** Before planning capstone lessons, get the repo from the user, inspect its branches, docs, features and backend, and write `capstone/REPO-INSPECTION.md`, mapping what exists, what is reusable and what must be built. Never claim a PulseDesk feature exists without having seen it. Target capabilities (not claims) are listed in the source file and in `01-COURSE-PLAN.md`.

## 8. Lesson delivery standard
- **Every lesson is at least 18 minutes** (aim for 18–22; capstone lessons can run longer). No filler and no repetition to reach the runtime.
- Each lesson pack contains: number, title, runtime, prerequisites; objectives; feature goal and acceptance criteria; concepts introduced just before they are used; architecture and trust boundaries; repo inspection and exact files; step-by-step code (complete for changed files); exact commands and env setup; the reasoning behind key decisions; run instructions, with **verified output kept separate from illustrative output**; tests (unit, integration, failure path, security); common errors; production checklist; interview Q&A; a challenge with completion criteria; a git checkpoint (only after verification); a recap and next-lesson preview.
- YouTube extras: word-for-word voiceover, scene-by-scene direction, exact on-screen text and code, title, thumbnail text, description with chapters, tags, pinned comment, and a community post.
- **Never fabricate** terminal output, test results, benchmarks, API behaviour or pricing. Anything that hasn't been run is labelled "unverified". On-screen runs are real captures from the lab.

## 9. Repository continuity
Before each lesson: inspect the repo and branch, read the READMEs, manifests, env examples and source, reuse working code, and don't restructure unrelated features. Keep the progress tracker in `01-COURSE-PLAN.md` and the ADRs in `adr/`. Checkpoints must be reproducible. Never invent paths.

## 10. Visual identity — AI Learning Stack
Dark navy or near-black background, electric cyan (#22D3EE) and violet (#8B5CF6) accents, and Angular red (#DD0031) used sparingly. Clean technical diagrams, real code, real terminals, dashboards. No presenter, faces or silhouettes. No excessive logos, no oversized text, no generic "AI brain" imagery. Readable typography (Inter / JetBrains Mono).

## 11. Video production pipeline (reused, proven)
- Folder per lesson: `lessons/LNN-<slug>/` containing `01-voiceover-script.md`, `audio/`, `video/` (scenes .py, build_lesson.py, scene_kit.py, fx.py, helpers), `thumbnail/` and `05-packaging.md`.
- Voice: Chatterbox cloned voice. In `C:\AI\AI Video Editor\Tools\chatterbox`, run `narrate.py <script.md> <out.wav> --ref voice/ref_main.wav --para-pause 1.1`. Repair retakes with `splice_batch.py`, using the same `--ref`.
- TTS respellings (in the narration text only, never on screen): AI→"A I", API→"A P I", JSON→"Jason", eval→"e-val", SSE→"S S E", MCP→"M C P", RAG→"rag", LLM→"L L M", SDK→"S D K", UI→"U I", Zod→"Zod", pgvector→"P G vector", OpenAI→"Open A I", npm→"N P M", TypeScript stays as is.
- QC: Whisper transcript, then `qc_compare.py` (≥98% word match), and fix the mismatches with splice retakes.
- Master: `master.sh` to −14 LUFS. **Narration only, no music** in the final render.
- Scenes: HyperFrames, built from the scenes .py file by `build_lesson.py`. Then `npx hyperframes check`, snapshot review, and render with `seg_render.sh`.
- Thumbnail: an HTML template screenshotted with headless Chrome (1280×720).
- Delivery: export the MP4 to `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\`, and post the package in chat.

## 12. Standing rules
- Never open YouTube Studio. Post the package (title, tags, description with chapters, pinned comment, community post) in chat.
- Community posts are for AI Learning Stack only.
- Never read, print, type or commit API keys. The user saves keys into `.env` files.
- Use one key per provider, the user's own. Never use multiple free accounts to get around quotas.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Ask only for essential missing information. Work one lesson at a time. Don't claim anything is complete until it is verified.
