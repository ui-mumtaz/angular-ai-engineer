import { modelsFrom } from './ai/desk-ai.js';
import { ConfigError, loadConfig, type AppConfig } from './config.js';
import { connect, migrate } from './db/db.js';
import { createDesk } from './desk.js';
import { OpenAiEmbedder } from './rag/embed.js';
import { Health } from './telemetry/health.js';
import { logEvent } from './telemetry/log.js';
import { stopCleanly } from './telemetry/stop.js';
import { startTelemetry } from './telemetry/telemetry.js';

let config: AppConfig;
try { config = loadConfig(); } catch (err) { if (err instanceof ConfigError) { console.error(err.message); process.exit(1); } throw err; }

const telemetry = startTelemetry({ service: 'pulsedesk', version: config.APP_VERSION, tracesTo: config.OTEL_EXPORTER_OTLP_ENDPOINT, metrics: config.METRICS_PORT ? { port: config.METRICS_PORT, host: config.METRICS_HOST } : undefined });
if (config.PUBLIC_DEMO === 'on') await (await import('./public/main.js')).runPublicDemo(config, telemetry.stop);
else await run();

async function run() {
  const pool = connect(config.DATABASE_URL.reveal());
  pool.on('error', () => logEvent('error', 'database_connection_lost')); // an idle connection that breaks must not end the process
  await migrate(pool);

  const health = new Health({ database: () => pool.query('select 1') }); // not the model provider: if it's down, a restart of our server doesn't help
  const desk = await createDesk({
    pool, health, models: modelsFrom(config), embedder: new OpenAiEmbedder(config.OPENAI_API_KEY!.reveal()),
    publicUrl: config.PUBLIC_URL, dailyUsd: () => config.DAILY_USD, proxies: config.TRUST_PROXY_HOPS,
  });
  const server = desk.app.listen(config.PORT, (err?: Error) => {
    if (err) { logEvent('error', 'cannot_listen', { port: config.PORT, error: err.name }); process.exit(1); }
    logEvent('info', 'started', { port: config.PORT, provider: desk.ai.name, model: desk.ai.model });
  });
  desk.later(desk.cleanUp);
  const every = setInterval(() => desk.later(desk.cleanUp), 60_000);

  const stop = stopCleanly(server, health, [async () => clearInterval(every), desk.idle, desk.close, telemetry.stop, () => pool.end()]);
  for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => { void stop(signal).then(() => process.exit(0)); });
}
