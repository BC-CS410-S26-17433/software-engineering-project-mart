/**
 * Owns an in-progress quiz session: the underlying useSession state plus
 * the streak / previous-high-score bookkeeping and the persisted-progress
 * mutations that used to live inline in `App.tsx`.
 *
 * Provides intention-named callbacks (`answer`, `advance`, `pause`,
 * `resume`, `quit`, `restart`) so consumer screens don't need ten
 * one-line "do these three things in order" props drilled into them.
 *
 * Why this lives in a context and not just a hook: `GameplayScreen` and
 * `ResultsScreen` both need to read from it, and the previous design
 * threaded the same state through both via prop drilling.
 */

/* eslint-disable react-refresh/only-export-components */
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Deck } from '../types';
import { useSession } from '../hooks/useSession';
import { useProgress } from '../hooks/useProgress';
import { useSettings } from './SettingsContext';
import { useNavigation } from './NavigationContext';

export interface DeckResultStats {
  masteredCount: number;
  reviewCount: number;
  highScore: number;
}

const ZERO_STATS: DeckResultStats = { masteredCount: 0, reviewCount: 0, highScore: 0 };

export interface GameSessionContextValue {
  /** Underlying session state (rounds, score, currentRoundIndex, isPaused, ...). */
  sessionState: ReturnType<typeof useSession>['sessionState'];
  /** Whether the current round is the last in the session. */
  isLastRound: boolean;
  /** Live consecutive-correct streak for the player. */
  currentStreak: number;
  /** Best consecutive-correct streak achieved during this session. */
  bestStreak: number;
  /** Final results snapshot, populated when the session ends. */
  resultStats: DeckResultStats;
  /** High score recorded before this session started, used for "new high score" badge. */
  previousHighScore: number;

  /** Begin a session against the given deck (also wires up progress + navigation). */
  startForDeck: (deck: Deck) => void;
  /** Record an answer; updates score, progress, and streak. */
  answer: (isCorrect: boolean, points: number, selectedAnswer: string | null) => void;
  /** Advance past the current round (called after the brief feedback delay). */
  advance: () => void;
  /** Pause the current session (shows the pause overlay). */
  pause: () => void;
  /** Resume from the pause overlay. */
  resume: () => void;
  /** Quit from the pause overlay -- saves progress and returns to start. */
  quit: () => void;
  /**
   * Force the session to end immediately and show the results screen.
   * Used when the round timer expires before the player has answered.
   */
  endByTimeout: () => void;
  /** Restart from the results screen -- saves progress and returns to start. */
  restart: () => void;
  /**
   * Hard-reset the session in response to log-out: drop in-progress state
   * without touching persisted progress. The caller handles navigation.
   */
  clear: () => void;
}

const GameSessionContext = createContext<GameSessionContextValue | undefined>(undefined);

