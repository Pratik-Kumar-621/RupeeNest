export type PageInfo = { hasNextPage: boolean; endCursor: string | null };
export type Connection<T> = { nodes: T[]; pageInfo: PageInfo };

export function normalizePage(limit: number | null | undefined, cursor: string | null | undefined) {
  const safeLimit = Math.min(Math.max(limit ?? 20, 1), 100);
  if (cursor && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(cursor)) {
    throw badInput('Cursor must be a valid record ID');
  }
  return { limit: safeLimit, cursor: cursor || undefined };
}

export function connection<T extends { id: string }>(rows: T[], limit: number): Connection<T> {
  const hasNextPage = rows.length > limit;
  const nodes = hasNextPage ? rows.slice(0, limit) : rows;
  return { nodes, pageInfo: { hasNextPage, endCursor: nodes.at(-1)?.id ?? null } };
}
import { badInput } from './errors.js';

