import { auth } from "@/libs/firebase";
import type { GraphQLResponse } from "../types/user.types";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:4000/graphql";

export async function runGraphQLQuery<TData>(
  query: string,
  variables?: Record<string, unknown>,
): Promise<TData> {
  const firebaseUser = auth.currentUser;
  if (!firebaseUser) throw new Error("Sign in to load your RupeeNest profile.");

  const idToken = await firebaseUser.getIdToken();
  const response = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
  });

  let result: GraphQLResponse<TData>;
  try {
    result = (await response.json()) as GraphQLResponse<TData>;
  } catch {
    throw new Error(`The GraphQL server returned an invalid response (${response.status}).`);
  }

  if (result.errors?.length) {
    throw new Error(result.errors.map((error) => error.message).join("; "));
  }
  if (!response.ok || !result.data) {
    throw new Error(`The GraphQL request failed (${response.status}).`);
  }

  return result.data;
}
