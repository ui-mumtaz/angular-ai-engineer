import type { Server } from 'node:http';
import type { Health } from './health.js';
import { logEvent } from './log.js';

/**
 * Leave like a good waiter: take no new tables, finish the ones you have, then go home.
 * `maxMs` must be shorter than the patience of the platform. The documentation of Docker says 10 seconds, but on my computer it pulled the plug after 3.
 * So set it yourself: `docker run --stop-timeout 10`, or `stop_grace_period` in a compose file.
 */
export function stopCleanly(server: Server, health: Health, last: (() => Promise<unknown>)[] = [], { noticeMs = 1_000, maxMs = 8_000 } = {}): (signal: string) => Promise<void> {
  let running: Promise<void> | undefined;
  const stop = async (signal: string) => {
    const started = performance.now();
    health.stopping = true; // /readyz says no from now on
    logEvent('info', 'stopping', { signal });
    await new Promise((r) => setTimeout(r, noticeMs)); // the load balancer needs a moment to notice; until then, requests still arrive
    const cut = setTimeout(() => { logEvent('warn', 'connections_cut'); server.closeAllConnections(); }, Math.max(0, maxMs - noticeMs));
    const idle = setInterval(() => server.closeIdleConnections(), 100); // a browser keeps its line open after the answer, and we would wait for nothing
    await new Promise<void>((r) => { server.close(() => r()); });
    clearTimeout(cut); clearInterval(idle);
    for (const work of last) await work().catch(() => logEvent('error', 'stop_step_failed')); // one failed step must not stop the next one
    logEvent('info', 'stopped', { signal, ms: Math.round(performance.now() - started) });
  };
  return (signal) => (running ??= stop(signal)); // a second signal doesn't start it again
}
