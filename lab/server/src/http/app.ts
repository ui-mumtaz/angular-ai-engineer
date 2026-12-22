import express from 'express';
import { z } from 'zod';
import type { AiProvider, StreamEvent } from '../ai/contract.js';
import { triageTicket } from '../triage/triage.service.js';
import { answerQuestion } from '../answer/answer.service.js';
import { toHttp, toProviderError } from '../ai/provider-error.js';
import type { describeConfig } from '../config.js';
import { requestLog } from './request-log.js';

const ChatBody = z.object({
  messages: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().min(1).max(4000) })).min(1).max(20),
});
const CHAT_INSTRUCTIONS = 'You are a concise support assistant for a SaaS product. Answer in at most 4 sentences.';

const startedAt = Date.now();

export function createApp(provider: AiProvider, config?: ReturnType<typeof describeConfig>, log?: (line: string) => void, promptVersion?: number) {
  const app = express();
  app.disable('x-powered-by');
  app.use(requestLog(log));
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', (_req, res) => {
    // Presence of configuration, never values: this endpoint is reachable from the browser.
    res.json({ ok: true, provider: provider.name, model: provider.model, uptimeS: Math.round((Date.now() - startedAt) / 1000), config });
  });

  app.post('/api/triage', async (req, res) => {
    const body = z.object({ text: z.string() }).safeParse(req.body);
    if (!body.success) return res.status(400).json({ code: 'invalid', message: 'Body must be { text: string }', retryable: false });
    try {
      const r = await triageTicket(provider, body.data.text);
      console.log(`[triage] prompt=${r.prompt} provider=${r.provider} in=${r.usage?.inputTokens ?? '-'} out=${r.usage?.outputTokens ?? '-'} provider_request_id=${r.providerRequestId ?? '-'}`);
      res.json(r.data);
    } catch (err) {
      if (err instanceof RangeError) return res.status(400).json({ code: 'invalid', message: err.message, retryable: false });
      const e = toProviderError(err, provider.name); // never log the ticket or the raw answer
      console.error(`[triage] failed kind=${e.kind} detail=${e.detail ?? '-'} provider_request_id=${e.providerRequestId ?? '-'}`);
      const http = toHttp(e);
      res.status(http.status).json(http.body);
    }
  });

  app.post('/api/answer', async (req, res) => {
    const body = z.object({ question: z.string().trim().min(1).max(2000) }).strict().safeParse(req.body);
    if (!body.success) return res.status(400).json({ code: 'invalid', message: 'Body must be { question: string }', retryable: false });
    try {
      const r = await answerQuestion(provider, body.data.question, { promptVersion });
      // The browser gets the answer and whether it is complete. Provider ids and usage stay in the log.
      console.log(`[answer] prompt=${r.prompt} provider=${r.provider} finish=${r.finish} in=${r.usage?.inputTokens ?? '-'} out=${r.usage?.outputTokens ?? '-'} attempts=${r.attempts} provider_request_id=${r.providerRequestId ?? '-'}`);
      res.json({ text: r.text, finish: r.finish });
    } catch (err) {
      const e = toProviderError(err, provider.name);
      console.error(`[answer] failed kind=${e.kind} status=${e.status ?? '-'} provider_request_id=${e.providerRequestId ?? '-'}`);
      const http = toHttp(e);
      res.status(http.status).json(http.body);
    }
  });

  app.post('/api/chat', async (req, res) => {
    const body = ChatBody.safeParse(req.body);
    if (!body.success) return res.status(400).json({ error: 'Invalid chat request' });

    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    const abort = new AbortController();
    res.on('close', () => abort.abort()); // browser left: stop paying for tokens

    const send = (e: StreamEvent) => res.write(`event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`);
    const started = performance.now();
    let firstDeltaMs: number | undefined;
    let deltas = 0;
    try {
      for await (const event of provider.streamText(CHAT_INSTRUCTIONS, body.data.messages, abort.signal)) {
        if (event.type === 'delta' && deltas++ === 0) firstDeltaMs = Math.round(performance.now() - started);
        send(event);
      }
    } catch (err) {
      if (!abort.signal.aborted) send({ type: 'error', message: 'AI provider unavailable. Please retry.' });
    }
    // Metadata only: never log message content or keys.
    console.log(`[chat] provider=${provider.name} first_delta_ms=${firstDeltaMs ?? '-'} deltas=${deltas} ` +
      `total_ms=${Math.round(performance.now() - started)} aborted=${abort.signal.aborted}`);
    res.end();
  });

  return app;
}
