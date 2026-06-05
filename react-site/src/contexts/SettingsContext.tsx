/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useState, useContext } from 'react';
import { readJson, writeJson, removeKey } from '../utils/storage';
import { useScopeAware } from '../hooks/useScopeAware';
import type { GameSettings } from '../types';
import { SETTINGS_KEY as STORAGE_KEY } from '../lib/storageKeys';

// Re-exported so existing `import { GameSettings } from '../contexts/SettingsContext'`
// callers continue to work; the canonical definition lives in `types/`.
export type { GameSettings };

export const DEFAULT_SETTINGS: GameSettings = {
  roundTimeSeconds: 30,
  numCards: 10,
  difficultyMultiplier: 1,
};

interface SettingsContextType {
  settings: GameSettings;
  updateSettings: (newSettings: Partial<GameSettings>) => void;
  resetSettings: () => void;
  loadSettings: () => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);

  const loadSettings = () => {
    const stored = readJson<GameSettings | null>(STORAGE_KEY, null, 'settings');
    if (stored) {
      setSettings(stored);
    } else {
      // No settings exist for the new scope -- fall back to defaults so
      // signing in/out doesn't leak the previous account's preferences.
      setSettings(DEFAULT_SETTINGS);
    }
  };

  // Re-load on auth scope change so each user gets their own settings.
  useScopeAware(() => {
    loadSettings();
  });

  const updateSettings = (newSettings: Partial<GameSettings>) => {
    setSettings((prev) => {
      const updated = { ...prev, ...newSettings };
      writeJson(STORAGE_KEY, updated, 'settings');
      return updated;
    });
  };

  const resetSettings = () => {
    setSettings(DEFAULT_SETTINGS);
    removeKey(STORAGE_KEY, 'settings');
  };

  return (
    <SettingsContext.Provider value={{ settings, updateSettings, resetSettings, loadSettings }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within SettingsProvider');
  }
  return context;
};
