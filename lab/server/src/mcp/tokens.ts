import { createHash, randomBytes } from 'node:crypto';
import { OAuthError, OAuthErrorCode, type AuthInfo } from '@modelcontextprotocol/server';

interface Issued { userId: string; audience: string; scopes: string[]; expiresAt: number }
const hash = (token: string) => createHash('sha256').update(token).digest('hex');

/**
 * Stands in for a sign-in service: it gives out short-lived tokens, and it knows for whom and for which server each one is.
 * In memory, and only the hash: whoever reads this list can't use it. A real project uses an identity provider here.
 */
export class Tokens {
  private readonly issued = new Map<string, Issued>();

  issue(userId: string, audience: string, scopes: string[], seconds = 300): string {
    const token = randomBytes(32).toString('base64url');
    this.issued.set(hash(token), { userId, audience, scopes, expiresAt: Math.floor(Date.now() / 1000) + seconds });
    return token;
  }

  /** The SDK compares `resource` with its own address, and `expiresAt` with the clock. We only say what we know about the token. */
  async verifyAccessToken(token: string): Promise<AuthInfo> {
    const t = this.issued.get(hash(token));
    if (!t) throw new OAuthError(OAuthErrorCode.InvalidToken, 'unknown token');
    return { token, clientId: t.userId, scopes: t.scopes, expiresAt: t.expiresAt, resource: new URL(t.audience) };
  }
}
