/** The first provider is down in the whole application. Both SDKs are real, both networks are made up: this proves our code, and not the quality of Claude.
 *  No key, no costs. Usage: npm run switch */
import { OpenAiProvider } from '../src/ai/openai.provider.js';
import { freshDatabase, startDesk } from '../src/testing/parts.js';
import { fakeClaude, says, thinks, wants } from '../src/tools/fake-claude.js';

const { pool, drop } = await freshDatabase('test_switch'), log = console.log;
console.log = (s: string) => { if (/"(fallback|breaker)"/.test(s)) log(`   log: ${s.replace(/"at":"[^"]*",/, '').replace(/,"traceId":"[^"]*"/, '')}`); };
let toOpenAi = 0;
const openAi = new OpenAiProvider('gpt-6-luna', 'test-key', { maxRetries: 0, fetch: (async () => { toOpenAi++; return Response.json({ error: { message: 'down' } }, { status: 503 }); }) as unknown as typeof fetch });
const round = () => [{ content: [thinks(), wants('search_help', { question: 'refund time limit' })] }, { content: [says('You have 14 days.')] }];
const claude = fakeClaude([...round(), ...round(), ...round(), ...round()]);
Object.defineProperty(claude.provider, 'model', { value: 'claude-haiku-5-5' }); // a name with a price
const d = await startDesk(pool, [openAi, claude.provider]);
try {
  const anna = await d.as('anna');
  for (let i = 1; i <= 4; i++) {
    const before = toOpenAi, a = await anna.ask('How long can I get a refund?');
    log(`question ${i}: "${a.message.text}"   answered by ${a.message.detail.provider}, requests to OpenAI: ${toOpenAi - before}`);
  }
  const rows = (await pool.query("select provider, status, error, count(*)::int n, sum(cost_usd)::float usd from usage_events where feature = 'assistant' group by 1, 2, 3 order by 1, 3")).rows;
  log('\nthe bill'); for (const r of rows) log(`   ${r.provider.padEnd(7)} ${r.status.padEnd(7)} ${(r.error ?? '').padEnd(13)} ${r.n} calls   ${(r.usd ?? 0).toFixed(6)} USD`);
} finally { console.log = () => {}; await d.stop(); await drop(); }
