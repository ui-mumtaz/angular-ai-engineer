import { createServer } from 'node:http';
import { localhostHostValidation, localhostOriginValidation, toNodeHandler } from '@modelcontextprotocol/node';
import { createMcpHandler, requireBearerAuth } from '@modelcontextprotocol/server';
import type { Who } from '../tools/who.js';
import { createSupportServer, type SupportServer } from './server.js';
import type { Tokens } from './tokens.js';

export interface Endpoint extends Omit<SupportServer, 'who'> {
  /** The public address of this server. A token has to be made for exactly this address. */
  url: string;
  tokens: Tokens;
  /** Asked on every request, so a user who lost a permission loses it here at once. */
  findUser: (id: string) => Who | undefined;
}

/** Our MCP server for the network: no valid token, no server. Every request gets its own server object, for its own user. */
export function createMcpEndpoint({ url, tokens, findUser, ...support }: Endpoint) {
  const gate = requireBearerAuth({ verifier: tokens, expectedResource: new URL(url), requiredScopes: ['support'] });
  const handler = createMcpHandler(({ authInfo }) => {
    const user = findUser(authInfo!.clientId)!;
    // The user's rights and the token's rights: both have to say yes. A token can only take something away.
    const who: Who = { ...user, can: new Set([...user.can].filter((p) => authInfo!.scopes.includes(p))) };
    return createSupportServer({ ...support, who });
  });
  return {
    async fetch(request: Request): Promise<Response> {
      const auth = await gate(request);
      if (auth instanceof Response) return auth;
      if (!findUser(auth.clientId)) return Response.json({ error: 'unknown_user' }, { status: 403 });
      return handler.fetch(request, { authInfo: auth });
    },
    close: () => handler.close(),
  };
}

/** On this computer only. The two checks in front stop a web page in your browser from talking to it. */
export function listenLocal(endpoint: { fetch(request: Request): Promise<Response> }, port: number) {
  const node = toNodeHandler(endpoint), host = localhostHostValidation(), origin = localhostOriginValidation();
  return new Promise<{ close(): Promise<void> }>((ready) => {
    const http = createServer((req, res) => { if (host(req, res) && origin(req, res)) void node(req, res); });
    http.listen(port, '127.0.0.1', () => ready({ close: () => new Promise((done) => { http.close(() => done()); http.closeAllConnections(); }) }));
  });
}
