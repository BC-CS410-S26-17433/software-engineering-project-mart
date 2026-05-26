import { beforeEach, describe, expect, it } from 'vitest';
import {
  AUDIT_LOG_MAX_ENTRIES,
  appendAuditEntry,
  clearAuditLog,
  clearSettings,
  getAllProgress,
  getSettings,
  listAuditEntries,
  saveAllProgress,
  saveSettings,
} from '../db/repository';
import { __resetDbForTests } from '../db/database';
import { initDatabase, PROGRESS_KEY, SETTINGS_KEY, AUDIT_KEY } from '../db/init';
import { STORAGE_VERSION } from '../utils/storage';

const seed = (value: unknown): string =>
  JSON.stringify({ v: STORAGE_VERSION, data: value });

describe('mart database (IndexedDB via Dexie)', () => {
  beforeEach(async () => {
    localStorage.clear();
    await __resetDbForTests();
  });

  it('round-trips per-deck progress', async () => {
    expect(await getAllProgress()).toEqual({});

    await saveAllProgress({
      spanish: {
        masteredCards: ['c1', 'c2'],
        reviewCards: [],
        lastPlayedDate: 1234,
        totalSessions: 3,
        highScore: 90,
        streaks: { c1: 5, c2: 5 },
      },
    });

    const result = await getAllProgress();
    expect(result.spanish.masteredCards).toEqual(['c1', 'c2']);
    expect(result.spanish.highScore).toBe(90);
  });

  it('round-trips settings as a singleton', async () => {
    expect(await getSettings()).toBeNull();
    await saveSettings({ roundTimeSeconds: 45, numCards: 12, difficultyMultiplier: 1.5 });
    expect(await getSettings()).toEqual({
      roundTimeSeconds: 45,
      numCards: 12,
      difficultyMultiplier: 1.5,
    });
    await clearSettings();
    expect(await getSettings()).toBeNull();
  });

  it('appends audit entries and evicts oldest past the cap', async () => {
    for (let i = 0; i < AUDIT_LOG_MAX_ENTRIES + 5; i += 1) {
      await appendAuditEntry({
        timestamp: new Date(2025, 0, 1, 0, 0, i).toISOString(),
        type: 'storage.envelope_rejected',
        detail: { idx: i },
      });
    }
    const entries = await listAuditEntries();
    expect(entries).toHaveLength(AUDIT_LOG_MAX_ENTRIES);
    // Oldest were evicted -- the first remaining entry should have a
    // detail.idx that is past the overflow.
    expect(entries[0].detail?.idx).toBe(5);
    expect(entries[entries.length - 1].detail?.idx).toBe(AUDIT_LOG_MAX_ENTRIES + 4);

    await clearAuditLog();
    expect(await listAuditEntries()).toEqual([]);
  });
});

describe('initDatabase migration + hydration', () => {
  beforeEach(async () => {
    localStorage.clear();
    await __resetDbForTests();
  });

  it('migrates existing localStorage data into IndexedDB on first run', async () => {
    localStorage.setItem(
      PROGRESS_KEY,
      seed({
        french: {
          masteredCards: ['f1'],
          reviewCards: ['f2'],
          lastPlayedDate: 100,
          totalSessions: 1,
          highScore: 50,
          streaks: { f1: 5 },
        },
      }),
    );
    localStorage.setItem(
      SETTINGS_KEY,
      seed({ roundTimeSeconds: 20, numCards: 8, difficultyMultiplier: 2 }),
    );
    localStorage.setItem(
      AUDIT_KEY,
      seed([{ timestamp: '2025-01-01T00:00:00.000Z', type: 'deck.schema_invalid' }]),
    );

    await initDatabase();

    const progress = await getAllProgress();
    expect(progress.french.masteredCards).toEqual(['f1']);
    expect(await getSettings()).toEqual({
      roundTimeSeconds: 20,
      numCards: 8,
      difficultyMultiplier: 2,
    });
    expect(await listAuditEntries()).toHaveLength(1);

    // localStorage is preserved as a backup.
    expect(localStorage.getItem(PROGRESS_KEY)).not.toBeNull();
  });

  it('hydrates localStorage from IndexedDB when localStorage was cleared', async () => {
    await saveAllProgress({
      german: {
        masteredCards: ['g1'],
        reviewCards: [],
        lastPlayedDate: 99,
        totalSessions: 2,
        highScore: 70,
        streaks: {},
      },
    });
    await saveSettings({ roundTimeSeconds: 30, numCards: 10, difficultyMultiplier: 1 });

    // Simulate localStorage being empty (e.g. cleared by the user).
    localStorage.clear();

    await initDatabase();

    const rawProgress = localStorage.getItem(PROGRESS_KEY);
    expect(rawProgress).not.toBeNull();
    const parsed = JSON.parse(rawProgress!) as { v: number; data: Record<string, unknown> };
    expect(parsed.v).toBe(STORAGE_VERSION);
    expect(Object.keys(parsed.data)).toContain('german');

    expect(localStorage.getItem(SETTINGS_KEY)).not.toBeNull();
  });

  it('is idempotent across multiple invocations', async () => {
    localStorage.setItem(
      PROGRESS_KEY,
      seed({
        latin: {
          masteredCards: ['l1'],
          reviewCards: [],
          lastPlayedDate: 1,
          totalSessions: 1,
          highScore: 10,
          streaks: {},
        },
      }),
    );
    await initDatabase();
    await initDatabase();
    const progress = await getAllProgress();
    expect(Object.keys(progress)).toEqual(['latin']);
  });
});
