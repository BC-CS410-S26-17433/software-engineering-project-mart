import React, { useState, useRef, useEffect } from 'react';
import { Round } from '../types';
import { calculateScore } from '../utils/scoring';
import { useSettings } from '../contexts/SettingsContext';

import { HUD } from './HUD';

interface GameplayScreenProps {
  rounds: Round[];
  currentRoundIndex: number;
  currentScore: number;
  onAnswerSelected: (
    isCorrect: boolean,
    points: number,
    details: { targetWord: string; selectedAnswer: string; correctAnswer: string; timeSpentSeconds: number }
  ) => void;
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
  const [currentAnswerCorrect, setCurrentAnswerCorrect] = useState<boolean | null>(null);
  const [roundOutcomes, setRoundOutcomes] = useState<Record<number, 'correct' | 'incorrect'>>({});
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
    setCurrentAnswerCorrect(isCorrect);
    setRoundOutcomes((previous) => ({
      ...previous,
      [currentRoundIndex]: isCorrect ? 'correct' : 'incorrect',
    }));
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

    onAnswerSelected(isCorrect, scoreResult.totalPoints, {
      targetWord: round.targetWord,
      selectedAnswer: round.shuffledAnswers[index],
      correctAnswer: round.shuffledAnswers[round.correctAnswerIndex],
      timeSpentSeconds: Number(timeSpent.toFixed(1)),
    });
  };

  const handleTimeUp = () => {
    if (timeoutOccurred || answered) {
      return;
    }

    setTimeoutOccurred(true);
    setStreak(0);
    setCurrentAnswerCorrect(false);
    setRoundOutcomes((previous) => ({
      ...previous,
      [currentRoundIndex]: 'incorrect',
    }));
    onAnswerSelected(false, 0, {
      targetWord: round.targetWord,
      selectedAnswer: 'Timed out',
      correctAnswer: round.shuffledAnswers[round.correctAnswerIndex],
      timeSpentSeconds: round.timeLimit,
    });
  };

  const handleContinue = () => {
    setSelectedAnswerIndex(null);
    setAnswered(false);
    setTimeoutOccurred(false);
    setCurrentAnswerCorrect(null);
    onNextRound();
  };

  const getRoundStatus = (index: number): 'completed' | 'correct' | 'incorrect' | 'active' | 'upcoming' => {
    if (index < currentRoundIndex) {
      return roundOutcomes[index] ?? 'completed';
    }

    if (index > currentRoundIndex) {
      return 'upcoming';
    }

    if (!answered && !timeoutOccurred) {
      return 'active';
    }

    if (currentAnswerCorrect === true) {
      return 'correct';
    }

    if (currentAnswerCorrect === false) {
      return 'incorrect';
    }

    return 'active';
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
      <style>
        {`
          @keyframes comboPulse {
            0% { transform: scale(1); opacity: 0.9; }
            100% { transform: scale(1.05); opacity: 1; }
          }
        `}
      </style>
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
        <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }} aria-label="Live progress heatmap">
          {rounds.map((_, index) => {
            const status = getRoundStatus(index);
            const color =
              status === 'completed' || status === 'correct'
                ? '#2ECC71'
                : status === 'incorrect'
                  ? '#f44336'
                  : status === 'active'
                    ? '#4A90D9'
                    : '#c8d2dd';
            return (
              <span
                key={index}
                aria-label={`Round ${index + 1} status: ${status}`}
                title={`Round ${index + 1}: ${status}`}
                style={{
                  width: '18px',
                  height: '18px',
                  borderRadius: '4px',
                  backgroundColor: color,
                  display: 'inline-block',
                }}
              />
            );
          })}
        </div>

        {answered && currentAnswerCorrect && streak >= 3 && (
          <div
            style={{
              marginBottom: '12px',
              padding: '8px 14px',
              borderRadius: '999px',
              backgroundColor: '#ffd166',
              color: '#1f2d3d',
              fontWeight: 700,
              animation: 'comboPulse 0.8s ease-in-out infinite alternate',
            }}
          >
            🔥 Combo x{streak}! Streak bonus activated.
          </div>
        )}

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
