import type { Media } from '../ai/contract.js';

export type ImageProblem = 'empty' | 'too_big' | 'not_an_image' | 'broken' | 'too_small' | 'too_many_pixels';
export class ImageError extends Error { constructor(readonly code: ImageProblem) { super(code); } }

export interface CheckedImage extends Media { width: number; height: number }

export const MAX_BYTES = 5 * 1024 * 1024;
const MAX_SIDE = 8_000, MIN_SIDE = 100;

/** The first bytes say what a file really is. A name and a content type are only claims of the browser. */
function measure(b: Buffer): { type: CheckedImage['type']; width: number; height: number } | undefined {
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47 && b.toString('latin1', 12, 16) === 'IHDR') return { type: 'image/png', width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  if (b.length > 4 && b.readUInt16BE(0) === 0xffd8) {
    for (let i = 2; i + 9 < b.length && b[i] === 0xff;) { // a JPEG is a list of parts; one of them knows the size
      const kind = b[i + 1]!;
      if (kind >= 0xc0 && kind <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(kind)) return { type: 'image/jpeg', height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
      i += 2 + b.readUInt16BE(i + 2);
    }
    throw new ImageError('broken');
  }
  if (b.length > 30 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') {
    const kind = b.toString('latin1', 12, 16);
    if (kind === 'VP8X') return { type: 'image/webp', width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
    if (kind === 'VP8L') { const n = b.readUInt32LE(21); return { type: 'image/webp', width: 1 + (n & 0x3fff), height: 1 + ((n >>> 14) & 0x3fff) }; }
    if (kind === 'VP8 ') return { type: 'image/webp', width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
    throw new ImageError('broken');
  }
  return undefined;
}

/** Runs before we pay for anything. It doesn't open the picture: it only reads the size that the file states. */
export function checkImage(data: Uint8Array): CheckedImage {
  if (!data.length) throw new ImageError('empty');
  if (data.length > MAX_BYTES) throw new ImageError('too_big');
  const m = measure(Buffer.from(data.buffer, data.byteOffset, data.byteLength));
  if (!m) throw new ImageError('not_an_image');
  if (!m.width || !m.height) throw new ImageError('broken');
  if (Math.max(m.width, m.height) > MAX_SIDE) throw new ImageError('too_many_pixels');
  if (Math.min(m.width, m.height) < MIN_SIDE) throw new ImageError('too_small');
  return { ...m, data };
}
