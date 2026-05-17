import React, { useState, useRef, useEffect } from 'react';
import { Round } from '../types';
import { calculateScore } from '../utils/scoring';
import { useSettings } from '../contexts/SettingsContext';

import { HUD } from './HUD';

interface GameplayScreenProps {
  rounds: Round[];
  currentRoundIndex: number;
  currentScore: number;
  onAnswerSelected: (isCorrect: boolean, points: number, selectedAnswer: string | null) => void;
  onNextRound: () => void;
  onPause?: () => void;
}

export const GameplayScreen: React.FC<GameplayScreenProps> = ({
  rounds,
  currentRoundIndex,
  currentScore,
  onAnswerSelected,
  onNextRound,
  onPause,
}) => {
  const [selectedAnswerIndex, setSelectedAnswerIndex] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [timeoutOccurred, setTimeoutOccurred] = useState(false);
  const [streak, setStreak] = useState(0);
  // eslint-disable-next-line react-hooks/purity
  const roundStartTimeRef = useRef<number>(Date.now());
  const { settings } = useSettings();

  const fallbackImage = '/images/answers/unknown.jpg';

  const round = rounds[currentRoundIndex];

  useEffect(() => {
    roundStartTimeRef.current = Date.now();
  }, [currentRoundIndex]);

  const handleAnswer = (index: number) => {
    if (answered || timeoutOccurred) return;

    setSelectedAnswerIndex(index);
    setAnswered(true);

    const isCorrect = index === round.correctAnswerIndex;
    // eslint-disable-next-line react-hooks/purity
    const timeSpent = (Date.now() - roundStartTimeRef.current) / 1000;
    const newStreak = isCorrect ? streak + 1 : 0;
    setStreak(newStreak);

    const scoreResult = calculateScore(
      isCorrect,
      timeSpent,
      newStreak,
      round.timeLimit,
      settings.difficultyMultiplier
    );

    onAnswerSelected(isCorrect, scoreResult.totalPoints, round.shuffledAnswers[index]);
  };

  const handleTimeUp = () => {
    setTimeoutOccurred(true);
    setStreak(0);
    onAnswerSelected(false, 0, null);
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'stretch', gap: '16px', marginBottom: '20px' }}>
        <HUD
          round={currentRoundIndex + 1}
          totalRounds={rounds.length}
          score={currentScore}
          timeLimit={round.timeLimit}
          onTimeUp={handleTimeUp}
          streak={streak}
        />
        {onPause && (
          <button
            onClick={onPause}
            style={{
              padding: '10px 20px',
              fontSize: '16px',
              backgroundColor: '#FFA500',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: 'bold',
            }}
          >
            ⏸ Pause
          </button>
        )}
      </div>

      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <h1 style={{ fontSize: '40px', marginBottom: '8px' }}>What does "{round.targetWord}" mean?</h1>
        <p style={{ fontSize: '18px', color: '#4a5568', marginBottom: '20px' }}>
          Select the correct answer from the images.
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: '8px',
            maxWidth: '520px',
          }}
        >
          {round.shuffledAnswers.map((answer, index) => (
            <button
              key={index}
              aria-label={`Answer option: ${answer}`}
              onClick={() => handleAnswer(index)}
              disabled={answered || timeoutOccurred}
              style={{
                border:
                  selectedAnswerIndex === index
                    ? (answered || timeoutOccurred) && index === round.correctAnswerIndex
                      ? '3px solid #4CAF50'
                      : '3px solid #f44336'
                    : '3px solid #c8d2dd',
                borderRadius: '10px',
                padding: '8px',
                backgroundColor: '#ffffff',
                cursor: answered || timeoutOccurred ? 'not-allowed' : 'pointer',
                opacity: answered || timeoutOccurred ? 0.8 : 1,
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <img
                src={round.answerImageUrls[index]}
                alt={answer}
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = fallbackImage;
                }}
                style={{
                  width: '220px',
                  height: '170px',
                  borderRadius: '8px',
                  objectFit: 'cover',
                  display: 'block',
                }}
              />
            </button>
          ))}
        </div>

        {selectedAnswerIndex !== null && (answered || timeoutOccurred) && (
          <p style={{ marginTop: '14px', fontSize: '18px', fontWeight: 700, color: '#1f2d3d' }}>
            {round.shuffledAnswers[selectedAnswerIndex]}
          </p>
        )}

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
