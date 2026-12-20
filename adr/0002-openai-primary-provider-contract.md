# ADR-0002: OpenAI Responses API primary, Claude secondary behind one provider contract

**Status:** Accepted, 2026-12-20

## Context
The course strategy is OpenAI first and Claude second. OpenAI recommends the Responses API for new apps. Claude uses the Messages API, which has different request and stream formats. Angular must never depend on either format, and no Anthropic key exists yet.

## Decision
The backend defines an application-level `AiProvider` contract (`generateStructured`, `streamText`, and later `callTools` and `embed`), plus normalized stream events (`delta`, `done`, `error`). `OpenAiProvider` uses `client.responses.*`. `ClaudeProvider` uses `client.messages.*`. `MockClaudeProvider` is selected when `AI_PROVIDER=claude` and no `ANTHROPIC_API_KEY` is set, and it is clearly labelled as a mock in responses and logs. Model IDs come from env (`OPENAI_MODEL`, `ANTHROPIC_MODEL`).

## Consequences
- Provider switching is a backend config change, and the Angular code doesn't change.
- Provider-specific features (for example, reasoning settings and prompt caching) are added as explicit, optional capabilities, not hidden.
- Contract tests run against a fake provider, so CI needs no keys.
