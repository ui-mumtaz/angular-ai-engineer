/**
 * The same key runs once. Everybody who comes later gets the first result, also while the first one is still running.
 * The same key with a different input is a conflict: the model may choose another number on a retry, and that must not run too.
 * A failed action stays in here as well: we don't know how far it got, so running it again is not safe.
 * In memory, for one server. With more servers, this is a table with a unique key, written together with the change itself.
 */
export class Once {
  private readonly seen = new Map<string, { at: number; input: string; result: Promise<unknown> }>();
  constructor(private readonly keepMs = 24 * 60 * 60 * 1000) {}

  run(key: string, input: string, action: () => Promise<unknown>): { how: 'first' | 'repeated' | 'conflict'; result: Promise<unknown> } {
    const now = Date.now();
    for (const [k, v] of this.seen) { if (now - v.at < this.keepMs) break; this.seen.delete(k); } // oldest first
    const before = this.seen.get(key);
    if (before) return { how: before.input === input ? 'repeated' : 'conflict', result: before.result };
    const result = action(); // no await before the next line: two requests at the same moment must not both get here
    this.seen.set(key, { at: now, input, result });
    return { how: 'first', result };
  }
}
