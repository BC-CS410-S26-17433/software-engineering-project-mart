import React, { useState, useRef, useEffect } from 'react';
import { Round } from '../types';
import { calculateScore } from '../utils/scoring';
import { useSettings } from '../contexts/SettingsContext';
import { COLORS } from '../theme';
import { Button } from './Button';

import { HUD } from './HUD';

interface GameplayScreenProps {
  round: Round;
  roundNumber: number; // 1-based for display
  totalRounds: number;
  currentScore: number;
  streak: number;
  isLastRound: boolean;
  onAnswerSelected: (isCorrect: boolean, points: number, selectedAnswer: string | null) => void;
  onNextRound: () => void;
  onPause?: () => void;
  onTimeExpired?: () => void;
  /**
   * When true, the round timer is suspended and keyboard shortcuts are
   * ignored. Wired from the parent so that the PauseScreen overlay
   * actually freezes gameplay instead of just covering it visually.
   */
  isPaused?: boolean;
}

const FALLBACK_IMAGE = '/images/answers/unknown.jpg';

export const GameplayScreen: React.FC<GameplayScreenProps> = ({
  round,
  roundNumber,
  totalRounds,
  currentScore,
  streak,
  isLastRound,
  onAnswerSelected,
  onNextRound,
  onPause,
  onTimeExpired,
  isPaused = false,
}) => {
  const [selectedAnswerIndex, setSelectedAnswerIndex] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [timeoutOccurred, setTimeoutOccurred] = useState(false);
  const roundStartTimeRef = useRef<number>(0);
  const elapsedTimeRef = useRef<number>(0);
  const nextRoundTimeoutRef = useRef<number | null>(null);
  const { settings } = useSettings();

  useEffect(() => {
    roundStartTimeRef.current = Date.now();
    elapsedTimeRef.current = 0;

    const intervalId = window.setInterval(() => {
      elapsedTimeRef.current = (Date.now() - roundStartTimeRef.current) / 1000;
    }, 50);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [roundNumber]);

  useEffect(() => {
    return () => {
      if (nextRoundTimeoutRef.current) {
        window.clearTimeout(nextRoundTimeoutRef.current);
      }
    };
  }, []);

  const handleAnswer = (index: number) => {
    if (answered || timeoutOccurred) return;

    setSelectedAnswerIndex(index);
    setAnswered(true);

    const isCorrect = index === round.correctAnswerIndex;
    const timeSpent = elapsedTimeRef.current;
    const nextStreak = isCorrect ? streak + 1 : 0;

    const scoreResult = calculateScore(
      isCorrect,
      timeSpent,
      nextStreak,
      round.timeLimit,
      settings.difficultyMultiplier,
    );

    onAnswerSelected(isCorrect, scoreResult.totalPoints, round.shuffledAnswers[index]);

    if (nextRoundTimeoutRef.current) {
      window.clearTimeout(nextRoundTimeoutRef.current);
    }

    nextRoundTimeoutRef.current = window.setTimeout(() => {
      handleContinue();
    }, 900);
  };

  const handleTimeUp = () => {
    if (answered || timeoutOccurred) return;
    setTimeoutOccurred(true);
    onAnswerSelected(false, 0, null);
    if (onTimeExpired) {
      onTimeExpired();
    }
  };

  const handleContinue = () => {
    if (nextRoundTimeoutRef.current) {
      window.clearTimeout(nextRoundTimeoutRef.current);
      nextRoundTimeoutRef.current = null;
    }
    setSelectedAnswerIndex(null);
    setAnswered(false);
    setTimeoutOccurred(false);
    onNextRound();
  };

  // Keyboard shortcuts: 1-9 select the matching answer (1-indexed). Space
  // pauses, or advances to the next round if an answer has already been
  // submitted. Ignored while paused, while typing in a field, or once the
  // round has been answered (to avoid clobbering the auto-advance).
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (isPaused) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }

      if (e.key === ' ' || e.code === 'Space') {
        if (answered || timeoutOccurred) {
          e.preventDefault();
          handleContinue();
        } else if (onPause) {
          e.preventDefault();
          onPause();
        }
        return;
      }

      if (e.key >= '1' && e.key <= '9') {
        const idx = Number(e.key) - 1;
        if (idx < round.shuffledAnswers.length && !answered && !timeoutOccurred) {
          e.preventDefault();
          handleAnswer(idx);
        }
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // handleAnswer / handleContinue depend on the same state we already
    // watch, and re-listing them would force the effect to tear down and
    // re-attach the listener every render. Track state explicitly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answered, timeoutOccurred, isPaused, onPause, round.shuffledAnswers.length]);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        padding: '20px',
        fontFamily: 'Arial, sans-serif',
        backgroundColor: COLORS.HUD_BACKGROUND,
        minHeight: '100vh',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'stretch',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '20px',
        }}
      >
        <HUD
          round={roundNumber}
          totalRounds={totalRounds}
          score={currentScore}
          timeLimit={round.timeLimit}
          onTimeUp={handleTimeUp}
          streak={streak}
          isPaused={isPaused}
        />
        {onPause && (
          <Button variant="warning" size="md" onClick={onPause}>
            ⏸ Pause
          </Button>
        )}
      </div>

      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <h1 style={{ fontSize: 'clamp(22px, 5vw, 40px)', marginBottom: '8px', textAlign: 'center' }}>What does "{round.targetWord}" mean?</h1>
        <p style={{ fontSize: 'clamp(14px, 2.5vw, 18px)', color: COLORS.TEXT_MUTED, marginBottom: '20px', textAlign: 'center' }}>
          Select the correct answer from the images.
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: '14px',
            width: '100%',
            maxWidth: '880px',
          }}
        >
          {round.shuffledAnswers.map((answer, index) => (
            <button
              key={index}
              aria-label={`Answer option: ${answer}`}
              onClick={() => handleAnswer(index)}
              disabled={answered || timeoutOccurred}
              style={{
                border:
                  selectedAnswerIndex === index
                    ? (answered || timeoutOccurred) && index === round.correctAnswerIndex
                      ? `3px solid ${COLORS.SUCCESS}`
                      : `3px solid ${COLORS.DANGER}`
                    : '3px solid #c8d2dd',
                borderRadius: '10px',
                padding: '8px',
                backgroundColor: COLORS.WHITE,
                cursor: answered || timeoutOccurred ? 'not-allowed' : 'pointer',
                opacity: answered || timeoutOccurred ? 0.8 : 1,
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <img
                src={round.answerImageUrls[index]}
                alt={answer}
                loading="lazy"
                decoding="async"
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = FALLBACK_IMAGE;
                }}
                style={{
                  width: '100%',
                  height: 'auto',
                  aspectRatio: '4 / 3',
                  borderRadius: '8px',
                  objectFit: 'cover',
                  display: 'block',
                }}
              />
            </button>
          ))}
        </div>

        {selectedAnswerIndex !== null && (answered || timeoutOccurred) && (
          <p style={{ marginTop: '14px', fontSize: '18px', fontWeight: 700, color: COLORS.TEXT_DARK }}>
            {round.shuffledAnswers[selectedAnswerIndex]}
          </p>
        )}

        {timeoutOccurred && (
          <p style={{ color: 'red', fontSize: '18px', marginTop: '20px' }}>⏰ Time's up!</p>
        )}

        {(answered || timeoutOccurred) && (
          <Button
            variant={isLastRound ? 'success' : 'primary'}
            size="md"
            onClick={handleContinue}
            style={{ marginTop: '20px' }}
          >
            {isLastRound ? 'See Results' : 'Next Question'}
          </Button>
        )}
      </div>
    </div>
  );
};
