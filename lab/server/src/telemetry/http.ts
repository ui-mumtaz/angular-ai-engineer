import { context, metrics, SpanKind, SpanStatusCode, trace } from '@opentelemetry/api';
import type { Request, RequestHandler } from 'express';
import { logEvent } from './log.js';
import { startSpan } from './telemetry.js';

/** The pattern, never the real path: /api/passages/:id is one name, not a million. And a path can contain private things. */
const routeOf = (req: Request) => (req.route ? `${req.baseUrl}${(req.route as { path: string }).path}` : 'unmatched');

/** One span, one log line and one measurement for every request. */
export function observeRequests(write?: (line: string) => void): RequestHandler {
  const duration = metrics.getMeter('support-desk').createHistogram('http.server.request.duration', { unit: 's', advice: { explicitBucketBoundaries: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 30] } });
  return (req, res, next) => {
    const started = performance.now(), span = startSpan(req.method, { 'http.request.method': req.method }, SpanKind.SERVER), here = trace.setSpan(context.active(), span);
    let open = true;
    const end = (finished: boolean) => {
      if (!open) return; open = false;
      const route = routeOf(req), ms = Math.round(performance.now() - started), requestId = String(res.getHeader('x-request-id') ?? '');
      span.updateName(`${req.method} ${route}`);
      span.setAttributes({ 'http.route': route, 'http.response.status_code': res.statusCode, 'app.request_id': requestId, ...(!finished && { 'app.client_left': true }) });
      if (res.statusCode >= 500) span.setStatus({ code: SpanStatusCode.ERROR });
      duration.record(ms / 1_000, { 'http.request.method': req.method, 'http.route': route, 'http.response.status_code': res.statusCode });
      context.with(here, () => logEvent(res.statusCode >= 500 ? 'error' : 'info', finished ? 'request' : 'request_left', { requestId, method: req.method, route, status: res.statusCode, ms }, write));
      span.end();
    };
    res.on('finish', () => end(true)); res.on('close', () => end(false)); // close without finish: the browser is gone
    context.with(here, next);
  };
}
