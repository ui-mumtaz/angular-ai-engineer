/** Our server as a local program: `SUPPORT_USER=anna node --import tsx src/mcp/stdio.ts`. The program that starts it talks to it over stdin and stdout. */
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { ingest } from '../rag/ingest.js';
import { WordIndex } from '../rag/retriever.js';
import type { Audit } from '../tools/audit.js';
import { orderTools } from '../tools/orders.js';
import { findUser } from '../tools/who.js';
import { createSupportServer } from './server.js';

// Whoever starts this program decides who it works for. That's fine on your own computer, and nowhere else: lesson 24 has the version with tokens.
const who = findUser(process.env.SUPPORT_USER ?? '');
if (!who) { console.error('SUPPORT_USER has to name a known user, for example anna'); process.exit(1); }
const pages = await ingest(), help = new WordIndex(pages);
// stdout belongs to the protocol. Every log line goes to stderr.
const audit: Audit = (event) => console.error(`[audit] ${JSON.stringify(event)}`);
serveStdio(() => createSupportServer({ who, tools: orderTools, help, pages, audit }));
console.error(`[mcp] support-data is ready for ${who.userId}`);
