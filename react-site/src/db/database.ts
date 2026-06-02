/**
 * MART persistent database.
 *
 * Replaces the previous "all data lives in localStorage" approach with an
 * IndexedDB-backed store (via Dexie). IndexedDB gives us:
 *
 *  - Real storage capacity (hundreds of MB vs ~5MB for localStorage), so
 *    larger custom decks and longer audit / progress histories are viable.
 *  - Structured object stores with indexes, so per-deck progress lookups
 *    don't require deserializing one big JSON blob.
 *  - Atomic transactions across multiple writes (saving progress and
 *    bumping a high score can't half-succeed).
 *
 * `localStorage` is kept as a synchronous mirror so existing hooks keep
 * their sync API and so we have a backup if IndexedDB is unavailable
 * (e.g. private-mode Safari historically). See {@link writeJson} in
 * `../utils/storage.ts` for the write-through behavior, and `init.ts`
 * for the boot-time hydration / migration flow.
 *
 * Schema versioning:
 *  - Dexie schema version is bumped here (`.version(N).stores(...)`) when
 *    object stores or indexes change.
 *  - Payload-shape versioning continues to use `STORAGE_VERSION` from
 *    `../utils/storage.ts`. Records persisted to IndexedDB carry the same
 *    `{ v, data }` envelope shape so cross-store migrations stay uniform.
 */

import Dexie, { Table } from 'dexie';
import { STORAGE_VERSION } from '../utils/storage';

/** Per-deck progress as persisted. Mirrors the localStorage shape. */
export interface DeckProgressRecord {
  /** Primary key: deck id. */
  deckId: string;
  masteredCards: string[];
  reviewCards: string[];
  lastPlayedDate: number;
  totalSessions: number;
  highScore: number;
  streaks?: { [cardId: string]: number };
  /** Envelope version of the payload at write time. */
  v: number;
  /**
   * Owning scope (user id or `'guest'`). Added in schema v2. Rows persisted
   * under schema v1 are upgraded to `scope: 'guest'` so existing data is
   * preserved exactly as it was.
   */
  scope?: string;
}

/**
 * Generic key/value store. Used for singletons like settings where there's
 * no natural primary key beyond a fixed string.
 */
export interface KeyValueRecord {
  key: string;
  /** Arbitrary JSON-serializable payload. */
  value: unknown;
  v: number;
  updatedAt: number;
}

export interface AuditEntryRecord {
  /** Autoincrement primary key, assigned by Dexie. */
  id?: number;
  /** ISO-8601 UTC timestamp. Indexed so we can prune by age if we ever need to. */
  timestamp: string;
  type: string;
  detail?: Record<string, string | number | boolean | null>;
  /** Owning scope; added in v2 so per-user log isolation is possible. */
  scope?: string;
}

/**
 * Local user account. Passwords are never stored plaintext -- only a
 * PBKDF2-derived key, the per-user salt, and the parameters needed to
 * re-derive on verify. See `src/auth/crypto.ts`.
 */
export interface UserRecord {
  /** Primary key: UUID. */
  id: string;
  /** Unique, case-normalized for lookup (we store lowercase). */
  username: string;
  /** Original display casing for the UI. */
  displayName: string;
  passwordAlgo: string;
  passwordIterations: number;
  passwordSalt: string;
  passwordHash: string;
  role: 'user' | 'admin';
  createdAt: number;
  updatedAt: number;
}

export class MartDatabase extends Dexie {
  progress!: Table<DeckProgressRecord, string>;
  kv!: Table<KeyValueRecord, string>;
  auditLog!: Table<AuditEntryRecord, number>;
  users!: Table<UserRecord, string>;

  constructor(name = 'mart') {
    super(name);
    // Schema v1: matches the three buckets we previously held in
    // localStorage (progress, settings, security-audit).
    this.version(1).stores({
      progress: 'deckId, lastPlayedDate, highScore',
      kv: 'key',
      auditLog: '++id, timestamp, type',
    });
    // Schema v2: add the `users` table and per-row `scope` indexes so we
    // can isolate progress / settings / audit history per signed-in user.
    // Pre-existing rows are backfilled with scope='guest' so the legacy
    // single-user experience continues to work unchanged.
    this.version(2)
      .stores({
        progress: 'deckId, lastPlayedDate, highScore, scope',
        kv: 'key',
        auditLog: '++id, timestamp, type, scope',
        users: 'id, &username',
      })
      .upgrade(async (tx) => {
        await tx
          .table('progress')
          .toCollection()
          .modify((row: DeckProgressRecord) => {
            if (!row.scope) row.scope = 'guest';
          });
        await tx
          .table('auditLog')
          .toCollection()
          .modify((row: AuditEntryRecord) => {
            if (!row.scope) row.scope = 'guest';
          });
      });
  }
}

let _db: MartDatabase | null = null;

/**
 * Lazily-constructed singleton. Lazy so test setup can swap the global
 * `indexedDB` (via fake-indexeddb) before the Dexie instance is created.
 */
export function getDb(): MartDatabase {
  if (!_db) {
    _db = new MartDatabase();
  }
  return _db;
}

/**
 * Test helper: dispose of and recreate the database. Only call from tests;
 * production code should treat the singleton as the source of truth.
 */
export async function __resetDbForTests(): Promise<void> {
  if (_db) {
    try {
      _db.close();
      await Dexie.delete(_db.name);
    } catch {
      // Ignore -- best effort cleanup.
    }
    _db = null;
  }
}

export { STORAGE_VERSION };
