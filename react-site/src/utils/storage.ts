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

interface VersionedEnvelope<T> {
  v: number;
  data: T;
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
  try {
    const stored = window.localStorage.getItem(key);
    if (!stored) {
      return fallback;
    }
    const parsed: unknown = JSON.parse(stored);
    if (!isVersionedEnvelope(parsed) || parsed.v !== STORAGE_VERSION) {
      // Unknown shape or a version we no longer understand. Drop it so the
      // next write replaces it with a well-formed envelope and stale or
      // attacker-controlled state cannot leak into application memory.
      window.localStorage.removeItem(key);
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
  try {
    const envelope: VersionedEnvelope<T> = { v: STORAGE_VERSION, data: value };
    window.localStorage.setItem(key, JSON.stringify(envelope));
  } catch (error) {
    console.warn(`Failed to save ${label ?? key}:`, error);
  }
}

export function removeKey(key: string, label?: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch (error) {
    console.warn(`Failed to remove ${label ?? key}:`, error);
  }
}
