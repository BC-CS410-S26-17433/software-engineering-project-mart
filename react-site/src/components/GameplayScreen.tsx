import React, { useState } from 'react';
import { Round } from '../types';
import { calculateScore } from '../utils/scoring';
import { HUD } from './HUD';
import { AnswerCard } from './AnswerCard';

interface GameplayScreenProps {
  rounds: Round[];
  currentRoundIndex: number;
  currentScore: number;
  onAnswerSelected: (isCorrect: boolean, points: number) => void;
  onNextRound: () => void;
}

export const GameplayScreen: React.FC<GameplayScreenProps> = ({
  rounds,
  currentRoundIndex,
  currentScore,
  onAnswerSelected,
  onNextRound,
}) => {
  const [selectedAnswerIndex, setSelectedAnswerIndex] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [timeoutOccurred, setTimeoutOccurred] = useState(false);

  const round = rounds[currentRoundIndex];

  const handleAnswer = (index: number) => {
    if (answered || timeoutOccurred) return;

    setSelectedAnswerIndex(index);
    setAnswered(true);

    const isCorrect = index === round.correctAnswerIndex;
    const scoreResult = calculateScore(isCorrect, 5, 1); // Simplified for demo

    onAnswerSelected(isCorrect, scoreResult.totalPoints);
  };

  const handleTimeUp = () => {
    setTimeoutOccurred(true);
    onAnswerSelected(false, 0);
  };

  const handleContinue = () => {
    setSelectedAnswerIndex(null);
    setAnswered(false);
    setTimeoutOccurred(false);
    onNextRound();
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        padding: '20px',
        fontFamily: 'Arial, sans-serif',
        backgroundColor: '#f9f9f9',
        minHeight: '100vh',
      }}
    >
      <HUD
        round={currentRoundIndex + 1}
        totalRounds={rounds.length}
        score={currentScore}
        timeLimit={round.timeLimit}
        onTimeUp={handleTimeUp}
      />

      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <h1 style={{ fontSize: '40px', marginBottom: '10px' }}>What does "{round.targetWord}" mean?</h1>
        <p style={{ fontSize: '18px', color: '#666', marginBottom: '30px' }}>
          ({round.targetPronunciation})
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: '10px',
            maxWidth: '500px',
          }}
        >
          {round.shuffledAnswers.map((answer, index) => (
            <AnswerCard
              key={index}
              answer={answer}
              isSelected={selectedAnswerIndex === index}
              isCorrect={index === round.correctAnswerIndex}
              isRevealed={answered || timeoutOccurred}
              onClick={() => handleAnswer(index)}
              disabled={answered || timeoutOccurred}
            />
          ))}
        </div>

        {timeoutOccurred && <p style={{ color: 'red', fontSize: '18px', marginTop: '20px' }}>⏰ Time's up!</p>}

        {(answered || timeoutOccurred) && (
          <button
            onClick={handleContinue}
            style={{
              marginTop: '30px',
              padding: '15px 40px',
              fontSize: '18px',
              backgroundColor: '#4A90D9',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: 'bold',
            }}
          >
            {currentRoundIndex < rounds.length - 1 ? 'Next Question' : 'See Results'}
          </button>
        )}
      </div>
    </div>
  );
};
