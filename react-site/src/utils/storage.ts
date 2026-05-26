/**
 * Generic helpers for reading and writing JSON values to `localStorage`
 * with consistent error handling. Both functions log a warning and fall
 * back to a default rather than throwing, matching the existing behavior
 * spread across the app.
 *
 * Stored payloads are wrapped in a small versioned envelope:
 *
 *   { v: STORAGE_VERSION, data: T }
 *
 * Reads validate the envelope and discard anything that does not match the
 * current version. This gives us two security and reliability properties:
 *
 * 1. An attacker who can write to localStorage (XSS, malicious extension,
 *    shared kiosk) cannot easily inject a hand-crafted payload that the
 *    app will deserialize into application state -- the value MUST match
 *    the expected envelope shape.
 * 2. When the application's storage schema changes in an incompatible way,
 *    bumping STORAGE_VERSION causes old payloads to be silently dropped
 *    instead of crashing the deserializer or producing subtly wrong state.
 */

export const STORAGE_VERSION = 1;

import { scopedKey } from '../auth/scope';

interface VersionedEnvelope<T> {
  v: number;
  data: T;
}

/**
 * Apply the current auth scope to a base key. For the guest scope this
 * returns the bare key (so pre-auth data and existing tests are
 * unchanged); for an authenticated user it returns `<key>::<userId>` so
 * two users on the same browser have isolated storage.
 */
function applyScope(key: string): string {
  return scopedKey(key);
}

function isVersionedEnvelope(value: unknown): value is VersionedEnvelope<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'v' in value &&
    'data' in value &&
    typeof (value as { v: unknown }).v === 'number'
  );
}

export function readJson<T>(key: string, fallback: T, label?: string): T {
  const physicalKey = applyScope(key);
  try {
    const stored = window.localStorage.getItem(physicalKey);
    if (!stored) {
      return fallback;
    }
    const parsed: unknown = JSON.parse(stored);
    if (!isVersionedEnvelope(parsed) || parsed.v !== STORAGE_VERSION) {
      // Unknown shape or a version we no longer understand. Drop it so the
      // next write replaces it with a well-formed envelope and stale or
      // attacker-controlled state cannot leak into application memory.
      window.localStorage.removeItem(physicalKey);
      // Audit log, but only for keys other than the audit log itself, to
      // avoid an infinite loop where logging a rejection writes a payload
      // that then gets rejected, etc.
      if (key !== 'linguaplay_security_audit') {
        // Lazy import to avoid a circular dependency at module load.
        void import('./securityAudit').then(({ recordSecurityEvent }) => {
          recordSecurityEvent(
            isVersionedEnvelope(parsed) ? 'storage.version_mismatch' : 'storage.envelope_rejected',
            {
              key,
              storedVersion: isVersionedEnvelope(parsed) ? parsed.v : null,
              expectedVersion: STORAGE_VERSION,
            }
          );
        });
      }
      return fallback;
    }
    return parsed.data as T;
  } catch (error) {
    if (key !== 'linguaplay_security_audit') {
      void import('./securityAudit').then(({ recordSecurityEvent }) => {
        recordSecurityEvent('storage.parse_error', { key });
      });
    }
    console.warn(`Failed to load ${label ?? key}:`, error);
    return fallback;
  }
}

export function writeJson<T>(key: string, value: T, label?: string): void {
  const physicalKey = applyScope(key);
  try {
    const envelope: VersionedEnvelope<T> = { v: STORAGE_VERSION, data: value };
    window.localStorage.setItem(physicalKey, JSON.stringify(envelope));
  } catch (error) {
    console.warn(`Failed to save ${label ?? key}:`, error);
  }
  // Fire-and-forget mirror to IndexedDB. localStorage remains the
  // synchronous source for hooks, but IndexedDB is the durable canonical
  // store -- it survives localStorage eviction, is not capped at ~5MB,
  // and gives us indexed access from future async code paths. Lazy-
  // imported to avoid a static dependency cycle (db/init -> storage).
  mirrorWriteToDb(key, value);
}

function mirrorWriteToDb<T>(key: string, value: T): void {
  // Skip in non-browser contexts (SSR-style imports). The audit log
  // mirror is handled separately so a failed envelope read for the audit
  // key doesn't recurse through here.
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
    return;
  }
  void import('../db/repository')
    .then(({ kvPut, saveAllProgress, saveSettings, appendAuditEntry, AUDIT_LOG_MAX_ENTRIES }) => {
      switch (key) {
        case 'linguaplay_progress':
          // Cast: callers always write the StoredProgressMap shape here.
          return saveAllProgress(value as Parameters<typeof saveAllProgress>[0]);
        case 'linguaplay_settings':
          return saveSettings(value);
        case 'linguaplay_security_audit': {
          // The audit log is rewritten in full by the caller as a sliced
          // array. Translate that into "append the most recent entry and
          // let the repository enforce the cap." We re-derive the new
          // entry by appending the tail; if the caller passed an empty
          // array (clearSecurityAuditLog), do nothing -- a dedicated
          // clear is exposed elsewhere.
          const arr = value as Array<{
            timestamp: string;
            type: string;
            detail?: Record<string, string | number | boolean | null>;
          }>;
          if (!Array.isArray(arr) || arr.length === 0) return;
          const sliced = arr.slice(-AUDIT_LOG_MAX_ENTRIES);
          const newest = sliced[sliced.length - 1];
          if (!newest) return;
          return appendAuditEntry(newest);
        }
        default:
          // Unknown / generic keys land in the kv table verbatim.
          return kvPut(key, value);
      }
    })
    .catch(() => {
      // Mirror writes are best-effort; localStorage already succeeded.
    });
}

export function removeKey(key: string, label?: string): void {
  const physicalKey = applyScope(key);
  try {
    window.localStorage.removeItem(physicalKey);
  } catch (error) {
    console.warn(`Failed to remove ${label ?? key}:`, error);
  }
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
    return;
  }
  void import('../db/repository')
    .then(({ kvDelete, clearSettings, clearAuditLog, saveAllProgress }) => {
      switch (key) {
        case 'linguaplay_progress':
          return saveAllProgress({});
        case 'linguaplay_settings':
          return clearSettings();
        case 'linguaplay_security_audit':
          return clearAuditLog();
        default:
          return kvDelete(key);
      }
    })
    .catch(() => {
      // Best-effort.
    });
}
