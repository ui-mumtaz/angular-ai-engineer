/** The public demo, with strangers in it. The database user in here is not a superuser, because at a provider we won't be one either. Run: npm run test:db */
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import pg from 'pg';
import { DEMO_CUSTOMERS, DEMO_ORDERS, DEMO_USERS } from '../../db/seed/demo-accounts.js';
import { Health } from '../telemetry/health.js';
import { Browser, ScriptedModel, WordEmbedder, type Say } from '../testing/parts.js';
import { RateLimit } from '../usage/rate-limit.js';
import { CUSTOMERS, ORDERS, PEOPLE } from './demo-data.js';
import { createFront, type FrontOptions } from './front.js';
import { Rooms, type RoomOptions } from './rooms.js';

const ADMIN = process.env.TEST_DATABASE_URL ?? 'postgres://pulsedesk:localdev@127.0.0.1:5434/pulsedesk', DB = 'test_public', OWNER = 'test_public_owner';
const at = (user?: string) => { const u = new URL(ADMIN); u.pathname = `/${DB}`; if (user) { u.username = user; u.password = 'only-for-tests'; } return u.href; };
const admin = async (url: string, ...sql: string[]) => { const c = new pg.Client(url); await c.connect(); try { let r; for (const s of sql) r = await c.query(s); return r!.rows; } finally { await c.end(); } };

/** A browser with more than one cookie, and with an address. */
class Visitor extends Browser {
  readonly jar = new Map<string, string>();
  constructor(base: string, ip = '10.0.0.1') { super(base, { 'sec-fetch-site': 'same-origin', 'x-test-ip': ip }); }
  override async send(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
    this.cookie = [...this.jar].map(([k, v]) => `${k}=${v}`).join('; ');
    const r = await super.send(method, path, body, headers);
    for (const c of r.headers.getSetCookie()) { const [pair = ''] = c.split(';'), i = pair.indexOf('='); if (/Max-Age=0/.test(c)) this.jar.delete(pair.slice(0, i)); else this.jar.set(pair.slice(0, i), pair.slice(i + 1)); }
    return r;
  }
  override async as(person: string) { const r = await this.send('POST', '/api/demo/as', { person }); assert.equal(r.status, 200, JSON.stringify(r.body)); return this; }
}

const open: { server: Server; rooms: Rooms }[] = [];
async function start(rounds: Say[] = [], o: Partial<RoomOptions> = {}, f: FrontOptions = {}) {
  const model = new ScriptedModel('openai', rounds);
  const rooms = new Rooms({ databaseUrl: at(OWNER), models: [model], embedder: new WordEmbedder(), publicUrl: 'http://localhost', totalUsd: 1, companyUsd: 0.5, ...o });
  await rooms.prepare();
  const server = createFront(rooms, new Health(), { ipHeader: 'x-test-ip', newRooms: new RateLimit({ burst: 100, perMinute: 100 }), requests: new RateLimit({ burst: 5_000, perMinute: 5_000 }), ...f }).listen(0);
  await new Promise((r) => server.once('listening', r)); open.push({ server, rooms });
  const base = `http://localhost:${(server.address() as AddressInfo).port}`;
  return { model, rooms, base, visitor: (ip?: string) => new Visitor(base, ip) };
}
const roomNames = async () => (await admin(at(), 'select name from public.rooms')).map((r) => r.name as string);
const schemas = async () => (await admin(at(), "select nspname from pg_namespace where nspname like 'room%'")).map((r) => r.nspname as string);

before(async () => {
  await admin(ADMIN, `drop database if exists ${DB} with (force)`, `drop role if exists ${OWNER}`, `create role ${OWNER} login createrole password 'only-for-tests'`,
    `grant pulsedesk_app, pulsedesk_staff to ${OWNER} with admin option`, `create database ${DB} owner ${OWNER}`);
  await admin(at(), 'create extension vector'); // the provider allows this to a normal owner; the image for our own computer doesn't
});
after(async () => {
  for (const x of open) { x.server.closeAllConnections(); x.server.close(); await x.rooms.stop(); }
  await admin(ADMIN, `drop database if exists ${DB} with (force)`, `drop owned by ${OWNER}`, `drop role if exists ${OWNER}`);
});

