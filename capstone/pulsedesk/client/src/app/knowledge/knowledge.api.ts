import { Injectable } from '@angular/core';

export interface DocumentInfo { file: string; title: string; kind: string | null; passages: number; loadedAt: string; visibleTo: 'everyone' | 'your company' | 'our team' }
export interface Citation { id: string; title: string; section: string; quote: string }
export interface KnowledgeAnswer { outcome: 'answered' | 'no_match' | 'not_found' | 'unproven'; text: string; citations: Citation[] }
export interface Passage { id: string; title: string; section: string; page: string | null; before: string | null; text: string; after: string | null }

/** The four calls of the knowledge base. Every failure becomes an Error with a sentence for people. */
@Injectable({ providedIn: 'root' })
export class KnowledgeApi {
  documents(): Promise<DocumentInfo[]> { return this.call('/api/documents'); }

  /** The file itself is the body. Its name goes into a header, and a header only knows simple letters, so we encode it. */
  upload(file: File): Promise<{ title: string; passages: number; changed: boolean }> {
    return this.call('/api/documents', { method: 'POST', headers: { 'Content-Type': 'application/octet-stream', 'x-file-name': encodeURIComponent(file.name) }, body: file });
  }

  ask(question: string, signal: AbortSignal): Promise<KnowledgeAnswer> {
    return this.call('/api/knowledge/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question }), signal });
  }

  /** An id contains "#" and "/". Without the encoding, the browser would cut it off at the "#". */
  passage(id: string): Promise<Passage> { return this.call(`/api/passages/${encodeURIComponent(id)}`); }

  private async call<T>(url: string, init?: RequestInit): Promise<T> {
    let res: Response, body: unknown;
    try { res = await fetch(url, init); body = await res.json(); }
    catch (err) {
      if (init?.signal?.aborted) throw err;
      throw new Error("The server can't be reached. Please try again.");
    }
    if (!res.ok) throw new Error((body as { message?: string }).message ?? 'Something went wrong. Please try again.');
    return body as T;
  }
}
