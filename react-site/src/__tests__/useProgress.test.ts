import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useProgress } from '../hooks/useProgress';
import { STORAGE_VERSION } from '../utils/storage';

const STORAGE_KEY = 'linguaplay_progress';

type StoredDeckProgress = {
  masteredCards: string[];
  reviewCards: string[];
  lastPlayedDate: number;
  totalSessions: number;
  highScore: number;
  streaks?: Record<string, number>;
};

function seed(value: unknown): string {
  return JSON.stringify({ v: STORAGE_VERSION, data: value });
}

function readStored(): Record<string, StoredDeckProgress> {
  return JSON.parse(localStorage.getItem(STORAGE_KEY)!).data as Record<string, StoredDeckProgress>;
}

describe('useProgress', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('initializes with empty sets', () => {
    const { result } = renderHook(() => useProgress());
    expect(result.current.progress.masteredCards.size).toBe(0);
    expect(result.current.progress.reviewCards.size).toBe(0);
    expect(result.current.currentDeckId).toBeNull();
  });

  it('initial mount logs warning when localStorage throws', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const getSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('boom');
    });
    renderHook(() => useProgress());
    expect(warnSpy).toHaveBeenCalled();
    getSpy.mockRestore();
  });

  it('loadDeckProgress sets the current deck and reads stored progress', () => {
    localStorage.setItem(
      STORAGE_KEY,
      seed({ d1: { masteredCards: ['c1'], reviewCards: ['c2'], lastPlayedDate: 0, totalSessions: 1, highScore: 10 } })
    );
    const { result } = renderHook(() => useProgress());
    act(() => result.current.loadDeckProgress('d1'));
    expect(result.current.currentDeckId).toBe('d1');
    expect(result.current.progress.masteredCards.has('c1')).toBe(true);
    expect(result.current.progress.reviewCards.has('c2')).toBe(true);
  });

  it('loadDeckProgress falls back to defaults for missing deck', () => {
    const { result } = renderHook(() => useProgress());
    act(() => result.current.loadDeckProgress('missing'));
    expect(result.current.progress.masteredCards.size).toBe(0);
  });

  it('loadDeckProgress recovers when storage throws', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { result } = renderHook(() => useProgress());
    const getSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('boom');
    });
    act(() => result.current.loadDeckProgress('d1'));
    expect(warnSpy).toHaveBeenCalled();
    expect(result.current.progress.masteredCards.size).toBe(0);
    getSpy.mockRestore();
  });

  it('markAsCorrect removes from review and adds to mastered', () => {
    const { result } = renderHook(() => useProgress());
    act(() => result.current.markAsNeedsReview('c1'));
    act(() => result.current.markAsCorrect('c1'));
    // New behaviour: a card requires 5 consecutive correct answers to be mastered.
    // After a single correct answer it should be removed from review, not marked mastered,
    // and the per-card streak should be incremented.
    expect(result.current.progress.masteredCards.has('c1')).toBe(false);
    expect(result.current.progress.reviewCards.has('c1')).toBe(false);
    expect(result.current.progress.streaks['c1']).toBe(1);
  });

  it('saveDeckProgress persists progress and increments totalSessions', () => {
    const { result } = renderHook(() => useProgress());
    act(() => result.current.loadDeckProgress('d1'));
    act(() => result.current.markAsCorrect('c1'));
    act(() => result.current.saveDeckProgress());
    const stored = readStored();
    // With the new 5-in-a-row mastery rule, a single correct answer should
    // not mark the card as mastered yet; instead the streak should be persisted.
    expect(stored.d1.masteredCards).not.toContain('c1');
    expect(stored.d1.streaks && stored.d1.streaks.c1).toBe(1);
    expect(stored.d1.totalSessions).toBe(1);
  });

  it('saveDeckProgress is a no-op without a current deck', () => {
    const { result } = renderHook(() => useProgress());
    act(() => result.current.saveDeckProgress());
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('saveDeckProgress logs warning when storage throws', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { result } = renderHook(() => useProgress());
    act(() => result.current.loadDeckProgress('d1'));
    const setSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    act(() => result.current.saveDeckProgress());
    expect(warnSpy).toHaveBeenCalled();
    setSpy.mockRestore();
  });

  it('getDeckStats returns defaults when no progress exists', () => {
    const { result } = renderHook(() => useProgress());
    const stats = result.current.getDeckStats('missing');
    expect(stats.masteredCount).toBe(0);
    expect(stats.reviewCount).toBe(0);
    expect(stats.totalSessions).toBe(0);
    expect(stats.lastPlayedDate).toBe(0);
  });

  it('updateHighScore stores the higher of existing and new', () => {
    const { result } = renderHook(() => useProgress());
    act(() => result.current.loadDeckProgress('d1'));
    act(() => result.current.updateHighScore(120));
    act(() => result.current.updateHighScore(50)); // should not overwrite
    const stored = readStored();
    expect(stored.d1.highScore).toBe(120);
  });

  it('updateHighScore is a no-op without a current deck', () => {
    const { result } = renderHook(() => useProgress());
    act(() => result.current.updateHighScore(10));
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('updateHighScore logs a warning when storage throws', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { result } = renderHook(() => useProgress());
    act(() => result.current.loadDeckProgress('d1'));
    const setSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    act(() => result.current.updateHighScore(99));
    expect(warnSpy).toHaveBeenCalled();
    setSpy.mockRestore();
  });

  it('getDeckStats returns counts when progress exists', () => {
    localStorage.setItem(
      STORAGE_KEY,
      seed({
        d1: { masteredCards: ['a', 'b'], reviewCards: ['c'], lastPlayedDate: 5, totalSessions: 3, highScore: 200 },
      })
    );
    const { result } = renderHook(() => useProgress());
    expect(result.current.getDeckStats('d1')).toEqual({
      masteredCount: 2,
      reviewCount: 1,
      lastPlayedDate: 5,
      totalSessions: 3,
      highScore: 200,
    });
  });

  it('getDeckStats logs warning when storage throws', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { result } = renderHook(() => useProgress());
    const getSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('boom');
    });
    const stats = result.current.getDeckStats('d1');
    expect(warnSpy).toHaveBeenCalled();
    expect(stats.masteredCount).toBe(0);
    getSpy.mockRestore();
  });

  it('clearProgress resets state', () => {
    const { result } = renderHook(() => useProgress());
    act(() => result.current.loadDeckProgress('d1'));
    act(() => result.current.markAsCorrect('c1'));
    act(() => result.current.clearProgress());
    expect(result.current.currentDeckId).toBeNull();
    expect(result.current.progress.masteredCards.size).toBe(0);
    expect(Object.keys(result.current.progress.streaks).length).toBe(0);
  });
});
