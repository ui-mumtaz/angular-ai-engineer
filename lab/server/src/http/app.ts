import express, { type Router } from 'express';
import { z } from 'zod';
import type { AiProvider } from '../ai/contract.js';
import { triageTicket } from '../triage/triage.service.js';
import { streamChat } from '../chat/chat.service.js';
import { recent } from '../chat/recent.js';
import { answerQuestion } from '../answer/answer.service.js';
import { toHttp, toProviderError } from '../ai/provider-error.js';
import type { describeConfig } from '../config.js';
import type { Who } from '../tools/who.js';
import { requestLog } from './request-log.js';
import { sendStream } from './sse.js';
import { RateLimit, rateLimit } from '../usage/rate-limit.js';

/** Limits against abuse, not against long conversations: the browser sends its last 40 messages, and `recent` decides what the model sees. */
const ChatBody = z.object({
  messages: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().min(1).max(20_000) })).min(1).max(40)
    .refine((all) => all.at(-1)!.role === 'user' && all.at(-1)!.content.length <= 4000, 'the last message must be a question of up to 4000 characters'),
});

const startedAt = Date.now();

export function createApp(provider: AiProvider, config?: ReturnType<typeof describeConfig>, log?: (line: string) => void, promptVersion?: number, knowledge?: Router) {
  const app = express();
  app.disable('x-powered-by');
  app.use(requestLog(log));
  const limited = rateLimit(new RateLimit({ burst: 20, perMinute: 20 }), (req) => (req.res?.locals.who as Who | undefined)?.userId ?? req.ip ?? 'unknown');
  app.post(['/api/triage', '/api/answer', '/api/chat', '/api/knowledge/ask', '/api/documents', '/api/vision/read', '/api/voice/*door', '/api/scans', '/api/scans/:id/ask'], limited); // every route that calls a model
  app.use('/api/chat', express.json({ limit: '1mb' })); // a conversation is bigger than one ticket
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
    if (!body.success) return res.status(400).json({ code: 'invalid', message: 'Body must be { messages: [...] }', retryable: false });
    const { messages, trimmed } = recent(body.data.messages);
    const left = new AbortController();
    res.on('close', () => left.abort()); // the browser is gone: stop the model call too

    const started = performance.now();
    const ms = () => Math.round(performance.now() - started);
    let firstMs: number | undefined, deltas = 0, end = 'end=unknown';
    async function* counted() {
      for await (const e of streamChat(provider, messages, left.signal)) {
        if (e.type === 'delta' && deltas++ === 0) firstMs = ms();
        if (e.type === 'done') end = `end=${e.finish} model=${e.model} in=${e.usage?.inputTokens ?? '-'} out=${e.usage?.outputTokens ?? '-'} provider_request_id=${e.providerRequestId ?? '-'}`;
        yield e;
      }
    }
    try {
      await sendStream(res, counted(), left.signal, { trimmed });
    } catch (err) {
      const e = toProviderError(err, provider.name);
      end = `end=${left.signal.aborted ? 'stopped_by_browser' : e.kind} status=${e.status ?? '-'} provider_request_id=${e.providerRequestId ?? '-'}`;
    }
    // Metadata only: never log message content or keys.
    console.log(`[chat] provider=${provider.name} messages=${messages.length}/${body.data.messages.length} first_text_ms=${firstMs ?? '-'} deltas=${deltas} total_ms=${ms()} ${end}`);
  });

  if (knowledge) app.use('/api', knowledge);

  return app;
}
