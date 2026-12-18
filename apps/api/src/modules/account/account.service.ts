import { db, getAccountBalance } from '../../lib/prisma.js';
import { conflict, notFound } from '../../utils/errors.js';
import { connection, normalizePage } from '../../utils/pagination.js';
import { accountInput, accountUpdate, parseInput, requirePatch } from '../../utils/validation.js';

export async function createAccount(userId: string, input: unknown) {
  const values = parseInput(accountInput, input);
  return db.transaction(async (tx) => {
    if (values.isDefault) {
      await tx.orm.public.User.where({ id: userId }).forUpdate().first();
      await tx.orm.public.Account.where({ userId, isDefault: true }).updateAll({ isDefault: false });
    }
    return tx.orm.public.Account.create({ userId, ...values, isDefault: values.isDefault ?? false, includeInNetWorth: values.includeInNetWorth ?? true });
  });
}

async function ownedAccount(userId: string, id: string) {
  const account = await db.orm.public.Account.where({ id, userId }).first();
  if (!account) throw notFound('Account');
  return account;
}

export async function getAccount(userId: string, id: string) {
  const account = await ownedAccount(userId, id);
  if (account.isArchived) throw notFound('Account');
  return account;
}

export async function getAccounts(userId: string, input: { limit?: number | null; cursor?: string | null; includeArchived?: boolean | null }) {
  const page = normalizePage(input.limit, input.cursor);
  let query = db.orm.public.Account.where({ userId });
  if (!input.includeArchived) query = query.where({ isArchived: false });
  if (page.cursor) query = query.where((row) => row.id.gt(page.cursor!));
  const rows = await query.orderBy((row) => row.id.asc()).limit(page.limit + 1).all();
  return connection(rows, page.limit);
}

export async function updateAccount(userId: string, id: string, input: unknown) {
  const patch = requirePatch(parseInput(accountUpdate, input));
  return db.transaction(async (tx) => {
    if (patch.isDefault) {
      await tx.orm.public.User.where({ id: userId }).forUpdate().first();
    }
    const current = await tx.orm.public.Account.where({ id, userId }).forUpdate().first();
    if (!current || current.isArchived) throw notFound('Account');
    if (patch.isDefault) await tx.orm.public.Account.where({ userId, isDefault: true }).where((row) => row.id.neq(id)).updateAll({ isDefault: false });
    const updated = await tx.orm.public.Account.where({ id, userId }).update(patch);
    if (!updated) throw notFound('Account');
    return updated;
  });
}

export async function archiveAccount(userId: string, id: string) {
  return db.transaction(async (tx) => {
    await tx.orm.public.User.where({ id: userId }).forUpdate().first();
    const account = await tx.orm.public.Account.where({ id, userId }).forUpdate().first();
    if (!account) throw notFound('Account');
    if (account.isArchived) throw notFound('Account');
    const updated = await tx.orm.public.Account.where({ id, userId }).update({ isArchived: true, isDefault: false });
    if (!updated) throw notFound('Account');
    if (account.isDefault) {
      const next = await tx.orm.public.Account.where({ userId, isArchived: false }).where((row) => row.id.neq(id)).orderBy((row) => row.createdAt.asc()).first();
      if (next) await tx.orm.public.Account.where({ id: next.id, userId }).update({ isDefault: true });
    }
    return updated;
  });
}

export async function restoreAccount(userId: string, id: string) {
  await ownedAccount(userId, id);
  const updated = await db.orm.public.Account.where({ id, userId }).update({ isArchived: false });
  if (!updated) throw notFound('Account');
  return updated;
}

export async function deleteAccount(userId: string, id: string) {
  return db.transaction(async (tx) => {
    await tx.orm.public.User.where({ id: userId }).forUpdate().first();
    const account = await tx.orm.public.Account.where({ id, userId }).forUpdate().first();
    if (!account) throw notFound('Account');
    const [source, destination, recurring] = await Promise.all([
      tx.orm.public.Transaction.where({ userId, accountId: id }).first(),
      tx.orm.public.Transaction.where({ userId, destinationAccountId: id }).first(),
      tx.orm.public.RecurringTransaction.where({ userId, accountId: id }).first(),
    ]);
    if (source || destination || recurring) throw conflict('Accounts with transactions or recurring rules cannot be deleted; archive the account instead');
    const deleted = await tx.orm.public.Account.where({ id, userId }).delete();
    if (!deleted) throw notFound('Account');
    return true;
  });
}

export async function accountWithBalance(userId: string, id: string) {
  const [account, balance] = await Promise.all([getAccount(userId, id), getAccountBalance(userId, id)]);
  return { ...account, balance: balance?.balance ?? account.openingBalance, isLiability: balance?.isLiability ?? account.type === 'CREDIT_CARD' };
}

export async function balanceForAccount(userId: string, accountId: string) {
  const balance = await getAccountBalance(userId, accountId);
  if (!balance) throw notFound('Account');
  return balance;
}
