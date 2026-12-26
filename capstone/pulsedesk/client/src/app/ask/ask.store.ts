import { Injectable, computed, inject, signal } from '@angular/core';
import { Api, ApiError } from '../api';
import { readEvents } from '../events';

export interface Detail { pages?: { title: string; section: string; own: boolean }[]; status?: string; linksRemoved?: number; stopped?: boolean }
export interface Message { id: string; role: 'user' | 'assistant'; text: string; detail: Detail; helpful: boolean | null }
export interface Conversation { id: string; title: string; updatedAt: string }
type AskEvent = { type: 'step'; label: string } | { type: 'answer'; message: Message } | { type: 'error'; message: string };
/** Our server sends a sign of life every 10 seconds. Three missing ones mean that the line is dead. */
const SILENCE_MS = 30_000;

/** The state of the page. The conversation itself lives on the server: here is only what is on the screen. */
@Injectable()
export class AskStore {
  private readonly api = inject(Api);
  readonly conversations = signal<Conversation[]>([]);
  readonly current = signal('');
  readonly messages = signal<Message[]>([]);
  readonly step = signal('');
  readonly problem = signal('');
  /** The question that has no answer yet. The same id goes out again when somebody clicks "Try again". */
  readonly open = signal<{ question: string; requestId: string } | null>(null);
  readonly busy = signal(false);
  readonly announcement = computed(() => (this.busy() ? this.step() : this.problem() ? '' : this.messages().at(-1)?.role === 'assistant' ? `Answer: ${this.messages().at(-1)!.text}` : ''));
  private view = 0;

  async load() { await this.guard(async () => { this.conversations.set(await this.api.get('/conversations')); }); }

  async show(id: string) {
    const view = ++this.view;
    this.current.set(id); this.messages.set([]); this.open.set(null); this.problem.set(''); this.busy.set(false);
    await this.guard(async () => { const m = await this.api.get<Message[]>(`/conversations/${id}`); if (view === this.view) this.messages.set(m); });
  }
  startNew() { this.view++; this.current.set(''); this.messages.set([]); this.open.set(null); this.problem.set(''); this.busy.set(false); }

  async remove(id: string) {
    await this.guard(async () => { await this.api.delete(`/conversations/${id}`); if (this.current() === id) this.startNew(); this.conversations.update((l) => l.filter((c) => c.id !== id)); });
  }

  async ask(question: string) {
    if (this.busy()) return;
    this.messages.update((m) => [...m, { id: `new-${m.length}`, role: 'user', text: question, detail: {}, helpful: null }]);
    this.open.set({ question, requestId: crypto.randomUUID() });
    await this.send();
  }
  /** Sends the open question again. If the server has the answer already, it only shows it: nothing runs twice. */
  async send() {
    const q = this.open(), view = this.view;
    if (!q || this.busy()) return;
    this.busy.set(true); this.problem.set(''); this.step.set('Thinking');
    const quiet = new AbortController(); let timer = setTimeout(() => quiet.abort(), SILENCE_MS);
    const mine = () => view === this.view; // the person has opened another conversation in the meantime
    try {
      if (!this.current()) {
        const c = await this.api.post<Conversation>('/conversations', { title: q.question });
        this.conversations.update((l) => [c, ...l]); if (!mine()) return;
        this.current.set(c.id);
      }
      const res = await this.api.open('POST', `/conversations/${this.current()}/questions`, q, quiet.signal);
      let done = false;
      for await (const e of readEvents<AskEvent>(res.body!, () => { clearTimeout(timer); timer = setTimeout(() => quiet.abort(), SILENCE_MS); })) {
        if (!mine()) return;
        if (e.type === 'step') this.step.set(e.label);
        else if (e.type === 'answer') { done = true; this.open.set(null); this.messages.update((m) => [...m, e.message]); }
        else throw new ApiError(e.message, 'failed', 200);
      }
      if (!done) throw new ApiError('The connection broke. Your question is saved.', 'broken', 0);
    } catch (err) {
      if (mine()) this.problem.set(err instanceof ApiError ? err.message : 'The connection is too slow. Your question is saved.');
    } finally { clearTimeout(timer); if (mine()) { this.busy.set(false); this.step.set(''); } }
  }

  async helpful(m: Message, helpful: boolean) {
    await this.guard(async () => { await this.api.post(`/messages/${m.id}/helpful`, { helpful }); this.messages.update((l) => l.map((x) => (x.id === m.id ? { ...x, helpful } : x))); });
  }
  private async guard(work: () => Promise<void>) { try { await work(); } catch (err) { this.problem.set((err as Error).message); } }
}
