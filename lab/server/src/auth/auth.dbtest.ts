/** Tests that try to break in. They need the course database, and they use their own copy: npm run test:db */
import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import type pg from 'pg';
import { DEMO_USERS } from '../../db/seed/demo-accounts.js';
import { runTool, type ToolContext } from '../tools/tool.js';
import { Once } from '../tools/once.js';
import { checkPassword, hashPassword } from './password.js';
import { dbOrderTools } from './orders.js';
import { secured } from './secured.js';
import { Accounts, Guesses } from './sessions.js';
import { asCustomer } from './tenant.js';
import { Browser, freshDatabase, listen } from './test-server.js';

let pool: pg.Pool, server: Awaited<ReturnType<typeof listen>>, guesses: Guesses, now = Date.now();
const anna = DEMO_USERS.find((u) => u.id === 'anna')!;
const open = (headers?: Record<string, string>) => new Browser(server.base, headers);
before(async () => { pool = await freshDatabase('course_test_auth'); });
beforeEach(async () => {
  await server?.close(); await pool.query('truncate sessions'); await pool.query("update users set disabled_at = null, can = '{orders:read,seats:add}' where id = 'anna'");
  now = Date.now(); guesses = new Guesses(5, 900_000, () => now);
  const inside = express(); inside.get('/api/added-later', (_q, r) => { r.json({ secret: true }); }); inside.get('/api/health', (_q, r) => { r.json({ ok: true }); });
  server = await listen(secured(pool, inside, { accounts: new Accounts(pool, guesses) }));
});
after(async () => { await server?.close(); await pool?.end(); });

test('a password is saved with its own salt, and only the right one fits', async () => {
  const a = await hashPassword('correct horse'), b = await hashPassword('correct horse');
  assert.notEqual(a, b); assert.doesNotMatch(a, /correct/);
  assert.equal(await checkPassword('correct horse', a), true); assert.equal(await checkPassword('Correct horse', a), false);
});
test('without a sign-in, everything is closed, also a route that somebody added later', async () => {
  for (const path of ['/api/orders', '/api/orders/ORD-1042', '/api/me', '/api/added-later']) assert.equal((await open().send('GET', path)).status, 401, path);
  assert.equal((await open().send('GET', '/api/health')).status, 200);
});
test('sign in: the cookie is closed to scripts and to other sites, and the answer has no token in it', async () => {
  const b = open(), r = await b.send('POST', '/api/sign-in', { email: ' ANNA@alpine.example ', password: anna.password });
  assert.equal(r.status, 200); assert.equal(r.body.name, 'Anna');
  for (const rule of ['Secure', 'HttpOnly', 'SameSite=Lax', 'Path=/']) assert.ok(r.setCookie!.includes(rule), rule);
  assert.ok(!JSON.stringify(r.body).includes(b.cookie.split('=')[1]!));
  assert.equal((await b.send('GET', '/api/added-later')).status, 200);
});
test('the database never contains the token', async () => {
  const b = await open().as('anna'), token = b.cookie.split('=')[1]!;
  assert.ok(!JSON.stringify((await pool.query('select * from sessions')).rows).includes(token));
});
test('a wrong password and an unknown address look the same', async () => {
  const a = await open().send('POST', '/api/sign-in', { email: anna.email, password: 'no' }), b = await open().send('POST', '/api/sign-in', { email: 'nobody@alpine.example', password: 'no' });
  assert.deepEqual(a, b); assert.equal(a.status, 401);
});
test('five wrong guesses close the account for a while, also for the right password, also at the same moment', async () => {
  const all = await Promise.all(Array.from({ length: 12 }, () => open().send('POST', '/api/sign-in', { email: anna.email, password: 'no' })));
  assert.equal(all.filter((r) => r.status === 401).length, 5); assert.equal(all.filter((r) => r.status === 429).length, 7);
  assert.equal((await open().send('POST', '/api/sign-in', { email: anna.email, password: anna.password })).status, 429);
  now += 900_001;
  assert.equal((await open().send('POST', '/api/sign-in', { email: anna.email, password: anna.password })).status, 200);
});
test('another customer: every way to ask for their order says 404, like an order that does not exist', async () => {
  const cara = await open().as('cara');
  const foreign = await cara.send('GET', '/api/orders/ORD-1042'), missing = await cara.send('GET', '/api/orders/ORD-9999');
  assert.deepEqual(foreign, missing); assert.equal(foreign.status, 404);
  for (const path of ['/api/orders?customer_id=cus_a', '/api/orders?customerId=cus_a']) assert.deepEqual((await cara.send('GET', path)).body.map((o: { id: string }) => o.id), ['ORD-1041', 'ORD-1040']);
  const pretending = open({ 'sec-fetch-site': 'same-origin', 'x-customer-id': 'cus_a', 'x-user-id': 'anna' }); pretending.cookie = cara.cookie;
  assert.equal((await pretending.send('GET', '/api/orders/ORD-1042')).status, 404);
});
test('an invented, changed or empty token opens nothing', async () => {
  const good = (await open().as('anna')).cookie;
  for (const cookie of ['__Host-session=', '__Host-session=anna', `${good}x`, good.replace('__Host-', ''), "__Host-session=' or true --"]) { const b = open(); b.cookie = cookie; assert.equal((await b.send('GET', '/api/me')).status, 401, cookie); }
});
test('after signing out, a copied cookie is worthless', async () => {
  const b = await open().as('anna'), thief = open(); thief.cookie = b.cookie;
  assert.equal((await thief.send('GET', '/api/me')).status, 200);
  assert.equal((await b.send('POST', '/api/sign-out')).status, 204);
  assert.equal((await thief.send('GET', '/api/me')).status, 401);
});
test('a session ends after 30 quiet minutes, and after 8 hours in any case', async () => {
  for (const sql of ["last_seen_at = now() - interval '31 minutes'", "expires_at = now() - interval '1 second'"]) {
    const b = await open().as('anna'); await pool.query(`update sessions set ${sql}`);
    assert.equal((await b.send('GET', '/api/me')).status, 401, sql);
  }
});
test('a removed permission and a disabled user count at once, in a session that is already open', async () => {
  const b = await open().as('anna');
  assert.equal((await b.send('GET', '/api/orders')).status, 200);
  await pool.query("update users set can = '{}' where id = 'anna'"); assert.equal((await b.send('GET', '/api/orders')).status, 403);
  await pool.query("update users set disabled_at = now() where id = 'anna'"); assert.equal((await b.send('GET', '/api/me')).status, 401);
  assert.equal((await open().send('POST', '/api/sign-in', { email: anna.email, password: anna.password })).status, 401);
});
test('another website can not use the cookie to send something', async () => {
  const cookie = (await open().as('anna')).cookie;
  for (const headers of [{ 'sec-fetch-site': 'cross-site' }, { 'sec-fetch-site': 'same-site' }, {}] as Record<string, string>[]) { const b = open(headers); b.cookie = cookie; assert.equal((await b.send('POST', '/api/sign-out')).status, 403); }
  const b = open(); b.cookie = cookie; assert.equal((await b.send('GET', '/api/me')).status, 200);
});