test('the people are the same as in the normal demo, minus passwords, uploads and tokens', () => {
  assert.deepEqual(CUSTOMERS, DEMO_CUSTOMERS);
  assert.deepEqual(PEOPLE.map((p) => ({ ...p, can: [...p.can] })), DEMO_USERS.map(({ id, customerId, name, can }) => ({ id, customerId, name, can: can.filter((c) => !['docs:write', 'mcp:use'].includes(c)) })));
  assert.deepEqual(ORDERS.map((o) => o.id), DEMO_ORDERS.map((o) => o.id));
});

test('looking at the page creates nothing, and one click creates one room', async () => {
  const s = await start(), v = s.visitor(), before = (await roomNames()).length;
  assert.equal((await v.send('GET', '/api/me')).status, 401);
  assert.deepEqual((await v.send('GET', '/api/demo')).body, { assistantHasBudget: true });
  assert.equal((await roomNames()).length, before);
  await v.as('anna'); await v.as('dana');
  assert.equal((await v.send('GET', '/api/me')).body.name, 'Dana');
  assert.equal((await roomNames()).length, before + 1);
});

test('a stranger never sees the texts of another visitor, not even as Dana or Eli', async () => {
  const s = await start([[{ name: 'search_help', args: { question: 'refund time limit' } }], 'Within 14 days.', 'Hello to you.']);
  const one = await s.visitor('10.0.0.2').as('anna'), two = await s.visitor('10.0.0.3').as('anna');
  const a = await one.ask('SECRET-ONE: how long do I have for a refund?');
  assert.ok(a.message, JSON.stringify(a));
  assert.equal((await one.send('POST', '/api/tickets', { text: 'SECRET-ONE ticket', requestId: crypto.randomUUID() })).status, 201);
  assert.equal((await one.send('POST', '/api/refund-requests', { orderId: 'ORD-1042', reason: 'SECRET-ONE refund', requestId: crypto.randomUUID() })).status, 201);
  await one.as('dana');
  assert.match(JSON.stringify([(await one.send('GET', '/api/inbox')).body, (await one.send('GET', '/api/approvals')).body]), /SECRET-ONE ticket.*SECRET-ONE refund/);

  assert.equal((await two.send('GET', `/api/conversations/${a.id}`)).status, 404); // the same Anna, another room
  for (const person of ['anna', 'dana', 'eli']) {
    await two.as(person);
    for (const path of ['/api/conversations', '/api/tickets', '/api/inbox', '/api/approvals', '/api/orders', '/api/documents', '/api/usage']) assert.doesNotMatch(JSON.stringify((await two.send('GET', path)).body), /SECRET-ONE/, `${person} ${path}`);
  }
});

test('the session of one room is worth nothing in another room', async () => {
  const s = await start(), one = await s.visitor('10.0.0.4').as('dana'), two = await s.visitor('10.0.0.5').as('anna');
  two.jar.set('__Host-session', one.jar.get('__Host-session')!);
  assert.equal((await two.send('GET', '/api/me')).status, 401);
  two.jar.set('__Host-room', 'made-up');
  assert.equal((await two.send('GET', '/api/me')).status, 401);
});

test('inside of a room, the rules between the customers are the normal ones', async () => {
  const s = await start(), v = await s.visitor('10.0.0.6').as('cara');
  assert.equal((await v.send('GET', '/api/orders/ORD-1042')).status, 404);
  assert.equal((await v.send('GET', '/api/inbox')).status, 403);
  assert.deepEqual((await v.send('GET', '/api/orders')).body.map((o: { id: string }) => o.id).sort(), ['ORD-1040', 'ORD-1041']);
  await v.as('anna'); const { id } = (await v.send('POST', '/api/refund-requests', { orderId: 'ORD-1042', reason: 'twice', requestId: crypto.randomUUID() })).body;
  assert.equal((await v.send('POST', `/api/approvals/${id}/decision`, { decision: 'approve', amountCents: 6000, note: '' })).status, 403);
  await v.as('dana');
  assert.equal((await v.send('POST', `/api/approvals/${id}/decision`, { decision: 'approve', amountCents: 6000, note: '' })).body.status, 'done');
});

