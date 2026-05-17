import { useState, useEffect, useCallback } from 'react';
import { ProgressState } from '../types';
import { readJson, writeJson } from '../utils/storage';

const STORAGE_KEY = 'linguaplay_progress';

interface DeckProgress {
  masteredCards: string[];
  reviewCards: string[];
  lastPlayedDate: number;
  totalSessions: number;
  highScore: number;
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
};

const emptyProgress = (): ProgressState => ({
  masteredCards: new Set(),
  reviewCards: new Set(),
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

  const loadDeckProgress = useCallback((deckId: string) => {
    const allProgress = loadAll();
    const deckProgress = allProgress[deckId] || DEFAULT_DECK_PROGRESS;
    setCurrentDeckId(deckId);
    setProgress({
      masteredCards: new Set(deckProgress.masteredCards),
      reviewCards: new Set(deckProgress.reviewCards),
    });
  }, []);

  const saveDeckProgress = useCallback(() => {
    if (!currentDeckId) return;
    const allProgress = loadAll();
    allProgress[currentDeckId] = {
      masteredCards: Array.from(progress.masteredCards),
      reviewCards: Array.from(progress.reviewCards),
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
      newReview.delete(cardId);
      newMastered.add(cardId);
      return { masteredCards: newMastered, reviewCards: newReview };
    });
  };

  const markAsNeedsReview = (cardId: string) => {
    setProgress((prev) => {
      const newReview = new Set(prev.reviewCards);
      newReview.add(cardId);
      return { ...prev, reviewCards: newReview };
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
