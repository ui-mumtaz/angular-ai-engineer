// ANTI-PATTERN — kept only to prove a point in Lesson 1. Never ship this.
// The "key" below is a fake marker string, not a real key.
import { Injectable } from '@angular/core';

const OPENAI_KEY = 'sk-FAKE-DEMO-KEY-NOT-REAL-0000'; // what people put in environment.ts

@Injectable({ providedIn: 'root' })
export class LeakyDirectAiService {
  ask(question: string) {
    // The browser calls the provider directly, so the key must travel to every visitor.
    return fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { Authorization: `Bearer ${OPENAI_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'gpt-6-luna', input: question }),
    });
  }
}
