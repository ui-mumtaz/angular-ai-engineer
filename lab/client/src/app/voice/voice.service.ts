import { Injectable } from '@angular/core';

/** One recording. `stop` gives us the sound, `cancel` throws it away. Both switch the microphone off. */
export interface Recording { stop(): Promise<Blob>; cancel(): void }

@Injectable({ providedIn: 'root' })
export class VoiceService {
  /** The browser asks for permission here, because the customer has just pressed the button. */
  async record(): Promise<Recording> {
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { throw new Error((e as Error)?.name === 'NotAllowedError' ? 'The microphone is not allowed. You can still type your question.' : "We can't use a microphone here. You can still type your question."); }
    const parts: Blob[] = [], off = () => stream.getTracks().forEach((t) => t.stop());
    try {
      const recorder = new MediaRecorder(stream, { audioBitsPerSecond: 32_000 }); // speech needs much less than music
      recorder.ondataavailable = (e) => parts.push(e.data);
      recorder.start();
      return {
        stop: () => new Promise((done) => { recorder.onstop = () => { off(); done(new Blob(parts, { type: recorder.mimeType })); }; recorder.stop(); }),
        cancel: () => { if (recorder.state !== 'inactive') recorder.stop(); off(); },
      };
    } catch (e) { off(); throw e; }
  }

  async transcribe(sound: Blob): Promise<string> {
    const res = await this.post('/api/voice/transcribe', sound, sound.type || 'application/octet-stream');
    return (await res.json()).text;
  }
  async speak(text: string, signal: AbortSignal): Promise<Blob> {
    return (await this.post('/api/voice/speak', JSON.stringify({ text }), 'application/json', signal)).blob();
  }
  private async post(url: string, body: BodyInit, type: string, signal?: AbortSignal): Promise<Response> {
    let res: Response;
    try { res = await fetch(url, { method: 'POST', headers: { 'Content-Type': type }, body, signal }); } catch { throw new Error("We can't reach the server. Please try again."); }
    if (!res.ok) throw new Error((await res.json().catch(() => null))?.message ?? 'Something went wrong. Please try again.');
    return res;
  }
}
