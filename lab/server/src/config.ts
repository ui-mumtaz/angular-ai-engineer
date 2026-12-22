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
  AI_PROVIDER: z.enum(['openai', 'claude']).default('openai'),
  OPENAI_API_KEY: optionalSecret,
  OPENAI_MODEL: z.string().min(1).default('gpt-6-luna'),
  ANTHROPIC_API_KEY: optionalSecret,
  ANTHROPIC_MODEL: z.string().min(1).default('claude-haiku-5-5'),
  SUPPORT_ANSWER_PROMPT: z.coerce.number().int().default(3),
  PORT: z.coerce.number().int().min(1).max(65535).default(3100),
}).superRefine((env, ctx) => {
  // Fail fast at startup, not on the first customer request.
  if (env.AI_PROVIDER === 'openai' && !env.OPENAI_API_KEY) {
    ctx.addIssue({ code: 'custom', path: ['OPENAI_API_KEY'], message: 'required when AI_PROVIDER=openai (put it in server/.env)' });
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
    openai: { key: c.OPENAI_API_KEY ? 'set' : 'missing', model: c.OPENAI_MODEL },
    anthropic: { key: c.ANTHROPIC_API_KEY ? 'set' : 'missing (Claude runs as a labelled mock)', model: c.ANTHROPIC_MODEL },
    prompt: `support-answer@${c.SUPPORT_ANSWER_PROMPT}`,
    port: c.PORT,
  };
}
