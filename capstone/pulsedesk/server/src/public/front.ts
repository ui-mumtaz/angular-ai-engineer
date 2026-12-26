import express, { type Request, type RequestHandler } from 'express';
import { MAX_HOURS } from '../auth/sessions.js';
import { clearCookie, headers, ownPagesOnly, sessionCookie } from '../http/door.js';
import { pages } from '../http/pages.js';
import { onProblem, Problem } from '../http/route.js';
import type { Health } from '../telemetry/health.js';
import { logEvent } from '../telemetry/log.js';
import { RateLimit } from '../usage/rate-limit.js';
import { PEOPLE } from './demo-data.js';
import type { Room, Rooms } from './rooms.js';

const COOKIE = '__Host-room', RULES = 'Path=/; Secure; HttpOnly; SameSite=Lax';
const keyIn = (req: Request) => (req.headers.cookie ?? '').split(';').map((c) => c.trim()).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
const CHANGES = 300; // in one room. Nobody needs more for a look around, and a script can't fill our database

export interface FrontOptions { ipHeader?: string; newRooms?: RateLimit; requests?: RateLimit }

/** The door of the public demo. It finds the room of a visitor, and everything behind it is the normal application. */
export function createFront(rooms: Rooms, health: Health, o: FrontOptions = {}) {
  const newRooms = o.newRooms ?? new RateLimit({ burst: 6, perMinute: 0.1 }), requests = o.requests ?? new RateLimit({ burst: 120, perMinute: 240 });
  let told = false;
  const visitor = (req: Request) => {
    const address = o.ipHeader && req.get(o.ipHeader);
    if (o.ipHeader && !address && !told) { told = true; logEvent('warn', 'visitor_address_missing'); } // then all visitors share one limit, and somebody has to know
    return address || req.ip || 'unknown';
  }; // only in memory, for the limits. Never in a log and never in a table
  const slow = (limit: RateLimit, key: string, message: string) => { const wait = limit.take(key); if (wait) throw new Problem(429, 'too_many', message, true); };

  const app = express();
  app.disable('x-powered-by');
  app.use(health.routes(), headers);
  app.use('/api', (req, _res, next) => { slow(requests, visitor(req), 'Too many requests. Please wait a moment.'); next(); });
  app.use(ownPagesOnly);

  const off = (what: string): RequestHandler => () => { throw new Problem(403, 'not_in_demo', `${what} is switched off in the public demo.`); };
  app.all('/mcp', off('The access for other programs'));
  app.post('/api/sign-in', off('The sign-in with a password')); // a real password must never get here
  app.post('/api/documents', off('The upload of files'));
  app.post('/api/mcp-tokens', off('The access for other programs'));

  app.get('/api/demo', async (_req, res) => { res.setHeader('Cache-Control', 'no-store'); res.json({ assistantHasBudget: await rooms.left() > 0.002 }); });
  app.post('/api/demo/as', express.json({ limit: '1kb' }), async (req, res) => {
    const person = PEOPLE.find((p) => p.id === req.body?.person);
    if (!person) throw new Problem(400, 'invalid', 'There is no such person.');
    const key = keyIn(req);
    let room: Room | undefined = key ? await rooms.find(key) : undefined;
    const cookies: string[] = [];
    if (!room) {
      slow(newRooms, visitor(req), 'You have started this demo many times. Please try again later.');
      const made = await rooms.create();
      if (made === 'full') throw new Problem(503, 'full', 'Many people are trying this demo right now. Please come back in an hour.', true);
      room = made.room; cookies.push(`${COOKIE}=${made.token}; ${RULES}; Max-Age=86400`);
      logEvent('info', 'room_created');
    }
    cookies.push(sessionCookie(await room.desk.accounts.start(person.id), MAX_HOURS));
    res.setHeader('Set-Cookie', cookies); res.setHeader('Cache-Control', 'no-store');
    res.json({ name: person.name });
  });
  app.post('/api/demo/reset', async (req, res) => {
    const key = keyIn(req), room = key ? await rooms.find(key) : undefined;
    if (room) await rooms.remove(room.name);
    res.setHeader('Set-Cookie', [`${COOKIE}=; ${RULES}; Max-Age=0`, clearCookie()]);
    res.status(204).end();
  });

  app.use('/api', async (req, res, next) => {
    const key = keyIn(req), room = key ? await rooms.find(key) : undefined;
    if (!room) throw new Problem(401, 'sign_in', 'Please choose a person at the top of the page.');
    if (req.method !== 'GET' && ++room.changes > CHANGES) throw new Problem(429, 'too_many', 'This demo has reached its limit. Please choose "Start over".');
    req.url = req.originalUrl; req.baseUrl = ''; // the desk knows the whole path
    room.desk.app(req, res, next);
  });
  pages(app);
  app.use(onProblem);
  return app;
}
