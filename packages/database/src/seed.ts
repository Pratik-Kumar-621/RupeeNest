import { db } from "./prisma/db.js";

const systemCategories = [
  { systemKey: "expense:food-dining", name: "Food & Dining", type: "EXPENSE" },
  {
    systemKey: "expense:transportation",
    name: "Transportation",
    type: "EXPENSE",
  },
  { systemKey: "expense:shopping", name: "Shopping", type: "EXPENSE" },
  { systemKey: "expense:housing", name: "Housing", type: "EXPENSE" },
  {
    systemKey: "expense:bills-utilities",
    name: "Bills & Utilities",
    type: "EXPENSE",
  },
  {
    systemKey: "expense:entertainment",
    name: "Entertainment",
    type: "EXPENSE",
  },
  { systemKey: "expense:healthcare", name: "Healthcare", type: "EXPENSE" },
  { systemKey: "expense:education", name: "Education", type: "EXPENSE" },
  {
    systemKey: "expense:personal-care",
    name: "Personal Care",
    type: "EXPENSE",
  },
  { systemKey: "expense:travel", name: "Travel", type: "EXPENSE" },
  { systemKey: "expense:investments", name: "Investments", type: "EXPENSE" },
  { systemKey: "expense:others", name: "Others", type: "EXPENSE" },
  { systemKey: "income:salary", name: "Salary", type: "INCOME" },
  { systemKey: "income:freelance", name: "Freelance", type: "INCOME" },
  { systemKey: "income:business", name: "Business", type: "INCOME" },
  { systemKey: "income:investments", name: "Investments", type: "INCOME" },
  { systemKey: "income:interest", name: "Interest", type: "INCOME" },
  { systemKey: "income:rental-income", name: "Rental Income", type: "INCOME" },
  { systemKey: "income:gifts", name: "Gifts", type: "INCOME" },
  { systemKey: "income:other-income", name: "Other Income", type: "INCOME" },
] as const;

try {
  for (const category of systemCategories) {
    const existing = await db.orm.public.Category.where({
      systemKey: category.systemKey,
    }).first();

    if (existing) {
      if (
        existing.userId !== null ||
        !existing.isSystem ||
        existing.type !== category.type
      ) {
        throw new Error(
          `System category key ${category.systemKey} is already used by an incompatible category`,
        );
      }
      continue;
    }

    await db.orm.public.Category.create({
      ...category,
      userId: null,
      isSystem: true,
    });
  }
} finally {
  await db.close();
}
