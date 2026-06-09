import { useEffect } from 'react';
import { onScopeChange, type Scope } from '../auth/scope';

/**
 * Subscribe to auth-scope changes (sign in / sign out) and run a
 * rehydration callback. The callback runs whenever the active storage
 * scope changes, so each consumer (settings, progress, etc.) can re-load
 * its own state from the new scope without prop-drilling.
 *
 * Centralizes the `useEffect(() => onScopeChange(...), [])` boilerplate
 * that used to be duplicated across `useProgress` and `SettingsContext`.
 */
export function useScopeAware(onChange: (scope: Scope) => void): void {
  useEffect(() => {
    return onScopeChange(onChange);
    // We deliberately subscribe once on mount; the callback identity is
    // owned by the caller, so changes to it should not re-subscribe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
