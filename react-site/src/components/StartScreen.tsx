import React from 'react';
import { ScreenContainer } from './ScreenContainer';
import { Button } from './Button';

interface StartScreenProps {
  onStart: () => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({ onStart }) => {
  return (
    <ScreenContainer style={{ height: '100vh' }}>
      <h1 style={{ fontSize: '48px', marginBottom: '20px' }}>🎓 LinguaPlay</h1>
      <Button variant="success" size="lg" onClick={onStart}>
        Start Learning
      </Button>
    </ScreenContainer>
  );
};
