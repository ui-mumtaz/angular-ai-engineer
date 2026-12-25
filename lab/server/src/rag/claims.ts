const WORDS = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
const TENS: Record<string, string> = { thirty: '30', forty: '40', fifty: '50', sixty: '60', seventy: '70', eighty: '80', ninety: '90' };
/** "10,000" is 10000, and "380.00" is 380. Nothing else is made equal: 45.50 isn't 45. */
const digits = (s: string) => (s.match(/\d+(?:[.,:]\d+)*/g) ?? []).map((n) => n.replace(/,(?=\d{3}\b)/g, '').replace(/^(\d+)\.00$/, '$1'));
const spelled = (s: string) => (s.toLowerCase().match(/[a-z]+/g) ?? []).map((w) => (WORDS.includes(w) ? String(WORDS.indexOf(w)) : TENS[w])).filter((n) => n !== undefined);

/**
 * Numbers in an answer that are neither in the proof nor in the question. A real quote next to a wrong number is the worst kind of mistake:
 * it looks checked. This finds only numbers in digits. It doesn't understand the sentence around them.
 */
export function unprovenNumbers(answer: string, proof: string, question = ''): string[] {
  const known = new Set([...digits(proof), ...spelled(proof), ...digits(question), ...spelled(question)]);
  return digits(answer).filter((n) => !known.has(n));
}
