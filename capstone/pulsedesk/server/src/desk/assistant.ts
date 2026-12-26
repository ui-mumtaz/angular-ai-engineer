import { randomUUID } from 'node:crypto';
import type { RunOptions } from '../agent/run-agent.js';
import { PgRuns, resumeOne, savedRun, type Reply, type SavedRun } from '../agent/run-store.js';
import type { AgentState } from '../agent/state.js';
import type { DeskAi } from '../ai/desk-ai.js';
import type { Accounts } from '../auth/sessions.js';
import { onlyOurLinks } from '../security/links.js';
import { logEvent } from '../telemetry/log.js';
import { inSpan } from '../telemetry/telemetry.js';
import type { Audit } from '../tools/audit.js';
import type { Who } from '../tools/who.js';
import { supportAgent, type FoundPage, type Parts } from './agent.js';
import type { AnswerDetail, Conversations, MessageView } from './conversations.js';
import { ticketNumber } from './tickets.js';

const AGENT = 'support';
/** What the customer reads while the agent works. Our words: the names of our tools stay inside. */
const STEPS: Record<string, string> = { search_help: 'Reading the help pages', get_order: 'Looking at your order', list_orders: 'Looking at your orders', request_refund: 'Sending your refund request', hand_over: 'Asking our team' };
export const today = () => new Date().toISOString().slice(0, 10);

export class Assistant {
  constructor(private readonly ai: DeskAi, private readonly parts: Parts, private readonly conversations: Conversations, private readonly accounts: Accounts,
    private readonly runs: PgRuns, private readonly audit: Audit, private readonly hosts: readonly string[]) {}

  /**
   * One question, from the model to the finished message in the database. Leaving the page doesn't stop it: the answer waits in the conversation.
   * The text is checked before anybody sees it. That's why it arrives in one piece: a word on the screen can't be taken back.
   */
  async answer(who: Who, reply: Reply, question: string, onStep: (label: string) => void = () => {}, o: Pick<RunOptions, 'retry'> = {}): Promise<MessageView> {
    return inSpan('assistant.answer', { 'app.feature': 'assistant' }, async (span) => {
      const history = await this.conversations.history(who, reply.conversationId, reply.requestId), id = randomUUID();
      const spec = { ...supportAgent(this.parts, today(), { onStopped: (tool) => logEvent('warn', 'change_locked', { feature: tool }) }), history };
      const state = await savedRun(this.runs, AGENT, reply, id)(this.ai.for(who, 'assistant'), spec, who, question, {
        ...o, audit: this.audit, onEvent: (e) => { if (e.type === 'asked') for (const c of e.calls) onStep(STEPS[c.name] ?? 'Working on it'); },
      });
      span.setAttributes({ 'app.stop': state.stop, 'app.turns': state.turns, 'app.calls': state.trace.length });
      return this.deliver(who, id, reply, state);
    });
  }

  /** Turns the end of a run into a message. If the run didn't reach a real end, our code opens a ticket: the model can't forget that. */
  private async deliver(who: Pick<Who, 'customerId' | 'userId'>, runId: string, reply: Reply, state: AgentState): Promise<MessageView> {
    let text = state.text, handover = state.handover;
    const unclear = state.trace.some((t) => t.outcome === 'unknown_result');
    const finished = !unclear && (state.stop === 'answered' || state.stop === 'handed_over');
    const budget = state.error === 'budget' && !unclear;
    if (!finished) logEvent(state.error === 'auth' ? 'error' : 'warn', 'run_unfinished', { error: state.error ?? state.stop }); // "auth" is our own mistake: wake somebody up
    if (budget) text = 'The daily limit of your company for the assistant is used up. It starts again tomorrow. You can still write to our team on the page "Tickets".';
    else if (!finished && (unclear || !handover)) {
      handover = await this.parts.tickets.create(who, { source: 'assistant', text: state.goal.slice(0, 4_000), requestId: runId, facts: { stopped: state.stop, tools: state.trace.map((t) => `${t.name}: ${t.outcome}`) } });
      text = unclear ? 'Something went wrong, and I am not sure if your request arrived. A person will check it. Please do not send it again.' : 'I could not solve this on my own, so I sent it to our support team.';
    } else if (!finished) text = 'I could not finish my answer, but your request was sent.';
    const safe = onlyOurLinks(text, this.hosts);
    const detail: AnswerDetail = {
      pages: pagesOf(state), ...(handover && { status: statusOf(handover) }), ...(safe.removed && { linksRemoved: safe.removed }), ...(!finished && { stopped: true }),
      provider: state.steps.at(-1)?.provider,
    };
    const message = await this.conversations.answer(who, reply.conversationId, reply.requestId, safe.text, detail);
    await this.runs.delivered(runId);
    return message;
  }

  /** What a crash has interrupted. First the finished runs without a message, then the ones in the middle. */
  async recover(): Promise<number> {
    let n = 0;
    for (const run of await this.runs.undelivered()) { await this.deliver(owner(run), run.id, replyOf(run), (await this.runs.load(run)).state); n++; }
    for (;;) {
      const r = await resumeOne(this.runs, AGENT, this.ai, async (run, from) => {
        const who = await this.accounts.byId(run.user_id);
        return who && { who, provider: this.ai.for(who, 'assistant'), spec: { ...supportAgent(this.parts, today(), { from }), history: await this.conversations.history(who, run.conversation_id, run.request_id) } };
      }, { audit: this.audit });
      if (!r) return n;
      if (r.who) await this.deliver(r.who, r.run.id, replyOf(r.run), r.state); else await this.runs.delivered(r.run.id);
      n++;
    }
  }
}

const owner = (r: SavedRun) => ({ customerId: r.customer_id, userId: r.user_id });
const replyOf = (r: SavedRun): Reply => ({ conversationId: r.conversation_id, requestId: r.request_id });
const statusOf = (id: string) => (id.startsWith(ticketNumber('')) ? `Ticket ${id} is open. A person will answer it.` : 'Your refund request is waiting for a person. Nothing is decided yet.');
/** The pages that were really sent to the model. "Read", and not "proof": only the knowledge page checks quotes. */
function pagesOf(state: AgentState): AnswerDetail['pages'] {
  const seen = new Map<string, { title: string; section: string; own: boolean }>();
  for (const s of state.steps) for (const r of s.results) {
    if (r.failed || s.calls.find((c) => c.id === r.id)?.name !== 'search_help') continue;
    for (const p of (JSON.parse(r.output) as { passages?: FoundPage[] }).passages ?? []) seen.set(`${p.page}#${p.section}`, { title: p.page, section: p.section, own: !!p.own });
  }
  return [...seen.values()];
}
