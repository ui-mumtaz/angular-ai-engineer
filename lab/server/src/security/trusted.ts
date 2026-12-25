import type { Retriever } from '../rag/retriever.js';

/** Answers for customers come only from pages that our own team has published. Everything else can be searched, but not quoted as our word. */
export const onlyTrusted = (inner: Retriever, isOurs: (file: string) => boolean): Retriever => ({
  async search(question, limit) { return (await inner.search(question, limit * 4)).filter((h) => isOurs(h.passage.file)).slice(0, limit); },
});
