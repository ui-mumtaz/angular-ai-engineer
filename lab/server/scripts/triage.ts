import { selectProvider } from '../src/ai/select-provider.js';
import { loadConfig } from '../src/config.js';
import { triageTicket } from '../src/triage/triage.service.js';

const text = process.argv.slice(2).join(' ');
const provider = selectProvider(loadConfig());
console.log(`provider=${provider.name} model=${provider.model}`);
const started = performance.now();
const result = await triageTicket(provider, text);
console.log(JSON.stringify(result.data, null, 2));
console.log(`model=${result.model} tokens in/out=${result.usage?.inputTokens ?? '-'}/${result.usage?.outputTokens ?? '-'} ` +
  `time=${Math.round(performance.now() - started)}ms`);
