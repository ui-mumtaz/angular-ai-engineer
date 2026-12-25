import { randomUUID } from 'node:crypto';
import express, { type ErrorRequestHandler, type Request, type Response } from 'express';
import { z } from 'zod';
import type { AiProvider } from '../ai/contract.js';
import { toHttp, toProviderError } from '../ai/provider-error.js';
import type { Embedder } from '../rag/embed.js';
import type { Retriever } from '../rag/retriever.js';
import { VectorIndex } from '../rag/vector-index.js';
import type { Who } from '../tools/who.js';
import { askDocument, type Turn } from './document-chat.js';
import { DocumentError, LIMITS, openPdf, type DocumentProblem, type OpenDocument } from './document-pages.js';
import { pagePassages, readPage, type ReadPage } from './document.js';

const SAY: Record<DocumentProblem, string> = {
  empty: 'This file is empty.', too_big: 'This file is bigger than 10 MB.', not_a_pdf: 'Please send a PDF file.', broken: 'This PDF seems to be damaged.',
  protected: 'This PDF has a password. Please send a copy without one.', too_many_pages: `Please send at most ${LIMITS.pages} pages.`,
};
interface Room { who: Who; doc: OpenDocument; pages: ReadPage[]; index: Retriever; turns: Turn[]; until: number }
const MINUTES = 30;

/** A room for one document and one customer. In memory, and closed after 30 minutes: a real application saves the pages in its database. */
export function documentRouter(provider: AiProvider, embedder: Embedder, who: (req: Request) => Who, maxRooms = 20) {
  const router = express.Router(), rooms = new Map<string, Room>();
  const close = (id: string) => { rooms.get(id)?.doc.close().catch(() => {}); rooms.delete(id); };
  const clean = () => { for (const [id, r] of rooms) if (r.until < Date.now()) close(id); while (rooms.size >= maxRooms) close(rooms.keys().next().value!); };
  /** Somebody else's document and one that doesn't exist look the same from outside. */
  const roomOf = (req: Request<{ id: string }>): Room | undefined => {
    const r = rooms.get(req.params.id), user = who(req);
    return r && r.until > Date.now() && r.who.userId === user.userId && r.who.customerId === user.customerId ? r : undefined;
  };
  const gone = (res: Response) => void res.status(404).json({ code: 'gone', message: 'This document is no longer open. Please upload it again.', retryable: false });
  const fail = (res: Response, err: unknown, what: string) => {
    const e = toProviderError(err, provider.name), http = toHttp(e);
    console.error(`[scan] ${what} failed kind=${e.kind} detail=${e.detail ?? '-'}`);
    res.status(http.status).json(http.body);
  };

  router.post('/', express.raw({ type: () => true, limit: LIMITS.bytes }), async (req, res) => {
    const user = who(req); let doc: OpenDocument | undefined;
    try {
      doc = await openPdf(Buffer.isBuffer(req.body) ? req.body : new Uint8Array());
      const pages: ReadPage[] = []; let tokens = 0;
      const signal = AbortSignal.timeout(180_000);
      for (let i = 0; i < doc.pages.length; i += 3) { // three pages at a time: faster than one, and kind to the rate limit
        for (const r of await Promise.all(doc.pages.slice(i, i + 3).map((p) => readPage(provider, doc!, p, { signal })))) { pages.push(r.page); tokens += r.usage.inputTokens + r.usage.outputTokens; }
      }
      const passages = pagePassages('document.pdf', 'Document', pages);
      if (!passages.length) { await doc.close(); return res.status(422).json({ code: 'no_text', message: "We can't read anything in this document.", retryable: false }); }
      const index = await VectorIndex.build(embedder, passages);
      clean();
      const id = randomUUID(); rooms.set(id, { who: user, doc, pages, index, turns: [], until: Date.now() + MINUTES * 60_000 });
      console.log(`[scan] pages=${pages.length} by_model=${pages.filter((p) => p.by === 'model').length} doubts=${pages.filter((p) => p.doubts.length).length} tokens=${tokens}`);
      res.status(201).json({ id, pages: pages.map(({ number, by, doubts }) => ({ number, by, doubts })) });
    } catch (err) {
      await doc?.close();
      if (err instanceof DocumentError) return res.status(400).json({ code: err.code, message: SAY[err.code], retryable: false });
      fail(res, err, 'reading');
    }
  });

  router.post('/:id/ask', express.json({ limit: '32kb' }), async (req: Request<{ id: string }>, res) => {
    const body = z.object({ question: z.string().trim().min(1).max(1_000) }).strict().safeParse(req.body);
    if (!body.success) return res.status(400).json({ code: 'invalid', message: 'Body must be { question: string }', retryable: false });
    const room = roomOf(req);
    if (!room) return gone(res);
    try {
      const { tokens, searched: _, ...answer } = await askDocument(provider, room.index, room.pages, room.turns, body.data.question);
      room.turns.push({ question: body.data.question, answer: answer.text }); // the conversation lives here, so the browser can't change what was said
      if (room.turns.length > 20) room.turns.shift();
      console.log(`[scan] outcome=${answer.outcome} sources=${answer.sources.length} turns=${room.turns.length} tokens=${tokens}`);
      res.json(answer);
    } catch (err) { fail(res, err, 'question'); }
  });

  /** The original page, so that a person can compare it with the quote. */
  router.get('/:id/pages/:page', async (req: Request<{ id: string; page: string }>, res) => {
    const room = roomOf(req), page = Number(req.params.page);
    if (!room || !room.pages.some((p) => p.number === page)) return gone(res);
    res.set('Cache-Control', 'no-store').type('image/png').send(Buffer.from((await room.doc.draw(page, 1200)).data));
  });

  const tooBig: ErrorRequestHandler = (err, _req, res, next) => {
    if (err?.type === 'entity.too.large') return void res.status(413).json({ code: 'too_big', message: SAY.too_big, retryable: false });
    next(err);
  };
  router.use(tooBig);
  return router;
}
