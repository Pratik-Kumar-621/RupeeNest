import { unauthenticated } from "../utils/errors.js";
import type { IncomingMessage } from "node:http";
import {
  authenticate,
  type AuthenticatedUser,
} from "../middleware/auth.middleware.js";
import type { AccountBalance } from "@repo/db";

export type GraphQLContext = {
  user: AuthenticatedUser;
  request: IncomingMessage;
  accountBalances: Map<string, Promise<AccountBalance>>;
};

export async function createContext(
  request: IncomingMessage,
): Promise<GraphQLContext> {
  const authorization = request.headers.authorization;
  const user = await authenticate(
    Array.isArray(authorization) ? authorization[0] : authorization,
  );
  return { user, request, accountBalances: new Map() };
}

export function requireAuthenticatedUser(
  context: GraphQLContext,
): AuthenticatedUser {
  if (!context.user) throw unauthenticated();
  return context.user;
}
