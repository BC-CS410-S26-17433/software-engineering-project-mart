/**
 * Single source of truth for the localStorage / IndexedDB keys used by
 * MART's persisted application state.
 *
 * These constants are imported by:
 *  - the React hooks / contexts that own each domain (`useProgress`,
 *    `SettingsContext`, `securityAudit`),
 *  - the boot-time migration in `db/init.ts`, and
 *  - the persistence mirror in `db/repository.ts`.
 *
 * Keeping them here (rather than redeclared in each consumer) means a
 * future rename or namespace bump is a one-line change.
 */

export const PROGRESS_KEY = 'linguaplay_progress';
export const SETTINGS_KEY = 'linguaplay_settings';
export const AUDIT_LOG_KEY = 'linguaplay_security_audit';

/**
 * Tuple form for narrow typing in switch / pattern code that wants to
 * exhaustively handle each known persisted domain.
 */
export type KnownStorageKey =
  | typeof PROGRESS_KEY
  | typeof SETTINGS_KEY
  | typeof AUDIT_LOG_KEY;
