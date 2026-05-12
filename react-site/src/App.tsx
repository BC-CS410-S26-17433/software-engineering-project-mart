import React, { useState } from 'react';
import { StartScreen } from './components/StartScreen';
import { DeckSelectScreen } from './components/DeckSelectScreen';
import { GameplayScreen } from './components/GameplayScreen';
import { ResultsScreen } from './components/ResultsScreen';
import { useSession } from './hooks/useSession';
import { availableDecks } from './utils/spanishDeck';

type AppScreen = 'start' | 'deckSelect' | 'gameplay' | 'results';

export const App: React.FC = () => {
  const [currentScreen, setCurrentScreen] = useState<AppScreen>('start');
  const { sessionState, startSession, addScore, nextRound, resetSession } = useSession();

  const handleStartClick = () => {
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
        <DeckSelectScreen decks={availableDecks} onSelectDeck={(deck) => handleDeckSelect(deck.id)} />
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
