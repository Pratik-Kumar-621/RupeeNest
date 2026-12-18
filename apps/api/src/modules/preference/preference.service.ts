import { db } from '../../lib/prisma.js';
import { notFound } from '../../utils/errors.js';
import { parseInput, preferenceUpdateValidated, requirePatch } from '../../utils/validation.js';

export async function getUserPreference(userId: string) {
  const preference = await db.orm.public.UserPreference.where({ userId }).first();
  if (!preference) throw notFound('User preference');
  return preference;
}

export async function updateUserPreference(userId: string, input: unknown) {
  const patch = requirePatch(parseInput(preferenceUpdateValidated, input));
  const updated = await db.orm.public.UserPreference.where({ userId }).update(patch);
  if (!updated) throw notFound('User preference');
  return updated;
}
