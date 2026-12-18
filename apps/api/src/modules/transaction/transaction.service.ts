import { assertRecurringOccurrenceAllowed, assertTransactionWriteAllowed } from '@repo/db';
import { db } from '../../lib/prisma.js';
import { badInput, conflict, notFound } from '../../utils/errors.js';
import { connection, normalizePage } from '../../utils/pagination.js';
import { attachmentInput, parseInput, requirePatch, transactionFilter, transactionInput, transactionUpdate } from '../../utils/validation.js';

type TransactionValues = ReturnType<typeof transactionInput.parse>;
type TransactionFilter = {
  accountId?: string | null; categoryId?: string | null; type?: 'INCOME' | 'EXPENSE' | 'TRANSFER' | null;
  startDate?: Date | null; endDate?: Date | null; search?: string | null; minAmount?: string | null; maxAmount?: string | null;
  tags?: string[] | null; sortBy?: 'transactionDate' | 'amount' | 'createdAt' | null; sortOrder?: 'ASC' | 'DESC' | null;
  limit?: number | null; cursor?: string | null;
};

async function validateTransaction(userId: string, values: TransactionValues) {
  const account = await db.orm.public.Account.where({ id: values.accountId, userId }).first();
  if (!account) throw notFound('Source account');
  const destination = values.destinationAccountId
    ? await db.orm.public.Account.where({ id: values.destinationAccountId, userId }).first()
    : null;
  if (values.destinationAccountId && !destination) throw notFound('Destination account');
  const category = values.categoryId ? await db.orm.public.Category.where({ id: values.categoryId }).first() : null;
  if (values.categoryId && (!category || (!category.isSystem && category.userId !== userId))) throw notFound('Category');
  if (category && !category.isActive) throw conflict('Inactive categories cannot be used for new transactions');
  if (values.recurringRuleId || values.scheduledOccurrenceAt) {
    if (!values.recurringRuleId || !values.scheduledOccurrenceAt) throw conflict('A recurring rule and scheduled occurrence must be provided together');
    const rule = await db.orm.public.RecurringTransaction.where({ id: values.recurringRuleId, userId }).first();
    if (!rule) throw notFound('Recurring transaction');
    if (rule.type !== values.type || rule.accountId !== values.accountId || rule.categoryId !== (values.categoryId ?? null)) {
      throw conflict('Transaction details must match the linked recurring rule');
    }
    try {
      assertRecurringOccurrenceAllowed({
        authenticatedUserId: userId, ruleUserId: rule.userId, isActive: rule.isActive,
        nextDueAt: rule.nextDueAt, endDate: rule.endDate, scheduledOccurrenceAt: values.scheduledOccurrenceAt,
      });
    } catch (error) {
      throw badInput(error instanceof Error ? error.message : 'Recurring occurrence is invalid');
    }
  }
  try {
    assertTransactionWriteAllowed({
      authenticatedUserId: userId,
      type: values.type,
      amount: values.amount,
      currency: values.currency,
      account: { id: account.id, userId: account.userId, currency: account.currency },
      destinationAccount: destination ? { id: destination.id, userId: destination.userId, currency: destination.currency } : null,
      category: category ? { userId: category.userId, isSystem: category.isSystem, type: category.type } : null,
      exchangeRate: values.exchangeRate,
      convertedAmount: values.convertedAmount,
      convertedCurrency: values.convertedCurrency,
    });
  } catch (error) {
    throw badInput(error instanceof Error ? error.message : 'Transaction details are invalid');
  }
}

export async function createTransaction(userId: string, input: unknown) {
  const values = parseInput(transactionInput, input);
  await validateTransaction(userId, values);
  return db.orm.public.Transaction.create({ userId, ...values });
}

export async function getTransaction(userId: string, id: string) {
  const row = await db.orm.public.Transaction.where({ id, userId }).first();
  if (!row) throw notFound('Transaction');
  return row;
}

