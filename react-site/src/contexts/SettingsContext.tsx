/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useState, useContext } from 'react';
import { readJson, writeJson, removeKey } from '../utils/storage';

export interface GameSettings {
  roundTimeSeconds: number; // 15-60 seconds
  numCards: number; // 5-50 cards per session
  difficultyMultiplier: 1 | 1.5 | 2; // beginner | normal | advanced
}

export const DEFAULT_SETTINGS: GameSettings = {
  roundTimeSeconds: 30,
  numCards: 10,
  difficultyMultiplier: 1,
};

const STORAGE_KEY = 'linguaplay_settings';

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
    }
  };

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
