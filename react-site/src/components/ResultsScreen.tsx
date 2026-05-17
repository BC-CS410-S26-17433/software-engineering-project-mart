import React from 'react';
import { RoundResult } from '../types';

interface ResultsScreenProps {
  finalScore: number;
  totalQuestions: number;
  masteredCount?: number;
  reviewCount?: number;
  highScore?: number;
  bestStreak?: number;
  isNewHighScore?: boolean;
  roundResults?: RoundResult[];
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
  roundResults = [],
  onPlayAgain,
}) => {
  const percentageCorrect = totalQuestions > 0 ? Math.min(100, Math.round((finalScore / (totalQuestions * 100)) * 100)) : 0;
  const correctResults = roundResults.filter((r) => r.isCorrect);
  const incorrectResults = roundResults.filter((r) => !r.isCorrect);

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

      {roundResults.length > 0 && (
        <section
          aria-label="Answer review"
          style={{
            marginTop: '40px',
            width: '100%',
            maxWidth: '720px',
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: '20px',
          }}
        >
          <div
            style={{
              backgroundColor: 'rgba(46, 204, 113, 0.18)',
              border: '1px solid rgba(255,255,255,0.25)',
              borderRadius: '8px',
              padding: '16px 20px',
            }}
          >
            <h2 style={{ fontSize: '20px', marginTop: 0, marginBottom: '12px' }}>
              ✅ Got Right ({correctResults.length})
            </h2>
            {correctResults.length === 0 ? (
              <p style={{ fontSize: '14px', opacity: 0.85, margin: 0 }}>None this round.</p>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {correctResults.map((r, i) => (
                  <li
                    key={`${r.cardId}-${i}`}
                    style={{ fontSize: '15px', marginBottom: '6px', lineHeight: 1.4 }}
                  >
                    <strong>{r.targetWord}</strong> &rarr; {r.correctAnswer}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div
            style={{
              backgroundColor: 'rgba(231, 76, 60, 0.18)',
              border: '1px solid rgba(255,255,255,0.25)',
              borderRadius: '8px',
              padding: '16px 20px',
            }}
          >
            <h2 style={{ fontSize: '20px', marginTop: 0, marginBottom: '12px' }}>
              ❌ Needs Review ({incorrectResults.length})
            </h2>
            {incorrectResults.length === 0 ? (
              <p style={{ fontSize: '14px', opacity: 0.85, margin: 0 }}>Perfect round!</p>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {incorrectResults.map((r, i) => (
                  <li
                    key={`${r.cardId}-${i}`}
                    style={{ fontSize: '15px', marginBottom: '8px', lineHeight: 1.4 }}
                  >
                    <div>
                      <strong>{r.targetWord}</strong> &rarr; {r.correctAnswer}
                    </div>
                    <div style={{ fontSize: '13px', opacity: 0.9 }}>
                      Your answer: {r.selectedAnswer ?? '⏰ no answer'}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
