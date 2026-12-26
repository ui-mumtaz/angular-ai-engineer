import type { AppConfig } from '../config.js';
import { RedactingProvider } from '../security/redact.js';
import { logEvent } from '../telemetry/log.js';
import { TracedProvider, tracedFetch } from '../telemetry/traced.provider.js';
import type { Who } from '../tools/who.js';
import { BreakerProvider } from '../usage/breaker.provider.js';
import type { UsageLedger } from '../usage/ledger.js';
import { MeteredProvider } from '../usage/metered.provider.js';
import { ClaudeProvider } from './claude.provider.js';
import type { AiProvider, ToolProvider } from './contract.js';
import { FallbackProvider } from './fallback.provider.js';
import { OpenAiProvider } from './openai.provider.js';

export type FullProvider = AiProvider & ToolProvider;
/** What we pay for. A new feature is a new line in here, so every bill has a name. */
export type Feature = 'assistant' | 'knowledge' | 'triage' | 'draft' | 'search' | 'eval';

/**
 * The only way to a model in this application. Nobody gets a provider without saying for whom and for what.
 * From the outside to the inside: redact → choose a provider → write the bill → fuse → trace → the real SDK.
 * The bill is inside of the choice, so the second provider is billed under its own name.
 * The fuse is shared by all customers, because the provider is down for all of them. The bill is new for each one.
 */
export class DeskAi {
  private readonly models: FullProvider[];
  constructor(models: readonly FullProvider[], private readonly ledger: UsageLedger) {
    if (!models.length) throw new Error('At least one model is needed');
    this.models = models.map((m) => new BreakerProvider(new TracedProvider(m), { onChange: (open) => logEvent('warn', 'breaker', { provider: m.name, open }) }));
  }
  /** Of the first choice. A run that is saved belongs to this pair, and each step says who has really written it. */
  get name() { return this.models[0]!.name; }
  get model() { return this.models[0]!.model; }

  for(who: Pick<Who, 'customerId'>, feature: Feature): FullProvider {
    const [first, second] = this.models.map((m) => new MeteredProvider(m, this.ledger, { customerId: who.customerId, feature }));
    return new RedactingProvider(second ? new FallbackProvider(first!, second, (e, to) => logEvent('warn', 'fallback', { provider: to.name, error: e.kind })) : first!);
  }
}

/** One retry inside the SDK, and a short patience: the agent has its own retry, and the customer waits for the sum of all of them. */
const o = { fetch: tracedFetch(), timeoutMs: 20_000, maxRetries: 1 };
export function modelsFrom(c: AppConfig): FullProvider[] {
  const build = { openai: () => new OpenAiProvider(c.OPENAI_MODEL, c.OPENAI_API_KEY!.reveal(), o), claude: () => new ClaudeProvider(c.ANTHROPIC_MODEL, c.ANTHROPIC_API_KEY!.reveal(), o) };
  return [build[c.AI_PROVIDER](), ...(c.AI_FALLBACK ? [build[c.AI_FALLBACK]()] : [])];
}
