/**
 * Shared test reset helpers. Tests that touch IndexedDB or the auth
 * scope can call `resetAllTestState()` in their `beforeEach` instead of
 * importing both `__resetDbForTests` and `__resetScopeForTests`
 * separately. Keeping the cleanup wired up in one place means that when
 * a new piece of module-level state shows up (e.g. an in-memory cache)
 * we only have to update one helper.
 */

import { __resetScopeForTests } from '../auth/scope';
import { __resetDbForTests } from '../db/database';

/**
 * Reset every piece of module-level state that tests are expected to
 * own: the auth scope (back to guest, listeners cleared) and the Dexie
 * database (deleted and re-opened from scratch).
 */
export async function resetAllTestState(): Promise<void> {
  __resetScopeForTests();
  await __resetDbForTests();
}
