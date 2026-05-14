import React from 'react';
import { RoundReplayEntry } from '../types';

interface ResultsScreenProps {
  finalScore: number;
  totalQuestions: number;
  masteredCount?: number;
  reviewCount?: number;
  highScore?: number;
  bestStreak?: number;
  isNewHighScore?: boolean;
  replay?: RoundReplayEntry[];
  onPlayAgain: () => void;
}

export const ResultsScreen: React.FC<ResultsScreenProps> = ({
  finalScore,
  totalQuestions,
  masteredCount = 0,
  reviewCount = 0,
  highScore = 0,
  bestStreak = 0,
  isNewHighScore = false,
  replay = [],
  onPlayAgain,
}) => {
  const percentageCorrect = totalQuestions > 0 ? Math.min(100, Math.round((finalScore / (totalQuestions * 100)) * 100)) : 0;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        backgroundColor: '#4A90D9',
        color: 'white',
        fontFamily: 'Arial, sans-serif',
        padding: '20px',
      }}
    >
      <h1 style={{ fontSize: '48px', marginBottom: '20px' }}>🎉 Session Complete!</h1>

      {isNewHighScore && (
        <div
          style={{
            backgroundColor: '#FFD700',
            color: '#1f2d3d',
            padding: '8px 24px',
            borderRadius: '20px',
            fontWeight: 'bold',
            fontSize: '18px',
            marginBottom: '16px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
          }}
        >
          ⭐ NEW HIGH SCORE!
        </div>
      )}

      <div style={{ fontSize: '64px', fontWeight: 'bold', marginBottom: '20px' }}>{finalScore}</div>
      <p style={{ fontSize: '24px', marginBottom: '10px' }}>Total Points</p>
      <p style={{ fontSize: '20px', marginBottom: '40px' }}>
        Accuracy: {percentageCorrect}% ({finalScore} / {totalQuestions * 100})
      </p>

      {/* Progress Stats */}
      <div
        style={{
          backgroundColor: 'rgba(255, 255, 255, 0.15)',
          padding: '20px 40px',
          borderRadius: '8px',
          marginBottom: '40px',
          textAlign: 'center',
          minWidth: '240px',
        }}
      >
        {bestStreak > 0 && (
          <p style={{ fontSize: '18px', marginBottom: '10px' }}>
            🔥 <strong>Best Streak:</strong> {bestStreak}
          </p>
        )}
        <p style={{ fontSize: '16px', marginBottom: '10px' }}>
          ✅ <strong>Mastered:</strong> {masteredCount}
        </p>
        <p style={{ fontSize: '16px', marginBottom: '10px' }}>
          🔄 <strong>Needs Review:</strong> {reviewCount}
        </p>
        {highScore > 0 && (
          <p style={{ fontSize: '16px', marginBottom: '0px' }}>
            ⭐ <strong>High Score:</strong> {highScore}
          </p>
        )}
      </div>

      {replay.length > 0 && (
        <div
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.2)',
            padding: '16px 20px',
            borderRadius: '8px',
            marginBottom: '32px',
            width: 'min(760px, 90vw)',
            maxHeight: '220px',
            overflowY: 'auto',
          }}
        >
          <p style={{ fontSize: '18px', fontWeight: 700, marginBottom: '12px' }}>Session Replay Summary</p>
          {replay.map((entry) => (
            <p
              key={`${entry.roundNumber}-${entry.targetWord}`}
              aria-label={`Round ${entry.roundNumber}: ${entry.targetWord}, answered ${entry.selectedAnswer}, ${
                entry.isCorrect ? 'correct' : `correct: ${entry.correctAnswer}`
              }, ${entry.timeSpentSeconds.toFixed(1)} seconds, ${entry.pointsEarned} points`}
              style={{ margin: '0 0 8px 0', fontSize: '15px' }}
            >
              #{entry.roundNumber} {entry.targetWord} → {entry.selectedAnswer} ({entry.timeSpentSeconds.toFixed(1)}s,{' '}
              {entry.pointsEarned} pts, {entry.isCorrect ? 'correct' : `correct: ${entry.correctAnswer}`})
            </p>
          ))}
        </div>
      )}

      <button
        onClick={onPlayAgain}
        style={{
          padding: '15px 40px',
          fontSize: '20px',
          backgroundColor: '#2ECC71',
          color: 'white',
          border: 'none',
          borderRadius: '8px',
          cursor: 'pointer',
          fontWeight: 'bold',
        }}
      >
        Play Again
      </button>
    </div>
  );
};
