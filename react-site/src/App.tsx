import React, { useCallback, useState } from 'react';
import { StartScreen } from './components/StartScreen';
import { DeckSelectScreen } from './components/DeckSelectScreen';
import { GameplayScreen } from './components/GameplayScreen';
import { ResultsScreen } from './components/ResultsScreen';
import { useSession } from './hooks/useSession';
import { Deck } from './types';
import { DeckRepositoryError, loadDecksFromManifest } from './data/deckRepository';

type AppScreen = 'start' | 'deckSelect' | 'gameplay' | 'results';

export const App: React.FC = () => {
  const [currentScreen, setCurrentScreen] = useState<AppScreen>('start');
  const [availableDecks, setAvailableDecks] = useState<Deck[]>([]);
  const [deckLoadError, setDeckLoadError] = useState<string | null>(null);
  const [isDecksLoading, setIsDecksLoading] = useState(false);
  const { sessionState, startSession, addScore, nextRound, resetSession } = useSession();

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
      startSession(selectedDeck);
      setCurrentScreen('gameplay');
    }
  };

  const handleAnswerSelected = (isCorrect: boolean, points: number) => {
    if (isCorrect || points > 0) {
      addScore(points);
    }
  };

  const handleNextRound = () => {
    const isLastRound = sessionState.currentRoundIndex >= sessionState.rounds.length - 1;
    nextRound();
    if (isLastRound) {
      setCurrentScreen('results');
    }
  };

  const handlePlayAgain = () => {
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
            <DeckSelectScreen decks={availableDecks} onSelectDeck={(deck) => handleDeckSelect(deck.id)} />
          )}
        </>
      )}

      {currentScreen === 'gameplay' && sessionState.currentDeck && (
        <GameplayScreen
          rounds={sessionState.rounds}
          currentRoundIndex={sessionState.currentRoundIndex}
          currentScore={sessionState.score}
          onAnswerSelected={handleAnswerSelected}
          onNextRound={handleNextRound}
        />
      )}

      {currentScreen === 'results' && (
        <ResultsScreen
          finalScore={sessionState.score}
          totalQuestions={sessionState.rounds.length}
          onPlayAgain={handlePlayAgain}
        />
      )}
    </>
  );
};
