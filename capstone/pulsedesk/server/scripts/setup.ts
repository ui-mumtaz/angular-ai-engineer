/** Prepares a database: tables, demo data, and our help pages. Can run again: only changed pages cost something. Usage: npm run setup */
import { loadConfig } from '../src/config.js';
import { seedDemo } from '../src/auth/seed.js';
import { connect, migrate } from '../src/db/db.js';
import { PUBLIC } from '../src/rag/access.js';
import { OpenAiEmbedder } from '../src/rag/embed.js';
import { ingest } from '../src/rag/ingest.js';
import { PgIndex } from '../src/rag/pg-index.js';

const c = loadConfig(), pool = connect(c.DATABASE_URL.reveal());
try {
  console.log('new migrations:', (await migrate(pool)).join(', ') || 'none');
  await seedDemo(pool); console.log('demo users: anna, ben (Alder Studio), cara (Birch Logistics), dana, eli (our team)');
  const index = new PgIndex(pool, new OpenAiEmbedder(c.OPENAI_API_KEY!.reveal())), pages = Map.groupBy(await ingest(), (p) => p.file);
  let changed = 0, tokens = 0;
  for (const [file, passages] of pages) { const r = await index.save(file, passages, PUBLIC); changed += +r.changed; tokens += r.tokens; }
  console.log(`help pages: ${pages.size}, changed: ${changed}, tokens for the embeddings: ${tokens}`);
} finally { await pool.end(); }
