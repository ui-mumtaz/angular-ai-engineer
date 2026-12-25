import type { Request } from 'express';
import { ConfigError, describeConfig, loadConfig } from './config.js';
import { selectProvider } from './ai/select-provider.js';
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

let config;
try {
  config = loadConfig();
} catch (err) {
  if (err instanceof ConfigError) { console.error(err.message); process.exit(1); }
  throw err;
}
/** Without a sign-in, every request belongs to the same demo user. It never comes from the request. */
const demoUser = () => findUser('anna')!;
const provider = new RedactingProvider(selectProvider(config));
console.log('[config]', JSON.stringify(describeConfig(config)));
// With a database, everybody has to sign in first. Without one, this is still the open lab from the earlier lessons.
const closed = !!process.env.DATABASE_URL;
if (!closed) console.warn('[auth] OFF: no DATABASE_URL, so nobody has to sign in');
/** The door in front of the application has found out who is asking. Behind it, a demo user must never count. */
const session = (req: Request) => req.res?.locals.who as Who;
const who = closed ? session : demoUser;
const app = createApp(provider, describeConfig(config), undefined, config.SUPPORT_ANSWER_PROMPT, await startKnowledge(config, provider, closed ? session : undefined));
app.use('/api/vision', visionRouter(provider, who));
if (config.OPENAI_API_KEY) app.use('/api/voice', voiceRouter(new OpenAiTranscriber(config.OPENAI_API_KEY.reveal(), VOICE_HINTS), new RealtimeSpeaker(openAiLine(config.OPENAI_API_KEY.reveal()))));
if (config.OPENAI_API_KEY) app.use('/api/scans', documentRouter(provider, new OpenAiEmbedder(config.OPENAI_API_KEY.reveal()), who));
(closed ? await securedLab(app, provider) : app).listen(config.PORT, () => {
  console.log(`API on http://localhost:${config.PORT}  provider=${provider.name}  model=${provider.model}`);
});
