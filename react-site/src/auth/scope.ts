/**
 * Storage scope -- which user's data the storage layer should read and
 * write right now. `'guest'` is the unauthenticated default; logged-in
 * users use their user id.
 *
 * Implemented as a module-level singleton with a pub/sub channel so React
 * hooks (`useProgress`, `SettingsContext`) can re-load when the user
 * signs in or out without prop-drilling the scope through every helper.
 *
 * Backwards compatibility: when the scope is `'guest'`, storage keys
 * keep their original un-suffixed form (`linguaplay_progress`, etc.) so
 * pre-auth data and the existing test suite work unchanged.
 */

export type Scope = string;
export const GUEST_SCOPE: Scope = 'guest';

let currentScope: Scope = GUEST_SCOPE;
const listeners = new Set<(scope: Scope) => void>();

export function getScope(): Scope {
  return currentScope;
}

export function isGuest(): boolean {
  return currentScope === GUEST_SCOPE;
}

export function setScope(scope: Scope): void {
  if (!scope || typeof scope !== 'string') {
    throw new Error('Scope must be a non-empty string');
  }
  if (scope === currentScope) return;
  currentScope = scope;
  for (const fn of listeners) {
    try {
      fn(scope);
    } catch {
      // Listener errors must not break the auth flow.
    }
  }
}

export function onScopeChange(fn: (scope: Scope) => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/**
 * Build a scoped storage key. Guest scope returns the bare key so v1
 * data and existing tests keep working; authenticated scopes append
 * `::<userId>` as a deterministic, character-safe suffix.
 */
export function scopedKey(baseKey: string, scope: Scope = currentScope): string {
  return scope === GUEST_SCOPE ? baseKey : `${baseKey}::${scope}`;
}

/** Test helper -- reset the scope back to guest between tests. */
export function __resetScopeForTests(): void {
  currentScope = GUEST_SCOPE;
  listeners.clear();
}
