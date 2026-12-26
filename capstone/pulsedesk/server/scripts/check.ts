/** Smoke test for a running server: the main path of every person, with the real model. Usage: npm run check [-- http://localhost:3200] */
import { Browser } from '../src/testing/parts.js';

const base = process.argv[2] ?? 'http://localhost:3200', by = (id: string) => new Browser(base).as(id), started = Date.now();
const show = (title: string, x: unknown) => console.log(`\n== ${title}\n${typeof x === 'string' ? x : JSON.stringify(x, null, 1)}`);
const [anna, ben, cara, dana, eli] = await Promise.all(['anna', 'ben', 'cara', 'dana', 'eli'].map(by)) as [Browser, Browser, Browser, Browser, Browser];

const say = (who: string, q: string, a: Awaited<ReturnType<Browser['ask']>>, ms: number) => show(`${who}: ${q}`, `${a.steps.join(' → ') || 'no tools'}  (${(ms / 1000).toFixed(1)} s)\n${a.message?.text ?? JSON.stringify(a.error ?? a.body)}\n${JSON.stringify(a.message?.detail ?? {})}`);
const ask = async (who: string, b: Browser, q: string) => { const t = Date.now(), a = await b.ask(q); say(who, q, a, Date.now() - t); return a; };
await Promise.all([
  ask('anna', anna, 'How long do I have to ask for a refund, and is ORD-1042 still in that time?'),
  ask('ben', ben, 'Please refund ORD-1042.'),
  ask('cara', cara, 'What is the status of ORD-1042?'),
]);
const r = await ask('anna', anna, 'We bought ORD-1042 twice by mistake. Please ask for a refund.');
show('requests for dana', (await dana.send('GET', '/api/approvals')).body.filter((x: any) => x.status === 'waiting').map((x: any) => `${x.orderId} ${x.amountCents / 100} USD: ${x.reason}`));
await ask('anna', anna, 'I want to talk to a person. The export of my project stops at 80 percent.');
const t = await cara.send('POST', '/api/tickets', { text: 'How many days do I have for a refund? I was charged this week.', requestId: crypto.randomUUID() }), n = t.body.id.slice(2);
show('a suggestion for dana', (await dana.send('POST', `/api/tickets/${n}/draft`)).body);
show('inbox', (await dana.send('GET', '/api/inbox')).body.map((x: any) => `T-${x.id} ${x.priority ?? 'not sorted'} ${x.category ?? ''}: ${x.summary ?? x.text}`));
show('usage', (await eli.send('GET', '/api/usage')).body);
console.log(`\n${r.message ? 'ok' : 'FAILED'} in ${((Date.now() - started) / 1000).toFixed(0)} s`);
if (!r.message) process.exitCode = 1;
