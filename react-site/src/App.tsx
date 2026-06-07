import React, { useCallback, useState, useEffect, useRef } from 'react';
import { StartScreen } from './components/StartScreen';
import { DeckSelectScreen } from './components/DeckSelectScreen';
import { GameplayScreen } from './components/GameplayScreen';
import { ResultsScreen } from './components/ResultsScreen';
import { PauseScreen } from './components/PauseScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { AuthScreen } from './components/AuthScreen';
import { AccountHeader } from './components/AccountHeader';
import { useSession } from './hooks/useSession';
import { useProgress } from './hooks/useProgress';
import { SettingsProvider, useSettings } from './contexts/SettingsContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Deck } from './types';
import { DeckRepositoryError, loadDecksFromManifest } from './data/deckRepository';

type AppScreen = 'auth' | 'start' | 'deckSelect' | 'gameplay' | 'results' | 'settings';

const AppContent: React.FC = () => {
  const { status: authStatus, user } = useAuth();
  // Start at the Start screen by default; the auth screen is opt-in via
  // a "Sign in" button. Guest mode is the default so the game is
  // immediately playable and pre-auth tests / users are unaffected.
  const [currentScreen, setCurrentScreen] = useState<AppScreen>('start');

  // After signing in or out, snap back to the Start screen so the user
  // sees their (now-correct) progress instead of stale state.
  useEffect(() => {
    if (authStatus === 'loading') return;
    // Coming back from the auth screen on success is handled by AuthScreen
    // itself; this effect only kicks in if the user signs out mid-session.
  }, [authStatus, user]);
  const [availableDecks, setAvailableDecks] = useState<Deck[]>([]);
  const [deckLoadError, setDeckLoadError] = useState<string | null>(null);
  const [isDecksLoading, setIsDecksLoading] = useState(false);
  const [progressStats, setProgressStats] = useState({ masteredCount: 0, reviewCount: 0, highScore: 0 });
  const [bestStreak, setBestStreak] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [previousHighScore, setPreviousHighScore] = useState(0);
  const { sessionState, startSession, addScore, nextRound, resetSession, pauseSession, resumeSession, recordRoundResult } = useSession();
  const { loadDeckProgress, saveDeckProgress, updateHighScore, getDeckStats, markAsCorrect, markAsNeedsReview } = useProgress();
    const { settings } = useSettings();
  const { loadSettings } = useSettings();

  useEffect(() => {
    loadSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadDeckData = useCallback(async () => {
    setIsDecksLoading(true);
    setDeckLoadError(null);

    try {
      const decks = await loadDecksFromManifest();
      setAvailableDecks(decks);
    } catch (error) {
      if (error instanceof DeckRepositoryError) {
        setDeckLoadError(error.message);
      } else {
        setDeckLoadError('Unexpected error while loading decks');
      }
      setAvailableDecks([]);
    } finally {
      setIsDecksLoading(false);
    }
  }, []);

  const handleStartClick = async () => {
    if (availableDecks.length === 0 && !isDecksLoading) {
      await loadDeckData();
    }
    setCurrentScreen('deckSelect');
  };

  const handleDeckSelect = (deckId: string) => {
    const selectedDeck = availableDecks.find((d) => d.id === deckId);
    if (selectedDeck) {
      loadDeckProgress(deckId);
      const stats = getDeckStats(deckId);
      setPreviousHighScore(stats.highScore);
      setBestStreak(0);
      setCurrentStreak(0);
      startSession(selectedDeck, settings);
      setCurrentScreen('gameplay');
    }
  };

  const handleAnswerSelected = (isCorrect: boolean, points: number, selectedAnswer: string | null) => {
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
  };

  const finishSessionAndShowResults = useCallback(() => {
    saveDeckProgress();
    updateHighScore(sessionState.score);
    if (sessionState.currentDeck) {
      const stats = getDeckStats(sessionState.currentDeck.id);
      setProgressStats(stats);
    }
    setCurrentScreen('results');
  }, [saveDeckProgress, updateHighScore, sessionState.score, sessionState.currentDeck, getDeckStats]);

  // Keep a stable ref so the completion effect below can always call the
  // latest version of finishSessionAndShowResults without needing to list
  // it as a dependency (which would re-create the microtask on every
  // callback identity change and risk the cancellation race that causes
  // the intermittent "Session Complete not found" CI failure).
  const finishSessionAndShowResultsRef = useRef(finishSessionAndShowResults);
  useEffect(() => {
    finishSessionAndShowResultsRef.current = finishSessionAndShowResults;
  });

  useEffect(() => {
    if (sessionState.completed && currentScreen === 'gameplay') {
      queueMicrotask(() => finishSessionAndShowResultsRef.current());
    }
  }, [sessionState.completed, currentScreen]);

  const handleNextRound = () => {
    nextRound();
  };

  const handleTimeExpired = () => {
    finishSessionAndShowResults();
  };

  const handlePlayAgain = () => {
    saveDeckProgress();
    updateHighScore(sessionState.score);
    resetSession();
    setCurrentScreen('start');
  };

  const handleResumeFromPause = () => {
    resumeSession();
  };

  const handleQuitFromPause = () => {
    saveDeckProgress();
    updateHighScore(sessionState.score);
    resetSession();
    setCurrentScreen('start');
  };

  // Logging out should drop any in-progress session and return the user
  // to the login page so they can sign in as a different account or as
  // a guest.
  const handleLogOut = useCallback(() => {
    resetSession();
    setCurrentScreen('auth');
  }, [resetSession]);

  const showAccountHeader =
    currentScreen === 'start' ||
    currentScreen === 'deckSelect' ||
    currentScreen === 'settings' ||
    currentScreen === 'results';

  return (
    <>
      {showAccountHeader && (
        <AccountHeader
          onSignInClick={() => setCurrentScreen('auth')}
          onLogOut={handleLogOut}
        />
      )}

      {currentScreen === 'start' && <StartScreen onStart={handleStartClick} />}

      {currentScreen === 'auth' && (
        <AuthScreen onContinue={() => setCurrentScreen('start')} />
      )}

      {currentScreen === 'deckSelect' && (
        <>
          {isDecksLoading && <p style={{ textAlign: 'center' }}>Loading decks...</p>}

          {!isDecksLoading && deckLoadError && (
            <div style={{ textAlign: 'center', padding: '24px' }}>
              <p role="alert">{deckLoadError}</p>
              <button onClick={() => void loadDeckData()}>Retry loading decks</button>
            </div>
          )}

          {!isDecksLoading && !deckLoadError && (
            <DeckSelectScreen 
              decks={availableDecks} 
              onSelectDeck={(deck) => handleDeckSelect(deck.id)}
              onOpenSettings={() => setCurrentScreen('settings')}
            />
          )}
        </>
      )}

      {currentScreen === 'gameplay' && sessionState.currentDeck && (
        <>
          <GameplayScreen
            round={sessionState.rounds[sessionState.currentRoundIndex]}
            roundNumber={sessionState.currentRoundIndex + 1}
            totalRounds={sessionState.rounds.length}
            currentScore={sessionState.score}
            streak={currentStreak}
            isLastRound={sessionState.currentRoundIndex >= sessionState.rounds.length - 1}
            onAnswerSelected={handleAnswerSelected}
            onNextRound={handleNextRound}
            onPause={pauseSession}
            onTimeExpired={handleTimeExpired}
          />
          {sessionState.isPaused && (
            <PauseScreen onResume={handleResumeFromPause} onQuit={handleQuitFromPause} />
          )}
        </>
      )}

      {currentScreen === 'results' && (
        <ResultsScreen
          finalScore={sessionState.score}
          totalQuestions={sessionState.rounds.length}
          masteredCount={progressStats.masteredCount}
          reviewCount={progressStats.reviewCount}
          highScore={progressStats.highScore}
          bestStreak={bestStreak}
          isNewHighScore={sessionState.score > previousHighScore && previousHighScore > 0}
          roundResults={sessionState.roundResults}
          onPlayAgain={handlePlayAgain}
        />
      )}

      {currentScreen === 'settings' && (
        <SettingsScreen onClose={() => setCurrentScreen('deckSelect')} />
      )}
    </>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <SettingsProvider>
        <AppContent />
      </SettingsProvider>
    </AuthProvider>
  );
};
