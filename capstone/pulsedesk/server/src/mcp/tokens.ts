import { createHash, randomBytes } from 'node:crypto';
import { OAuthError, OAuthErrorCode, type AuthInfo } from '@modelcontextprotocol/server';
import type { Pool } from 'pg';
import type { Permission, Who } from '../tools/who.js';

const hash = (token: string) => createHash('sha256').update(token).digest('hex');
/** Everything that a token may allow. All of it only reads. A token can never do more than its owner, and it can never do more than this. */
const SCOPES: readonly Permission[] = ['orders:read', 'help:read'];

/** Tokens for other programs of the customer. They live for one day, and only the hash is in the database. */
export class DbTokens {
  constructor(private readonly pool: Pool) {}

  async issue(who: Who, audience: string, hours = 24): Promise<{ token: string; expiresAt: string }> {
    const token = randomBytes(32).toString('base64url');
    await this.pool.query('delete from mcp_tokens where expires_at < now()');
    const { rows: [r] } = await this.pool.query<{ at: Date }>('insert into mcp_tokens (token_hash, user_id, audience, scopes, expires_at) values ($1, $2, $3, $4, now() + make_interval(hours => $5)) returning expires_at as at',
      [hash(token), who.userId, audience, ['support', ...SCOPES.filter((s) => who.can.has(s))], hours]);
    return { token, expiresAt: r!.at.toISOString() };
  }
  async revokeAll(who: Who) { await this.pool.query('delete from mcp_tokens where user_id = $1', [who.userId]); }

  /** The SDK compares `resource` with our own address, and `expiresAt` with the clock. We only say what we know about the token. */
  async verifyAccessToken(token: string): Promise<AuthInfo> {
    const t = (await this.pool.query<{ user_id: string; audience: string; scopes: string[]; at: Date }>('select user_id, audience, scopes, expires_at as at from mcp_tokens where token_hash = $1', [hash(token)])).rows[0];
    if (!t) throw new OAuthError(OAuthErrorCode.InvalidToken, 'unknown token');
    return { token, clientId: t.user_id, scopes: t.scopes, expiresAt: Math.floor(t.at.getTime() / 1000), resource: new URL(t.audience) };
  }
}
