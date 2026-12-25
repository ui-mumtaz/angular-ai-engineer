import type { Request, Router } from 'express';
import type { AiProvider } from '../ai/contract.js';
import type { AppConfig } from '../config.js';
import { connect, migrate } from '../db/db.js';
import { OpenAiEmbedder } from '../rag/embed.js';
import { HybridIndex } from '../rag/hybrid.js';
import { ModelReranker } from '../rag/hybrid-rerank.js';
import { PgIndex } from '../rag/pg-index.js';
import { findUser, type Who } from '../tools/who.js';
import { Documents } from './documents.js';
import { knowledgeRoutes } from './routes.js';

/** Puts the parts together. Without a key for the embeddings, there is no knowledge base, and the rest of the server still works. */
export async function startKnowledge(config: AppConfig, provider: AiProvider, whoIs: (req: Request) => Who | undefined = () => findUser(config.DEMO_USER ?? '')): Promise<Router | undefined> {
  if (!config.OPENAI_API_KEY) return undefined;
  const pool = connect(), embedder = new OpenAiEmbedder(config.OPENAI_API_KEY.reveal()), index = new PgIndex(pool, embedder);
  const search = new HybridIndex(pool, embedder, { reranker: new ModelReranker(provider), onProblem: (p) => console.error(`[search] weaker result: ${p}`) });
  pool.on('error', (e) => console.error(`[db] lost a connection: ${e.message}`)); // without this line, a database restart ends our server, too
  try { const fresh = await migrate(pool); if (fresh.length) console.log(`[db] new migrations: ${fresh.join(', ')}`); }
  catch (e) { console.error(`[db] not ready: ${(e as { code?: string }).code ?? (e as Error).message}. Start it with: docker compose up -d --wait`); }
  return knowledgeRoutes(provider, new Documents(pool, index), search, whoIs);
}
