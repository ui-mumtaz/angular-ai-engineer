import { inspect } from 'node:util';
import { z } from 'zod';

/** A secret that can't leak by accident: a log line, JSON and a template string all show "[redacted]". */
export class Secret {
  readonly #value: string;
  constructor(value: string) { this.#value = value; }
  reveal(): string { return this.#value; }
  toString() { return '[redacted]'; }
  toJSON() { return '[redacted]'; }
  [inspect.custom]() { return 'Secret([redacted])'; }
}

// Node takes the quotes away when it reads a .env file. Docker doesn't, and then every call to the model fails with "auth".
const optionalSecret = z.string().trim().refine((v) => !/^["']|["']$/.test(v), 'has quotes around it: remove them').optional().transform((v) => (v ? new Secret(v) : undefined));
const empty = <S extends z.ZodType>(s: S) => z.preprocess((v) => v || undefined, s);

const Env = z.object({
  AI_PROVIDER: z.enum(['openai', 'claude']).default('openai'),
  /** Used only when the first provider is down, busy or slow. */
  AI_FALLBACK: empty(z.enum(['openai', 'claude']).optional()),
  /** Always needed: the search by meaning uses an embedding model of OpenAI. */
  OPENAI_API_KEY: optionalSecret,
  OPENAI_MODEL: z.string().min(1).default('gpt-6-luna'),
  ANTHROPIC_API_KEY: optionalSecret,
  ANTHROPIC_MODEL: z.string().min(1).default('claude-haiku-5-5'),
  DATABASE_URL: z.string().min(1).transform((v) => new Secret(v)), // there is a password in it
  /** The address that people type. MCP tokens are made for exactly this address. */
  PUBLIC_URL: z.url().default('http://localhost:3200'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3200),
  /** The most that one customer can cost us in one day. */
  DAILY_USD: z.coerce.number().positive().max(100).default(0.05),
  /** "on": strangers may use it. Every visitor gets an own copy of everything, nobody types a password, and there is one limit for all of them together. */
  PUBLIC_DEMO: z.enum(['on', 'off']).default('off'),
  /** The most that all visitors together can cost us in one day. */
  PUBLIC_DAILY_USD: z.coerce.number().positive().max(5).default(0.25),
  /** Behind a proxy: the header in which it writes the real address of the visitor, for example cf-connecting-ip. Only if the proxy always overwrites it. */
  CLIENT_IP_HEADER: empty(z.string().regex(/^[a-z-]+$/).optional()),
  APP_VERSION: z.string().default('dev'),
  OTEL_EXPORTER_OTLP_ENDPOINT: empty(z.url().optional()),
  METRICS_PORT: empty(z.coerce.number().int().min(1).max(65535).optional()),
  METRICS_HOST: z.string().default('127.0.0.1'),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
}).superRefine((env, ctx) => {
  if (!env.OPENAI_API_KEY) ctx.addIssue({ code: 'custom', path: ['OPENAI_API_KEY'], message: 'required: the search needs it, also when Claude writes the answers' });
  if ([env.AI_PROVIDER, env.AI_FALLBACK].includes('claude') && !env.ANTHROPIC_API_KEY) ctx.addIssue({ code: 'custom', path: ['ANTHROPIC_API_KEY'], message: 'required when Claude is the first or the second provider' });
  if (env.AI_FALLBACK === env.AI_PROVIDER) ctx.addIssue({ code: 'custom', path: ['AI_FALLBACK'], message: 'must be a different provider than AI_PROVIDER' });
});
export type AppConfig = z.infer<typeof Env>;
export class ConfigError extends Error {}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = Env.safeParse(env);
  if (parsed.success) return parsed.data;
  // The name of the variable and the rule. Never the value.
  throw new ConfigError(`Invalid configuration:\n${parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n')}`);
}
