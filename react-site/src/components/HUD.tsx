import React, { useState, useEffect } from 'react';

interface TimerProps {
  initialSeconds: number;
  onTimeUp: () => void;
}

export const Timer: React.FC<TimerProps> = ({ initialSeconds, onTimeUp }) => {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);

  useEffect(() => {
    if (secondsLeft <= 0) {
      onTimeUp();
      return;
    }

    const timer = setTimeout(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [secondsLeft, onTimeUp]);

  return (
    <div style={{ fontSize: '24px', fontWeight: 'bold', color: secondsLeft <= 5 ? 'red' : 'black' }}>
      ⏱️ {secondsLeft}s
    </div>
  );
};

interface HUDProps {
  round: number;
  totalRounds: number;
  score: number;
  timeLimit: number;
  onTimeUp: () => void;
  streak?: number;
}

export const HUD: React.FC<HUDProps> = ({ round, totalRounds, score, timeLimit, onTimeUp, streak = 0 }) => {
  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '24px',
        padding: '20px',
        backgroundColor: '#f0f0f0',
        borderRadius: '8px',
        marginBottom: '20px',
        fontFamily: 'Arial, sans-serif',
      }}
    >
      <div>
        <strong>Round {round} of {totalRounds}</strong>
      </div>
      <div>
        <strong>Score: {score} pts</strong>
      </div>
      {streak >= 3 && (
        <div style={{ color: '#FF6B35', fontWeight: 'bold' }}>
          🔥 Streak: {streak}
        </div>
      )}
      <Timer initialSeconds={timeLimit} onTimeUp={onTimeUp} />
    </div>
  );
};
