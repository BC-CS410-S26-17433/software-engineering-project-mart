import { useState, useEffect, useCallback } from 'react';
import { ProgressState } from '../types';
import { readJson, writeJson } from '../utils/storage';
import { onScopeChange } from '../auth/scope';

const STORAGE_KEY = 'linguaplay_progress';

interface DeckProgress {
  masteredCards: string[];
  reviewCards: string[];
  lastPlayedDate: number;
  totalSessions: number;
  highScore: number;
  streaks?: { [cardId: string]: number };
}

interface StoredProgress {
  [deckId: string]: DeckProgress;
}

const DEFAULT_DECK_PROGRESS: DeckProgress = {
  masteredCards: [],
  reviewCards: [],
  lastPlayedDate: 0,
  totalSessions: 0,
  highScore: 0,
  streaks: {},
};

const emptyProgress = (): ProgressState => ({
  masteredCards: new Set(),
  reviewCards: new Set(),
  streaks: {},
});

const loadAll = (): StoredProgress => readJson<StoredProgress>(STORAGE_KEY, {}, 'progress');

export function useProgress() {
  const [progress, setProgress] = useState<ProgressState>(emptyProgress);
  const [currentDeckId, setCurrentDeckId] = useState<string | null>(null);

  // Touch storage once on mount so a corrupt entry surfaces immediately.
  useEffect(() => {
    try {
      localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      console.warn('Failed to load progress from localStorage:', error);
    }
  }, []);

  // When the auth scope changes (sign in / sign out), drop the in-memory
  // progress from the previous scope so a freshly-signed-in user can't
  // see leftover state from a guest or the prior account.
  useEffect(() => {
    return onScopeChange(() => {
      setProgress(emptyProgress());
      setCurrentDeckId(null);
    });
  }, []);

  const loadDeckProgress = useCallback((deckId: string) => {
    const allProgress = loadAll();
    const deckProgress = allProgress[deckId] || DEFAULT_DECK_PROGRESS;
    setCurrentDeckId(deckId);
    setProgress({
      masteredCards: new Set(deckProgress.masteredCards),
      reviewCards: new Set(deckProgress.reviewCards),
      streaks: deckProgress.streaks || {},
    });
  }, []);

  const saveDeckProgress = useCallback(() => {
    if (!currentDeckId) return;
    const allProgress = loadAll();
    allProgress[currentDeckId] = {
      masteredCards: Array.from(progress.masteredCards),
      reviewCards: Array.from(progress.reviewCards),
      streaks: progress.streaks || {},
      lastPlayedDate: Date.now(),
      totalSessions: (allProgress[currentDeckId]?.totalSessions || 0) + 1,
      highScore: allProgress[currentDeckId]?.highScore || 0,
    };
    writeJson(STORAGE_KEY, allProgress, 'progress');
  }, [currentDeckId, progress]);

  const updateHighScore = useCallback(
    (score: number) => {
      if (!currentDeckId) return;
      const allProgress = loadAll();
      if (!allProgress[currentDeckId]) {
        allProgress[currentDeckId] = { ...DEFAULT_DECK_PROGRESS };
      }
      allProgress[currentDeckId].highScore = Math.max(
        allProgress[currentDeckId].highScore || 0,
        score,
      );
      writeJson(STORAGE_KEY, allProgress, 'high score');
    },
    [currentDeckId],
  );

  const getDeckStats = useCallback((deckId: string) => {
    const allProgress = loadAll();
    const deckProgress = allProgress[deckId] || DEFAULT_DECK_PROGRESS;
    return {
      masteredCount: deckProgress.masteredCards.length,
      reviewCount: deckProgress.reviewCards.length,
      lastPlayedDate: deckProgress.lastPlayedDate,
      totalSessions: deckProgress.totalSessions,
      highScore: deckProgress.highScore,
    };
  }, []);

  const markAsCorrect = (cardId: string) => {
    setProgress((prev) => {
      const newMastered = new Set(prev.masteredCards);
      const newReview = new Set(prev.reviewCards);
      const newStreaks = { ...(prev.streaks || {}) };

      // increment consecutive-correct streak for this card
      newStreaks[cardId] = (newStreaks[cardId] || 0) + 1;

      // Always remove from review on a correct answer, but only mark as
      // mastered when the consecutive-correct streak reaches the mastery
      // threshold. This preserves the "5-in-a-row" mastery rule while
      // ensuring a correct answer clears the "needs review" state so the
      // UI and tests expecting that behavior remain consistent.
      newReview.delete(cardId);
      if (newStreaks[cardId] >= 5) {
        newMastered.add(cardId);
      }

      return { masteredCards: newMastered, reviewCards: newReview, streaks: newStreaks };
    });
  };

  const markAsNeedsReview = (cardId: string) => {
    setProgress((prev) => {
      const newReview = new Set(prev.reviewCards);
      const newMastered = new Set(prev.masteredCards);
      const newStreaks = { ...(prev.streaks || {}) };

      // reset streak for this card on incorrect answer
      newStreaks[cardId] = 0;

      // ensure it's in review and not in mastered
      newReview.add(cardId);
      newMastered.delete(cardId);

      return { masteredCards: newMastered, reviewCards: newReview, streaks: newStreaks };
    });
  };

  const clearProgress = useCallback(() => {
    setProgress(emptyProgress());
    setCurrentDeckId(null);
  }, []);

  return {
    progress,
    currentDeckId,
    markAsCorrect,
    markAsNeedsReview,
    loadDeckProgress,
    saveDeckProgress,
    updateHighScore,
    getDeckStats,
    clearProgress,
  };
}
