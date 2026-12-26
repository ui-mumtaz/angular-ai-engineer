import type { Pool } from 'pg';
import type { ChatMessage } from '../ai/contract.js';
import { asCustomer } from '../auth/tenant.js';
import type { Who } from '../tools/who.js';

/** Next to the answer, and always written by our code. The model has no word in here. */
export interface AnswerDetail { pages?: { title: string; section: string; own: boolean }[]; status?: string; linksRemoved?: number; stopped?: boolean; provider?: string }
export interface MessageView { id: string; role: 'user' | 'assistant'; text: string; detail: AnswerDetail; helpful: boolean | null; at: string }
export interface ConversationView { id: string; title: string; updatedAt: string }
export type Started = 'new' | 'running' | { answer: MessageView } | 'not_found';

const MESSAGE = 'id, role, text, detail, helpful, at';

/** What people asked, and what we answered. The browser sends one question, and never the history: it could be invented. */
export class Conversations {
  constructor(private readonly pool: Pool) {}

  list(who: Who) {
    return asCustomer(this.pool, who, async (c) => (await c.query<ConversationView>('select id, title, updated_at as "updatedAt" from conversations order by updated_at desc limit 30')).rows);
  }
  create(who: Who, title: string) {
    return asCustomer(this.pool, who, async (c) => (await c.query<ConversationView>('insert into conversations (customer_id, user_id, title) values ($1, $2, $3) returning id, title, updated_at as "updatedAt"', [who.customerId, who.userId, title.replace(/\s+/g, ' ').trim().slice(0, 80)])).rows[0]!);
  }
  remove(who: Who, id: string) {
    return asCustomer(this.pool, who, async (c) => !!(await c.query('delete from conversations where id = $1', [id])).rowCount);
  }
  /** undefined: there is no such conversation for you. */
  read(who: Who, id: string): Promise<MessageView[] | undefined> {
    return asCustomer(this.pool, who, async (c) => {
      if (!(await c.query('select 1 from conversations where id = $1', [id])).rowCount) return undefined;
      return (await c.query<MessageView>(`select ${MESSAGE} from messages where conversation_id = $1 order by id`, [id])).rows;
    });
  }

  /** Saves the question before anything else happens. The same question a second time doesn't start a second run. */
  async ask(who: Who, id: string, requestId: string, question: string): Promise<Started> {
    const result = await asCustomer(this.pool, who, async (c): Promise<Started> => {
      if (!(await c.query('update conversations set updated_at = now() where id = $1', [id])).rowCount) return 'not_found';
      const fresh = await c.query("insert into messages (conversation_id, customer_id, user_id, request_id, role, text) values ($1, $2, $3, $4, 'user', $5) on conflict do nothing", [id, who.customerId, who.userId, requestId, question]);
      if (fresh.rowCount) return 'new';
      const answer = (await c.query<MessageView>(`select ${MESSAGE} from messages where conversation_id = $1 and request_id = $2 and role = 'assistant'`, [id, requestId])).rows[0];
      return answer ? { answer } : 'running';
    });
    if (result !== 'running') return result;
    // The question is there, but no work ever started: the server died in this very moment. So this request does it.
    const lost = await this.pool.query(`select 1 from messages m where conversation_id = $1 and request_id = $2 and role = 'user' and at < now() - interval '10 seconds'
      and not exists (select 1 from agent_runs r where r.conversation_id = m.conversation_id and r.request_id = m.request_id)`, [id, requestId]);
    return lost.rowCount ? 'new' : 'running';
  }

  /** May run twice, for example when two servers finish the same run. The first answer stays. */
  answer(who: Pick<Who, 'customerId' | 'userId'>, id: string, requestId: string, text: string, detail: AnswerDetail): Promise<MessageView> {
    return asCustomer(this.pool, who, async (c) => {
      await c.query("insert into messages (conversation_id, customer_id, user_id, request_id, role, text, detail) values ($1, $2, $3, $4, 'assistant', $5, $6) on conflict do nothing", [id, who.customerId, who.userId, requestId, text, detail]);
      return (await c.query<MessageView>(`select ${MESSAGE} from messages where conversation_id = $1 and request_id = $2 and role = 'assistant'`, [id, requestId])).rows[0]!;
    });
  }

  /** Finished pairs before this question, newest last, and only as much as we want to pay for in every round. */
  history(who: Pick<Who, 'customerId' | 'userId'>, id: string, requestId: string, maxChars = 6_000): Promise<ChatMessage[]> {
    return asCustomer(this.pool, who, async (c) => {
      const { rows } = await c.query<{ question: string; answer: string }>(
        `select q.text as question, a.text as answer from messages q join messages a on a.conversation_id = q.conversation_id and a.request_id = q.request_id and a.role = 'assistant'
          where q.conversation_id = $1 and q.role = 'user' and q.request_id <> $2
            and q.id < coalesce((select id from messages where conversation_id = $1 and request_id = $2 and role = 'user'), 9223372036854775807)
          order by q.id desc limit 6`, [id, requestId]);
      const out: ChatMessage[] = []; let size = 0;
      for (const r of rows) {
        size += r.question.length + r.answer.length;
        if (size > maxChars) break;
        out.unshift({ role: 'user', content: r.question }, { role: 'assistant', content: r.answer });
      }
      return out;
    });
  }

  helpful(who: Who, messageId: string, yes: boolean) {
    return asCustomer(this.pool, who, async (c) => !!(await c.query("update messages set helpful = $2 where id = $1 and role = 'assistant'", [messageId, yes])).rowCount);
  }
}
