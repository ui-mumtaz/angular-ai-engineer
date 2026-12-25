import { Worker } from 'node:worker_threads';
import { LIMITS, UploadError, type Kind, type Parsed } from './parse.js';

let running = 0;

/** Reads a stranger's file in a separate thread. A file that never ends, or eats the memory, costs us that thread and not the server. */
export async function parseSafely(kind: Kind, data: Uint8Array, { ms = LIMITS.parseMs, file = new URL(import.meta.url.endsWith('.ts') ? './parse-worker.ts' : './parse-worker.js', import.meta.url) } = {}): Promise<Parsed> {
  if (running >= 2) throw new UploadError('busy', 'We are reading other files right now. Please try again in a moment.');
  running++;
  const worker = new Worker(file, { workerData: { kind, data }, resourceLimits: { maxOldGenerationSizeMb: 256 } });
  let timer: NodeJS.Timeout | undefined;
  try {
    return await new Promise<Parsed>((resolve, reject) => {
      timer = setTimeout(() => reject(new UploadError('slow', 'Reading this file takes too long.')), ms);
      worker.once('message', (m: { parsed?: Parsed; code: UploadError['code']; message: string }) => (m.parsed ? resolve(m.parsed) : reject(new UploadError(m.code, m.message))));
      worker.once('error', () => reject(new UploadError('broken', "We can't read this file.")));
      worker.once('exit', () => reject(new UploadError('broken', "We can't read this file."))); // after a message, this changes nothing
    });
  } finally { clearTimeout(timer); running--; await worker.terminate(); }
}
