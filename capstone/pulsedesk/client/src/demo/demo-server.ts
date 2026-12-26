import { HELP_PAGES } from './help-pages';
import { Section, search, sections } from './search';

/**
 * The online demo has no server, no database and no model. This file answers the same addresses inside the browser of the visitor.
 * It protects nothing: everybody can change it. In the real application, the server decides (see server/src/http/routes.ts).
 */
const MEMBER = ['orders:read', 'help:read', 'handover:create'], OWNER = [...MEMBER, 'refunds:request', 'docs:write'], TEAM = ['help:read', 'docs:write', 'tickets:answer', 'refunds:approve'];
export const PEOPLE = [
  { id: 'anna', name: 'Anna', role: 'owner of a customer', company: 'Alder Studio', can: OWNER },
  { id: 'ben', name: 'Ben', role: 'member, same company', company: 'Alder Studio', can: MEMBER },
  { id: 'cara', name: 'Cara', role: 'owner, other company', company: 'Birch Logistics', can: OWNER },
  { id: 'dana', name: 'Dana', role: 'support team', company: 'PulseDesk team', can: TEAM },
  { id: 'eli', name: 'Eli', role: 'admin', company: 'PulseDesk team', can: [...TEAM, 'usage:read'] },
];
type Person = (typeof PEOPLE)[number];

interface Order { id: string; company: string; item: string; status: string; cents: number; date: string }
interface Ticket { id: number; company: string; by: string; text: string; source: 'form' | 'assistant'; status: 'open' | 'answered' | 'closed'; at: string; category: string; priority: string; sentiment: string; summary: string; refundRequested: boolean; replies: { id: string; author: string; fromTeam: boolean; text: string; at: string; usedDraft?: boolean }[] }
interface Refund { id: string; company: string; orderId: string; reason: string; by: string; at: string; status: 'waiting' | 'done' | 'rejected'; decidedBy: string | null; note: string | null; ref: string | null; history: { at: string; actor: string; event: string }[] }
interface Message { id: string; role: 'user' | 'assistant'; text: string; detail: Record<string, unknown>; helpful: boolean | null; requestId: string }
interface Chat { id: string; by: string; title: string; updatedAt: string; messages: Message[] }
interface Upload { file: string; company: string; markdown: string; at: string }
interface State { who: string | null; next: number; orders: Order[]; tickets: Ticket[]; refunds: Refund[]; chats: Chat[]; uploads: Upload[] }

const now = () => new Date().toISOString(), usd = (cents: number) => `${(cents / 100).toFixed(2)} USD`;
const daysAgo = (n: number, hour = 9) => { const d = new Date(Date.now() - n * 86_400_000); d.setHours(hour, 12, 0, 0); return d.toISOString(); };
const day = (n: number) => daysAgo(n).slice(0, 10);

export function firstState(): State {
  return {
    who: null, next: 4, chats: [], uploads: [],
    orders: [
      { id: 'ORD-1042', company: 'Alder Studio', item: '5 extra seats', status: 'processing', cents: 60_00, date: day(4) },
      { id: 'ORD-1038', company: 'Alder Studio', item: 'Team plan, 1 year', status: 'active', cents: 480_00, date: day(53) },
      { id: 'ORD-1041', company: 'Birch Logistics', item: 'Starter plan, 1 year', status: 'active', cents: 120_00, date: day(25) },
      { id: 'ORD-1040', company: 'Birch Logistics', item: 'Starter plan, 1 year', status: 'refunded', cents: 120_00, date: day(37) },
    ],
    tickets: [
      { id: 3, company: 'Birch Logistics', by: 'Cara', text: "Nobody in our office can sign in since this morning. The reset link doesn't work either. We have a customer waiting, please hurry!", source: 'form', status: 'open', at: daysAgo(0, 8), category: 'account', priority: 'urgent', sentiment: 'angry', summary: 'The whole team is locked out, and the reset link fails.', refundRequested: false, replies: [] },
      { id: 2, company: 'Alder Studio', by: 'Ben', text: 'How long does an export of all our projects take? And which format is it?', source: 'form', status: 'open', at: daysAgo(1, 14), category: 'how-to', priority: 'normal', sentiment: 'neutral', summary: 'Asks about the duration and the format of an export.', refundRequested: false, replies: [] },
      { id: 1, company: 'Alder Studio', by: 'Anna', text: 'Where can I find our receipts for the tax office?', source: 'form', status: 'answered', at: daysAgo(3, 10), category: 'billing', priority: 'normal', sentiment: 'neutral', summary: 'Needs the receipts of the account.', refundRequested: false, replies: [{ id: 'r1', author: 'Dana', fromTeam: true, text: 'Hello Anna, open Settings, then Payments, then Receipts. Each month has a Download PDF button.', at: daysAgo(3, 11) }] },
    ],
    refunds: [
      { id: 'refund-demo-1', company: 'Birch Logistics', orderId: 'ORD-1041', reason: 'We bought the wrong plan. Please refund it, we need the Team plan.', by: 'Cara', at: daysAgo(1, 16), status: 'waiting', decidedBy: null, note: null, ref: null, history: [{ at: daysAgo(1, 16), actor: 'Cara', event: 'requested' }] },
    ],
  };
}

