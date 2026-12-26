import { createMcpHandler, requireBearerAuth } from '@modelcontextprotocol/server';
import type { Who } from '../tools/who.js';
import { createSupportServer, type SupportServer } from './server.js';
import type { DbTokens } from './tokens.js';

export interface Endpoint extends Omit<SupportServer, 'who' | 'help'> {
  /** The public address of this server. A token has to be made for exactly this address. */
  url: string;
  tokens: DbTokens;
  helpFor: (who: Who) => SupportServer['help'];
  /** Asked on every request, so a user who lost a permission loses it here at once. */
  findUser: (id: string) => Promise<Who | undefined>;
}

/** Our MCP server for the network: no valid token, no server. Every request gets its own server object, for its own user. */
export function createMcpEndpoint({ url, tokens, findUser, helpFor, ...support }: Endpoint) {
  const gate = requireBearerAuth({ verifier: tokens, expectedResource: new URL(url), requiredScopes: ['support'] });
  const handler = createMcpHandler(({ authInfo }) => { const who = authInfo!.extra!.who as Who; return createSupportServer({ ...support, who, help: helpFor(who) }); });
  return {
    async fetch(request: Request): Promise<Response> {
      const auth = await gate(request);
      if (auth instanceof Response) return auth;
      const user = await findUser(auth.clientId);
      if (!user) return Response.json({ error: 'unknown_user' }, { status: 403 });
      // The rights of the user and the rights of the token: both have to say yes. A token can only take something away.
      const who: Who = { ...user, can: new Set([...user.can].filter((p) => auth.scopes.includes(p))) };
      return handler.fetch(request, { authInfo: { ...auth, extra: { who } } });
    },
    close: () => handler.close(),
  };
}
