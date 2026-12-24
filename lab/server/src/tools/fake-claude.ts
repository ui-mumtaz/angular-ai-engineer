/**
 * A simulated Claude: real Anthropic SDK, fake network. It checks every request against rules from the public documentation
 * (handle-tool-calls, parallel-tool-use, thinking with tool use, schema rules). It proves our requests, not Claude's behavior.
 */
import { ClaudeProvider } from '../ai/claude.provider.js';

type Block = Record<string, any>;
export interface Round { content: Block[]; stop?: string }

let ids = 0;
export const thinks = (signature = 'sig_1'): Block => ({ type: 'thinking', thinking: '', signature });
export const wants = (name: string, input: object): Block => ({ type: 'tool_use', id: `toolu_${++ids}`, name, input, caller: { type: 'direct' } });
export const says = (text: string): Block => ({ type: 'text', text, citations: null });

const LIMITS = ['minimum', 'maximum', 'exclusiveMinimum', 'exclusiveMaximum', 'multipleOf'];
const limitsIn = (o: unknown): string[] => (o && typeof o === 'object' ? Object.entries(o).flatMap(([k, v]) => [...(LIMITS.includes(k) && typeof v === 'number' ? [k] : []), ...limitsIn(v)]) : []);

export interface Problem { effect: 'HTTP 400' | 'no error, worse answers'; rule: string }

/** The first documented rule that this request breaks, or undefined. `sentByModel`: what our fake answered before. */
export function findProblem(body: Block, sentByModel: Block[][] = []): Problem | undefined {
  const refused = (rule: string): Problem => ({ effect: 'HTTP 400', rule });
  const quiet = (rule: string): Problem => ({ effect: 'no error, worse answers', rule });
  for (const t of body.tools ?? []) {
    const bad = t.strict ? limitsIn(t.input_schema) : [];
    if (bad.length) return refused(`strict tool ${t.name}: "${bad[0]}" is not supported`);
  }
  let later: Problem | undefined; // an error is more important than a quiet problem
  const messages: Block[] = body.messages;
  for (const [i, m] of messages.entries()) {
    if (m.role !== 'assistant' || !Array.isArray(m.content)) continue;
    const calls: string[] = m.content.filter((b: Block) => b.type === 'tool_use').map((b: Block) => b.id);
    if (!calls.length) continue;
    const end = messages.findIndex((x, j) => j > i && x.role !== 'user');
    const replies = messages.slice(i + 1, end < 0 ? undefined : end).map((x): Block[] => (Array.isArray(x.content) ? x.content : [{ type: 'text' }]));
    const all = replies.flat();
    if (calls.some((id) => !all.some((b) => b.type === 'tool_result' && b.tool_use_id === id))) return refused('every tool_use needs its tool_result right after it');
    if (all.findIndex((b) => b.type === 'text') >= 0 && all.findIndex((b) => b.type === 'text') < all.findLastIndex((b) => b.type === 'tool_result')) return refused('tool_result blocks come first, text after them');
    if (replies.filter((r) => r.some((b) => b.type === 'tool_result')).length > 1) later ??= quiet('all results belong in one message, or Claude learns to call one tool at a time');
    const original = sentByModel.find((c) => c.some((b) => calls.includes(b.id)));
    if (original && JSON.stringify(original) !== JSON.stringify(m.content)) later ??= quiet("the model's message was changed, so it loses the reasoning behind its calls");
  }
  return later;
}

export function fakeClaude(rounds: Round[], onRequest?: (body: Block) => void) {
  const sent: Block[] = [];
  const fetch = (async (_url: unknown, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    sent.push(body); onRequest?.(body);
    const problem = findProblem(body, rounds.map((r) => r.content));
    if (problem?.effect === 'HTTP 400') return Response.json({ type: 'error', error: { type: 'invalid_request_error', message: `(simulated) ${problem.rule}` } }, { status: 400 });
    const r = rounds[Math.min(sent.length, rounds.length) - 1]!;
    const stop = r.stop ?? (r.content.some((b) => b.type === 'tool_use') ? 'tool_use' : 'end_turn');
    return Response.json({ id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-simulated', content: r.content, stop_reason: stop, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 5 } });
  }) as unknown as typeof globalThis.fetch;
  return { sent, provider: new ClaudeProvider('claude-simulated', 'test-key', { fetch, maxRetries: 0 }) };
}
