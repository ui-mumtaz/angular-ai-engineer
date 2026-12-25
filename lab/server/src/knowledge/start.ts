import type { Router } from 'express';
import type { AiProvider } from '../ai/contract.js';
import type { AppConfig } from '../config.js';
import { connect, migrate } from '../db/db.js';
import { OpenAiEmbedder } from '../rag/embed.js';
import { PgIndex } from '../rag/pg-index.js';
import { Documents } from './documents.js';
import { knowledgeRoutes } from './routes.js';

/** Puts the parts together. Without a key for the embeddings, there is no knowledge base, and the rest of the server still works. */
export async function startKnowledge(config: AppConfig, provider: AiProvider): Promise<Router | undefined> {
  if (!config.OPENAI_API_KEY) return undefined;
  const pool = connect(), index = new PgIndex(pool, new OpenAiEmbedder(config.OPENAI_API_KEY.reveal()));
  pool.on('error', (e) => console.error(`[db] lost a connection: ${e.message}`)); // without this line, a database restart ends our server, too
  try { const fresh = await migrate(pool); if (fresh.length) console.log(`[db] new migrations: ${fresh.join(', ')}`); }
  catch (e) { console.error(`[db] not ready: ${(e as { code?: string }).code ?? (e as Error).message}. Start it with: docker compose up -d --wait`); }
  return knowledgeRoutes(provider, new Documents(pool, index), index);
}
