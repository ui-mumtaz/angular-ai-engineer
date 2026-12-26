import { parentPort, workerData } from 'node:worker_threads';
import { parse, UploadError, type Kind } from './parse.js';

const { kind, data } = workerData as { kind: Kind; data: Uint8Array };
try { parentPort!.postMessage({ parsed: await parse(kind, data) }); }
catch (err) { parentPort!.postMessage({ code: err instanceof UploadError ? err.code : 'broken', message: err instanceof UploadError ? err.message : "We can't read this file." }); }
