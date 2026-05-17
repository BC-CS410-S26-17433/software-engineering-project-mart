import { useState } from 'react';
import { SessionState, Deck, Round, RoundResult } from '../types';
import { shuffleArray, findCorrectAnswerIndex } from '../utils/scoring';
import {
  buildImageLibrary,
  getImageForWord,
  pickConfuserWord,
} from '../utils/imageLibrary';
import { GameSettings, DEFAULT_SETTINGS } from '../contexts/SettingsContext';

const FALLBACK_IMAGE = '/images/answers/unknown.jpg';

export function useSession() {
  const [sessionState, setSessionState] = useState<SessionState>({
    currentDeck: null,
    currentRoundIndex: 0,
    rounds: [],
    score: 0,
    completed: false,
    startTime: 0,
    isPaused: false,
    roundResults: [],
  });

  const startSession = (deck: Deck, settings: GameSettings = DEFAULT_SETTINGS) => {
    const imageLibrary = buildImageLibrary(deck);

    const rounds: Round[] = shuffleArray(deck.cards).slice(0, settings.numCards).map((card) => {
      const correctWord = card.answers[0];
      const distractorWord = card.answers[1] ?? pickConfuserWord(card, deck);

      const pairs = shuffleArray([
        {
          word: correctWord,
          imageUrl: getImageForWord(correctWord, imageLibrary) ?? FALLBACK_IMAGE,
        },
        {
          word: distractorWord,
          imageUrl: getImageForWord(distractorWord, imageLibrary) ?? FALLBACK_IMAGE,
        },
      ]);

      const shuffledAnswers = pairs.map((p) => p.word);
      const answerImageUrls = pairs.map((p) => p.imageUrl);
      const correctAnswerIndex = findCorrectAnswerIndex(
        card.answers,
        shuffledAnswers
      );

      return {
        cardId: card.id,
        targetWord: card.targetWord,
        targetPronunciation: card.targetPronunciation,
        targetImageUrl: card.imageUrl,
        shuffledAnswers,
        answerImageUrls,
        correctAnswerIndex,
         timeLimit: settings.roundTimeSeconds,
      };
    });

    setSessionState({
      currentDeck: deck,
      currentRoundIndex: 0,
      rounds,
      score: 0,
      completed: false,
      startTime: Date.now(),
      isPaused: false,
      roundResults: [],
    });
  };

  const recordRoundResult = (result: RoundResult) => {
    setSessionState((prev) => ({
      ...prev,
      roundResults: [...prev.roundResults, result],
    }));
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
      isPaused: false,
      roundResults: [],
    });
  };

  const pauseSession = () => {
    setSessionState((prev) => ({
      ...prev,
      isPaused: true,
    }));
  };

  const resumeSession = () => {
    setSessionState((prev) => ({
      ...prev,
      isPaused: false,
    }));
  };

  return {
    sessionState,
    startSession,
    addScore,
    nextRound,
    resetSession,
    pauseSession,
    resumeSession,
    recordRoundResult,
  };
}
