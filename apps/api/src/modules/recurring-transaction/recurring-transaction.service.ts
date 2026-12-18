import { db } from '../../lib/prisma.js';
import { notFound } from '../../utils/errors.js';
import { connection, normalizePage } from '../../utils/pagination.js';
import { parseInput, recurringInput, recurringUpdate, requirePatch } from '../../utils/validation.js';

async function validateRecurring(userId: string, input: ReturnType<typeof recurringInput.parse>) {
  const account = await db.orm.public.Account.where({ id: input.accountId, userId }).first();
  if (!account) throw notFound('Account');
  if (input.categoryId) {
    const category = await db.orm.public.Category.where({ id: input.categoryId }).first();
    if (!category || (!category.isSystem && category.userId !== userId) || !category.isActive || category.type !== input.type) throw notFound('Matching category');
  }
}
export async function createRecurringTransaction(userId: string, input: unknown) {
  const values = parseInput(recurringInput, input);
  await validateRecurring(userId, values);
  return db.orm.public.RecurringTransaction.create({ userId, ...values, autoCreate: values.autoCreate ?? false, isActive: values.isActive ?? true });
}
export async function getRecurringTransaction(userId: string, id: string) {
  const row = await db.orm.public.RecurringTransaction.where({ id, userId }).first();
  if (!row) throw notFound('Recurring transaction');
  return row;
}
export async function getRecurringTransactions(userId: string, input: { limit?: number | null; cursor?: string | null; includeInactive?: boolean | null }) {
  const page = normalizePage(input.limit, input.cursor);
  let query = db.orm.public.RecurringTransaction.where({ userId });
  if (!input.includeInactive) query = query.where({ isActive: true });
  if (page.cursor) query = query.where((row) => row.id.gt(page.cursor!));
  const rows = await query.orderBy((row) => row.id.asc()).limit(page.limit + 1).all();
  return connection(rows, page.limit);
}
export async function updateRecurringTransaction(userId: string, id: string, input: unknown) {
  const current = await getRecurringTransaction(userId, id);
  const patch = requirePatch(parseInput(recurringUpdate, input));
  const complete = parseInput(recurringInput, { ...current, ...patch });
  await validateRecurring(userId, complete);
  const updated = await db.orm.public.RecurringTransaction.where({ id, userId }).update(patch);
  if (!updated) throw notFound('Recurring transaction');
  return updated;
}
export async function deleteRecurringTransaction(userId: string, id: string) {
  await getRecurringTransaction(userId, id);
  return db.transaction(async (tx) => {
    await tx.orm.public.Transaction.where({ userId, recurringRuleId: id }).updateAll({ recurringRuleId: null, scheduledOccurrenceAt: null });
    const deleted = await tx.orm.public.RecurringTransaction.where({ id, userId }).delete();
    if (!deleted) throw notFound('Recurring transaction');
    return true;
  });
}
export async function pauseRecurringTransaction(userId: string, id: string) {
  const updated = await db.orm.public.RecurringTransaction.where({ id, userId }).update({ isActive: false });
  if (!updated) throw notFound('Recurring transaction');
  return updated;
}
export async function resumeRecurringTransaction(userId: string, id: string) {
  const updated = await db.orm.public.RecurringTransaction.where({ id, userId }).update({ isActive: true });
  if (!updated) throw notFound('Recurring transaction');
  return updated;
}
