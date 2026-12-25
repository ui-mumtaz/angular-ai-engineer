import { QUESTIONS } from './l13-questions.js';
import { HANDBOOK } from './l14-questions.js';

/** A passage is correct if its id is in the list, or if it contains the proof. Written before the first run of this lesson, and not changed after it. */
export interface Case { group: 'codes and names' | 'everyday words' | 'handbook' | 'code in a sentence'; q: string; ids?: string[]; proof?: string }
const E = (n: string) => [`error-codes.md#${n}`], R = (n: string) => [`release-notes.md#${n}`];

export const CASES: Case[] = [
  { group: 'codes and names', q: 'E4017', ids: E('e4017') },
  { group: 'codes and names', q: 'What does E4071 mean?', ids: E('e4071') },
  { group: 'codes and names', q: 'E4107', ids: E('e4107') },
  { group: 'codes and names', q: 'e4170 what now', ids: E('e4170') },
  { group: 'codes and names', q: 'error 4018', ids: E('e4018') }, // a person forgets the letter
  { group: 'codes and names', q: 'Bluebird', ids: R('bluebird-december-2026') },
  { group: 'codes and names', q: 'What is new in Osprey?', ids: R('osprey-june-2026') },
  { group: 'codes and names', q: 'Do you support SAML?', ids: R('osprey-june-2026') },
  { group: 'codes and names', q: 'status 429', ids: ['api.md#limits'] },
  { group: 'codes and names', q: 'TLS 1.3', proof: 'Connections use TLS 1.3' },
  { group: 'code in a sentence', q: 'I tried to import our customer list and now there is a red box with E4017. What do I have to do with my file?', ids: E('e4017') },
  { group: 'code in a sentence', q: 'My colleague cannot open the photo from the meeting, it says E4071, and I need it today.', ids: E('e4071') },
  { group: 'code in a sentence', q: 'Since this morning we see E4107 next to our subscription. Is our account closed now?', ids: E('e4107') },
  { group: 'code in a sentence', q: 'Is it possible that Bluebird removed the list that I use every day?', ids: R('bluebird-december-2026') },
  // The same questions as in lessons 13 and 14. The one about the files has two correct pages now: we learned that in lesson 15.
  ...QUESTIONS.map((x): Case => ({ group: 'everyday words', q: x.theirs, ids: x.id === 'cancel.md#your-data-after-that' ? [x.id, 'security-handbook.md#deleting-data'] : [x.id] })),
  ...HANDBOOK.map((x): Case => ({ group: 'handbook', q: x.q, proof: x.proof })),
];
