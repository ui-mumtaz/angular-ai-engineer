import OpenAI from 'openai';

// Connectivity check: one tiny request, no retries.
const client = new OpenAI({ timeout: 25_000, maxRetries: 0 });
const t = performance.now();
try {
  const r = await client.responses.create({ model: process.env.OPENAI_MODEL!, input: 'Reply with the word pong.' });
  console.log('ok', r.model, r.status, JSON.stringify(r.output_text), Math.round(performance.now() - t) + 'ms');
} catch (e: any) {
  console.log('ERR', e?.status, e?.name, String(e?.message).slice(0, 300), Math.round(performance.now() - t) + 'ms');
}
