import React from 'react';

interface ResultsScreenProps {
  finalScore: number;
  totalQuestions: number;
  onPlayAgain: () => void;
}

export const ResultsScreen: React.FC<ResultsScreenProps> = ({
  finalScore,
  totalQuestions,
  onPlayAgain,
}) => {
  const percentageCorrect = totalQuestions > 0 ? Math.round((finalScore / (totalQuestions * 100)) * 100) : 0;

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
      }}
    >
      <h1 style={{ fontSize: '48px', marginBottom: '20px' }}>🎉 Session Complete!</h1>
      <div style={{ fontSize: '64px', fontWeight: 'bold', marginBottom: '20px' }}>{finalScore}</div>
      <p style={{ fontSize: '24px', marginBottom: '10px' }}>Total Points</p>
      <p style={{ fontSize: '20px', marginBottom: '40px' }}>
        Accuracy: {percentageCorrect}% ({finalScore} / {totalQuestions * 100})
      </p>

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
