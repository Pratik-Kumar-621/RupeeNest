import { db } from '../../lib/prisma.js';
import { notFound } from '../../utils/errors.js';
import { connection, normalizePage } from '../../utils/pagination.js';
import { budgetInput, budgetUpdate, parseInput, requirePatch } from '../../utils/validation.js';

function units(value: string): bigint {
  const negative = value.startsWith('-');
  const unsigned = negative ? value.slice(1) : value;
  const [whole = '0', fraction = ''] = unsigned.split('.');
  const amount = BigInt(whole) * 10_000n + BigInt(fraction.padEnd(4, '0'));
  return negative ? -amount : amount;
}
function decimal(value: bigint): string {
  const sign = value < 0n ? '-' : '';
  const absolute = value < 0n ? -value : value;
  const whole = absolute / 10_000n;
  const fraction = (absolute % 10_000n).toString().padStart(4, '0').replace(/0+$/, '');
  return `${sign}${whole}${fraction ? `.${fraction}` : ''}`;
}

async function validateBudgetCategory(userId: string, categoryId: string | null | undefined) {
  if (!categoryId) return;
  const category = await db.orm.public.Category.where({ id: categoryId }).first();
  if (!category || (!category.isSystem && category.userId !== userId) || !category.isActive || category.type !== 'EXPENSE') throw notFound('Expense category');
}

export async function createBudget(userId: string, input: unknown) {
  const values = parseInput(budgetInput, input);
  await validateBudgetCategory(userId, values.categoryId);
  return db.orm.public.Budget.create({ userId, ...values, rolloverEnabled: values.rolloverEnabled ?? false, isActive: values.isActive ?? true });
}
export async function getBudget(userId: string, id: string) {
  const row = await db.orm.public.Budget.where({ id, userId }).first();
  if (!row) throw notFound('Budget');
  return row;
}
export async function getBudgets(userId: string, input: { limit?: number | null; cursor?: string | null; includeInactive?: boolean | null }) {
  const page = normalizePage(input.limit, input.cursor);
  let query = db.orm.public.Budget.where({ userId });
  if (!input.includeInactive) query = query.where({ isActive: true });
  if (page.cursor) query = query.where((row) => row.id.gt(page.cursor!));
  const rows = await query.orderBy((row) => row.id.asc()).limit(page.limit + 1).all();
  return connection(rows, page.limit);
}
export async function updateBudget(userId: string, id: string, input: unknown) {
  const patch = requirePatch(parseInput(budgetUpdate, input));
  const current = await getBudget(userId, id);
  const merged = parseInput(budgetInput, { ...current, ...patch });
  await validateBudgetCategory(userId, merged.categoryId);
  const updated = await db.orm.public.Budget.where({ id, userId }).update(patch);
  if (!updated) throw notFound('Budget');
  return updated;
}
export async function deleteBudget(userId: string, id: string) {
  await getBudget(userId, id);
  const deleted = await db.orm.public.Budget.where({ id, userId }).delete();
  if (!deleted) throw notFound('Budget');
  return true;
}
export async function deactivateBudget(userId: string, id: string) {
  const updated = await db.orm.public.Budget.where({ id, userId }).update({ isActive: false });
  if (!updated) throw notFound('Budget');
  return updated;
}

export async function getBudgetProgress(userId: string, id: string) {
  const budget = await getBudget(userId, id);
  let query = db.orm.public.Transaction.where({ userId, type: 'EXPENSE' })
    .where((row) => row.transactionDate.gte(budget.startDate))
    .where((row) => budget.endDate ? row.transactionDate.lte(budget.endDate) : row.transactionDate.lte(new Date()));
  if (budget.categoryId) query = query.where({ categoryId: budget.categoryId });
  const transactions = await query.all();
  let spentUnits = 0n;
  for (const transaction of transactions) {
    if (transaction.currency === budget.currency) spentUnits += units(transaction.amount);
    else if (transaction.convertedCurrency === budget.currency && transaction.convertedAmount) spentUnits += units(transaction.convertedAmount);
  }
  const budgetUnits = units(budget.amount);
  const remaining = budgetUnits - spentUnits;
  const percentageUsed = budgetUnits === 0n ? 0 : Number((spentUnits * 10_000n) / budgetUnits) / 100;
  return {
    budget,
    budgetAmount: budget.amount,
    spentAmount: decimal(spentUnits),
    remainingAmount: decimal(remaining),
    percentageUsed,
    isExceeded: spentUnits > budgetUnits,
  };
}
