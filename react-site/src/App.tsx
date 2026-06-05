import React, { useCallback, useState, useEffect } from 'react';
import { StartScreen } from './components/StartScreen';
import { DeckSelectScreen } from './components/DeckSelectScreen';
import { GameplayScreen } from './components/GameplayScreen';
import { ResultsScreen } from './components/ResultsScreen';
import { PauseScreen } from './components/PauseScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { AuthScreen } from './components/AuthScreen';
import { AccountHeader } from './components/AccountHeader';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useSession } from './hooks/useSession';
import { useProgress } from './hooks/useProgress';
import { SettingsProvider, useSettings } from './contexts/SettingsContext';
import { AuthProvider } from './contexts/AuthContext';
import { NavigationProvider, useNavigation } from './contexts/NavigationContext';
import { DeckCatalogProvider, useDeckCatalog } from './contexts/DeckCatalogContext';

const AppContent: React.FC = () => {
  const { currentScreen, goToStart, goToAuth, goToDeckSelect, goToGameplay, goToResults, goToSettings } = useNavigation();
  const { decks, isLoading: isDecksLoading, error: deckLoadError, ensureLoaded, reload: reloadDecks } = useDeckCatalog();
  const [progressStats, setProgressStats] = useState({ masteredCount: 0, reviewCount: 0, highScore: 0 });
  const [bestStreak, setBestStreak] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [previousHighScore, setPreviousHighScore] = useState(0);
  const { sessionState, startSession, addScore, nextRound, resetSession, pauseSession, resumeSession, recordRoundResult } = useSession();
  const { loadDeckProgress, saveDeckProgress, updateHighScore, getDeckStats, markAsCorrect, markAsNeedsReview } = useProgress();
  const { settings, loadSettings } = useSettings();

  useEffect(() => {
    loadSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleStartClick = async () => {
    await ensureLoaded();
    goToDeckSelect();
  };

  const handleDeckSelect = (deckId: string) => {
    const selectedDeck = decks.find((d) => d.id === deckId);
    if (selectedDeck) {
      loadDeckProgress(deckId);
      const stats = getDeckStats(deckId);
      setPreviousHighScore(stats.highScore);
      setBestStreak(0);
      setCurrentStreak(0);
      startSession(selectedDeck, settings);
      goToGameplay();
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
    goToResults();
  }, [saveDeckProgress, updateHighScore, sessionState.score, sessionState.currentDeck, getDeckStats, goToResults]);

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
    goToStart();
  };

  const handleResumeFromPause = () => {
    resumeSession();
  };

  const handleQuitFromPause = () => {
    saveDeckProgress();
    updateHighScore(sessionState.score);
    resetSession();
    goToStart();
  };

  // Logging out should drop any in-progress session and return the user
  // to the login page so they can sign in as a different account or as
  // a guest.
  const handleLogOut = useCallback(() => {
    resetSession();
    goToAuth();
  }, [resetSession, goToAuth]);

  const showAccountHeader =
    currentScreen === 'start' ||
    currentScreen === 'deckSelect' ||
    currentScreen === 'settings' ||
    currentScreen === 'results';

  return (
    <>
      {showAccountHeader && (
        <AccountHeader
          onSignInClick={goToAuth}
          onLogOut={handleLogOut}
        />
      )}

      {currentScreen === 'start' && <StartScreen onStart={handleStartClick} />}

      {currentScreen === 'auth' && (
        <AuthScreen onContinue={goToStart} />
      )}

      {currentScreen === 'deckSelect' && (
        <>
          {isDecksLoading && <p style={{ textAlign: 'center' }}>Loading decks...</p>}

          {!isDecksLoading && deckLoadError && (
            <div style={{ textAlign: 'center', padding: '24px' }}>
              <p role="alert">{deckLoadError}</p>
              <button onClick={() => void reloadDecks()}>Retry loading decks</button>
            </div>
          )}

          {!isDecksLoading && !deckLoadError && (
            <DeckSelectScreen
              decks={decks}
              onSelectDeck={(deck) => handleDeckSelect(deck.id)}
              onOpenSettings={goToSettings}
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
        <SettingsScreen onClose={goToDeckSelect} />
      )}
    </>
  );
};

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <SettingsProvider>
          <NavigationProvider>
            <DeckCatalogProvider>
              <AppContent />
            </DeckCatalogProvider>
          </NavigationProvider>
        </SettingsProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
};
