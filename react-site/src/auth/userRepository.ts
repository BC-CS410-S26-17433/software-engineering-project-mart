/**
 * User account repository.
 *
 * Stores accounts in the Dexie `users` table. Usernames are unique
 * (Dexie `&username` index) and stored lowercase for case-insensitive
 * lookup; the original casing is kept in `displayName` for the UI.
 *
 * The repository never exposes raw password hashes to callers other than
 * `verifyPassword`, and creates / updates always go through helpers in
 * `crypto.ts` so plaintext passwords never touch the database.
 */

import { getDb, type UserRecord } from '../db/database';
import { generateUserId, hashPassword, verifyPassword } from './crypto';
import { USERNAME_RULES, PASSWORD_RULES } from '../lib/validation';

// Re-exported so tests and any external consumers that imported these
// from `userRepository` keep working. The canonical definitions now
// live in `lib/validation.ts`.
export const MIN_USERNAME_LENGTH = USERNAME_RULES.min;
export const MAX_USERNAME_LENGTH = USERNAME_RULES.max;
export const MIN_PASSWORD_LENGTH = PASSWORD_RULES.min;
export const USERNAME_PATTERN = USERNAME_RULES.pattern;

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly code:
      | 'USERNAME_TAKEN'
      | 'USERNAME_INVALID'
      | 'PASSWORD_TOO_SHORT'
      | 'USER_NOT_FOUND'
      | 'PASSWORD_INCORRECT'
      | 'NOT_AUTHENTICATED',
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

export interface PublicUser {
  id: string;
  username: string;
  displayName: string;
  role: 'user' | 'admin';
  createdAt: number;
}

function toPublic(row: UserRecord): PublicUser {
  return {
    id: row.id,
    username: row.username,
    displayName: row.displayName,
    role: row.role,
    createdAt: row.createdAt,
  };
}

function normalizeUsername(input: string): string {
  return input.trim().toLowerCase();
}

function validateUsername(username: string): void {
  if (
    username.length < MIN_USERNAME_LENGTH ||
    username.length > MAX_USERNAME_LENGTH ||
    !USERNAME_PATTERN.test(username)
  ) {
    throw new AuthError(
      `Username must be ${MIN_USERNAME_LENGTH}-${MAX_USERNAME_LENGTH} characters, letters/digits/._- only.`,
      'USERNAME_INVALID',
    );
  }
}

function validatePassword(password: string): void {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    throw new AuthError(
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
      'PASSWORD_TOO_SHORT',
    );
  }
}

export async function getUserById(id: string): Promise<PublicUser | null> {
  try {
    const row = await getDb().users.get(id);
    return row ? toPublic(row) : null;
  } catch {
    return null;
  }
}

export async function findUserByUsername(rawUsername: string): Promise<PublicUser | null> {
  try {
    const username = normalizeUsername(rawUsername);
    const row = await getDb().users.where('username').equals(username).first();
    return row ? toPublic(row) : null;
  } catch {
    return null;
  }
}

export async function listUsers(): Promise<PublicUser[]> {
  try {
    const rows = await getDb().users.orderBy('username').toArray();
    return rows.map(toPublic);
  } catch {
    return [];
  }
}

export interface SignUpInput {
  username: string;
  password: string;
}

export async function createUser(input: SignUpInput): Promise<PublicUser> {
  const displayName = input.username.trim();
  const username = normalizeUsername(displayName);
  validateUsername(username);
  validatePassword(input.password);

  const existing = await findUserByUsername(username);
  if (existing) {
    throw new AuthError('That username is already taken.', 'USERNAME_TAKEN');
  }

  const hash = await hashPassword(input.password);
  const now = Date.now();
  const record: UserRecord = {
    id: generateUserId(),
    username,
    displayName,
    passwordAlgo: hash.algo,
    passwordIterations: hash.iterations,
    passwordSalt: hash.salt,
    passwordHash: hash.hash,
    // The first account created on a fresh DB becomes admin so the device
    // has at least one operator. Subsequent accounts default to 'user'.
    role: (await getDb().users.count()) === 0 ? 'admin' : 'user',
    createdAt: now,
    updatedAt: now,
  };
  await getDb().users.add(record);
  return toPublic(record);
}

export interface SignInInput {
  username: string;
  password: string;
}

export async function authenticate(input: SignInInput): Promise<PublicUser> {
  const username = normalizeUsername(input.username ?? '');
  const row = await getDb().users.where('username').equals(username).first();
  if (!row) {
    // Generic message -- never disclose which half of the pair was wrong.
    throw new AuthError('Incorrect username or password.', 'PASSWORD_INCORRECT');
  }
  const ok = await verifyPassword(input.password ?? '', {
    algo: row.passwordAlgo as 'PBKDF2-SHA256',
    iterations: row.passwordIterations,
    salt: row.passwordSalt,
    hash: row.passwordHash,
  });
  if (!ok) {
    throw new AuthError('Incorrect username or password.', 'PASSWORD_INCORRECT');
  }
  return toPublic(row);
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const row = await getDb().users.get(userId);
  if (!row) {
    throw new AuthError('User not found.', 'USER_NOT_FOUND');
  }
  const ok = await verifyPassword(currentPassword, {
    algo: row.passwordAlgo as 'PBKDF2-SHA256',
    iterations: row.passwordIterations,
    salt: row.passwordSalt,
    hash: row.passwordHash,
  });
  if (!ok) {
    throw new AuthError('Current password is incorrect.', 'PASSWORD_INCORRECT');
  }
  validatePassword(newPassword);
  const hash = await hashPassword(newPassword);
  await getDb().users.update(userId, {
    passwordAlgo: hash.algo,
    passwordIterations: hash.iterations,
    passwordSalt: hash.salt,
    passwordHash: hash.hash,
    updatedAt: Date.now(),
  });
}
