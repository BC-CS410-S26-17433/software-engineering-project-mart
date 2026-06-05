/**
 * Async repository over `MartDatabase`. This is the canonical persistence
 * API for MART -- the synchronous `readJson`/`writeJson` helpers in
 * `../utils/storage.ts` mirror through here so existing React hooks can
 * stay synchronous while IndexedDB becomes the source of truth.
 *
 * Why a repository wrapper instead of calling Dexie directly:
 *  - Centralized error handling: any IndexedDB failure (quota, blocked
 *    upgrade, private-mode quirks) is logged and swallowed -- callers
 *    never see a rejected promise that could crash a fire-and-forget
 *    mirror write.
 *  - Type-safe, intention-revealing names per data domain (progress,
 *    settings, audit) instead of leaking the `kv`/table abstraction.
 *  - One place to add a future replication target (e.g. a hosted backend)
 *    without touching every hook.
 */

import {
  getDb,
  STORAGE_VERSION,
  type DeckProgressRecord,
} from './database';
import { GUEST_SCOPE, getScope } from '../auth/scope';
import {
  PROGRESS_KEY,
  SETTINGS_KEY,
  AUDIT_LOG_KEY,
} from '../lib/storageKeys';

const SETTINGS_KV_BASE = 'settings';

/**
 * Returns the primary-key string used for a progress row given a scope and
 * deck id. Guest scope keeps the bare deck id so pre-auth data on disk and
 * existing tests are untouched; authenticated scopes use `<scope>::<deckId>`
 * so two users can have independent progress on the same deck.
 */
function progressPk(scope: string, deckId: string): string {
  return scope === GUEST_SCOPE ? deckId : `${scope}::${deckId}`;
}

function settingsKvKey(scope: string): string {
  return scope === GUEST_SCOPE ? SETTINGS_KV_BASE : `${SETTINGS_KV_BASE}::${scope}`;
}

/** Maximum number of audit entries retained in IndexedDB. Mirrors the
 *  localStorage cap so neither store grows unbounded. */
export const AUDIT_LOG_MAX_ENTRIES = 50;

function warn(label: string, error: unknown): void {
  // Console-only, never throw -- persistence must not crash the app.
  console.warn(`[db] ${label} failed:`, error);
}

/* -------------------------------------------------------------------------- */
/* Progress                                                                   */
/* -------------------------------------------------------------------------- */

export interface StoredProgressMap {
  [deckId: string]: Omit<DeckProgressRecord, 'deckId' | 'v'>;
}

export async function getAllProgress(): Promise<StoredProgressMap> {
  const scope = getScope();
  try {
    // Scope index lets us pull only the current user's rows in one query
    // without scanning the whole table.
    const rows = await getDb().progress.where('scope').equals(scope).toArray();
    const out: StoredProgressMap = {};
    for (const row of rows) {
      // Defensive: ignore rows persisted under an envelope version we no
      // longer understand. Matches the localStorage reader's behavior.
      if (row.v !== STORAGE_VERSION) continue;
      // Strip the scope prefix off the composed primary key to recover
      // the caller-facing deck id.
      const deckId = scope === GUEST_SCOPE
        ? row.deckId
        : row.deckId.startsWith(`${scope}::`)
          ? row.deckId.slice(scope.length + 2)
          : row.deckId;
      const { deckId: _pk, v: _v, scope: _s, ...rest } = row;
      void _pk;
      void _v;
      void _s;
      out[deckId] = rest;
    }
    return out;
  } catch (error) {
    warn('getAllProgress', error);
    return {};
  }
}

export async function saveAllProgress(map: StoredProgressMap): Promise<void> {
  const scope = getScope();
  try {
    const rows: DeckProgressRecord[] = Object.entries(map).map(([deckId, p]) => ({
      deckId: progressPk(scope, deckId),
      v: STORAGE_VERSION,
      scope,
      masteredCards: p.masteredCards ?? [],
      reviewCards: p.reviewCards ?? [],
      lastPlayedDate: p.lastPlayedDate ?? 0,
      totalSessions: p.totalSessions ?? 0,
      highScore: p.highScore ?? 0,
      streaks: p.streaks ?? {},
    }));
    // Replace this scope's rows wholesale; other scopes are left alone so
    // signing out as user A and back in as user B preserves both histories.
    await getDb().transaction('rw', getDb().progress, async () => {
      const existingPks = await getDb()
        .progress.where('scope')
        .equals(scope)
        .primaryKeys();
      if (existingPks.length > 0) {
        await getDb().progress.bulkDelete(existingPks);
      }
      if (rows.length > 0) {
        await getDb().progress.bulkPut(rows);
      }
    });
  } catch (error) {
    warn('saveAllProgress', error);
  }
}

/* -------------------------------------------------------------------------- */
/* Settings                                                                   */
/* -------------------------------------------------------------------------- */

export async function getSettings<T>(): Promise<T | null> {
  try {
    const row = await getDb().kv.get(settingsKvKey(getScope()));
    if (!row || row.v !== STORAGE_VERSION) return null;
    return row.value as T;
  } catch (error) {
    warn('getSettings', error);
    return null;
  }
}

