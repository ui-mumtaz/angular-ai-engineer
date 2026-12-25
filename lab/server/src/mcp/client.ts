import { createHash } from 'node:crypto';
import { Client, type Transport } from '@modelcontextprotocol/client';
import { z } from 'zod';
import type { Tool } from '../tools/tool.js';
import type { Permission } from '../tools/who.js';
import { REQUEST_ID } from './server.js';

type Definition = Awaited<ReturnType<Client['listTools']>>['tools'][number];

/** One tool that a person has read and approved. Everything that decides something is written here, by us, and not by the server. */
export interface Approved {
  tool: string;
  /** Which of our permissions a user needs. The server doesn't know our permissions. */
  needs: Permission;
  /** Does it change something? Never copied from the server's own hint. */
  changes?: true;
  /** The definition that was read. One changed letter in it, and the tool is gone until somebody has read it again. */
  fingerprint: string;
}

export interface McpSource {
  /** Our own short name for it. It becomes a part of every tool name, so two servers can't take each other's names. */
  name: string;
  /** Makes the connection for one user, with this user's token. Never share it between users. */
  transport: () => Transport;
  approved: readonly Approved[];
}

export type Refusal = { tool: string; why: 'not_approved' | 'changed' | 'missing' | 'twice' | 'schema' } | { tool: '*'; why: 'unavailable' };

const sorted = (v: unknown): unknown => (Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, sorted(x)])) : v);
/** Name, texts, schemas and hints: everything that the model could read, and everything that we have read. */
export const fingerprint = (d: Definition) => createHash('sha256').update(JSON.stringify(sorted(d))).digest('hex').slice(0, 32);

/**
 * The server's JSON Schema as a Zod schema of ours. Every object gets closed: a field that nobody described never leaves our house,
 * and the strict mode of our providers wants it too. A field that is optional doesn't fit into that mode: such a tool needs a schema of our own.
 */
export function closedInput(schema: unknown): z.ZodType {
  const close = (v: any): any => {
    if (!v || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map(close);
    const o = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'properties' ? Object.fromEntries(Object.entries(x as object).map(([n, p]) => [n, close(p)])) : close(x)]));
    if (v.type !== 'object') return o;
    const open = Object.keys(v.properties ?? {}).filter((k) => !(v.required ?? []).includes(k));
    if (open.length || v.additionalProperties) throw new TypeError(`optional or free fields: ${open.join(', ') || '(any)'}`);
    return { ...o, additionalProperties: false };
  };
  return z.fromJSONSchema(close(schema));
}

class McpToolError extends Error { constructor(name: string) { super(name); this.name = name; } }

/**
 * Turns the approved tools of an MCP server into normal tools of our application. After that, `runTool` treats them like our own:
 * permission, schema, timeout, once-only and audit log. The server's list is a suggestion. Ours decides.
 */
export async function openMcpTools({ name, transport, approved }: McpSource, { log = (line: string) => console.warn(line), connectMs = 10_000, maxChars = 8_000 } = {}) {
  const client = new Client({ name: 'support-backend', version: '1.0.0' }, { versionNegotiation: { mode: 'auto' } }); // it can't be asked for anything: we declare no capability
  let offered: Definition[];
  try {
    await client.connect(transport(), { timeout: connectMs });
    offered = (await client.listTools(undefined, { timeout: connectMs })).tools;
  } catch (err) {
    // One server that is down must not take the whole assistant with it.
    log(`[mcp] ${name} unavailable: ${(err as Error)?.name}`);
    await client.close().catch(() => {});
    return { tools: [] as Tool[], refused: [{ tool: '*', why: 'unavailable' }] as Refusal[], close: async () => {} };
  }

  const refused: Refusal[] = offered.filter((d) => !approved.some((a) => a.tool === d.name)).map((d) => ({ tool: d.name, why: 'not_approved' }));
  const tools = approved.flatMap((a): Tool[] => {
    const same = offered.filter((d) => d.name === a.tool), [found] = same;
    if (!found) { refused.push({ tool: a.tool, why: 'missing' }); return []; }
    if (same.length > 1) { refused.push({ tool: a.tool, why: 'twice' }); return []; }
    if (fingerprint(found) !== a.fingerprint) { refused.push({ tool: a.tool, why: 'changed' }); return []; }
    let input: z.ZodType;
    try { input = closedInput(found.inputSchema); } catch { refused.push({ tool: a.tool, why: 'schema' }); return []; }
    return [{
      name: `${name}_${a.tool}`, description: found.description ?? '', needs: a.needs, ...(a.changes && { changes: true as const }),
      input,
      async run(args, ctx) {
        const r = await client.callTool({ name: a.tool, arguments: args as Record<string, unknown>, _meta: { [REQUEST_ID]: ctx.requestId } }, { signal: ctx.signal });
        if (r.isError) throw new McpToolError('McpToolFailed'); // its message comes from outside: neither the model nor our log gets it
        const text = (r.content as { type: string; text?: string }[]).map((c) => (c.type === 'text' ? c.text : '')).join('\n');
        if (text.length > maxChars) throw new McpToolError('McpResultTooLong');
        try { return JSON.parse(text); } catch { return { text }; }
      },
    }];
  });
  for (const r of refused) log(`[mcp] ${name}: ${r.tool} refused, ${r.why}`);
  return { tools, refused, close: () => client.close() };
}
