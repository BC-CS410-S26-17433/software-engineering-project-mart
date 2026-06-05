/**
 * Owns which top-level screen is currently rendered and exposes
 * intention-named navigation actions instead of leaking the underlying
 * `setCurrentScreen` setter to consumers.
 *
 * Splitting navigation out of `App.tsx` removes one of the three
 * unrelated concerns that previously lived in `AppContent` (navigation,
 * deck catalog, in-flight game session). Components that only need to
 * navigate (`AccountHeader`, `SettingsScreen`'s close button, etc.) can
 * subscribe directly via `useNavigation()` rather than receiving a
 * `setCurrentScreen` prop drilled through every layer.
 */

/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

export type AppScreen =
  | 'auth'
  | 'start'
  | 'deckSelect'
  | 'gameplay'
  | 'results'
  | 'settings';

export interface NavigationContextValue {
  currentScreen: AppScreen;
  /**
   * Direct setter, exposed for tests and for the rare orchestration call
   * site that does not have a more specific intention. Prefer the
   * intention-named helpers below for everything else.
   */
  setScreen: (next: AppScreen) => void;
  goToStart: () => void;
  goToAuth: () => void;
  goToDeckSelect: () => void;
  goToGameplay: () => void;
  goToResults: () => void;
  goToSettings: () => void;
}

const NavigationContext = createContext<NavigationContextValue | undefined>(undefined);

export const NavigationProvider: React.FC<{
  children: React.ReactNode;
  initialScreen?: AppScreen;
}> = ({ children, initialScreen = 'start' }) => {
  const [currentScreen, setCurrentScreen] = useState<AppScreen>(initialScreen);

  const setScreen = useCallback((next: AppScreen) => setCurrentScreen(next), []);
  const goToStart = useCallback(() => setCurrentScreen('start'), []);
  const goToAuth = useCallback(() => setCurrentScreen('auth'), []);
  const goToDeckSelect = useCallback(() => setCurrentScreen('deckSelect'), []);
  const goToGameplay = useCallback(() => setCurrentScreen('gameplay'), []);
  const goToResults = useCallback(() => setCurrentScreen('results'), []);
  const goToSettings = useCallback(() => setCurrentScreen('settings'), []);

  const value = useMemo<NavigationContextValue>(
    () => ({
      currentScreen,
      setScreen,
      goToStart,
      goToAuth,
      goToDeckSelect,
      goToGameplay,
      goToResults,
      goToSettings,
    }),
    [currentScreen, setScreen, goToStart, goToAuth, goToDeckSelect, goToGameplay, goToResults, goToSettings],
  );

  return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>;
};

export function useNavigation(): NavigationContextValue {
  const ctx = useContext(NavigationContext);
  if (!ctx) {
    throw new Error('useNavigation must be used within NavigationProvider');
  }
  return ctx;
}
