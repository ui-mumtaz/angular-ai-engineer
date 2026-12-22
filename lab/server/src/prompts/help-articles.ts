export interface HelpArticle { topic: string; title: string; body: string }

/** Invented demo content for the course lab. Retrieval replaces this fixed list later in the course. */
export const articles: HelpArticle[] = [
  { topic: 'refunds', title: 'Refunds', body: 'A charge can be refunded within 14 days. Open Settings, then Payments, and choose Request refund. A person reviews every request.' },
  { topic: 'receipts', title: 'Receipts', body: 'Open Settings, then Payments, then Receipts. Each month has a Download PDF button.' },
  { topic: 'seats', title: 'Seats and plans', body: 'The Starter plan includes 3 seats. The Team plan includes 25 seats. Only an owner can change the plan.' },
  { topic: 'cancel', title: 'Cancel a subscription', body: 'An owner can cancel in Settings, then Plan, then Cancel plan. Access continues until the end of the paid month.' },
];
