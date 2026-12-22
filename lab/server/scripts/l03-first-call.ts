/** Lesson 3 runs. Usage: npm run l03 -- <answer|retry|timeout> */
import { answerQuestion } from '../src/answer/answer.service.js';
import { OpenAiProvider } from '../src/ai/openai.provider.js';
import { ProviderError, toHttp } from '../src/ai/provider-error.js';
import { selectProvider } from '../src/ai/select-provider.js';
import { loadConfig } from '../src/config.js';

const cfg = loadConfig();
const question = 'How do I download last month’s invoice?';
const run = process.argv[2];
if (run === 'answer' || run === 'retry') {
  // retry: a cap this small is spent on reasoning, so the first answer comes back empty.
  const r = await answerQuestion(selectProvider(cfg), question, run === 'retry' ? { maxOutputTokens: 24 } : {});
  console.log(`provider=${r.provider} model=${r.model} finish=${r.finish} attempts=${r.attempts}`);
  console.log(`usage=${JSON.stringify(r.usage)} providerRequestId=${r.providerRequestId ? 'present' : '-'}`);
  console.log(`text: ${r.text || '(empty)'}`);
} else if (run === 'timeout') {
  const p = new OpenAiProvider(cfg.OPENAI_MODEL, cfg.OPENAI_API_KEY!.reveal(), { timeoutMs: 50, maxRetries: 0 });
  try { await answerQuestion(p, question); } catch (e) {
    if (!(e instanceof ProviderError)) throw e;
    console.log(`caught: ${e.message} kind=${e.kind}`);
    console.log(`browser sees: ${JSON.stringify(toHttp(e))}`);
  }
} else { console.error('Pick one: answer, retry, timeout'); process.exit(1); }
