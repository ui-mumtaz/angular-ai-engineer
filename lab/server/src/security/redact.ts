import type { AiProvider, ChatMessage, StreamRequest, TextRequest, ToolProvider, ToolTurnRequest } from '../ai/contract.js';

/** The check digit of every card number. Without it, each long order or tracking number would look like a card. */
const isCard = (s: string) => {
  const digits = [...s.replace(/\D/g, '')].reverse().map(Number);
  return digits.reduce((sum, d, i) => sum + (i % 2 ? (d > 4 ? d * 2 - 9 : d * 2) : d), 0) % 10 === 0;
};

/** Every length has a limit. Without one, a long text of nonsense can keep a pattern busy, and our server with it. */
const RULES: { name: string; find: RegExp; sure?: (s: string) => boolean }[] = [
  { name: 'key', find: /\b(?:sk|pk|rk|ghp|xox[bp])[-_][A-Za-z0-9_-]{16,}/g },
  { name: 'card', find: /(?<![\d-])\d(?:[ -]?\d){12,18}(?![\d-])/g, sure: isCard },
  { name: 'iban', find: /\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,3})?\b/g },
  { name: 'email', find: /(?<![\w.+-])[\w.+-]{1,64}@[\w-]{1,63}(?:\.[\w-]{1,63})+/g },
];

/** Takes out what our model never needs. It finds patterns, not meaning: a name or an illness stays in the text. */
export function redact(text: string): { text: string; found: string[] } {
  const found: string[] = [];
  let out = text;
  for (const { name, find, sure } of RULES) out = out.replace(find, (hit) => { if (sure && !sure(hit)) return hit; found.push(name); return `[${name}]`; });
  return { text: out, found };
}
const clean = (s: string) => redact(s).text;

/** Around every provider, so that no route and no tool can forget it. It changes what the provider gets, never what the customer wrote. */
export class RedactingProvider implements AiProvider, ToolProvider {
  readonly name; readonly model;
  constructor(private readonly inner: AiProvider & Partial<ToolProvider>) { this.name = inner.name; this.model = inner.model; }
  generateText(req: TextRequest, signal?: AbortSignal) { return this.inner.generateText({ ...req, input: clean(req.input) }, signal); }
  generateStructured: AiProvider['generateStructured'] = (req, signal) => this.inner.generateStructured({ ...req, input: clean(req.input) }, signal);
  streamText(req: StreamRequest, signal?: AbortSignal) { return this.inner.streamText({ ...req, messages: this.all(req.messages) }, signal); }
  toolTurn(req: ToolTurnRequest, signal?: AbortSignal) {
    if (!this.inner.toolTurn) throw new Error(`${this.name} has no tools`);
    const steps = req.steps.map((s) => ({ ...s, results: s.results.map((r) => ({ ...r, output: clean(r.output) })) }));
    return this.inner.toolTurn({ ...req, messages: this.all(req.messages), steps }, signal);
  }
  private all(messages: ChatMessage[]) { return messages.map((m) => ({ ...m, content: clean(m.content) })); }
}
