import { ConfigError, describeConfig, loadConfig } from './config.js';
import { selectProvider } from './ai/select-provider.js';
import { createApp } from './http/app.js';
import { startKnowledge } from './knowledge/start.js';

let config;
try {
  config = loadConfig();
} catch (err) {
  if (err instanceof ConfigError) { console.error(err.message); process.exit(1); }
  throw err;
}
const provider = selectProvider(config);
console.log('[config]', JSON.stringify(describeConfig(config)));
createApp(provider, describeConfig(config), undefined, config.SUPPORT_ANSWER_PROMPT, await startKnowledge(config, provider)).listen(config.PORT, () => {
  console.log(`API on http://localhost:${config.PORT}  provider=${provider.name}  model=${provider.model}`);
});