test('what strangers must not do is closed, in every spelling', async () => {
  const s = await start(), v = await s.visitor('10.0.0.7').as('anna');
  for (const path of ['/api/sign-in', '/API/Sign-In', '/api/sign-in/', '/api/documents', '/api/DOCUMENTS/', '/api/mcp-tokens', '/mcp', '/MCP/']) {
    const r = await v.send('POST', path, path.toLowerCase().includes('documents') ? new Uint8Array([1]) : {}, { 'x-file-name': 'a.md' });
    assert.deepEqual([r.status, r.body.code], [403, 'not_in_demo'], path);
  }
  const other = new Browser(s.base, { 'sec-fetch-site': 'cross-site' });
  assert.equal((await other.send('POST', '/api/demo/as', { person: 'anna' })).body.code, 'other_site');
  assert.equal((await v.send('POST', '/api/demo/as', { person: 'root' })).status, 400);
});

test('one limit for everybody: when it is reached, no visitor gets another model call, and the rest still works', async () => {
  const s = await start(['One.', 'Two.'], { totalUsd: 0.000_01 }), v = await s.visitor('10.0.0.8').as('anna');
  await v.ask('Hello?'); const w = await s.visitor('10.0.0.9').as('anna'); await w.ask('Hello?');
  assert.equal(s.model.asked.length, 0);
  assert.deepEqual((await w.send('GET', '/api/demo')).body, { assistantHasBudget: false });
  assert.equal((await w.send('GET', '/api/orders')).body.length, 2);
});

test('one visitor can not use up the money of everybody', async () => {
  const s = await start(Array(20).fill('Hello.'), { totalUsd: 1, companyUsd: 0.000_01 }), v = await s.visitor('10.0.0.10').as('anna');
  await v.ask('Hello?'); assert.equal(s.model.asked.length, 0);
});

test('new rooms are limited for one address and in total', async () => {
  const s = await start([], { maxRooms: (await roomNames()).length + 3 }, { newRooms: new RateLimit({ burst: 2, perMinute: 0.1 }) });
  const go = (ip: string) => s.visitor(ip).send('POST', '/api/demo/as', { person: 'anna' });
  assert.deepEqual([(await go('1.1.1.1')).status, (await go('1.1.1.1')).status, (await go('1.1.1.1')).status], [200, 200, 429]);
  const many = await Promise.all(['2.2.2.2', '3.3.3.3', '4.4.4.4'].map(go));
  assert.deepEqual(many.map((r) => r.status).sort(), [200, 503, 503]);
});

test('"start over" deletes the room at once, and an old room disappears with all its tables', async () => {
  let now = Date.now();
  const s = await start([], { now: () => now, maxRooms: 100 }), v = await s.visitor('10.0.0.11').as('anna'), w = await s.visitor('10.0.0.12').as('anna');
  const n = (await schemas()).length;
  assert.equal((await v.send('POST', '/api/demo/reset', {})).status, 204);
  assert.equal((await schemas()).length, n - 1);
  assert.equal((await v.send('GET', '/api/me')).status, 401);
  now += 3 * 3_600_000;
  assert.equal((await w.send('GET', '/api/me')).status, 401); // too old, even before the cleaning
  await s.rooms.cleanUp();
  assert.deepEqual([await schemas(), await roomNames()], [[], []]);
});

test('after a restart of our server, a visitor finds the same room again', async () => {
  const one = await start([]), v = await one.visitor('10.0.0.13').as('anna');
  await v.send('POST', '/api/tickets', { text: 'Still there?', requestId: crypto.randomUUID() });
  const two = await start([]), again = two.visitor('10.0.0.13'); for (const [k, x] of v.jar) again.jar.set(k, x);
  assert.match(JSON.stringify((await again.send('GET', '/api/tickets')).body), /Still there\?/);
});
