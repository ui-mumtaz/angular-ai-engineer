const DIGITS: Record<string, string> = { zero: '0', oh: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9' };
const ONE = `(?:\\d|${Object.keys(DIGITS).join('|')})`;
const CODE = new RegExp(`\\b(O[ .-]*R[ .-]*D|E)[ .,-]*(${ONE}(?:[ ,-]*${ONE}){3})(?![ ,-]*${ONE}|\\w)`, 'g');

/** "O R D one zero four two" becomes "ORD-1042". Only our two formats, and only with exactly four digits: everything else stays as it was heard. */
export const writeCodes = (text: string) => text.replace(CODE, (_, name: string, said: string) => {
  const digits = said.match(new RegExp(ONE, 'g'))!.map((d) => DIGITS[d] ?? d).join('');
  return name === 'E' ? `E${digits}` : `ORD-${digits}`;
});
