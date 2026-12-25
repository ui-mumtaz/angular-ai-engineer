import { z } from 'zod';
import type { Hit } from '../rag/retriever.js';
import { getOrder, orderTools } from '../tools/orders.js';
import { defineTool } from '../tools/tool.js';
import type { Who } from '../tools/who.js';
import { runAgent, type AgentProvider, type AgentSpec, type RunOptions } from './run-agent.js';
import type { AgentState } from './state.js';

/** What a person in the support team gets. `facts` come from our server. `summary` was written by a model: useful, but not checked. */
export interface DeskRequest {
  kind: 'refund' | 'question';
  customerId: string;
  userId: string;
  summary: string;
  facts?: Record<string, unknown>;
}
/** Where requests for people go. Here it's a list in memory; a real team has a ticket system. Nobody decides anything in here. */
export interface Desk { add(request: DeskRequest): Promise<string> }
export class MemoryDesk implements Desk {
  readonly requests: (DeskRequest & { id: string })[] = [];
  async add(r: DeskRequest) { const id = `REQ-${this.requests.length + 1}`; this.requests.push({ id, ...r }); return id; }
}

export interface SupportDeps {
  /** The search gets `who`, so it can leave out what this customer may not read. */
  search(question: string, limit: number, who: Who): Promise<Hit[]>;
  desk: Desk;
  /** The date comes from our server, for example "2026-12-25". A model doesn't know it. */
  today: string;
}
const DAY = 24 * 60 * 60 * 1000;
const waiting = (request_id: string) => ({ request_id, status: 'waiting_for_a_person', note: 'Nothing is decided and no money was sent.' });

const instructions = (today: string) => `You are the support agent of a SaaS product. Today is ${today}.
Your job: questions about our product, and about the orders of the signed-in customer. For anything else, say in one sentence that you can't help with it.
Facts come only from the tools. Rules, prices and how-to steps come from search_help, never from your memory. If the help pages don't answer it, offer to ask a person.
You never decide about money. For a refund, use request_refund, and only if the customer clearly asks for it. A person decides later, so never say that a refund is approved or paid.
Use hand_over when the customer asks for a person, or when you can't solve it with your tools.
Answer in at most 5 short sentences.`;

export function supportAgent({ search, desk, today }: SupportDeps): AgentSpec {
  const searchHelp = defineTool({
    name: 'search_help',
    description: 'Searches our help pages and returns up to 3 passages. Use it for every question about how something works, about rules, limits, prices or opening hours.',
    needs: 'help:read',
    input: z.object({ question: z.string().min(3).max(200).describe('One question in normal words, for example "How long can I get a refund?"') }),
    async run({ question }, { who }) { return { passages: (await search(question, 3, who)).map(({ passage: p }) => ({ page: p.title, section: p.section, text: p.text })) }; },
  });
  const requestRefund = defineTool({
    name: 'request_refund',
    description: 'Sends a refund request for one order to a person, who decides later. It does not refund anything. Use it only if the customer clearly asks for a refund and the order is known. Never use it for a question about refunds.',
    needs: 'refunds:request', changes: true,
    input: z.object({ order_id: z.string().regex(/^ORD-\d{4}$/).describe('Order number, for example ORD-1234'), reason: z.string().max(300).describe('The reason in the words of the customer, or "not given"') }),
    async run({ order_id, reason }, ctx) {
      const order = await getOrder.run({ order_id }, ctx) as { item?: string; status?: string; date?: string }; // only orders of this customer
      if (!order.date) return { error: 'order_not_found' };
      if (order.status === 'refunded') return { error: 'already_refunded' };
      // The rule from our help page, as code: 14 days, and 30 days for yearly plans.
      const limit_days = /1 year/.test(order.item!) ? 30 : 14, days = Math.floor((Date.parse(today) - Date.parse(order.date)) / DAY);
      if (days > limit_days) return { error: 'outside_time_limit', paid_on: order.date, days_ago: days, limit_days };
      return waiting(await desk.add({ kind: 'refund', customerId: ctx.who.customerId, userId: ctx.who.userId, summary: reason, facts: { ...order, days_ago: days, limit_days } }));
    },
    ref: (out) => (out as { request_id?: string }).request_id,
  });
  const handOver = defineTool({
    name: 'hand_over',
    description: 'Sends the conversation to a person in our support team, who answers later. Use it if the customer asks for a person, or if the other tools can not solve the problem. Not for refunds that request_refund can send.',
    needs: 'handover:create', changes: true,
    input: z.object({ summary: z.string().min(10).max(500).describe('What the customer wants, and what you already checked. No guesses.') }),
    // The model may write "wants a refund" for somebody who may not ask for one. So the person also gets the truth from our server.
    async run({ summary }, { who }) { return waiting(await desk.add({ kind: 'question', customerId: who.customerId, userId: who.userId, summary, facts: { may_ask_for_refunds: who.can.has('refunds:request') } })); },
    ref: (out) => (out as { request_id?: string }).request_id,
  });
  return { instructions: instructions(today), tools: [searchHelp, ...orderTools, requestRefund, handOver], handover: (out) => (out as { request_id?: string } | null)?.request_id };
}

export interface SupportAnswer { text: string; /** Written by our code, never by the model. */ status?: string; state: AgentState }
const status = (id: string) => `Request ${id} is waiting for a person. Nothing is decided yet.`;

/** One question for the support agent. `run` can be replaced by one that saves every step. */
export async function askSupport(provider: AgentProvider, deps: SupportDeps, who: Who, question: string, o: RunOptions & Pick<AgentSpec, 'limits'> & { run?: typeof runAgent } = {}): Promise<SupportAnswer> {
  return settle(await (o.run ?? runAgent)(provider, { ...supportAgent(deps), ...(o.limits && { limits: o.limits }) }, who, question, o), deps, who);
}

/** If the run didn't reach a real end, our code hands it over: the model can't forget that. */
export async function settle(state: AgentState, deps: Pick<SupportDeps, 'desk'>, who: Who): Promise<SupportAnswer> {
  const unclear = state.trace.filter((t) => t.outcome === 'unknown_result').map((t) => t.name).join(', ');
  if (unclear && state.stop !== 'canceled') { // the model was told "it may have worked", and in a real run it wrote "I've sent it". So its text isn't shown
    const id = await deps.desk.add({ kind: 'question', customerId: who.customerId, userId: who.userId, summary: state.goal.slice(0, 500), facts: { stopped: state.stop, maybe_done: unclear } });
    return { text: 'Something went wrong, and I am not sure if your request arrived. A person will check it. Please do not send it again.', status: status(id), state };
  }
  if (state.stop === 'answered' || state.stop === 'canceled') return { text: state.text, state };
  if (state.handover) return { text: state.stop === 'handed_over' ? state.text : 'I could not finish my answer, but your request was sent.', status: status(state.handover), state };
  const open = state.pending?.calls.map((c) => c.name).join(', ');
  const id = await deps.desk.add({ kind: 'question', customerId: who.customerId, userId: who.userId, summary: state.goal.slice(0, 500), facts: { stopped: state.stop, tools: state.trace.map((t) => `${t.name}: ${t.outcome}`), ...(open && { maybe_done: open }) } });
  return { text: 'I could not solve this on my own, so I sent it to our support team.', status: status(id), state };
}
