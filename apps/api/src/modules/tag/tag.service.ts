import { db } from '../../lib/prisma.js';
import { notFound } from '../../utils/errors.js';
import { connection, normalizePage } from '../../utils/pagination.js';
import { parseInput, requirePatch, tagInput } from '../../utils/validation.js';

export async function createTag(userId: string, input: unknown) {
  const values = parseInput(tagInput, input);
  return db.orm.public.Tag.create({ userId, ...values });
}
export async function getTags(userId: string, input: { limit?: number | null; cursor?: string | null }) {
  const page = normalizePage(input.limit, input.cursor);
  let query = db.orm.public.Tag.where({ userId });
  if (page.cursor) query = query.where((row) => row.id.gt(page.cursor!));
  const rows = await query.orderBy((row) => row.id.asc()).limit(page.limit + 1).all();
  return connection(rows, page.limit);
}
export async function updateTag(userId: string, id: string, input: unknown) {
  const values = requirePatch(parseInput(tagInput.partial(), input));
  const updated = await db.orm.public.Tag.where({ id, userId }).update(values);
  if (!updated) throw notFound('Tag');
  return updated;
}
export async function deleteTag(userId: string, id: string) {
  return db.transaction(async (tx) => {
    await tx.orm.public.TransactionTag.where({ tagId: id, userId }).deleteAll();
    const deleted = await tx.orm.public.Tag.where({ id, userId }).delete();
    if (!deleted) throw notFound('Tag');
    return true;
  });
}

export async function getOwnedTag(userId: string, id: string) {
  const tag = await db.orm.public.Tag.where({ id, userId }).first();
  if (!tag) throw notFound('Tag');
  return tag;
}
