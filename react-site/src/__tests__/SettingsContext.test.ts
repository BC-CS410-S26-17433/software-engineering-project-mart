import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import React from 'react';
import { SettingsProvider, useSettings, DEFAULT_SETTINGS } from '../contexts/SettingsContext';
import { STORAGE_VERSION } from '../utils/storage';

const wrapper = ({ children }: { children: React.ReactNode }) =>
  React.createElement(SettingsProvider, null, children);

describe('SettingsContext', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('throws when useSettings is used outside provider', () => {
    // Suppress React error log noise
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useSettings())).toThrow(/within SettingsProvider/);
    errSpy.mockRestore();
  });

  it('returns DEFAULT_SETTINGS initially', () => {
    const { result } = renderHook(() => useSettings(), { wrapper });
    expect(result.current.settings).toEqual(DEFAULT_SETTINGS);
  });

  it('updates settings and persists them', () => {
    const { result } = renderHook(() => useSettings(), { wrapper });
    act(() => result.current.updateSettings({ numCards: 25 }));
    expect(result.current.settings.numCards).toBe(25);
    const stored = JSON.parse(localStorage.getItem('linguaplay_settings')!);
    expect(stored.v).toBe(STORAGE_VERSION);
    expect(stored.data).toMatchObject({ numCards: 25 });
  });

  it('loadSettings reads previously persisted values', () => {
    localStorage.setItem(
      'linguaplay_settings',
      JSON.stringify({ v: STORAGE_VERSION, data: { roundTimeSeconds: 45, numCards: 20, difficultyMultiplier: 2 } })
    );
    const { result } = renderHook(() => useSettings(), { wrapper });
    act(() => result.current.loadSettings());
    expect(result.current.settings).toEqual({ roundTimeSeconds: 45, numCards: 20, difficultyMultiplier: 2 });
  });

  it('loadSettings is a no-op when nothing is stored', () => {
    const { result } = renderHook(() => useSettings(), { wrapper });
    act(() => result.current.loadSettings());
    expect(result.current.settings).toEqual(DEFAULT_SETTINGS);
  });

  it('loadSettings logs a warning when storage throws', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const getSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('boom');
    });
    const { result } = renderHook(() => useSettings(), { wrapper });
    act(() => result.current.loadSettings());
    expect(warnSpy).toHaveBeenCalled();
    getSpy.mockRestore();
  });

  it('updateSettings logs a warning when persistence throws', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const setSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    const { result } = renderHook(() => useSettings(), { wrapper });
    act(() => result.current.updateSettings({ numCards: 15 }));
    expect(warnSpy).toHaveBeenCalled();
    setSpy.mockRestore();
  });

  it('resetSettings restores defaults and clears storage', () => {
    const { result } = renderHook(() => useSettings(), { wrapper });
    act(() => result.current.updateSettings({ numCards: 30 }));
    act(() => result.current.resetSettings());
    expect(result.current.settings).toEqual(DEFAULT_SETTINGS);
    expect(localStorage.getItem('linguaplay_settings')).toBeNull();
  });

  it('resetSettings logs warning when removeItem throws', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const remSpy = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('nope');
    });
    const { result } = renderHook(() => useSettings(), { wrapper });
    act(() => result.current.resetSettings());
    expect(warnSpy).toHaveBeenCalled();
    remSpy.mockRestore();
  });
});
