/**
 * Boot-time database init for MART.
 *
 * Responsibilities:
 *  1. **Migration** -- on first run after upgrade, copy any existing
 *     localStorage data into IndexedDB so users don't lose their progress
 *     / settings / audit history.
 *  2. **Hydration** -- if IndexedDB has data but localStorage is empty
 *     (e.g. user cleared site data, used a different browser profile that
 *     synced IndexedDB, or the localStorage backup was evicted), refill
 *     localStorage from IndexedDB so the synchronous hooks render
 *     correctly on first paint.
 *
 * Per user choice: localStorage is kept as a backup mirror after migration
 * rather than wiped.
 *
 * Failure mode: if IndexedDB is unavailable (private browsing in some
 * older browsers, storage disabled), every call is best-effort and the
 * app falls back to the legacy localStorage-only behavior transparently.
 */

import { STORAGE_VERSION } from '../utils/storage';
import {
  AUDIT_LOG_MAX_ENTRIES,
  appendAuditEntry,
  getAllProgress,
  getSettings,
  kvGet,
  kvPut,
  listAuditEntries,
  saveAllProgress,
  saveSettings,
  type AuditEntryInput,
  type StoredProgressMap,
} from './repository';
import {
  PROGRESS_KEY,
  SETTINGS_KEY,
  AUDIT_LOG_KEY as AUDIT_KEY,
} from '../lib/storageKeys';

const MIGRATION_FLAG_KEY = 'mart.migrated_from_localstorage';
// Re-exported so existing imports of these names from `db/init` keep working;
// the canonical definitions live in `lib/storageKeys`.
export { PROGRESS_KEY, SETTINGS_KEY };
export { AUDIT_KEY };

interface Envelope<T> {
  v: number;
  data: T;
}

function readEnvelope<T>(key: string): T | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'v' in parsed &&
      'data' in parsed &&
      (parsed as Envelope<unknown>).v === STORAGE_VERSION
    ) {
      return (parsed as Envelope<T>).data;
    }
    return null;
  } catch {
    return null;
  }
}

function writeEnvelope<T>(key: string, value: T): void {
  try {
    if (typeof window === 'undefined') return;
    const envelope: Envelope<T> = { v: STORAGE_VERSION, data: value };
    window.localStorage.setItem(key, JSON.stringify(envelope));
  } catch {
    // Best-effort -- localStorage may be full or disabled.
  }
}

/**
 * Copy localStorage -> IndexedDB exactly once. Idempotent; subsequent
 * calls short-circuit on the migration flag. We don't clear localStorage
 * afterwards because the user opted to keep it as a backup.
 */
async function migrateFromLocalStorage(): Promise<void> {
  try {
    if (typeof window === 'undefined') return;
    const alreadyDone = await kvGet<boolean>(MIGRATION_FLAG_KEY);
    if (alreadyDone) return;

    const lsProgress = readEnvelope<StoredProgressMap>(PROGRESS_KEY);
    if (lsProgress && Object.keys(lsProgress).length > 0) {
      const existing = await getAllProgress();
      if (Object.keys(existing).length === 0) {
        await saveAllProgress(lsProgress);
      }
    }

    const lsSettings = readEnvelope<unknown>(SETTINGS_KEY);
    if (lsSettings !== null) {
      const existing = await getSettings<unknown>();
      if (existing === null) {
        await saveSettings(lsSettings);
      }
    }

    const lsAudit = readEnvelope<AuditEntryInput[]>(AUDIT_KEY);
    if (Array.isArray(lsAudit) && lsAudit.length > 0) {
      const existing = await listAuditEntries();
      if (existing.length === 0) {
        for (const entry of lsAudit.slice(-AUDIT_LOG_MAX_ENTRIES)) {
          await appendAuditEntry(entry);
        }
      }
    }

    await kvPut(MIGRATION_FLAG_KEY, true);
  } catch {
    // Migration is best-effort. If anything goes wrong the app still
    // works against localStorage as it always has.
  }
}

/**
 * If IndexedDB has data but localStorage doesn't, refill localStorage so
 * the synchronous hooks render the user's saved state on first paint.
 * Run AFTER migration so the direction-of-truth is consistent.
 */
async function hydrateLocalStorageFromDb(): Promise<void> {
  try {
    if (typeof window === 'undefined') return;

    if (!window.localStorage.getItem(PROGRESS_KEY)) {
      const dbProgress = await getAllProgress();
      if (Object.keys(dbProgress).length > 0) {
        writeEnvelope(PROGRESS_KEY, dbProgress);
      }
    }

    if (!window.localStorage.getItem(SETTINGS_KEY)) {
      const dbSettings = await getSettings<unknown>();
      if (dbSettings !== null) {
        writeEnvelope(SETTINGS_KEY, dbSettings);
      }
    }

    if (!window.localStorage.getItem(AUDIT_KEY)) {
      const dbAudit = await listAuditEntries();
      if (dbAudit.length > 0) {
        writeEnvelope(AUDIT_KEY, dbAudit);
      }
    }
  } catch {
    // Best-effort.
  }
}

/**
 * Single entry point used by `main.tsx` before the React tree mounts.
 * Awaiting this means first paint sees a hydrated localStorage; if
 * IndexedDB is unavailable, this resolves quickly with no effect.
 */
export async function initDatabase(): Promise<void> {
  await migrateFromLocalStorage();
  await hydrateLocalStorageFromDb();
}
