/** Written before the first run. `proof` is the sentence part that a passage must contain to answer the question. */
export const HANDBOOK: { q: string; proof: string }[] = [
  { q: 'In which country are your servers?', proof: 'one in Frankfurt and one in Dublin' },
  { q: 'Can I still work when one of your locations breaks down?', proof: 'the application is read-only' },
  { q: 'How old can the oldest backup be?', proof: 'Each backup is kept for 35 days' },
  { q: 'Can you bring back one comment that I removed?', proof: "We can't restore single tasks or comments" },
  { q: 'I typed the wrong password too often. How long do I have to wait?', proof: 'blocked for 15 minutes' },
  { q: 'Do I have to choose a new password every few months?', proof: "We don't ask you to change it regularly" },
  { q: 'Can your employees read my projects?', proof: "can't open your projects by default" },
  { q: 'How long can support look into my project after I allow it?', proof: 'give access for 48 hours' },
  { q: 'We are on the small plan. How far back can I see who did what?', proof: 'On the Starter plan, they are kept for 30 days' },
  { q: 'Somebody is in my account at night. When will you answer?', proof: 'we answer within 4 hours' },
  { q: 'Will you tell us if our data was stolen?', proof: 'within 72 hours' },
  { q: 'I threw away a project two weeks ago. Is it gone?', proof: 'it stays in the trash for 30 days' },
];
