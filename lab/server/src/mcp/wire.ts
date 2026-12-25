import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';

export const PROTOCOL = '2026-07-28';
export interface Message { jsonrpc: '2.0'; id?: number | string; method?: string; params?: Record<string, unknown>; result?: any; error?: { code: number; message: string; data?: unknown } }
export interface Seen { way: 'out' | 'in' | 'noise' | 'log'; line: string }

/** What every request has to carry since revision 2026-07-28. There is no handshake that could remember it. */
export const envelope = (capabilities: object = {}, version = PROTOCOL) => ({
  'io.modelcontextprotocol/protocolVersion': version,
  'io.modelcontextprotocol/clientInfo': { name: 'by-hand', version: '1.0.0' },
  'io.modelcontextprotocol/clientCapabilities': capabilities,
});

/**
 * MCP over stdio without any SDK, only to see what's going on: start a program, write one line of JSON, read one line of JSON.
 * For real work, use the official client. This one knows no cancelling, no subscriptions and no HTTP.
 */
export function openWire(command: string, args: string[], { onLine, timeoutMs = 10_000 }: { onLine?: (s: Seen) => void; timeoutMs?: number } = {}) {
  // The program gets no copy of our environment: our keys are in there.
  const child = spawn(command, args, { stdio: 'pipe', env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot } });
  const waiting = new Map<number, { done: (m: Message) => void; fail: (e: Error) => void }>();
  let ids = 0, over: Error | undefined;
  const end = (why: string) => { over ??= new Error(why); for (const w of waiting.values()) w.fail(over); waiting.clear(); };
  child.on('error', (e) => end(`the server did not start: ${e.message}`));
  child.on('exit', (code) => end(`the server ended with code ${code}`));
  child.stdin.on('error', () => {}); // it ended while we were writing: `exit` tells the story
  createInterface({ input: child.stderr }).on('line', (line) => onLine?.({ way: 'log', line }));
  createInterface({ input: child.stdout }).on('line', (line) => {
    let m: Message | undefined;
    try { m = JSON.parse(line); } catch { /* not a message */ }
    if (m?.jsonrpc !== '2.0') return onLine?.({ way: 'noise', line });
    onLine?.({ way: 'in', line });
    const w = waiting.get(m.id as number); // the id says which question this answers: the order can be different
    if (w) { waiting.delete(m.id as number); w.done(m); }
  });
  return {
    async send(method: string, params: Record<string, unknown> = {}, meta: object | null = envelope()): Promise<Message> {
      if (over) throw over;
      const id = ++ids;
      const line = JSON.stringify({ jsonrpc: '2.0', id, method, params: { ...params, ...(meta && { _meta: meta }) } });
      onLine?.({ way: 'out', line });
      let timer: NodeJS.Timeout | undefined;
      try {
        return await new Promise<Message>((done, fail) => {
          waiting.set(id, { done, fail });
          timer = setTimeout(() => { waiting.delete(id); fail(new Error(`no answer to ${method} after ${timeoutMs} ms`)); }, timeoutMs);
          child.stdin.write(`${line}\n`);
        });
      } finally { clearTimeout(timer); }
    },
    /** Closing its input is the normal way to end a stdio server. The kill is for the ones that don't listen. */
    async close() {
      if (child.exitCode !== null || child.pid === undefined) return;
      const gone = new Promise((r) => child.once('exit', r));
      child.stdin.end();
      const kill = setTimeout(() => child.kill(), 2000);
      await gone; clearTimeout(kill);
    },
  };
}
