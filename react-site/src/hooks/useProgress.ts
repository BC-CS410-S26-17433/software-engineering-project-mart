import { useState } from 'react';
import { ProgressState } from '../types';

export function useProgress() {
  const [progress, setProgress] = useState<ProgressState>({
    masteredCards: new Set(),
    reviewCards: new Set(),
    newCards: new Set(),
  });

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

  return {
    progress,
    markAsCorrect,
    markAsNeedsReview,
  };
}
