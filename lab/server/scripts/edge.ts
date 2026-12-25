/** Makes pictures and PDFs from small HTML pages, with the Edge browser that is part of Windows. Set BROWSER for another Chromium browser. */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const BROWSER = process.env.BROWSER ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Edge sometimes writes the file and then doesn't end, so we wait for the file and end our own browser ourselves. */
async function run(html: string, out: string, args: string[]) {
  const dir = mkdtempSync(join(tmpdir(), 'aae-'));
  const page = join(dir, 'page.html'); writeFileSync(page, html); rmSync(out, { force: true });
  const p = spawn(BROWSER, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--disable-extensions', `--user-data-dir=${join(dir, 'profile')}`, ...args, pathToFileURL(page).href], { stdio: 'ignore' });
  try {
    for (let i = 0; !existsSync(out) || !statSync(out).size; i++) { if (i > 200) throw new Error(`No file: ${out}`); await wait(200); }
    for (let size = -1; size !== statSync(out).size;) { size = statSync(out).size; await wait(400); }
  } finally {
    if (p.exitCode === null) { if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(p.pid), '/T', '/F'], { stdio: 'ignore' }); else p.kill(); }
    try { rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch { /* the browser still holds a file: Windows cleans its temp folder itself */ }
  }
}
export const picture = (html: string, out: URL, width = 1280, height = 800) => run(html, fileURLToPath(out), [`--window-size=${width},${height}`, `--screenshot=${fileURLToPath(out)}`]);
export const pdf = (html: string, out: URL) => run(html, fileURLToPath(out), ['--no-pdf-header-footer', `--print-to-pdf=${fileURLToPath(out)}`]);
