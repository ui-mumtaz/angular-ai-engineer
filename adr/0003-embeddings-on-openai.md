# ADR-0003: Embeddings stay on OpenAI for both chat providers

**Status:** Accepted, 2026-12-20

## Context
Anthropic's docs state that it does not offer an embedding model and recommend Voyage AI. Adding Voyage would add a third provider and key.

## Decision
RAG uses OpenAI `text-embedding-3-small` (1536 dimensions) for ingestion and queries, whichever chat provider generates the answer. The embedding model and dimension are stored with each vector.

## Consequences
- One embedding space, and switching chat providers doesn't require re-indexing.
- Switching embedding models later requires a re-embedding migration, which the stored model and dimension metadata make detectable.
