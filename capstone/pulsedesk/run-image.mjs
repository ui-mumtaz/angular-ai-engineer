// Starts the image next to the local database. Node reads the .env file, so the key never shows up in the command.
// Usage: node --env-file=server/.env run-image.mjs
import { spawnSync } from 'node:child_process';
const set = { DATABASE_URL: 'postgres://pulsedesk:localdev@db:5432/pulsedesk', PORT: '3200', PUBLIC_URL: 'http://localhost:3200' };
const names = ['AI_PROVIDER', 'AI_FALLBACK', 'OPENAI_API_KEY', 'OPENAI_MODEL', 'ANTHROPIC_API_KEY', 'ANTHROPIC_MODEL', 'DAILY_USD'].filter((n) => process.env[n]);
spawnSync('docker', ['rm', '-f', 'pulsedesk-app'], { stdio: 'ignore' });
const r = spawnSync('docker', ['run', '-d', '--name', 'pulsedesk-app', '--network', 'pulsedesk_default', '--stop-timeout', '10', '-p', '127.0.0.1:3200:3200', ...[...names, ...Object.keys(set)].flatMap((n) => ['-e', n]), 'pulsedesk'], { env: { ...process.env, ...set }, stdio: 'inherit' });
process.exitCode = r.status ?? 1;
