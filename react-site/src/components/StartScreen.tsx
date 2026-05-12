import React from 'react';

interface StartScreenProps {
  onStart: () => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({ onStart }) => {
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
      <h1 style={{ fontSize: '48px', marginBottom: '20px' }}>🎓 LinguaPlay</h1>
      <p style={{ fontSize: '20px', marginBottom: '30px' }}>Learn Spanish Vocabulary</p>
      <button
        onClick={onStart}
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
        Start Learning
      </button>
    </div>
  );
};