export async function saveSettings<T>(value: T): Promise<void> {
  try {
    await getDb().kv.put({
      key: settingsKvKey(getScope()),
      value,
      v: STORAGE_VERSION,
      updatedAt: Date.now(),
    });
  } catch (error) {
    warn('saveSettings', error);
  }
}

export async function clearSettings(): Promise<void> {
  try {
    await getDb().kv.delete(settingsKvKey(getScope()));
  } catch (error) {
    warn('clearSettings', error);
  }
}

/* -------------------------------------------------------------------------- */
/* Generic KV (used by the storage mirror for any key that isn't progress or  */
/* the audit log)                                                             */
/* -------------------------------------------------------------------------- */

export async function kvGet<T>(key: string): Promise<T | null> {
  try {
    const row = await getDb().kv.get(key);
    if (!row || row.v !== STORAGE_VERSION) return null;
    return row.value as T;
  } catch (error) {
    warn(`kvGet(${key})`, error);
    return null;
  }
}

export async function kvPut<T>(key: string, value: T): Promise<void> {
  try {
    await getDb().kv.put({
      key,
      value,
      v: STORAGE_VERSION,
      updatedAt: Date.now(),
    });
  } catch (error) {
    warn(`kvPut(${key})`, error);
  }
}

export async function kvDelete(key: string): Promise<void> {
  try {
    await getDb().kv.delete(key);
  } catch (error) {
    warn(`kvDelete(${key})`, error);
  }
}

/* -------------------------------------------------------------------------- */
/* Audit log                                                                  */
/* -------------------------------------------------------------------------- */

export interface AuditEntryInput {
  timestamp: string;
  type: string;
  detail?: Record<string, string | number | boolean | null>;
}

export async function appendAuditEntry(entry: AuditEntryInput): Promise<void> {
  const scope = getScope();
  try {
    await getDb().transaction('rw', getDb().auditLog, async () => {
      await getDb().auditLog.add({ ...entry, scope });
      // Cap is enforced PER SCOPE so a noisy guest session can't evict a
      // signed-in user's audit history.
      const scopedCount = await getDb()
        .auditLog.where('scope')
        .equals(scope)
        .count();
      if (scopedCount > AUDIT_LOG_MAX_ENTRIES) {
        const overflow = scopedCount - AUDIT_LOG_MAX_ENTRIES;
        const oldest = await getDb()
          .auditLog.where('scope')
          .equals(scope)
          .limit(overflow)
          .primaryKeys();
        if (oldest.length > 0) {
          await getDb().auditLog.bulkDelete(oldest);
        }
      }
    });
  } catch (error) {
    warn('appendAuditEntry', error);
  }
}

export async function listAuditEntries(): Promise<AuditEntryInput[]> {
  const scope = getScope();
  try {
    const rows = await getDb()
      .auditLog.where('scope')
      .equals(scope)
      .sortBy('id');
    return rows.map((r) => ({
      timestamp: r.timestamp,
      type: r.type,
      ...(r.detail ? { detail: r.detail } : {}),
    }));
  } catch (error) {
    warn('listAuditEntries', error);
    return [];
  }
}

export async function clearAuditLog(): Promise<void> {
  const scope = getScope();
  try {
    const pks = await getDb()
      .auditLog.where('scope')
      .equals(scope)
      .primaryKeys();
    if (pks.length > 0) {
      await getDb().auditLog.bulkDelete(pks);
    }
  } catch (error) {
    warn('clearAuditLog', error);
  }
}

/* -------------------------------------------------------------------------- */
/* Mirror facade                                                              */
/* -------------------------------------------------------------------------- */

/**
 * Persist a value coming from the synchronous `localStorage` writer into
 * the corresponding IndexedDB table. Centralizes the per-domain routing
 * so `utils/storage.ts` doesn't need to know which keys map to which
 * tables -- it just calls `mirrorWrite(key, value)` and forgets.
 *
 * Unknown keys fall through to the generic `kv` table verbatim.
 */
export async function mirrorWrite(key: string, value: unknown): Promise<void> {
  switch (key) {
    case PROGRESS_KEY:
      // Callers always write the StoredProgressMap shape under this key.
      return saveAllProgress(value as StoredProgressMap);
    case SETTINGS_KEY:
      return saveSettings(value);
    case AUDIT_LOG_KEY: {
      // The audit log is rewritten in full by the caller as a sliced
      // array. Translate that into "append the most recent entry and
      // let the repository enforce the cap." If the caller passed an
      // empty array (clearSecurityAuditLog), do nothing -- a dedicated
      // clear is exposed elsewhere.
      const arr = value as AuditEntryInput[];
      if (!Array.isArray(arr) || arr.length === 0) return;
      const sliced = arr.slice(-AUDIT_LOG_MAX_ENTRIES);
      const newest = sliced[sliced.length - 1];
      if (!newest) return;
      return appendAuditEntry(newest);
    }
    default:
      return kvPut(key, value);
  }
}

/**
 * Remove a value from IndexedDB to mirror a `localStorage` removal.
 * Same per-domain routing rules as `mirrorWrite`.
 */
export async function mirrorRemove(key: string): Promise<void> {
  switch (key) {
    case PROGRESS_KEY:
      return saveAllProgress({});
    case SETTINGS_KEY:
      return clearSettings();
    case AUDIT_LOG_KEY:
      return clearAuditLog();
    default:
      return kvDelete(key);
  }
}
