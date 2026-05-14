import React, { useCallback, useState, useEffect, useRef } from 'react';
import { StartScreen } from './components/StartScreen';
import { DeckSelectScreen } from './components/DeckSelectScreen';
import { GameplayScreen } from './components/GameplayScreen';
import { ResultsScreen } from './components/ResultsScreen';
import { PauseScreen } from './components/PauseScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { useSession } from './hooks/useSession';
import { useProgress } from './hooks/useProgress';
import { SettingsProvider, useSettings } from './contexts/SettingsContext';
import { Deck, RoundReplayEntry } from './types';
import { DeckRepositoryError, loadDecksFromManifest } from './data/deckRepository';

type AppScreen = 'start' | 'deckSelect' | 'gameplay' | 'results' | 'settings';

const AppContent: React.FC = () => {
  const [currentScreen, setCurrentScreen] = useState<AppScreen>('start');
  const [availableDecks, setAvailableDecks] = useState<Deck[]>([]);
  const [deckLoadError, setDeckLoadError] = useState<string | null>(null);
  const [isDecksLoading, setIsDecksLoading] = useState(false);
  const [progressStats, setProgressStats] = useState({ masteredCount: 0, reviewCount: 0, highScore: 0 });
  const [bestStreak, setBestStreak] = useState(0);
  const currentStreakRef = useRef(0);
  const [previousHighScore, setPreviousHighScore] = useState(0);
  const [sessionReplay, setSessionReplay] = useState<RoundReplayEntry[]>([]);
  const { sessionState, startSession, addScore, nextRound, resetSession, pauseSession, resumeSession } = useSession();
  const { loadDeckProgress, saveDeckProgress, updateHighScore, getDeckStats } = useProgress();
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
      currentStreakRef.current = 0;
      setSessionReplay([]);
      startSession(selectedDeck, settings);
      setCurrentScreen('gameplay');
    }
  };

  const handleAnswerSelected = (
    isCorrect: boolean,
    points: number,
    details: { targetWord: string; selectedAnswer: string; correctAnswer: string; timeSpentSeconds: number },
  ) => {
    if (isCorrect || points > 0) {
      addScore(points);
    }
    const next = isCorrect ? currentStreakRef.current + 1 : 0;
    currentStreakRef.current = next;
    setBestStreak((best) => Math.max(best, next));
    setSessionReplay((previous) => [
      ...previous,
      {
        roundNumber: sessionState.currentRoundIndex + 1,
        targetWord: details.targetWord,
        selectedAnswer: details.selectedAnswer,
        correctAnswer: details.correctAnswer,
        isCorrect,
        timeSpentSeconds: details.timeSpentSeconds,
        pointsEarned: points,
      },
    ]);
  };

  const handleNextRound = () => {
    const isLastRound = sessionState.currentRoundIndex >= sessionState.rounds.length - 1;
    nextRound();
    if (isLastRound) {
      // Save progress and get stats before showing results
      saveDeckProgress();
      updateHighScore(sessionState.score);
      if (sessionState.currentDeck) {
        const stats = getDeckStats(sessionState.currentDeck.id);
        setProgressStats(stats);
      }
      setCurrentScreen('results');
    }
  };

  const handlePlayAgain = () => {
    saveDeckProgress();
    updateHighScore(sessionState.score);
    setSessionReplay([]);
    resetSession();
    setCurrentScreen('start');
  };

  const handleResumeFromPause = () => {
    resumeSession();
  };

  const handleQuitFromPause = () => {
    saveDeckProgress();
    updateHighScore(sessionState.score);
    setSessionReplay([]);
    resetSession();
    setCurrentScreen('start');
  };

  return (
    <>
      {currentScreen === 'start' && <StartScreen onStart={handleStartClick} />}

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
            rounds={sessionState.rounds}
            currentRoundIndex={sessionState.currentRoundIndex}
            currentScore={sessionState.score}
            onAnswerSelected={handleAnswerSelected}
            onNextRound={handleNextRound}
            onPause={pauseSession}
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
          replay={sessionReplay}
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
    <SettingsProvider>
      <AppContent />
    </SettingsProvider>
  );
};
