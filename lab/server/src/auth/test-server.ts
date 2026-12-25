import type { AddressInfo } from 'node:net';
import type pg from 'pg';
import { DEMO_USERS } from '../../db/seed/demo-accounts.js';
import { connect, migrate } from '../db/db.js';
import { seedDemo } from './seed.js';

/** A fresh database for tests and for the lesson scripts, never the one with your data. */
export async function freshDatabase(name: string): Promise<pg.Pool> {
  const url = new URL(process.env.DATABASE_URL ?? 'postgres://course:localdev@127.0.0.1:5433/course');
  const admin = connect(url.href);
  await admin.query(`drop database if exists ${name} with (force)`); await admin.query(`create database ${name}`); await admin.end();
  url.pathname = `/${name}`;
  const pool = connect(url.href);
  await migrate(pool); await seedDemo(pool);
  return pool;
}

export async function listen(app: { listen(port: number): import('node:http').Server }) {
  const server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  return { base: `http://localhost:${(server.address() as AddressInfo).port}`, close: () => new Promise<void>((r) => { server.close(() => r()); server.closeAllConnections(); }) };
}

/** A small browser: it keeps the cookie, and it says that the request comes from our own page. */
export class Browser {
  cookie = '';
  constructor(private readonly base: string, readonly headers: Record<string, string> = { 'sec-fetch-site': 'same-origin' }) {}
  async send(method: string, path: string, body?: unknown) {
    const res = await fetch(this.base + path, { method, headers: { ...this.headers, ...(this.cookie && { cookie: this.cookie }), ...(body !== undefined && { 'content-type': 'application/json' }) }, body: body === undefined ? undefined : JSON.stringify(body) });
    const set = res.headers.get('set-cookie');
    if (set) this.cookie = set.split(';')[0]!;
    const text = await res.text();
    let json: any; try { json = JSON.parse(text); } catch { json = text; }
    return { status: res.status, body: json, setCookie: set };
  }
  async as(id: string) { const u = DEMO_USERS.find((x) => x.id === id)!; await this.send('POST', '/api/sign-in', { email: u.email, password: u.password }); return this; }
}
