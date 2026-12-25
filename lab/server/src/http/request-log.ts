import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';

/**
 * One line per request: id, method, path, status, duration. Metadata only:
 * no bodies, no headers, no ticket text, no keys. The id goes back to the browser
 * in x-request-id, so a support person can match a user's error to a log line.
 */
export function requestLog(log: (line: string) => void = console.log): RequestHandler {
  return (req, res, next) => {
    const id = randomUUID().slice(0, 8);
    const started = performance.now();
    res.setHeader('x-request-id', id);
    res.on('finish', () => {
      const path = req.baseUrl + (typeof req.route?.path === 'string' ? req.route.path : req.path); // "/passages/:id" and not the id: it contains the name of a file
      log(`[http] id=${id} ${req.method} ${path} status=${res.statusCode} ms=${Math.round(performance.now() - started)}`);
    });
    next();
  };
}
