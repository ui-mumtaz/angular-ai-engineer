import { inspect } from 'node:util';
import { z } from 'zod';
import { prompts } from './prompts/registry.js';

/**
 * A secret that cannot leak by accident: logging it, putting it in JSON or
 * interpolating it into a string all print "[redacted]". Only reveal() gives the value,
 * and only the provider adapters call it, once, when they build their SDK client.
 */
export class Secret {
  readonly #value: string;
  constructor(value: string) { this.#value = value; }
  reveal(): string { return this.#value; }
  toString() { return '[redacted]'; }
  toJSON() { return '[redacted]'; }
  [inspect.custom]() { return 'Secret([redacted])'; }
}

const optionalSecret = z.string().trim().optional().transform((v) => (v ? new Secret(v) : undefined));

const EnvSchema = z.object({
  AI_PROVIDER: z.enum(['openai', 'claude', 'claude-mock']).default('openai'),
  /** Optional second provider, used only when the first one is down, busy or slow. Never a mock. */
  AI_FALLBACK: z.preprocess((v) => v || undefined, z.enum(['openai', 'claude']).optional()),
  OPENAI_API_KEY: optionalSecret,
  OPENAI_MODEL: z.string().min(1).default('gpt-6-luna'),
  ANTHROPIC_API_KEY: optionalSecret,
  ANTHROPIC_MODEL: z.string().min(1).default('claude-haiku-5-5'),
  SUPPORT_ANSWER_PROMPT: z.coerce.number().int().default(3),
  /** Until there is a real sign-in, every browser is this user, for example DEMO_USER=anna. Without it, nobody is signed in. Only for your own computer. */
  DEMO_USER: z.string().optional(),
  PORT: z.coerce.number().int().min(1).max(65535).default(3100),
  APP_VERSION: z.string().default('dev'),
  /** Traces are sent only if this is set. The name is the standard one of OpenTelemetry. */
  OTEL_EXPORTER_OTLP_ENDPOINT: z.preprocess((v) => v || undefined, z.url().optional()),
  /** Never the public port, and only for this computer if nobody says something else. */
  METRICS_PORT: z.preprocess((v) => v || undefined, z.coerce.number().int().min(1).max(65535).optional()),
  METRICS_HOST: z.string().default('127.0.0.1'),
  /** How many proxies of our own stand in front of this server. */
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
}).superRefine((env, ctx) => {
  // Fail fast at startup, not on the first customer request.
  const used = (name: 'openai' | 'claude') => env.AI_PROVIDER === name ? `AI_PROVIDER=${name}` : env.AI_FALLBACK === name ? `AI_FALLBACK=${name}` : undefined;
  for (const [name, key] of [['openai', 'OPENAI_API_KEY'], ['claude', 'ANTHROPIC_API_KEY']] as const) {
    if (used(name) && !env[key]) ctx.addIssue({ code: 'custom', path: [key], message: `required when ${used(name)} (put it in server/.env)` });
  }
  if (env.AI_FALLBACK === env.AI_PROVIDER) {
    ctx.addIssue({ code: 'custom', path: ['AI_FALLBACK'], message: 'must be a different provider than AI_PROVIDER' });
  }
  const known = prompts['support-answer'].map((p) => p.version);
  if (!known.includes(env.SUPPORT_ANSWER_PROMPT)) {
    ctx.addIssue({ code: 'custom', path: ['SUPPORT_ANSWER_PROMPT'], message: `must be one of ${known.join(', ')}` });
  }
});

export type AppConfig = z.infer<typeof EnvSchema>;

export class ConfigError extends Error {}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = EnvSchema.safeParse(env);
  if (!parsed.success) {
    // Name the variable and the rule. Never echo the value.
    const lines = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`);
    throw new ConfigError(`Invalid server configuration:\n${lines.join('\n')}`);
  }
  return parsed.data;
}

/** Safe to log and safe to return from /api/health: presence only, never values. */
export function describeConfig(c: AppConfig) {
  return {
    provider: c.AI_PROVIDER,
    fallback: c.AI_FALLBACK ?? 'none',
    openai: { key: c.OPENAI_API_KEY ? 'set' : 'missing', model: c.OPENAI_MODEL },
    anthropic: { key: c.ANTHROPIC_API_KEY ? 'set' : 'missing', model: c.ANTHROPIC_MODEL },
    prompt: `support-answer@${c.SUPPORT_ANSWER_PROMPT}`,
    demoUser: c.DEMO_USER || 'none',
    port: c.PORT,
  };
}
