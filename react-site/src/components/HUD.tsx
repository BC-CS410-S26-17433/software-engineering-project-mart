import React, { useState, useEffect } from 'react';

interface TimerProps {
  initialSeconds: number;
  onTimeUp: () => void;
  /**
   * When true, the countdown is suspended. The displayed value freezes
   * and `onTimeUp` is not invoked until the timer is unpaused.
   */
  isPaused?: boolean;
}

// Keyframes are injected once into the document head so the pulse animation
// works without a stylesheet (inline-style sites can't declare @keyframes).
const TIMER_PULSE_STYLE_ID = 'linguaplay-timer-pulse';
function ensureTimerPulseStyle(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById(TIMER_PULSE_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = TIMER_PULSE_STYLE_ID;
  style.textContent = `
@keyframes linguaplay-timer-pulse {
  0%   { transform: scale(1);    opacity: 1;   }
  50%  { transform: scale(1.15); opacity: 0.7; }
  100% { transform: scale(1);    opacity: 1;   }
}
`;
  document.head.appendChild(style);
}

export const Timer: React.FC<TimerProps> = ({ initialSeconds, onTimeUp, isPaused = false }) => {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);

  useEffect(() => {
    ensureTimerPulseStyle();
  }, []);

  useEffect(() => {
    if (isPaused) return;
    if (secondsLeft <= 0) {
      onTimeUp();
      return;
    }

    const timer = setTimeout(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [secondsLeft, onTimeUp, isPaused]);

  const isWarning = secondsLeft <= 5 && secondsLeft > 0 && !isPaused;

  return (
    <div
      style={{
        fontSize: '24px',
        fontWeight: 'bold',
        color: isWarning ? 'red' : 'black',
        display: 'inline-block',
        animation: isWarning ? 'linguaplay-timer-pulse 1s ease-in-out infinite' : undefined,
      }}
    >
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
  isPaused?: boolean;
}

export const HUD: React.FC<HUDProps> = ({
  round,
  totalRounds,
  score,
  timeLimit,
  onTimeUp,
  streak = 0,
  isPaused = false,
}) => {
  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px 24px',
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
      <Timer key={timeLimit} initialSeconds={timeLimit} onTimeUp={onTimeUp} isPaused={isPaused} />
    </div>
  );
};
