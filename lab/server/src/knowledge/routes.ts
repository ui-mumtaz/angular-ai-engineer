import express, { Router, type ErrorRequestHandler, type Request, type RequestHandler, type Response } from 'express';
import { z } from 'zod';
import type { AiProvider } from '../ai/contract.js';
import { ProviderError, toHttp } from '../ai/provider-error.js';
import { askKnowledge } from '../rag/ask.js';
import type { HybridIndex } from '../rag/hybrid.js';
import type { Who } from '../tools/who.js';
import type { Documents } from './documents.js';
import { LIMITS, UploadError } from './parse.js';
import { exactQuote } from './quote.js';

const bad = (message: string) => ({ code: 'invalid', message, retryable: false });

/** Upload, list, ask, and open a source. `whoIs` reads the session on our server. Until there is a real sign-in, it's a demo user. */
export function knowledgeRoutes(provider: AiProvider, documents: Documents, index: Pick<HybridIndex, 'for'>, whoIs: (req: Request) => Who | undefined): Router {
  const r = Router();
  const signedIn: RequestHandler = (req, res, next) => {
    const who = whoIs(req);
    if (!who) return void res.status(401).json({ code: 'signed_out', message: 'Please sign in.', retryable: false });
    res.locals.who = who; next();
  };
  const mayWrite: RequestHandler = (_req, res, next) => {
    if (!who(res).can.has('docs:write')) return void res.status(403).json({ code: 'forbidden', message: "You can't add documents. Ask an owner of your account.", retryable: false });
    next();
  };
  const who = (res: Response) => res.locals.who as Who;

  // The file is the body, and nothing else. So we don't need a parser for forms. The name travels in a header, never in the address: addresses end up in logs.
  r.post('/documents', signedIn, mayWrite, express.raw({ type: 'application/octet-stream', limit: LIMITS.bytes }), async (req, res) => {
    let name = ''; try { name = decodeURIComponent(req.get('x-file-name') ?? ''); } catch { /* not a valid name: refused below */ }
    if (!name || !Buffer.isBuffer(req.body)) return res.status(400).json(bad('Send the file as application/octet-stream, with its name in x-file-name'));
    const d = await documents.add(who(res), name, req.body);
    console.log(`[upload] kind=${d.kind} bytes=${req.body.length} passages=${d.passages} changed=${d.changed} tokens=${d.tokens}`); // no name, no text
    res.status(201).json({ file: d.file, title: d.title, passages: d.passages, changed: d.changed });
  });

  r.get('/documents', signedIn, async (_req, res) => { res.json(await documents.list(who(res))); });

  r.get('/passages/:id', signedIn, async (req, res) => {
    const p = await documents.passage(who(res), String(req.params.id));
    // The same answer for "not there" and "not for you". Otherwise, a stranger learns which documents exist.
    if (!p) return res.status(404).json({ code: 'not_found', message: 'This source is not there any more.', retryable: false });
    res.json(p);
  });

  r.post('/knowledge/ask', signedIn, async (req, res) => {
    const body = z.object({ question: z.string().trim().min(1).max(1000) }).strict().safeParse(req.body);
    if (!body.success) return res.status(400).json(bad('Body must be { question: string } with up to 1000 characters'));
    const a = await askKnowledge(provider, index.for(who(res)), body.data.question);
    console.log(`[ask] outcome=${a.outcome} passages=${a.hits.length} citations=${a.citations.length} in=${a.usage?.inputTokens ?? '-'} out=${a.usage?.outputTokens ?? '-'}`);
    const text = (id: string) => a.hits.find((h) => h.passage.id === id)!.passage.text;
    res.json({ outcome: a.outcome, text: a.text, citations: a.citations.map((c) => ({ ...c, quote: exactQuote(text(c.id), c.quote) ?? c.quote })) });
  });

  const failed: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof UploadError) return void res.status(err.code === 'busy' ? 503 : 422).json({ code: err.code, message: err.message, retryable: err.code === 'busy' });
    if (err?.type === 'entity.too.large') return void res.status(413).json({ code: 'too_big', message: `This file is too big. The limit is ${LIMITS.bytes / 1024 / 1024} MB.`, retryable: false });
    if (err instanceof ProviderError) { const h = toHttp(err); return void res.status(h.status).json(h.body); }
    console.error(`[knowledge] failed ${(err as Error).name} ${(err as { code?: string }).code ?? ''}`); // no message: it can contain text from a document
    res.status(503).json({ code: 'unavailable', message: 'The knowledge base is not available. Please try again.', retryable: true });
  };
  r.use(failed);
  return r;
}