export async function getTransactions(userId: string, input: TransactionFilter) {
  const filters = parseInput(transactionFilter, input);
  const page = normalizePage(filters.limit, filters.cursor);
  let query = db.orm.public.Transaction.where({ userId });
  if (filters.accountId) query = query.where((row) => row.accountId.eq(filters.accountId!));
  if (filters.categoryId) query = query.where((row) => row.categoryId.eq(filters.categoryId!));
  if (filters.type) query = query.where({ type: filters.type });
  if (filters.startDate) query = query.where((row) => row.transactionDate.gte(filters.startDate!));
  if (filters.endDate) query = query.where((row) => row.transactionDate.lte(filters.endDate!));
  if (filters.minAmount) query = query.where((row) => row.amount.gte(filters.minAmount!));
  if (filters.maxAmount) query = query.where((row) => row.amount.lte(filters.maxAmount!));
  if (filters.search?.trim()) {
    const search = '%' + filters.search.trim().replace(/[\\%_]/g, '\\$&') + '%';
    query = query.where((row, tools) => tools.fns.or(
      row.description.like(search), row.notes.like(search), row.merchant.like(search),
    ));
  }
  for (const tagId of filters.tags ?? []) {
    const ownedTag = await db.orm.public.Tag.where({ id: tagId, userId }).first();
    if (!ownedTag) throw notFound('Tag');
    query = query.where((row) => row.tags.some((tag) => tag.tagId.eq(tagId)));
  }
  const direction = filters.sortOrder === 'DESC' ? 'desc' : 'asc';
  const sortBy = filters.sortBy ?? 'transactionDate';
  const cursor = page.cursor ? await db.orm.public.Transaction.where({ id: page.cursor, userId }).first() : null;
  if (page.cursor && !cursor) throw badInput('Cursor does not identify one of your transactions');
  const rows = sortBy === 'amount'
    ? await (cursor
      ? query.orderBy([(row) => direction === 'desc' ? row.amount.desc() : row.amount.asc(), (row) => direction === 'desc' ? row.id.desc() : row.id.asc()]).cursor({ amount: cursor.amount, id: cursor.id })
      : query.orderBy([(row) => direction === 'desc' ? row.amount.desc() : row.amount.asc(), (row) => direction === 'desc' ? row.id.desc() : row.id.asc()])).limit(page.limit + 1).all()
    : sortBy === 'createdAt'
      ? await (cursor
        ? query.orderBy([(row) => direction === 'desc' ? row.createdAt.desc() : row.createdAt.asc(), (row) => direction === 'desc' ? row.id.desc() : row.id.asc()]).cursor({ createdAt: cursor.createdAt, id: cursor.id })
        : query.orderBy([(row) => direction === 'desc' ? row.createdAt.desc() : row.createdAt.asc(), (row) => direction === 'desc' ? row.id.desc() : row.id.asc()])).limit(page.limit + 1).all()
      : await (cursor
        ? query.orderBy([(row) => direction === 'desc' ? row.transactionDate.desc() : row.transactionDate.asc(), (row) => direction === 'desc' ? row.id.desc() : row.id.asc()]).cursor({ transactionDate: cursor.transactionDate, id: cursor.id })
        : query.orderBy([(row) => direction === 'desc' ? row.transactionDate.desc() : row.transactionDate.asc(), (row) => direction === 'desc' ? row.id.desc() : row.id.asc()])).limit(page.limit + 1).all();
  return connection(rows, page.limit);
}

export async function updateTransaction(userId: string, id: string, input: unknown) {
  const current = await getTransaction(userId, id);
  const patch = requirePatch(parseInput(transactionUpdate, input));
  const values = parseInput(transactionInput, { ...current, ...patch });
  await validateTransaction(userId, values);
  const updated = await db.orm.public.Transaction.where({ id, userId }).update(patch);
  if (!updated) throw notFound('Transaction');
  return updated;
}

export async function deleteTransaction(userId: string, id: string) {
  await getTransaction(userId, id);
  return db.transaction(async (tx) => {
    await tx.orm.public.TransactionTag.where({ transactionId: id, userId }).deleteAll();
    await tx.orm.public.TransactionAttachment.where({ transactionId: id }).deleteAll();
    const deleted = await tx.orm.public.Transaction.where({ id, userId }).delete();
    if (!deleted) throw notFound('Transaction');
    return true;
  });
}

export const getTransactionsByAccount = (userId: string, accountId: string, input: Omit<TransactionFilter, 'accountId'>) => getTransactions(userId, { ...input, accountId });
export const getTransactionsByCategory = (userId: string, categoryId: string, input: Omit<TransactionFilter, 'categoryId'>) => getTransactions(userId, { ...input, categoryId });
export const getTransactionsByDateRange = (userId: string, startDate: Date, endDate: Date, input: Omit<TransactionFilter, 'startDate' | 'endDate'>) => getTransactions(userId, { ...input, startDate, endDate });

export async function addTransactionAttachment(userId: string, input: unknown) {
  const values = parseInput(attachmentInput, input);
  await getTransaction(userId, values.transactionId);
  return db.orm.public.TransactionAttachment.create({ ...values });
}

export async function getTransactionAttachments(userId: string, transactionId: string) {
  await getTransaction(userId, transactionId);
  return db.orm.public.TransactionAttachment.where({ transactionId }).orderBy((row) => row.createdAt.asc()).all();
}

export async function deleteTransactionAttachment(userId: string, id: string) {
  const attachment = await db.orm.public.TransactionAttachment.where({ id }).first();
  if (!attachment) throw notFound('Transaction attachment');
  await getTransaction(userId, attachment.transactionId);
  const deleted = await db.orm.public.TransactionAttachment.where({ id }).delete();
  if (!deleted) throw notFound('Transaction attachment');
  return true;
}

export async function addTagToTransaction(userId: string, transactionId: string, tagId: string) {
  await getTransaction(userId, transactionId);
  const tag = await db.orm.public.Tag.where({ id: tagId, userId }).first();
  if (!tag) throw notFound('Tag');
  const existing = await db.orm.public.TransactionTag.where({ transactionId, tagId }).first();
  if (existing) return existing;
  return db.orm.public.TransactionTag.create({ userId, transactionId, tagId });
}

export async function removeTagFromTransaction(userId: string, transactionId: string, tagId: string) {
  await getTransaction(userId, transactionId);
  const deleted = await db.orm.public.TransactionTag.where({ userId, transactionId, tagId }).delete();
  if (!deleted) throw notFound('Transaction tag');
  return true;
}

export async function getTransactionTags(userId: string, transactionId: string) {
  await getTransaction(userId, transactionId);
  return db.orm.public.TransactionTag.where({ userId, transactionId }).orderBy((row) => row.createdAt.asc()).all();
}
