import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { readJson, writeJson, STORAGE_VERSION } from '../utils/storage';

describe('storage versioned envelope', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('writeJson wraps values in a versioned envelope', () => {
    writeJson('k', { hello: 'world' });
    const raw = JSON.parse(localStorage.getItem('k')!);
    expect(raw).toEqual({ v: STORAGE_VERSION, data: { hello: 'world' } });
  });

  it('readJson returns the inner data for a current-version envelope', () => {
    localStorage.setItem('k', JSON.stringify({ v: STORAGE_VERSION, data: { n: 42 } }));
    expect(readJson<{ n: number }>('k', { n: 0 })).toEqual({ n: 42 });
  });

  it('readJson returns the fallback and clears storage for an unknown shape', () => {
    // Simulates either legacy data written before the envelope existed, or
    // an attacker / malicious extension stuffing arbitrary JSON into the key.
    localStorage.setItem('k', JSON.stringify({ n: 42 }));
    expect(readJson<{ n: number }>('k', { n: 0 })).toEqual({ n: 0 });
    expect(localStorage.getItem('k')).toBeNull();
  });

  it('readJson returns the fallback and clears storage when version differs', () => {
    localStorage.setItem(
      'k',
      JSON.stringify({ v: STORAGE_VERSION + 1, data: { future: true } })
    );
    expect(readJson<{ n: number }>('k', { n: 0 })).toEqual({ n: 0 });
    expect(localStorage.getItem('k')).toBeNull();
  });

  it('readJson returns the fallback for primitive (non-object) JSON', () => {
    localStorage.setItem('k', JSON.stringify('hi'));
    expect(readJson<string>('k', 'fallback')).toBe('fallback');
  });

  it('readJson returns the fallback for invalid JSON without throwing', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    localStorage.setItem('k', '{not json');
    expect(readJson<number>('k', 7)).toBe(7);
    expect(warnSpy).toHaveBeenCalled();
  });
});