export const GameSessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { sessionState, startSession, addScore, nextRound, resetSession, pauseSession, resumeSession, recordRoundResult } = useSession();
  const { loadDeckProgress, saveDeckProgress, updateHighScore, getDeckStats, markAsCorrect, markAsNeedsReview } = useProgress();
  const { settings } = useSettings();
  const { currentScreen, goToGameplay, goToResults, goToStart } = useNavigation();

  const [currentStreak, setCurrentStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [previousHighScore, setPreviousHighScore] = useState(0);
  const [resultStats, setResultStats] = useState<DeckResultStats>(ZERO_STATS);

  const startForDeck = useCallback((deck: Deck) => {
    loadDeckProgress(deck.id);
    const stats = getDeckStats(deck.id);
    setPreviousHighScore(stats.highScore);
    setBestStreak(0);
    setCurrentStreak(0);
    startSession(deck, settings);
    goToGameplay();
  }, [loadDeckProgress, getDeckStats, startSession, settings, goToGameplay]);

  const answer = useCallback(
    (isCorrect: boolean, points: number, selectedAnswer: string | null) => {
      if (isCorrect || points > 0) {
        addScore(points);
      }
      const currentRound = sessionState.rounds[sessionState.currentRoundIndex];
      if (currentRound) {
        if (isCorrect) {
          markAsCorrect(currentRound.cardId);
        } else {
          markAsNeedsReview(currentRound.cardId);
        }
        recordRoundResult({
          cardId: currentRound.cardId,
          targetWord: currentRound.targetWord,
          correctAnswer: currentRound.shuffledAnswers[currentRound.correctAnswerIndex],
          selectedAnswer,
          isCorrect,
        });
      }
      const next = isCorrect ? currentStreak + 1 : 0;
      setCurrentStreak(next);
      setBestStreak((best) => Math.max(best, next));
    },
    [addScore, sessionState.rounds, sessionState.currentRoundIndex, markAsCorrect, markAsNeedsReview, recordRoundResult, currentStreak],
  );

  const advance = useCallback(() => {
    nextRound();
  }, [nextRound]);

  const pause = useCallback(() => {
    pauseSession();
  }, [pauseSession]);

  const resume = useCallback(() => {
    resumeSession();
  }, [resumeSession]);

  const finishSessionAndShowResults = useCallback(() => {
    saveDeckProgress();
    updateHighScore(sessionState.score);
    if (sessionState.currentDeck) {
      const stats = getDeckStats(sessionState.currentDeck.id);
      setResultStats(stats);
    }
    goToResults();
  }, [saveDeckProgress, updateHighScore, sessionState.score, sessionState.currentDeck, getDeckStats, goToResults]);

  // When the session naturally completes (last answer recorded by the
  // gameplay screen), persist + navigate to results. The microtask defer
  // matches the previous AppContent behavior so the gameplay screen's
  // "Next Question / See Results" feedback is visible briefly first.
  useEffect(() => {
    if (sessionState.completed && currentScreen === 'gameplay') {
      let isCancelled = false;
      queueMicrotask(() => {
        if (!isCancelled) {
          finishSessionAndShowResults();
        }
      });
      return () => {
        isCancelled = true;
      };
    }
  }, [sessionState.completed, currentScreen, finishSessionAndShowResults]);

  const quit = useCallback(() => {
    saveDeckProgress();
    updateHighScore(sessionState.score);
    resetSession();
    goToStart();
  }, [saveDeckProgress, updateHighScore, sessionState.score, resetSession, goToStart]);

  const endByTimeout = useCallback(() => {
    finishSessionAndShowResults();
  }, [finishSessionAndShowResults]);

  const restart = useCallback(() => {
    saveDeckProgress();
    updateHighScore(sessionState.score);
    resetSession();
    goToStart();
  }, [saveDeckProgress, updateHighScore, sessionState.score, resetSession, goToStart]);

  const clear = useCallback(() => {
    resetSession();
  }, [resetSession]);

  const isLastRound = sessionState.currentRoundIndex >= sessionState.rounds.length - 1;

  const value = useMemo<GameSessionContextValue>(
    () => ({
      sessionState,
      isLastRound,
      currentStreak,
      bestStreak,
      resultStats,
      previousHighScore,
      startForDeck,
      answer,
      advance,
      pause,
      resume,
      quit,
      endByTimeout,
      restart,
      clear,
    }),
    [
      sessionState,
      isLastRound,
      currentStreak,
      bestStreak,
      resultStats,
      previousHighScore,
      startForDeck,
      answer,
      advance,
      pause,
      resume,
      quit,
      endByTimeout,
      restart,
      clear,
    ],
  );

  return <GameSessionContext.Provider value={value}>{children}</GameSessionContext.Provider>;
};

export function useGameSession(): GameSessionContextValue {
  const ctx = useContext(GameSessionContext);
  if (!ctx) {
    throw new Error('useGameSession must be used within GameSessionProvider');
  }
  return ctx;
}
