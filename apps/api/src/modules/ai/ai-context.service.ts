import { db } from "../../lib/prisma.js";

export async function getFinancialContext(userId: string) {
  const now = new Date();

  const startDate = new Date(now.getFullYear(), now.getMonth(), 1);

  const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const transactions = await db.orm.public.Transaction.where({
    userId,
  })
    .where((row, tools) =>
      tools.fns.and(
        row.transactionDate.gte(startDate),
        row.transactionDate.lt(endDate),
      ),
    )
    .all();

  const categories = await db.orm.public.Category.where((row, tools) =>
    tools.fns.or(row.userId.eq(userId), row.isSystem.eq(true)),
  )
    .where({ isActive: true })
    .all();

  const expenses = transactions.filter(
    (transaction) => transaction.type === "EXPENSE",
  );

  const income = transactions.filter(
    (transaction) => transaction.type === "INCOME",
  );

  return {
    month: now.toLocaleString("en-IN", {
      month: "long",
      year: "numeric",
    }),

    transactionCount: transactions.length,

    categories: categories.map((category) => ({
      id: category.id,
      name: category.name,
      type: category.type,
    })),

    totalExpense: expenses.reduce(
      (total, transaction) => total + Number(transaction.amount),
      0,
    ),

    totalIncome: income.reduce(
      (total, transaction) => total + Number(transaction.amount),
      0,
    ),

    transactions: transactions.map((transaction) => ({
      id: transaction.id,
      title: transaction.description,
      amount: Number(transaction.amount),
      type: transaction.type,
      categoryId: transaction.categoryId,
      date: transaction.transactionDate,
    })),
  };
}
