import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

/** One of the settings from the OWASP list for scrypt (checked 2026-12-25): N = 2^15, r = 8, p = 3. About 32 MB for each check, so guessing is expensive. */
const NOW = { log2N: 15, r: 8, p: 3 };
const derive = (password: string, salt: Buffer, { log2N, r, p }: typeof NOW) => new Promise<Buffer>((resolve, reject) =>
  scrypt(password.normalize('NFKC'), salt, 32, { N: 2 ** log2N, r, p, maxmem: 256 * 2 ** log2N * r }, (err, key) => (err ? reject(err) : resolve(key))));

/** The settings and the salt are part of the text, so we can raise the settings later and still check old passwords. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return ['scrypt', NOW.log2N, NOW.r, NOW.p, salt.toString('base64url'), (await derive(password, salt, NOW)).toString('base64url')].join('$');
}

export async function checkPassword(password: string, stored: string): Promise<boolean> {
  const [kind, log2N, r, p, salt, key] = stored.split('$');
  if (kind !== 'scrypt' || !salt || !key) return false;
  const expected = Buffer.from(key, 'base64url');
  const actual = await derive(password, Buffer.from(salt, 'base64url'), { log2N: Number(log2N), r: Number(r), p: Number(p) });
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** Checked when nobody has this email address. Without it, a fast "no" tells a stranger that the account doesn't exist. */
export const NOBODY = await hashPassword(randomBytes(16).toString('hex'));
