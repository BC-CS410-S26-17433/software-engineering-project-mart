import { useState } from 'react';
import { SessionState, Deck, Round } from '../types';
import { shuffleArray, findCorrectAnswerIndex } from '../utils/scoring';

export function useSession() {
  const [sessionState, setSessionState] = useState<SessionState>({
    currentDeck: null,
    currentRoundIndex: 0,
    rounds: [],
    score: 0,
    completed: false,
    startTime: 0,
  });

  const startSession = (deck: Deck) => {
    const rounds: Round[] = shuffleArray(deck.cards).slice(0, 10).map((card) => {
      const shuffledAnswers = shuffleArray(card.answers);
      const correctAnswerIndex = findCorrectAnswerIndex(
        card.answers,
        shuffledAnswers
      );

      return {
        cardId: card.id,
        targetWord: card.targetWord,
        targetPronunciation: card.targetPronunciation,
        shuffledAnswers,
        correctAnswerIndex,
        timeLimit: 30,
      };
    });

    setSessionState({
      currentDeck: deck,
      currentRoundIndex: 0,
      rounds,
      score: 0,
      completed: false,
      startTime: Date.now(),
    });
  };

  const addScore = (points: number) => {
    setSessionState((prev) => ({
      ...prev,
      score: prev.score + points,
    }));
  };

  const nextRound = () => {
    setSessionState((prev) => {
      const newIndex = prev.currentRoundIndex + 1;
      if (newIndex >= prev.rounds.length) {
        return { ...prev, completed: true };
      }
      return { ...prev, currentRoundIndex: newIndex };
    });
  };

  const resetSession = () => {
    setSessionState({
      currentDeck: null,
      currentRoundIndex: 0,
      rounds: [],
      score: 0,
      completed: false,
      startTime: 0,
    });
  };

  return {
    sessionState,
    startSession,
    addScore,
    nextRound,
    resetSession,
  };
}
