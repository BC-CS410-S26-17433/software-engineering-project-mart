import React, { useState } from 'react';
import { ScreenContainer } from './ScreenContainer';
import { Button } from './Button';

interface StartScreenProps {
  onStart: () => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({ onStart }) => {
  const [showHelp, setShowHelp] = useState(false);

  return (
    <ScreenContainer style={{ height: '100vh' }}>
      <h1 style={{ fontSize: '48px', marginBottom: '20px' }}>🎓 LinguaPlay</h1>
      <Button variant="success" size="lg" onClick={onStart}>
        Start Learning
      </Button>
      <Button
        variant="secondary"
        size="md"
        style={{ marginTop: '16px' }}
        onClick={() => setShowHelp(true)}
      >
        How to Play
      </Button>

      {showHelp && (
        <div
          role="dialog"
          aria-labelledby="how-to-play-title"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.55)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '24px',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '680px',
              backgroundColor: '#ffffff',
              color: '#111111',
              borderRadius: '18px',
              boxShadow: '0 18px 40px rgba(0, 0, 0, 0.25)',
              padding: '28px',
            }}
          >
            <h2 id="how-to-play-title" style={{ marginTop: 0, marginBottom: '16px' }}>
              How to Play
            </h2>
            <p style={{ lineHeight: 1.6, marginBottom: '16px' }}>
              Learn a new language by selecting a deck and answering questions based on the prompts.
            </p>
            <ul style={{ lineHeight: 1.6, marginBottom: '24px', paddingLeft: '20px' }}>
              <li>Choose the deck you want to practice.</li>
              <li>Read the prompt and select the matching answer.</li>
              <li>Each correct response earns points and helps you build a streak.</li>
              <li>Finish the deck to see your score and progress.</li>
            </ul>
            <Button variant="primary" size="md" onClick={() => setShowHelp(false)}>
              Close
            </Button>
          </div>
        </div>
      )}
    </ScreenContainer>
  );
};
