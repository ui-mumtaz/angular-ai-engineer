/** A longer text is no longer a spoken answer. The customer can read the rest on the screen. */
export const MAX_SPOKEN = 600;

/** The eye likes lists, links and symbols. The ear doesn't. The text on the screen stays as it is, only the voice gets this version. */
export function speakable(text: string, max = MAX_SPOKEN): string {
  const plain = text
    .replace(/```[\s\S]*?(```|$)/g, ' There is an example on your screen. ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1') // a link in Markdown: only its name
    .replace(/https?:\/\/\S+/g, 'the link on your screen')
    .replace(/\b([A-Z]{1,4})-?(\d{3,})\b/g, (_, letters: string, digits: string) => `${[...letters].join(' ')} ${[...digits].join(' ')}`) // a code is spelled, one sign after the other
    .replace(/^\s*(?:[-*•]|#{1,6})\s+/gm, '').replace(/[*_`#>|]+/g, ' ')
    .replace(/([^.!?:\s])\s*\n+/g, '$1. ').replace(/\s+/g, ' ').trim();
  if (plain.length <= max) return plain;
  const cut = plain.slice(0, max), end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  return `${end > 0 ? cut.slice(0, end + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}.`} You can read the rest on your screen.`;
}
