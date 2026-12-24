/** Written before the first search run, and not changed after it. The same 12 passages, asked twice: with the words of our help pages, and the way a customer may say it. */
export const QUESTIONS: { id: string; ours: string; theirs: string }[] = [
  { id: 'refunds.md#time-limit', ours: 'What is the time limit for a refund?', theirs: 'Can I still get my money back after three weeks?' },
  { id: 'refunds.md#when-the-money-arrives', ours: 'How many working days does the bank need after a refund is approved?', theirs: 'You said yes, but nothing is on my account yet. Why?' },
  { id: 'receipts.md#download-a-receipt', ours: 'Where can I download a receipt as PDF?', theirs: 'I need last month\'s bill for my accountant.' },
  { id: 'plans.md#extra-seats', ours: 'How much does an extra seat cost?', theirs: 'We hired two more people. What will that cost us?' },
  { id: 'plans.md#change-the-plan', ours: 'When does a smaller plan start?', theirs: 'I want to downgrade. From when do I pay less?' },
  { id: 'cancel.md#your-data-after-that', ours: 'How long do you keep the data of a canceled account?', theirs: 'If I leave, are my files gone?' },
  { id: 'sign-in.md#forgotten-password', ours: 'How do I reset a forgotten password?', theirs: 'I can\'t log in any more.' },
  { id: 'sign-in.md#lost-phone', ours: 'I lost my phone. Where are my recovery codes?', theirs: 'My mobile was stolen, and it had the authenticator app.' },
  { id: 'members.md#invite-a-colleague', ours: 'How do I invite a colleague?', theirs: 'How can my coworker join us?' },
  { id: 'export.md#file-formats', ours: 'Which file formats does the export have?', theirs: 'Can I open my tables in Excel?' },
  { id: 'api.md#limits', ours: 'How many API requests per minute can an account send?', theirs: 'My script gets blocked when it is too fast.' },
  { id: 'support-hours.md#opening-hours', ours: 'What are the opening hours of support?', theirs: 'Is anybody there on Sunday?' },
];
