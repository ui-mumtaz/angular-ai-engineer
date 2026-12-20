# ADR-0001: Course lab first, PulseDesk AI as capstone

**Status:** Accepted, 2026-12-20

## Context
The playlist needs real code and real runs from Lesson 1 onward. The PulseDesk AI repository is the planned capstone, but it was not available on 2026-12-20, and the master instructions forbid assuming any of its features.

## Decision
Lessons 1–33 build a small, purpose-built course lab (`lab/`): a Node/TypeScript backend plus an Angular 22 client with a support-desk domain. Lessons 34–36 move the lab's modules into PulseDesk AI, after `capstone/REPO-INSPECTION.md` maps the repo's real features.

## Consequences
- Every lesson can be recorded and verified without the capstone repo.
- The lab's module boundaries (`ai/`, `rag/`, `tools/`, `mcp/`, `agents/`, `evals/`) must stay portable.
- Capstone lessons may change once the real repo has been inspected.
