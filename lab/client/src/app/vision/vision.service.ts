import { Injectable } from '@angular/core';
import { shrink } from './shrink';

/** What our backend promises. `sure: false` means that a person has to compare the code with the picture. */
export interface ScreenshotDraft {
  outcome: 'draft' | 'ask_again' | 'no_error';
  draftId?: string;
  message: string;
  code?: { value: string; sure: boolean };
  errorMessage?: string;
  help?: string;
  privateData: string[];
}

@Injectable({ providedIn: 'root' })
export class VisionService {
  async read(file: Blob): Promise<ScreenshotDraft> {
    let picture: Blob;
    try { picture = await shrink(file); } catch { throw new Error("Your browser can't open this file. Please choose a PNG, JPEG or WebP picture."); }
    return this.post('/api/vision/read', picture, 'image/png');
  }
  send(draftId: string, code: string, note: string): Promise<{ id: string }> {
    return this.post('/api/vision/tickets', JSON.stringify({ draftId, code, note }), 'application/json');
  }
  private async post<T>(url: string, body: BodyInit, type: string): Promise<T> {
    let res: Response;
    try { res = await fetch(url, { method: 'POST', headers: { 'Content-Type': type }, body }); } catch { throw new Error("We can't reach the server. Please try again."); }
    const answer = await res.json().catch(() => ({ message: 'Something went wrong. Please try again.' }));
    if (!res.ok) throw new Error(answer.message);
    return answer;
  }
}
