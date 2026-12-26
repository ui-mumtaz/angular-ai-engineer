// Rehearses the public demo on your own computer, as small as the free plan of Render: 512 MB, and a tenth of a processor core.
// It gets its own empty database, with an owner who is not a superuser, as at a provider. Address: http://localhost:3210
// Usage: node --env-file=server/.env run-public.mjs        Stop and delete: node run-public.mjs stop
import { spawnSync } from 'node:child_process';
const docker = (args, o = {}) => spawnSync('docker', args, { stdio: 'inherit', ...o });
docker(['rm', '-f', 'pulsedesk-public', 'pulsedesk-public-db'], { stdio: 'ignore' });
if (process.argv[2] === 'stop') process.exit();
docker(['run', '-d', '--rm', '--name', 'pulsedesk-public-db', '--network', 'pulsedesk_default', '-e', 'POSTGRES_PASSWORD=localdev', 'pgvector/pgvector:1.0.0-pg18']);
const sql = ["create role owner login createrole password 'localdev'", 'create database demo owner owner'];
for (let i = 0; i < 60 && docker(['exec', 'pulsedesk-public-db', 'psql', '-h', '127.0.0.1', '-U', 'postgres', '-c', 'select 1'], { stdio: 'ignore' }).status; i++) await new Promise((r) => setTimeout(r, 500));
for (const s of sql) docker(['exec', 'pulsedesk-public-db', 'psql', '-U', 'postgres', '-c', s]);
docker(['exec', 'pulsedesk-public-db', 'psql', '-U', 'postgres', '-d', 'demo', '-c', 'create extension vector']);
const set = { DATABASE_URL: 'postgres://owner:localdev@pulsedesk-public-db:5432/demo', PORT: '3200', PUBLIC_URL: 'http://localhost:3210', PUBLIC_DEMO: 'on', PUBLIC_DAILY_USD: '0.05', DAILY_USD: '0.02' };
const r = docker(['run', '-d', '--name', 'pulsedesk-public', '--network', 'pulsedesk_default', '--memory', '512m', '--memory-swap', '512m', '--cpus', process.env.CPUS ?? '0.1', '-p', '127.0.0.1:3210:3200', ...['OPENAI_API_KEY', ...Object.keys(set)].flatMap((n) => ['-e', n]), 'pulsedesk-public', 'node', 'dist/bundle/main.js'], { env: { ...process.env, ...set } });
process.exitCode = r.status ?? 1;
