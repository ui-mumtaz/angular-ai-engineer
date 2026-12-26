/** The check in ask.ts ignores line breaks and the kind of quotation marks. For the screen, we want the words exactly as they stand in the document. */
export function exactQuote(text: string, quote: string): string | undefined {
  const words = quote.normalize('NFKC').trim().split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['‘’]/g, "['‘’]").replace(/["“”]/g, '["“”]'));
  return words[0] ? text.match(new RegExp(words.join('\\s+'), 'iu'))?.[0] : undefined;
}
