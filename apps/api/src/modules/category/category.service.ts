import { db } from "../../lib/prisma.js";
import { conflict, notFound } from "../../utils/errors.js";
import { connection, normalizePage } from "../../utils/pagination.js";
import {
  categoryInput,
  categoryUpdate,
  parseInput,
  requirePatch,
} from "../../utils/validation.js";

async function visibleCategory(userId: string, id: string) {
  const row = await db.orm.public.Category.where({ id }).first();
  if (!row || (!row.isSystem && row.userId !== userId))
    throw notFound("Category");
  return row;
}

async function validateParent(
  userId: string,
  categoryType: "INCOME" | "EXPENSE",
  parentId: string | null | undefined,
  selfId?: string,
) {
  if (!parentId) return;
  if (parentId === selfId)
    throw conflict("A category cannot be its own parent");
  let parent = await visibleCategory(userId, parentId);
  if (!parent.isActive || parent.type !== categoryType)
    throw conflict("The parent category must be active and have the same type");
  const visited = new Set<string>(selfId ? [selfId] : []);
  while (parent) {
    if (visited.has(parent.id))
      throw conflict("The category hierarchy cannot contain a cycle");
    visited.add(parent.id);
    if (!parent.parentId) break;
    const next = await visibleCategory(userId, parent.parentId);
    if (visited.has(next.id))
      throw conflict("The category hierarchy cannot contain a cycle");
    parent = next;
  }
}

export async function createCategory(userId: string, input: unknown) {
  const values = parseInput(categoryInput, input);
  await validateParent(userId, values.type, values.parentId);
  return db.orm.public.Category.create({
    userId,
    ...values,
    isSystem: false,
    systemKey: null,
    isActive: true,
  });
}

export async function getCategory(userId: string, id: string) {
  return visibleCategory(userId, id);
}

export async function getCategories(
  userId: string,
  input: {
    limit?: number | null;
    cursor?: string | null;
    type?: "INCOME" | "EXPENSE" | null;
    includeInactive?: boolean | null;
  },
) {
  const page = normalizePage(input.limit, input.cursor);
  let query = db.orm.public.Category.where((row, tools) =>
    tools.fns.or(row.userId.eq(userId), row.isSystem.eq(true)),
  );
  if (input.type) query = query.where({ type: input.type });
  if (!input.includeInactive) query = query.where({ isActive: true });
  if (page.cursor) query = query.where((row) => row.id.gt(page.cursor!));
  const rows = await query
    .orderBy((row) => row.id.asc())
    .limit(page.limit + 1)
    .all();
  return connection(rows, page.limit);
}

export async function updateCategory(
  userId: string,
  id: string,
  input: unknown,
) {
  const current = await visibleCategory(userId, id);
  if (current.isSystem || current.userId !== userId)
    throw conflict("System categories cannot be changed");
  const patch = parseInput(categoryUpdate, input);
  requirePatch(patch);
  await validateParent(
    userId,
    patch.type ?? current.type,
    patch.parentId === undefined ? current.parentId : patch.parentId,
    id,
  );
  if (patch.type && patch.type !== current.type) {
    const child = await db.orm.public.Category.where({ parentId: id }).first();
    if (child)
      throw conflict("A category with child categories cannot change type");
  }
  const updated = await db.orm.public.Category.where({
    id,
    userId,
    isSystem: false,
  }).update(patch);
  if (!updated) throw notFound("Category");
  return updated;
}

export async function deactivateCategory(userId: string, id: string) {
  const category = await visibleCategory(userId, id);
  if (category.isSystem) throw conflict("System categories cannot be changed");
  const updated = await db.orm.public.Category.where({ id, userId }).update({
    isActive: false,
  });
  if (!updated) throw notFound("Category");
  return updated;
}

export async function activateCategory(userId: string, id: string) {
  const category = await visibleCategory(userId, id);
  if (category.isSystem) throw conflict("System categories cannot be changed");
  const updated = await db.orm.public.Category.where({ id, userId }).update({
    isActive: true,
  });
  if (!updated) throw notFound("Category");
  return updated;
}

export async function deleteCategory(userId: string, id: string) {
  const category = await visibleCategory(userId, id);
  if (category.isSystem) throw conflict("System categories cannot be deleted");
  const [transaction, budget, recurring, child] = await Promise.all([
    db.orm.public.Transaction.where({ userId, categoryId: id }).first(),
    db.orm.public.Budget.where({ userId, categoryId: id }).first(),
    db.orm.public.RecurringTransaction.where({
      userId,
      categoryId: id,
    }).first(),
    db.orm.public.Category.where({ parentId: id }).first(),
  ]);
  if (transaction || budget || recurring || child)
    throw conflict(
      "Categories with related records or child categories cannot be deleted",
    );
  const deleted = await db.orm.public.Category.where({ id, userId }).delete();
  if (!deleted) throw notFound("Category");
  return true;
}
