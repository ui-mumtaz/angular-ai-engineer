import { ConfigError, describeConfig, loadConfig } from './config.js';
import { selectProvider } from './ai/select-provider.js';
import { createApp } from './http/app.js';
import { startKnowledge } from './knowledge/start.js';
import { findUser } from './tools/who.js';
import { OpenAiEmbedder } from './rag/embed.js';
import { documentRouter } from './vision/document.router.js';
import { visionRouter } from './vision/vision.router.js';
import { RealtimeSpeaker, openAiLine } from './voice/speak.js';
import { OpenAiTranscriber, VOICE_HINTS } from './voice/transcribe.js';
import { voiceRouter } from './voice/voice.router.js';
import { RedactingProvider } from './security/redact.js';

let config;
try {
  config = loadConfig();
} catch (err) {
  if (err instanceof ConfigError) { console.error(err.message); process.exit(1); }
  throw err;
}
/** Until real sign-in exists, every request belongs to the same demo user. It never comes from the request. */
const demoUser = () => findUser('anna')!;
const provider = new RedactingProvider(selectProvider(config));
console.log('[config]', JSON.stringify(describeConfig(config)));
const app = createApp(provider, describeConfig(config), undefined, config.SUPPORT_ANSWER_PROMPT, await startKnowledge(config, provider));
app.use('/api/vision', visionRouter(provider, demoUser));
if (config.OPENAI_API_KEY) app.use('/api/voice', voiceRouter(new OpenAiTranscriber(config.OPENAI_API_KEY.reveal(), VOICE_HINTS), new RealtimeSpeaker(openAiLine(config.OPENAI_API_KEY.reveal()))));
if (config.OPENAI_API_KEY) app.use('/api/scans', documentRouter(provider, new OpenAiEmbedder(config.OPENAI_API_KEY.reveal()), demoUser));
app.listen(config.PORT, () => {
  console.log(`API on http://localhost:${config.PORT}  provider=${provider.name}  model=${provider.model}`);
});
