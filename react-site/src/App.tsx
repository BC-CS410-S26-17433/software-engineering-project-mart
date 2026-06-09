import React, { useCallback, useEffect } from 'react';
import { StartScreen } from './components/StartScreen';
import { DeckSelectScreen } from './components/DeckSelectScreen';
import { GameplayScreen } from './components/GameplayScreen';
import { ResultsScreen } from './components/ResultsScreen';
import { PauseScreen } from './components/PauseScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { AuthScreen } from './components/AuthScreen';
import { AccountHeader } from './components/AccountHeader';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SettingsProvider, useSettings } from './contexts/SettingsContext';
import { AuthProvider } from './contexts/AuthContext';
import { NavigationProvider, useNavigation } from './contexts/NavigationContext';
import { DeckCatalogProvider, useDeckCatalog } from './contexts/DeckCatalogContext';
import { GameSessionProvider, useGameSession } from './contexts/GameSessionContext';

const AppContent: React.FC = () => {
  const { currentScreen, goToStart, goToAuth, goToDeckSelect, goToSettings } = useNavigation();
  const { decks, isLoading: isDecksLoading, error: deckLoadError, ensureLoaded, reload: reloadDecks } = useDeckCatalog();
  const {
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
    clear: clearSession,
  } = useGameSession();
  const { loadSettings } = useSettings();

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
      startForDeck(selectedDeck);
    }
  };

  // Logging out should drop any in-progress session and return the user
  // to the login page so they can sign in as a different account or as
  // a guest.
  const handleLogOut = useCallback(() => {
    clearSession();
    goToAuth();
  }, [clearSession, goToAuth]);

  const showAccountHeader =
    currentScreen === 'start' ||
    currentScreen === 'deckSelect' ||
    currentScreen === 'settings' ||
    currentScreen === 'results';

  return (
    <>
      {showAccountHeader && (
        <AccountHeader onSignInClick={goToAuth} onLogOut={handleLogOut} />
      )}

      {currentScreen === 'start' && <StartScreen onStart={handleStartClick} />}

      {currentScreen === 'auth' && <AuthScreen onContinue={goToStart} />}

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
            isLastRound={isLastRound}
            onAnswerSelected={answer}
            onNextRound={advance}
            onPause={pause}
            onTimeExpired={endByTimeout}
          />
          {sessionState.isPaused && <PauseScreen onResume={resume} onQuit={quit} />}
        </>
      )}

      {currentScreen === 'results' && (
        <ResultsScreen
          finalScore={sessionState.score}
          totalQuestions={sessionState.rounds.length}
          masteredCount={resultStats.masteredCount}
          reviewCount={resultStats.reviewCount}
          highScore={resultStats.highScore}
          bestStreak={bestStreak}
          isNewHighScore={sessionState.score > previousHighScore && previousHighScore > 0}
          roundResults={sessionState.roundResults}
          onPlayAgain={restart}
        />
      )}

      {currentScreen === 'settings' && <SettingsScreen onClose={goToDeckSelect} />}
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
              <GameSessionProvider>
                <AppContent />
              </GameSessionProvider>
            </DeckCatalogProvider>
          </NavigationProvider>
        </SettingsProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
};