/** Numbers of one recorded run of the real application: runs/cost.txt, 2026-12-26. */
const RECORDED: [string, number, number, number][] = [['assistant (recorded run)', 35, 0.003702, 1022], ['triage (recorded run)', 17, 0.00163, 1260], ['knowledge (recorded run)', 3, 0.000237, 1019], ['draft (recorded run)', 3, 0.000203, 950], ['search (recorded run)', 14, 0.000003, 350]];

class Refused extends Error { constructor(readonly status: number, readonly code: string, message: string) { super(message); } }
const missing = (what: string) => new Refused(404, 'not_found', `There is no such ${what}.`);
const json = (body: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const ORDER = /\bORD-\d{3,6}\b/i;

export class DemoServer {
  constructor(private readonly s: State, private readonly save: (s: State) => void, private readonly pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))) {}

  signInAs(id: string) { this.s.who = PEOPLE.find((p) => p.id === id)?.id ?? null; this.save(this.s); }

  async handle(method: string, path: string, init: RequestInit = {}): Promise<Response> {
    try {
      const body = typeof init.body === 'string' ? JSON.parse(init.body) : {};
      const [area, id, action] = path.split('/').slice(2).map(decodeURIComponent);
      const r = await this.route(`${method} ${area}${id === undefined ? '' : '/:id'}${action ? `/${action}` : ''}`, id, body, init);
      this.save(this.s);
      return r instanceof Response ? r : json(r, r === undefined ? 204 : 200);
    } catch (err) {
      if (err instanceof Refused) return json({ code: err.code, message: err.message }, err.status);
      throw err;
    }
  }

  private person(needs?: string): Person {
    const p = PEOPLE.find((x) => x.id === this.s.who);
    if (!p) throw new Refused(401, 'signed_out', 'Please sign in.');
    if (needs && !p.can.includes(needs)) throw new Refused(403, 'forbidden', 'You are not allowed to do this.');
    return p;
  }

  private async route(key: string, id: string, body: any, init: RequestInit): Promise<unknown> {
    const s = this.s;
    switch (key) {
      case 'POST sign-in': throw new Refused(401, 'demo', 'This is the online demo. Please choose a person at the top of the page. No password is needed.');
      case 'POST sign-out': s.who = null; return;
      case 'GET me': { const p = this.person(); return { name: p.name, can: p.can }; }

      case 'GET conversations': { const p = this.person('help:read'); return s.chats.filter((c) => c.by === p.id).map(({ id, title, updatedAt }) => ({ id, title, updatedAt })); }
      case 'POST conversations': { const p = this.person('help:read'); const c: Chat = { id: crypto.randomUUID(), by: p.id, title: String(body.title).slice(0, 60), updatedAt: now(), messages: [] }; s.chats.unshift(c); return { id: c.id, title: c.title, updatedAt: c.updatedAt }; }
      case 'GET conversations/:id': return this.chat(id).messages;
      case 'DELETE conversations/:id': { const c = this.chat(id); s.chats = s.chats.filter((x) => x !== c); return; }
      case 'POST conversations/:id/questions': return this.answerStream(this.person('help:read'), this.chat(id), String(body.question), String(body.requestId));
      case 'POST messages/:id/helpful': { const p = this.person('help:read'); const m = s.chats.filter((c) => c.by === p.id).flatMap((c) => c.messages).find((x) => x.id === id); if (!m) throw missing('message'); m.helpful = !!body.helpful; return; }

      case 'GET tickets': { const p = this.person('handover:create'); return s.tickets.filter((t) => t.by === p.name).map(({ id, text, source, status, at }) => ({ id: String(id), text, source, status, at })); } // the words of the model aren't for the customer
      case 'POST tickets': return json({ id: this.newTicket(this.person('handover:create'), String(body.text), 'form') }, 201);
      case 'GET tickets/:id/replies': return this.ticket(id).replies;
      case 'POST tickets/:id/replies': { const t = this.ticket(id), p = this.person(), team = p.can.includes('tickets:answer'); t.replies.push({ id: String(body.requestId), author: p.name, fromTeam: team, text: String(body.text), at: now(), usedDraft: !!body.usedDraft }); t.status = team ? 'answered' : 'open'; return json({ ok: true }, 201); }
      case 'GET inbox': { this.person('tickets:answer'); const order = ['urgent', 'high', 'normal', 'low']; return s.tickets.filter((t) => t.status !== 'closed').sort((a, b) => order.indexOf(a.priority) - order.indexOf(b.priority)).map(({ company, by, id, replies: _, ...t }) => ({ ...t, id: String(id), customer: company, askedBy: by, facts: {} })); }
      case 'POST tickets/:id/draft': { this.person('tickets:answer'); const t = this.ticket(id); await this.pause(900); const hits = search(this.pages(t.company), t.text); return { found: hits.length > 0, text: hits.length ? `Hello ${t.by},\n\n${hits.map((h) => h.text).join('\n\n')}\n\nBest regards` : '', sources: hits.map((h) => ({ title: h.title, section: h.section, quote: h.text })) }; }
      case 'POST tickets/:id/close': this.person('tickets:answer'); this.ticket(id).status = 'closed'; return;

      case 'GET orders': { const p = this.person('orders:read'); return s.orders.filter((o) => o.company === p.company).map((o) => ({ id: o.id, item: o.item, status: o.status, total: usd(o.cents), date: o.date })); }
      case 'POST refund-requests': { const r = this.askRefund(this.person('refunds:request'), String(body.orderId), String(body.reason)); return json(r, r.already ? 200 : 201); }
      case 'GET approvals': this.person('refunds:approve'); return s.refunds.map((r) => this.refundView(r));
      case 'GET approvals/:id/history': this.person('refunds:approve'); return this.refund(id).history;
      case 'POST approvals/:id/decision': return this.decide(this.person('refunds:approve'), this.refund(id), body);

      case 'GET documents': { const p = this.person('help:read'); return [...Object.entries(HELP_PAGES).map(([file, md]) => ({ file, md, kind: null, at: daysAgo(4), visibleTo: 'everyone' })), ...s.uploads.filter((u) => u.company === p.company).map((u) => ({ file: u.file, md: u.markdown, kind: 'upload', at: u.at, visibleTo: p.can.includes('tickets:answer') ? 'our team' : 'your company' }))].map(({ md, at, ...d }) => { const parts = sections(d.file, md); return { ...d, title: parts[0]?.title ?? d.file, passages: parts.length, loadedAt: at }; }); }
      case 'POST documents': return this.upload(this.person('docs:write'), init);
      case 'GET passages/:id': { const all = this.pages(this.person('help:read').company), i = all.findIndex((x) => x.id === id); if (i < 0) throw missing('source'); const near = (n: number) => (all[n]?.file === all[i].file ? all[n].text : null); return { ...all[i], page: null, before: near(i - 1), after: near(i + 1) }; }
      case 'POST knowledge/:id': { const hits = search(this.pages(this.person('help:read').company), String(body.question)); await this.pause(700); return hits.length ? { outcome: 'answered', text: hits.map((h) => h.text).join('\n\n'), citations: hits.map((h) => ({ id: h.id, title: h.title, section: h.section, quote: h.text })) } : { outcome: 'not_found', text: "I couldn't find that in these documents.", citations: [] }; }

      case 'GET usage': {
        this.person('usage:read');
        const line = (name: string, calls: number, usd: number, ms: number | null) => ({ name, calls, usd, unknown: 0, failed: 0, seconds: ms === null ? null : ms / 1000 });
        const total = RECORDED.reduce((n, r) => n + r[2], 0), marks = s.chats.flatMap((c) => c.messages), team = s.tickets.flatMap((t) => t.replies).filter((r) => r.fromTeam);
        return { days: 30, total, byFeature: RECORDED.map((r) => line(...r)), byCustomer: [line('all together (recorded run)', RECORDED.reduce((n, r) => n + r[1], 0), total, null)], helpful: { yes: marks.filter((m) => m.helpful === true).length, no: marks.filter((m) => m.helpful === false).length }, drafts: { replies: team.length, fromDraft: team.filter((r) => r.usedDraft).length } };
      }
      default: throw missing('page');
    }
  }

  private pages(company: string): Section[] { return [...Object.entries(HELP_PAGES), ...this.s.uploads.filter((u) => u.company === company).map((u): [string, string] => [u.file, u.markdown])].flatMap(([file, md]) => sections(file, md)); }
  private chat(id: string) { const p = this.person('help:read'), c = this.s.chats.find((x) => x.id === id && x.by === p.id); if (!c) throw missing('conversation'); return c; }
  private ticket(id: string) { const p = this.person(), t = this.s.tickets.find((x) => String(x.id) === id && (p.can.includes('tickets:answer') || x.by === p.name)); if (!t) throw missing('ticket'); return t; }
  private refund(id: string) { const r = this.s.refunds.find((x) => x.id === id); if (!r) throw missing('request'); return r; }

  private newTicket(p: Person, text: string, source: Ticket['source']): string {
    const id = this.s.next++, urgent = /urgent|hurry|can't (work|sign)|down|immediately/i.test(text), refund = /refund|money back/i.test(text);
    this.s.tickets.unshift({ id, company: p.company, by: p.name, text, source, status: 'open', at: now(), category: refund ? 'billing' : 'other', priority: urgent ? 'high' : 'normal', sentiment: 'neutral', summary: text.length > 90 ? `${text.slice(0, 90)}…` : text, refundRequested: refund, replies: [] });
    return `T-${id}`;
  }
  private askRefund(p: Person, orderId: string, reason: string): { id: string; already?: true } {
    const o = this.s.orders.find((x) => x.id === orderId.toUpperCase() && x.company === p.company);
    if (!o) throw missing('order');
    if (o.status === 'refunded') throw new Refused(409, 'already_refunded', 'This order was already refunded.');
    const open = this.s.refunds.find((r) => r.orderId === o.id && r.status === 'waiting');
    if (open) return { id: open.id, already: true };
    const r: Refund = { id: crypto.randomUUID(), company: p.company, orderId: o.id, reason, by: p.name, at: now(), status: 'waiting', decidedBy: null, note: null, ref: null, history: [{ at: now(), actor: p.name, event: 'requested' }] };
    this.s.refunds.unshift(r);
    return { id: r.id };
  }
  private refundView(r: Refund) {
    const o = this.s.orders.find((x) => x.id === r.orderId)!;
    return { id: r.id, status: r.status, customer: r.company, orderId: o.id, item: o.item, amountCents: o.cents, orderedDaysAgo: Math.floor((Date.now() - Date.parse(o.date)) / 86_400_000), limitDays: o.item.includes('1 year') ? 30 : 14, reason: r.reason, requestedBy: r.by, requestedAt: r.at, decidedBy: r.decidedBy, note: r.note, refundRef: r.ref };
  }
  private decide(p: Person, r: Refund, d: { decision: string; note: string; amountCents: number }) {
    const o = this.s.orders.find((x) => x.id === r.orderId)!;
    if (r.status !== 'waiting') throw new Refused(409, 'already_decided', `Somebody was faster. It is ${r.status}, decided by ${r.decidedBy}.`);
    if (d.amountCents !== o.cents) throw new Refused(409, 'changed', 'The amount is not the one on your screen. Please look at it again.');
    if (d.decision !== 'approve' && !d.note) throw new Refused(400, 'invalid', 'A "no" needs a reason');
    r.decidedBy = p.name; r.note = d.note || null;
    if (d.decision === 'approve') { r.status = 'done'; r.ref = `demo-${o.id}`; o.status = 'refunded'; r.history.push({ at: now(), actor: p.name, event: 'approved' }, { at: now(), actor: 'system', event: 'refunded' }); }
    else { r.status = 'rejected'; r.history.push({ at: now(), actor: p.name, event: 'rejected' }); }
    return { status: r.status };
  }
  private async upload(p: Person, init: RequestInit) {
    const file = decodeURIComponent(new Headers(init.headers).get('x-file-name') ?? '');
    if (!/\.md$/i.test(file)) throw new Refused(422, 'type', 'The online demo only reads Markdown files. The real server also reads PDF and Word.');
    const markdown = (await new Response(init.body).text()).slice(0, 50_000), parts = sections(file, markdown);
    if (!parts.length) throw new Refused(422, 'empty', 'I found no sections in this file. Each one needs a heading with "## ".');
    if (HELP_PAGES[file]) throw new Refused(422, 'name', 'A help page has the same name. Please rename your file.');
    const old = this.s.uploads.find((u) => u.file === file && u.company === p.company), changed = old?.markdown !== markdown;
    this.s.uploads = [...this.s.uploads.filter((u) => u !== old), { file, company: p.company, markdown, at: now() }].slice(-10);
    return json({ file, title: parts[0].title, passages: parts.length, changed }, 201);
  }

  /** Question and answer are saved before the browser sees the answer, like on the real server: closing the page loses nothing. */
  private answerStream(p: Person, c: Chat, question: string, requestId: string): Response {
    const line = (e: unknown) => new TextEncoder().encode(`data: ${JSON.stringify(e)}\n\n`);
    let answer = c.messages.find((m) => m.requestId === requestId && m.role === 'assistant'), steps: string[] = [];
    if (!answer) {
      const r = this.answer(p, c, question); steps = r.steps;
      answer = { id: crypto.randomUUID(), role: 'assistant', text: r.text, detail: r.detail, helpful: null, requestId };
      c.messages.push({ id: crypto.randomUUID(), role: 'user', text: question, detail: {}, helpful: null, requestId }, answer); c.updatedAt = now();
    }
    const message = answer, pause = this.pause;
    return new Response(new ReadableStream<Uint8Array>({
      async start(out) {
        try { for (const label of steps) { out.enqueue(line({ type: 'step', label })); await pause(800); } out.enqueue(line({ type: 'answer', message })); out.close(); }
        catch { /* the visitor has left; the answer is in the conversation */ }
      },
    }), { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
  }

  private answer(p: Person, c: Chat, question: string): { text: string; steps: string[]; detail: Record<string, unknown> } {
    const orders = this.s.orders.filter((o) => o.company === p.company), LOOK = 'Looking at your order', READ = 'Reading the help pages';
    const wants = /\b(ask for|request|want|need|give me|get me|please)\b[^?]*\brefund|\brefund (it|this|that|my|ORD-)/i.test(question) && !/^\s*(how|when|who|what|where|can|may|until)\b/i.test(question);
    const named = (ORDER.exec(question) ?? (wants || /\b(it|that order|this order)\b/i.test(question) ? ORDER.exec([...c.messages].reverse().map((m) => m.text).join(' ')) : null))?.[0].toUpperCase();
    const order = orders.find((o) => o.id === named);
    const about = (o: Order) => `${o.id} is ${o.item}, from ${o.date}, ${usd(o.cents)}. Its status is ${o.status}.`;
    const none = `I can't find ${named} in the orders of your company. Please check the number.`;

    if (wants && p.can.includes('refunds:request') && named) {
      if (!order) return { text: none, steps: [LOOK], detail: {} };
      if (order.status === 'refunded') return { text: `${order.id} was already refunded.`, steps: [LOOK], detail: {} };
      const r = this.askRefund(p, order.id, question);
      return { text: r.already ? `There is already a request for ${order.id}. A person from our team will decide.` : `I've sent a refund request for ${order.id} (${usd(order.cents)}) to our support team. A person will review it.`, steps: [LOOK, 'Asking our team'], detail: { status: 'Your refund request is waiting for a person. Nothing is decided yet.' } };
    }
    if (wants && p.can.includes('refunds:request')) return { text: 'Which order do you mean? Please send me its number, for example ORD-1042.', steps: [LOOK], detail: {} };
    if (p.can.includes('handover:create') && /\b(talk|speak|write|connect|hand)\b.*\b(person|human|somebody|someone|team|agent)\b/i.test(question)) {
      const id = this.newTicket(p, question, 'assistant');
      return { text: `I've handed this over to our team as ${id}. You'll find the answer on the page Tickets.`, steps: ['Handing over to our team'], detail: { status: `Ticket ${id} is open. A person will answer it.` } };
    }
    if (p.can.includes('orders:read') && !named && /\borders?\b/i.test(question)) return { text: orders.length ? `These are the orders of ${p.company}:\n${orders.map((o) => `• ${about(o)}`).join('\n')}` : 'You have no orders.', steps: [LOOK], detail: {} };
    if (named && !order) return { text: none, steps: [LOOK], detail: {} };

    const hits = search(this.pages(p.company), wants ? 'who can ask for a refund' : question.replace(ORDER, ''), wants ? 1 : 2), own = new Set(this.s.uploads.map((u) => u.file));
    if (!hits.length && !order) return { text: "I couldn't find that in our help pages. You can write to our team on the page Tickets.", steps: [READ], detail: {} };
    return { text: [order && about(order), ...hits.map((h) => h.text)].filter(Boolean).join('\n\n'), steps: [...(order ? [LOOK] : []), ...(hits.length ? [READ] : [])], detail: hits.length ? { pages: hits.map((h) => ({ title: h.title, section: h.section, own: own.has(h.file) })) } : {} };
  }
}
