import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';
import type { Accounts } from '../auth/sessions.js';

/** "__Host-" is a promise that the browser checks: only over a secure connection, only for this host, for all paths. */
const COOKIE = '__Host-session', RULES = 'Path=/; Secure; HttpOnly; SameSite=Lax';
export const tokenIn = (cookies = '') => cookies.split(';').map((c) => c.trim()).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
export const sessionCookie = (token: string, hours: number) => `${COOKIE}=${token}; ${RULES}; Max-Age=${hours * 3600}`;
export const clearCookie = () => `${COOKIE}=; ${RULES}; Max-Age=0`;

/** The browser adds the cookie to every request to us, also when another website has sent it. This header tells us who did, and a page can't fake it. */
export const ownPagesOnly: RequestHandler = (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method) || req.get('sec-fetch-site') === 'same-origin') return next();
  res.status(403).json({ code: 'other_site', message: 'This request did not come from our own page.', retryable: false });
};
/** Finds out who is asking. It doesn't decide anything: that is the job of the list of routes. */
export const whoIs = (accounts: Accounts): RequestHandler => async (req, res, next) => {
  const token = tokenIn(req.headers.cookie);
  res.locals.who = token ? await accounts.find(token) : undefined;
  next();
};

/**
 * What the browser may do with our page: only our own scripts, no other server, and nobody may put us into a frame.
 * If a text of a model or a customer ever became HTML by mistake, its script wouldn't run, and it couldn't send anything away.
 */
export const headers: RequestHandler = (_req, res, next) => {
  res.setHeader('x-request-id', randomUUID()); // a person can send it to us, and we find the line in our log
  res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'");
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000'); // browsers ignore it on http://localhost
  next();
};
