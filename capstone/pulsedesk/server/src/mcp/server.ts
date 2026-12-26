import { randomUUID } from 'node:crypto';
import { McpServer, ResourceNotFoundError, ResourceTemplate } from '@modelcontextprotocol/server';
import { z } from 'zod';
import type { Passage } from '../rag/ingest.js';
import type { Retriever } from '../rag/retriever.js';
import type { Audit } from '../tools/audit.js';
import { Once } from '../tools/once.js';
import { runTool, toolsFor, type Tool } from '../tools/tool.js';
import type { Who } from '../tools/who.js';

/** The caller may send the id of its own request along, so both audit logs can be read together. It's for the log only: anybody can write anything in there. */
export const REQUEST_ID = 'com.example.support/request-id';
const requestIdOf = (meta: Record<string, unknown> | undefined) => { const id = meta?.[REQUEST_ID]; return typeof id === 'string' && /^[\w-]{1,64}$/.test(id) ? id : randomUUID(); };

export interface SupportServer {
  /** One server object belongs to one user. It never asks anybody who they are: whoever builds it has to know. */
  who: Who;
  tools: readonly Tool[];
  /** Only what this user may read. In lesson 18 the search learns about permissions, and it fits in here. */
  help: Retriever;
  pages: readonly Passage[];
  audit: Audit;
  toolMs?: number;
}

const found = z.object({ passages: z.array(z.object({ uri: z.string(), title: z.string(), section: z.string(), text: z.string() })) });

/** Our support data for any program that speaks MCP. A thin layer: permissions, limits and the audit log are the ones from lesson 12. */
export function createSupportServer({ who, tools, help, pages, audit, toolMs = 10_000 }: SupportServer): McpServer {
  const server = new McpServer({ name: 'support-data', version: '1.0.0' }, {
    instructions: 'Orders belong to the signed-in customer. Help pages are public. This server only reads: it cannot change anything.',
  });

  // Nothing that changes something: a retry gets a new message id here, so our "only once" from lesson 12 could not recognize it.
  for (const tool of toolsFor(who, tools).filter((t) => !t.changes)) {
    server.registerTool(tool.name, { description: tool.description, inputSchema: tool.input as z.ZodObject, annotations: { readOnlyHint: true, openWorldHint: false } }, async (args, ctx) => {
      const { outcome, result } = await runTool(tools, { id: String(ctx.mcpReq.id), name: tool.name, arguments: JSON.stringify(args) }, { who, requestId: requestIdOf(ctx.mcpReq._meta), signal: ctx.mcpReq.signal, once: new Once(), audit }, toolMs);
      return { content: [{ type: 'text', text: result.output }], ...(outcome !== 'ok' && { isError: true }) };
    });
  }

  server.registerTool('search_help', {
    description: 'Searches the public help pages and returns up to 3 passages with their address. Use it for questions about how the product works, prices, refunds and support hours. For the orders of a customer, use list_orders.',
    inputSchema: z.object({ question: z.string().trim().min(3).max(300).describe('The question in the words of the customer') }),
    outputSchema: found, // the client gets data that it can check, and not only text
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async ({ question }, ctx) => {
    const hits = await help.search(question, 3);
    const output = { passages: hits.map(({ passage: p }) => ({ uri: `help://${p.file.replace(/\.md$/, '')}`, title: p.title, section: p.section, text: p.text })) };
    audit({ at: new Date().toISOString(), requestId: requestIdOf(ctx.mcpReq._meta), userId: who.userId, customerId: who.customerId, tool: 'search_help', outcome: 'ok', changes: false });
    return { content: [{ type: 'text', text: JSON.stringify(output) }], structuredContent: output };
  });

  /** The same pages as data: here the application decides what it reads, and no model has to ask for it. */
  const names = [...new Set(pages.map((p) => p.file.replace(/\.md$/, '')))];
  const titleOf = (name: string) => pages.find((p) => p.file === `${name}.md`)!.title;
  server.registerResource('help-page', new ResourceTemplate('help://{page}', { list: () => ({ resources: names.map((n) => ({ uri: `help://${n}`, name: titleOf(n), mimeType: 'text/markdown' })) }) }),
    { title: 'Help page', description: 'One complete help page', mimeType: 'text/markdown' },
    async (uri, { page }) => {
      // Never a path from the name: we only look into the list of pages that we have loaded.
      if (!names.includes(String(page))) throw new ResourceNotFoundError(uri.href);
      const text = pages.filter((p) => p.file === `${page}.md`).map((p) => `## ${p.section}\n${p.text}`).join('\n\n');
      return { contents: [{ uri: uri.href, mimeType: 'text/markdown', text: `# ${titleOf(String(page))}\n\n${text}` }] };
    });
  return server;
}
