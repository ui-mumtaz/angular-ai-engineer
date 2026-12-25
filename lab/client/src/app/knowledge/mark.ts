/** Splits a text around the quote, so the template can mark it. We never build HTML from a document that a stranger wrote. */
export function around(text: string, quote: string): { before: string; quote: string; after: string } {
  const at = quote ? text.indexOf(quote) : -1;
  return at < 0 ? { before: text, quote: '', after: '' } : { before: text.slice(0, at), quote, after: text.slice(at + quote.length) };
}
