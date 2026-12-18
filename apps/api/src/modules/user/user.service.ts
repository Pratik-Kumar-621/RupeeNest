import { db } from '../../lib/prisma.js';
import type { AuthenticatedUser } from '../../middleware/auth.middleware.js';
import { badInput, notFound } from '../../utils/errors.js';
import { parseInput, profileUpdate } from '../../utils/validation.js';

export async function getCurrentUser(userId: string) {
  const user = await db.orm.public.User.where({ id: userId, isActive: true }).first();
  if (!user) throw notFound('User');
  return user;
}

export async function getUserProfile(userId: string, requestedUserId?: string | null) {
  if (requestedUserId && requestedUserId !== userId) throw notFound('User');
  return getCurrentUser(userId);
}

export async function updateProfile(user: AuthenticatedUser, input: unknown) {
  const values = parseInput(profileUpdate, input);
  const patch = {
    ...(values.displayName !== undefined ? { displayName: values.displayName?.trim() || null } : {}),
    ...(values.photoUrl !== undefined ? { photoUrl: values.photoUrl } : {}),
    ...(values.phoneNumber !== undefined ? { phoneNumber: values.phoneNumber } : {}),
  };
  if (Object.keys(patch).length === 0) throw badInput('Provide at least one profile field to update');
  return db.orm.public.User.where({ id: user.id, isActive: true }).update(patch);
}

export async function deactivateAccount(userId: string) {
  const updated = await db.orm.public.User.where({ id: userId, isActive: true }).update({ isActive: false });
  if (!updated) throw notFound('User');
  return updated;
}
