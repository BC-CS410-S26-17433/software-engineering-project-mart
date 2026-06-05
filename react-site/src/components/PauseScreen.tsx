import React from 'react';
import { Button } from './Button';
import { COLORS } from '../theme';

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
          backgroundColor: COLORS.WHITE,
          padding: '40px',
          borderRadius: '12px',
          boxShadow: '0 10px 40px rgba(0, 0, 0, 0.3)',
          textAlign: 'center',
          fontFamily: 'Arial, sans-serif',
        }}
      >
        <h1 style={{ fontSize: '48px', marginBottom: '30px', color: COLORS.TEXT_DARK }}>⏸ PAUSED</h1>
        <p style={{ fontSize: '18px', marginBottom: '40px', color: COLORS.TEXT_MUTED }}>
          Game is paused. Resume to continue playing.
        </p>

        <div style={{ display: 'flex', gap: '20px', justifyContent: 'center' }}>
          <Button variant="success" size="lg" onClick={onResume}>
            Resume
          </Button>
          <Button variant="danger" size="lg" onClick={onQuit}>
            Quit
          </Button>
        </div>
      </div>
    </div>
  );
};