test('the second net: a query without "where" still returns only one customer', async () => {
  const forgotten = (customerId: string) => asCustomer(pool, { customerId }, async (c) => (await c.query<{ customer_id: string }>('select customer_id from orders')).rows.map((r) => r.customer_id));
  assert.deepEqual(await forgotten('cus_a'), ['cus_a', 'cus_a']); assert.deepEqual(await forgotten('cus_b'), ['cus_b', 'cus_b']);
  assert.deepEqual(await forgotten(''), []); assert.deepEqual(await forgotten("cus_a' or true --"), []);
});
test('the customer does not stay in the connection for the next request', async () => {
  const c = await pool.connect(); c.release();
  for (let i = 0; i < 8; i++) await asCustomer(pool, { customerId: 'cus_a' }, async (x) => x.query('select 1'));
  for (let i = 0; i < 8; i++) assert.deepEqual((await pool.query("select nullif(current_setting('app.customer_id', true), '') as id, current_user as role")).rows[0], { id: null, role: 'course' });
});
test('many customers at the same moment never mix', async () => {
  const seen = await Promise.all(Array.from({ length: 60 }, (_, i) => { const customerId = i % 2 ? 'cus_a' : 'cus_b'; return asCustomer(pool, { customerId }, async (c) => { await c.query('select pg_sleep(0.005)'); return (await c.query<{ customer_id: string }>('select customer_id from orders')).rows.every((r) => r.customer_id === customerId); }); }));
  assert.ok(seen.every(Boolean));
});
test('every table that the customer role may read has a filter; the others are closed to it', async () => {
  const { rows } = await pool.query<{ name: string; rls: boolean; policies: number }>(`select c.relname name, c.relrowsecurity rls, (select count(*)::int from pg_policy p where p.polrelid = c.oid) policies
    from pg_class c where c.relkind = 'r' and c.relnamespace = 'public'::regnamespace and has_any_column_privilege('course_app', c.oid, 'select,insert,update')`);
  assert.ok(rows.length >= 1);
  assert.deepEqual(rows.filter((r) => !r.rls || !r.policies), []);
  await assert.rejects(asCustomer(pool, { customerId: 'cus_a' }, (c) => c.query('select * from users')), /permission denied/);
});
test('the tools of the model get the same filter', async () => {
  const ctx: ToolContext = { who: { userId: 'cara', customerId: 'cus_b', can: new Set(['orders:read']) }, requestId: 'r', signal: new AbortController().signal, once: new Once(), audit: () => {} };
  const ask = async (name: string, args: object) => (await runTool(dbOrderTools(pool), { id: '1', name, arguments: JSON.stringify(args) }, ctx)).result.output;
  assert.equal(await ask('get_order', { order_id: 'ORD-1042' }), '{"error":"order_not_found"}');
  assert.match(await ask('get_order', { order_id: 'ORD-1041' }), /"total":"120\.00 USD"/);
  assert.doesNotMatch(await ask('list_orders', { limit: 10, customer_id: 'cus_a' }), /ORD-1042|cus_/);
});
