import express, { type ErrorRequestHandler } from 'express';
import { z } from 'zod';
import { toHttp, toProviderError } from '../ai/provider-error.js';
import { AudioError, MAX_AUDIO_BYTES, type AudioProblem } from './audio-file.js';
import type { Speaker } from './speak.js';
import { speakable } from './speakable.js';
import type { Transcriber } from './transcribe.js';

const SAY: Record<AudioProblem, string> = { empty: "We didn't hear anything. Please try again.", too_big: 'This recording is too long. Please ask a shorter question.', not_audio: "We can't open this recording." };

/** Two small doors: sound to text, and text to sound. What happens with the text is still decided by the chat, with all its checks. */
export function voiceRouter(ears: Transcriber, voice: Speaker) {
  const router = express.Router();

  router.post('/transcribe', express.raw({ type: () => true, limit: MAX_AUDIO_BYTES }), async (req, res) => {
    const started = performance.now();
    try {
      const t = await ears.transcribe(Buffer.isBuffer(req.body) ? req.body : new Uint8Array(), AbortSignal.timeout(30_000));
      // How long and how fast. What somebody said never goes into a log.
      console.log(`[voice] heard bytes=${req.body.length} characters=${t.text.length} ms=${Math.round(performance.now() - started)} provider_request_id=${t.providerRequestId ?? '-'}`);
      if (!t.text) return res.status(400).json({ code: 'empty', message: SAY.empty, retryable: true });
      res.json({ text: t.text.slice(0, 4000) }); // a text for the input box. Nobody sends it but the customer
    } catch (err) {
      if (err instanceof AudioError) return res.status(400).json({ code: err.code, message: SAY[err.code], retryable: err.code === 'empty' });
      fail(res, err, 'heard');
    }
  });

  router.post('/speak', async (req, res) => {
    const body = z.object({ text: z.string().trim().min(1).max(8_000) }).strict().safeParse(req.body);
    if (!body.success) return res.status(400).json({ code: 'invalid', message: 'Body must be { text: string }', retryable: false });
    const left = new AbortController(); res.on('close', () => left.abort());
    try {
      const s = await voice.speak(speakable(body.data.text), AbortSignal.any([left.signal, AbortSignal.timeout(45_000)]));
      console.log(`[voice] spoke seconds=${s.seconds.toFixed(1)} exact=${s.exact} first_sound_ms=${s.firstSoundMs} usd=${s.usd.toFixed(5)}`);
      // The voice said something else than the screen. The customer can still read the answer, so silence is the safe choice.
      if (!s.exact) return res.status(502).json({ code: 'not_exact', message: "We can't read this answer aloud right now.", retryable: true });
      res.set('Cache-Control', 'no-store').type('audio/wav').send(s.wav);
    } catch (err) { if (!left.signal.aborted) fail(res, err, 'spoke'); }
  });

  const fail = (res: express.Response, err: unknown, what: string) => {
    const e = toProviderError(err, 'openai'), http = toHttp(e);
    console.error(`[voice] ${what} failed kind=${e.kind} detail=${e.detail ?? '-'}`);
    res.status(http.status).json(http.body);
  };
  const tooBig: ErrorRequestHandler = (err, _req, res, next) => {
    if (err?.type === 'entity.too.large') return void res.status(413).json({ code: 'too_big', message: SAY.too_big, retryable: false });
    next(err);
  };
  router.use(tooBig);
  return router;
}
