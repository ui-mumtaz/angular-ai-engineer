import express, { type ErrorRequestHandler, type Request } from 'express';
import { z } from 'zod';
import type { AiProvider } from '../ai/contract.js';
import { toHttp, toProviderError } from '../ai/provider-error.js';
import { getOrder } from '../tools/orders.js';
import type { ToolContext } from '../tools/tool.js';
import type { Who } from '../tools/who.js';
import { ImageError, MAX_BYTES, checkImage, type ImageProblem } from './image-file.js';
import { checkReading, readScreen } from './screen.js';
import { TicketDesk } from './tickets.js';

const SAY: Record<ImageProblem, string> = {
  empty: 'Please choose a picture.', too_big: 'This picture is bigger than 5 MB.', not_an_image: 'Please send a PNG, JPEG or WebP picture.',
  broken: 'This picture seems to be damaged.', too_small: 'This picture is too small to read.', too_many_pixels: 'This picture has too many pixels. Please send only the part with the error.',
};

/** `who` comes from our server. The request can't say who it is. */
export function visionRouter(provider: AiProvider, who: (req: Request) => Who, desk = new TicketDesk()) {
  const router = express.Router();

  /** The body is the picture itself, not JSON and not a form.. */
  router.post('/read', express.raw({ type: () => true, limit: MAX_BYTES }), async (req, res) => {
    const user = who(req);
    try {
      const picture = checkImage(Buffer.isBuffer(req.body) ? req.body : new Uint8Array());
      const { reading, usage, prompt } = await readScreen(provider, picture);
      const draft = await checkReading(reading, async (order_id) => user.can.has('orders:read') && 'id' in ((await getOrder.run({ order_id }, { who: user } as ToolContext)) as object));
      // Size and result only. A picture of somebody's screen never goes into a log.
      console.log(`[vision] prompt=${prompt} type=${picture.type} size=${picture.width}x${picture.height} outcome=${draft.outcome} sure=${draft.code?.sure ?? '-'} in=${usage?.inputTokens ?? '-'} out=${usage?.outputTokens ?? '-'}`);
      res.json(draft.outcome === 'draft' ? { draftId: desk.keep(user, draft), ...draft } : draft);
    } catch (err) {
      if (err instanceof ImageError) return res.status(400).json({ code: err.code, message: SAY[err.code], retryable: false });
      const e = toProviderError(err, provider.name);
      console.error(`[vision] failed kind=${e.kind} detail=${e.detail ?? '-'} provider_request_id=${e.providerRequestId ?? '-'}`);
      const http = toHttp(e);
      res.status(http.status).json(http.body);
    }
  });

  router.post('/tickets', express.json({ limit: '32kb' }), (req, res) => {
    const body = z.object({ draftId: z.uuid(), code: z.string().trim().max(20).optional(), note: z.string().trim().max(2000) }).strict().safeParse(req.body);
    if (!body.success) return res.status(400).json({ code: 'invalid', message: 'Please check the values of the ticket.', retryable: false });
    const ticket = desk.send(who(req), body.data.draftId, { code: body.data.code || undefined, note: body.data.note });
    if (!ticket) return res.status(404).json({ code: 'gone', message: 'This draft is no longer there. Please send the picture again.', retryable: false });
    res.status(201).json({ id: ticket.id, category: ticket.category, priority: ticket.priority });
  });

  const tooBig: ErrorRequestHandler = (err, _req, res, next) => {
    if (err?.type === 'entity.too.large') return void res.status(413).json({ code: 'too_big', message: SAY.too_big, retryable: false });
    next(err);
  };
  router.use(tooBig);
  return router;
}
