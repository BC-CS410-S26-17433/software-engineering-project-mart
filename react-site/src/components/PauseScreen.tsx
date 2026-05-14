import React from 'react';

interface PauseScreenProps {
  onResume: () => void;
  onQuit: () => void;
}

export const PauseScreen: React.FC<PauseScreenProps> = ({ onResume, onQuit }) => {
  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1000,
      }}
    >
      <div
        style={{
          backgroundColor: 'white',
          padding: '40px',
          borderRadius: '12px',
          boxShadow: '0 10px 40px rgba(0, 0, 0, 0.3)',
          textAlign: 'center',
          fontFamily: 'Arial, sans-serif',
        }}
      >
        <h1 style={{ fontSize: '48px', marginBottom: '30px', color: '#333' }}>⏸ PAUSED</h1>
        <p style={{ fontSize: '18px', marginBottom: '40px', color: '#666' }}>
          Game is paused. Resume to continue playing.
        </p>

        <div style={{ display: 'flex', gap: '20px', justifyContent: 'center' }}>
          <button
            onClick={onResume}
            style={{
              padding: '15px 40px',
              fontSize: '18px',
              backgroundColor: '#2ECC71',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: 'bold',
              transition: 'background-color 0.2s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#27AE60')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#2ECC71')}
          >
            Resume
          </button>

          <button
            onClick={onQuit}
            style={{
              padding: '15px 40px',
              fontSize: '18px',
              backgroundColor: '#E74C3C',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: 'bold',
              transition: 'background-color 0.2s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#C0392B')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#E74C3C')}
          >
            Quit
          </button>
        </div>
      </div>
    </div>
  );
};
