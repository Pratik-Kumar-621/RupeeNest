import { GraphQLError } from 'graphql';

export type AppErrorCode = 'UNAUTHENTICATED' | 'FORBIDDEN' | 'BAD_USER_INPUT' | 'NOT_FOUND' | 'CONFLICT' | 'PAYLOAD_TOO_LARGE' | 'INTERNAL_SERVER_ERROR';

export class AppError extends GraphQLError {
  constructor(message: string, code: AppErrorCode, options?: { cause?: unknown }) {
    super(message, { extensions: { code }, originalError: options?.cause instanceof Error ? options.cause : undefined });
    this.name = 'AppError';
  }
}

export const unauthenticated = (message = 'Authentication is required') => new AppError(message, 'UNAUTHENTICATED');
export const forbidden = (message = 'You do not have access to this resource') => new AppError(message, 'FORBIDDEN');
export const badInput = (message: string) => new AppError(message, 'BAD_USER_INPUT');
export const notFound = (resource: string) => new AppError(`${resource} was not found`, 'NOT_FOUND');
export const conflict = (message: string) => new AppError(message, 'CONFLICT');

export function handleError(error: unknown): never {
  if (error instanceof AppError || error instanceof GraphQLError) throw error;
  const candidate = error as { code?: string; message?: string };
  if (candidate?.code === 'P2002') throw conflict('A record with these details already exists');
  if (candidate?.code === 'P2003') throw conflict('This record is referenced by other data and cannot be changed');
  if (candidate?.code === 'P2025') throw notFound('Record');
  if (candidate?.code === '23505') throw conflict('A record with these details already exists');
  if (candidate?.code === '23503') throw conflict('This record is referenced by other data and cannot be changed');
  throw new AppError('An unexpected server error occurred', 'INTERNAL_SERVER_ERROR', { cause: error });
}

export async function safely<T>(work: () => Promise<T>): Promise<T> {
  try { return await work(); } catch (error) { return handleError(error); }
}
