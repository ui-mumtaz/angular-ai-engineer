import express, { type Request } from 'express';
import { ConfigError, describeConfig, loadConfig } from './config.js';
import { selectProvider } from './ai/select-provider.js';
import { connect } from './db/db.js';
import { createApp } from './http/app.js';
import { startKnowledge } from './knowledge/start.js';
import { findUser, type Who } from './tools/who.js';
import { OpenAiEmbedder } from './rag/embed.js';
import { documentRouter } from './vision/document.router.js';
import { visionRouter } from './vision/vision.router.js';
import { RealtimeSpeaker, openAiLine } from './voice/speak.js';
import { OpenAiTranscriber, VOICE_HINTS } from './voice/transcribe.js';
import { voiceRouter } from './voice/voice.router.js';
import { securedLab } from './auth/start.js';
import { RedactingProvider } from './security/redact.js';
import { Health } from './telemetry/health.js';
import { observeRequests } from './telemetry/http.js';
import { logEvent } from './telemetry/log.js';
import { stopCleanly } from './telemetry/stop.js';
import { startTelemetry } from './telemetry/telemetry.js';
import { TracedProvider } from './telemetry/traced.provider.js';

let config;
try {
  config = loadConfig();
} catch (err) {
  if (err instanceof ConfigError) { console.error(err.message); process.exit(1); }
  throw err;
}
/** Without a sign-in, every request belongs to the same demo user. It never comes from the request. */
const demoUser = () => findUser('anna')!;
const telemetry = startTelemetry({ service: 'support-desk', version: config.APP_VERSION, tracesTo: config.OTEL_EXPORTER_OTLP_ENDPOINT, metrics: config.METRICS_PORT ? { port: config.METRICS_PORT, host: config.METRICS_HOST } : undefined });
const provider = new RedactingProvider(new TracedProvider(selectProvider(config)));
console.log('[config]', JSON.stringify(describeConfig(config)));

// With a database, everybody has to sign in first. Without one, this is still the open lab from the earlier lessons.
const pool = process.env.DATABASE_URL ? connect() : undefined;
pool?.on('error', () => logEvent('error', 'database_connection_lost')); // an idle connection that breaks must not end the process
if (!pool) console.warn('[auth] OFF: no DATABASE_URL, so nobody has to sign in');
const health = new Health(pool ? { database: () => pool.query('select 1') } : {}); // the model provider isn't in here: if it's down, a restart of our server doesn't help
/** The door in front of the application has found out who is asking. Behind it, a demo user must never count. */
const session = (req: Request) => req.res?.locals.who as Who;
const who = pool ? session : demoUser;

const lab = createApp(provider, describeConfig(config), () => {}, config.SUPPORT_ANSWER_PROMPT, await startKnowledge(config, provider, pool && session, pool)); // its own request line is replaced by the JSON one
lab.use('/api/vision', visionRouter(provider, who));
if (config.OPENAI_API_KEY) lab.use('/api/voice', voiceRouter(new OpenAiTranscriber(config.OPENAI_API_KEY.reveal(), VOICE_HINTS), new RealtimeSpeaker(openAiLine(config.OPENAI_API_KEY.reveal()))));
if (config.OPENAI_API_KEY) lab.use('/api/scans', documentRouter(provider, new OpenAiEmbedder(config.OPENAI_API_KEY.reveal()), who));

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', config.TRUST_PROXY_HOPS); // 0: nobody in front of us. Too high, and everybody can invent an address
app.use(health.routes()); // before the logging: a question every few seconds is only noise
app.use(observeRequests());
app.use(pool ? await securedLab(lab, provider, pool) : lab);
const server = app.listen(config.PORT, (err?: Error) => {
  if (err) { logEvent('error', 'cannot_listen', { port: config.PORT, error: err.name }); process.exit(1); }
  logEvent('info', 'started', { port: config.PORT, provider: provider.name, model: provider.model });
});

const stop = stopCleanly(server, health, [() => telemetry.stop(), async () => pool?.end()]);
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => { void stop(signal).then(() => process.exit(0)); });
