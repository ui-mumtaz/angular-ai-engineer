import { modelsFrom } from '../ai/desk-ai.js';
import type { AppConfig } from '../config.js';
import { OpenAiEmbedder } from '../rag/embed.js';
import { Health } from '../telemetry/health.js';
import { logEvent } from '../telemetry/log.js';
import { stopCleanly } from '../telemetry/stop.js';
import { createFront } from './front.js';
import { Rooms } from './rooms.js';

/** The same application, for strangers from the internet. */
export async function runPublicDemo(config: AppConfig, stopTelemetry: () => Promise<unknown>) {
  const rooms = new Rooms({
    databaseUrl: config.DATABASE_URL.reveal(), models: modelsFrom(config), embedder: new OpenAiEmbedder(config.OPENAI_API_KEY!.reveal()),
    publicUrl: config.PUBLIC_URL, totalUsd: config.PUBLIC_DAILY_USD, companyUsd: config.DAILY_USD,
  });
  await rooms.prepare();
  const health = new Health();
  const server = createFront(rooms, health, { ipHeader: config.CLIENT_IP_HEADER }).listen(config.PORT, (err?: Error) => {
    if (err) { logEvent('error', 'cannot_listen', { port: config.PORT, error: err.name }); process.exit(1); }
    logEvent('info', 'started_public_demo', { port: config.PORT, provider: config.AI_PROVIDER });
    void rooms.warmUp();
  });
  const clean = () => { if (rooms.busy) rooms.cleanUp().catch((e: Error) => logEvent('error', 'clean_up_failed', { error: e.name })); };
  const every = setInterval(clean, 60_000);
  const stop = stopCleanly(server, health, [async () => clearInterval(every), () => rooms.stop(), stopTelemetry]);
  for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => { void stop(signal).then(() => process.exit(0)); });
}
