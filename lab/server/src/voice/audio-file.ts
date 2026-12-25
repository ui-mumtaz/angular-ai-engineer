export type AudioProblem = 'empty' | 'too_big' | 'not_audio';
export class AudioError extends Error { constructor(readonly code: AudioProblem) { super(code); } }

/** One spoken question. A minute of speech from a browser is far below this. */
export const MAX_AUDIO_BYTES = 2 * 1024 * 1024;

/** The first bytes say what it is. The provider wants a file name with the right ending, so we make the name ourselves. */
export function checkAudio(data: Uint8Array): { name: string; type: string; data: Uint8Array } {
  if (data.length < 100) throw new AudioError('empty'); // somebody only touched the button
  if (data.length > MAX_AUDIO_BYTES) throw new AudioError('too_big');
  const b = Buffer.from(data.buffer, data.byteOffset, data.byteLength), at = (from: number, to: number) => b.toString('latin1', from, to);
  if (b.readUInt32BE(0) === 0x1a45dfa3) return { name: 'question.webm', type: 'audio/webm', data }; // Chrome, Edge, Firefox
  if (at(4, 8) === 'ftyp') return { name: 'question.m4a', type: 'audio/mp4', data }; // Safari
  if (at(0, 4) === 'OggS') return { name: 'question.ogg', type: 'audio/ogg', data };
  if (at(0, 4) === 'RIFF' && at(8, 12) === 'WAVE') return { name: 'question.wav', type: 'audio/wav', data };
  if (at(0, 3) === 'ID3' || (b[0] === 0xff && (b[1]! & 0xe0) === 0xe0)) return { name: 'question.mp3', type: 'audio/mpeg', data };
  throw new AudioError('not_audio');
}

/** Raw samples have no header, so a browser can't play them. These 44 bytes say: one channel, 24,000 samples a second, 16 bits. */
export function toWav(pcm: Buffer, rate = 24_000): Buffer {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}
export const secondsOf = (pcm: Buffer, rate = 24_000) => pcm.length / 2 / rate;
