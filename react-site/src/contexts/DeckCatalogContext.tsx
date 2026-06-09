/**
 * Owns the list of available decks loaded from the manifest, plus the
 * loading / error UI state for that fetch. Extracted out of `App.tsx` so
 * `DeckSelectScreen` (and any future "browse all decks" surface) can
 * read this state directly instead of having it threaded through props.
 *
 * Loading is lazy: `ensureLoaded()` returns immediately on subsequent
 * calls if decks are already in memory, matching the previous behavior
 * inside `App.tsx`'s `handleStartClick`.
 */

/* eslint-disable react-refresh/only-export-components */
import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import { Deck } from '../types';
import { DeckRepositoryError, loadDecksFromManifest } from '../data/deckRepository';

export interface DeckCatalogContextValue {
  decks: Deck[];
  isLoading: boolean;
  error: string | null;
  /** Load decks if they aren't already in memory; safe to call repeatedly. */
  ensureLoaded: () => Promise<void>;
  /** Force a refetch -- used by the retry button when an earlier load errored. */
  reload: () => Promise<void>;
}

const DeckCatalogContext = createContext<DeckCatalogContextValue | undefined>(undefined);

export const DeckCatalogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [decks, setDecks] = useState<Deck[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      const next = await loadDecksFromManifest();
      setDecks(next);
    } catch (err) {
      if (err instanceof DeckRepositoryError) {
        setError(err.message);
      } else {
        setError('Unexpected error while loading decks');
      }
      setDecks([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const ensureLoaded = useCallback(async (): Promise<void> => {
    if (decks.length > 0 || isLoading) return;
    await load();
  }, [decks.length, isLoading, load]);

  const value = useMemo<DeckCatalogContextValue>(
    () => ({ decks, isLoading, error, ensureLoaded, reload: load }),
    [decks, isLoading, error, ensureLoaded, load],
  );

  return <DeckCatalogContext.Provider value={value}>{children}</DeckCatalogContext.Provider>;
};

export function useDeckCatalog(): DeckCatalogContextValue {
  const ctx = useContext(DeckCatalogContext);
  if (!ctx) {
    throw new Error('useDeckCatalog must be used within DeckCatalogProvider');
  }
  return ctx;
}
