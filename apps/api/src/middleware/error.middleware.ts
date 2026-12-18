import { GraphQLError, type GraphQLFormattedError } from 'graphql';

const publicCodes = new Set([
  'UNAUTHENTICATED', 'FORBIDDEN', 'BAD_USER_INPUT', 'NOT_FOUND', 'CONFLICT',
  'GRAPHQL_VALIDATION_FAILED', 'GRAPHQL_PARSE_FAILED', 'OPERATION_RESOLUTION_FAILURE',
]);

export function formatGraphQLError(error: GraphQLFormattedError, originalError?: unknown): GraphQLFormattedError {
  const cause = originalError instanceof GraphQLError ? originalError.originalError : originalError;
  const databaseCode = (cause as { code?: string } | null)?.code;
  if (databaseCode === 'P2002' || databaseCode === '23505') return { message: 'A record with these details already exists', extensions: { code: 'CONFLICT' } };
  if (databaseCode === 'P2003' || databaseCode === '23503') return { message: 'This record is referenced by other data and cannot be changed', extensions: { code: 'CONFLICT' } };
  if (databaseCode === 'P2025') return { message: 'Record was not found', extensions: { code: 'NOT_FOUND' } };
  const code = typeof error.extensions?.code === 'string' ? error.extensions.code : undefined;
  if (code && publicCodes.has(code)) return error;
  return { message: 'An unexpected server error occurred', extensions: { code: 'INTERNAL_SERVER_ERROR' } };
}
