import { useState, useEffect, useCallback } from 'react';
import { ProgressState } from '../types';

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

export function useProgress() {
  const [progress, setProgress] = useState<ProgressState>({
    masteredCards: new Set(),
    reviewCards: new Set(),
    newCards: new Set(),
  });

  const [currentDeckId, setCurrentDeckId] = useState<string | null>(null);

  // Load all progress from localStorage on mount
  useEffect(() => {
    try {
      localStorage.getItem(STORAGE_KEY);
      // Progress is loaded lazily per deck via loadDeckProgress
    } catch (error) {
      console.warn('Failed to load progress from localStorage:', error);
    }
  }, []);

  // Load progress for a specific deck
  const loadDeckProgress = useCallback((deckId: string) => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const allProgress: StoredProgress = stored ? JSON.parse(stored) : {};
      const deckProgress = allProgress[deckId] || DEFAULT_DECK_PROGRESS;

      setCurrentDeckId(deckId);
      setProgress({
        masteredCards: new Set(deckProgress.masteredCards),
        reviewCards: new Set(deckProgress.reviewCards),
        newCards: new Set(),
      });
    } catch (error) {
      console.warn(`Failed to load progress for deck ${deckId}:`, error);
      setProgress({
        masteredCards: new Set(),
        reviewCards: new Set(),
        newCards: new Set(),
      });
    }
  }, []);

  // Save current progress to localStorage
  const saveDeckProgress = useCallback(() => {
    if (!currentDeckId) return;

    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const allProgress: StoredProgress = stored ? JSON.parse(stored) : {};

      allProgress[currentDeckId] = {
        masteredCards: Array.from(progress.masteredCards),
        reviewCards: Array.from(progress.reviewCards),
        lastPlayedDate: Date.now(),
        totalSessions: (allProgress[currentDeckId]?.totalSessions || 0) + 1,
        highScore: allProgress[currentDeckId]?.highScore || 0,
      };

      localStorage.setItem(STORAGE_KEY, JSON.stringify(allProgress));
    } catch (error) {
      console.warn('Failed to save progress to localStorage:', error);
    }
  }, [currentDeckId, progress]);

  // Update high score for current deck
  const updateHighScore = useCallback(
    (score: number) => {
      if (!currentDeckId) return;

      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        const allProgress: StoredProgress = stored ? JSON.parse(stored) : {};

        if (!allProgress[currentDeckId]) {
          allProgress[currentDeckId] = DEFAULT_DECK_PROGRESS;
        }

        allProgress[currentDeckId].highScore = Math.max(allProgress[currentDeckId].highScore || 0, score);

        localStorage.setItem(STORAGE_KEY, JSON.stringify(allProgress));
      } catch (error) {
        console.warn('Failed to update high score:', error);
      }
    },
    [currentDeckId],
  );

  // Get deck stats (for display in UI)
  const getDeckStats = useCallback(
    (deckId: string) => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        const allProgress: StoredProgress = stored ? JSON.parse(stored) : {};
        const deckProgress = allProgress[deckId] || DEFAULT_DECK_PROGRESS;

        return {
          masteredCount: deckProgress.masteredCards.length,
          reviewCount: deckProgress.reviewCards.length,
          lastPlayedDate: deckProgress.lastPlayedDate,
          totalSessions: deckProgress.totalSessions,
          highScore: deckProgress.highScore,
        };
      } catch (error) {
        console.warn(`Failed to get stats for deck ${deckId}:`, error);
        return {
          masteredCount: 0,
          reviewCount: 0,
          lastPlayedDate: 0,
          totalSessions: 0,
          highScore: 0,
        };
      }
    },
    [],
  );

  const markAsCorrect = (cardId: string) => {
    setProgress((prev) => {
      const newMastered = new Set(prev.masteredCards);
      const newReview = new Set(prev.reviewCards);
      newReview.delete(cardId);
      newMastered.add(cardId);
      return {
        ...prev,
        masteredCards: newMastered,
        reviewCards: newReview,
      };
    });
  };

  const markAsNeedsReview = (cardId: string) => {
    setProgress((prev) => {
      const newReview = new Set(prev.reviewCards);
      newReview.add(cardId);
      return {
        ...prev,
        reviewCards: newReview,
      };
    });
  };

  const clearProgress = useCallback(() => {
    setProgress({
      masteredCards: new Set(),
      reviewCards: new Set(),
      newCards: new Set(),
    });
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
