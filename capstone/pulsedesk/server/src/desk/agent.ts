import { z } from 'zod';
import type { AgentSpec } from '../agent/run-agent.js';
import type { AgentState } from '../agent/state.js';
import type { Approvals } from '../approvals/approvals.js';
import { requestRefund } from '../approvals/tool.js';
import { orderTools } from '../auth/orders.js';
import { assistantInstructions } from '../prompts/support-assistant.js';
import type { HybridIndex } from '../rag/hybrid.js';
import { lockAfterReading } from '../security/lock.js';
import { defineTool, type Tool } from '../tools/tool.js';
import type { Tickets } from './tickets.js';
import type { Pool } from 'pg';

export interface Parts { pool: Pool; index: Pick<HybridIndex, 'for'>; approvals: Approvals; tickets: Tickets }
export interface FoundPage { page: string; section: string; text: string; own?: true }

const searchHelp = (index: Parts['index']) => defineTool({
  name: 'search_help',
  description: 'Searches our help pages and the own documents of the customer, and returns up to 3 passages. Use it for every question about how something works, about rules, limits, prices, agreements or opening hours.',
  needs: 'help:read',
  input: z.object({ question: z.string().min(3).max(200).describe('One question in normal words, for example "How long can I get a refund?"') }),
  async run({ question }, { who }) { return { passages: (await index.for(who).search(question, 3)).map(({ passage: p }): FoundPage => ({ page: p.title, section: p.section, text: p.text, ...(p.own && { own: true }) })) }; },
});
const handOver = (tickets: Tickets) => defineTool({
  name: 'hand_over',
  description: 'Opens a ticket for a person in our support team, who answers later. Use it if the customer asks for a person, or if the other tools can not solve the problem. Not for refunds: use request_refund.',
  needs: 'handover:create', changes: true,
  input: z.object({ summary: z.string().trim().min(10).max(500).describe('What the customer wants, and what you already checked. No guesses.') }),
  // The model may write "wants a refund" for somebody who may not ask for one. So the person also gets the truth from our server.
  async run({ summary }, { who, requestId }) { return { request_id: await tickets.create(who, { source: 'assistant', text: summary, requestId, facts: { may_ask_for_refunds: who.can.has('refunds:request') } }), status: 'waiting_for_a_person' }; },
  ref: (out) => (out as { request_id?: string }).request_id,
});

const isOwn = (tool: string, out: unknown) => tool === 'search_help' && !!(out as { passages?: FoundPage[] }).passages?.some((p) => p.own);

/** Five tools: three read, two ask a person. No tool in here pays, deletes, or writes to anybody. */
export function supportAgent(parts: Parts, today: string, o: { onStopped?: (tool: string) => void; from?: AgentState; version?: number } = {}): AgentSpec {
  const tools: Tool[] = [searchHelp(parts.index), ...orderTools(parts.pool), requestRefund(parts.approvals), handOver(parts.tickets)];
  return {
    instructions: assistantInstructions(today, o.version), tools: lockAfterReading(tools, isOwn, o.onStopped, o.from?.steps),
    limits: { turns: 5, calls: 6, ms: 45_000, tokens: 25_000, maxOutputTokens: 1_500 },
    handover: (out) => (out as { request_id?: string } | null)?.request_id,
  };
}
