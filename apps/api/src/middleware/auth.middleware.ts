import type { DecodedIdToken } from 'firebase-admin/auth';
import { firebaseAuth } from '../lib/firebase.js';
import { db } from '../lib/prisma.js';
import { unauthenticated } from '../utils/errors.js';

export type AuthenticatedUser = {
  id: string;
  firebaseUid: string;
  email: string;
  displayName: string | null;
  photoUrl: string | null;
  isActive: boolean;
};

async function synchronizeUser(token: DecodedIdToken): Promise<AuthenticatedUser> {
  if (!token.email) throw unauthenticated('The Firebase account must have an email address');
  const existing = await db.orm.public.User.where({ firebaseUid: token.uid }).first();
  if (existing) {
    if (!existing.isActive) throw unauthenticated('This account has been deactivated');
    const patch = {
      ...(existing.email !== token.email ? { email: token.email } : {}),
      ...(token.name && existing.displayName !== token.name ? { displayName: token.name } : {}),
      ...(token.picture && existing.photoUrl !== token.picture ? { photoUrl: token.picture } : {}),
    };
    const changed = Object.keys(patch).length > 0;
    if (changed) {
      const updated = await db.orm.public.User.where({ id: existing.id }).update(patch);
      return updated as AuthenticatedUser;
    }
    return existing as AuthenticatedUser;
  }

  try {
    return await db.transaction(async (tx) => {
      const raced = await tx.orm.public.User.where({ firebaseUid: token.uid }).first();
      if (raced) return raced as AuthenticatedUser;
      const user = await tx.orm.public.User.create({
        firebaseUid: token.uid,
        email: token.email!,
        displayName: token.name ?? null,
        photoUrl: token.picture ?? null,
      });
      await tx.orm.public.UserPreference.create({ userId: user.id });
      return user as AuthenticatedUser;
    });
  } catch (error) {
    const raced = await db.orm.public.User.where({ firebaseUid: token.uid }).first();
    if (raced?.isActive) return raced as AuthenticatedUser;
    throw error;
  }
}

export async function authenticate(authorization: string | undefined): Promise<AuthenticatedUser> {
  if (!authorization?.startsWith('Bearer ')) throw unauthenticated();
  const idToken = authorization.slice(7).trim();
  if (!idToken) throw unauthenticated();
  let decodedToken: DecodedIdToken;
  try {
    decodedToken = await firebaseAuth.verifyIdToken(idToken, true);
  } catch {
    throw unauthenticated('The Firebase ID token is invalid or expired');
  }
  return synchronizeUser(decodedToken);
}
