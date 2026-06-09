import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { GameplayScreen } from '../components/GameplayScreen';
import { Round } from '../types';
import { SettingsProvider } from '../contexts/SettingsContext';

const wrap = (ui: React.ReactNode) =>
  render(<SettingsProvider>{ui}</SettingsProvider>);

const rounds: Round[] = [
  {
    cardId: 'c1',
    targetWord: 'casa',
    targetPronunciation: 'KAH-sah',
    shuffledAnswers: ['house', 'car'],
    answerImageUrls: ['/images/answers/house.jpg', '/images/answers/car.jpg'],
    correctAnswerIndex: 0,
    timeLimit: 30,
  },
  {
    cardId: 'c2',
    targetWord: 'perro',
    targetPronunciation: 'PEH-roh',
    shuffledAnswers: ['dog', 'cat'],
    answerImageUrls: ['/images/answers/dog.jpg', '/images/answers/cat.jpg'],
    correctAnswerIndex: 0,
    timeLimit: 30,
  },
];

describe('GameplayScreen', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders the question and two answer buttons', () => {
    wrap(
      <GameplayScreen
        round={rounds[0]}
        roundNumber={1}
        totalRounds={rounds.length}
        streak={0}
        isLastRound={false}
        currentScore={0}
        onAnswerSelected={() => {}}
        onNextRound={() => {}}
      />
    );
    expect(screen.getByText(/What does "casa" mean/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Answer option: house/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Answer option: car/)).toBeInTheDocument();
  });

  it('calls onAnswerSelected with isCorrect=true and points>0 on correct answer', () => {
    const onAnswer = vi.fn();
    wrap(
      <GameplayScreen
        round={rounds[0]}
        roundNumber={1}
        totalRounds={rounds.length}
        streak={0}
        isLastRound={false}
        currentScore={0}
        onAnswerSelected={onAnswer}
        onNextRound={() => {}}
      />
    );
    fireEvent.click(screen.getByLabelText(/Answer option: house/));
    expect(onAnswer).toHaveBeenCalled();
    const [isCorrect, points] = onAnswer.mock.calls[0];
    expect(isCorrect).toBe(true);
    expect(points).toBeGreaterThan(0);
  });

  it('calls onAnswerSelected with isCorrect=false on wrong answer and ignores subsequent clicks', () => {
    const onAnswer = vi.fn();
    wrap(
      <GameplayScreen
        round={rounds[0]}
        roundNumber={1}
        totalRounds={rounds.length}
        streak={0}
        isLastRound={false}
        currentScore={0}
        onAnswerSelected={onAnswer}
        onNextRound={() => {}}
      />
    );
    fireEvent.click(screen.getByLabelText(/Answer option: car/));
    fireEvent.click(screen.getByLabelText(/Answer option: house/));
    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer.mock.calls[0][0]).toBe(false);
  });

  it('shows a Next Question button after answering a non-final round', () => {
    wrap(
      <GameplayScreen
        round={rounds[0]}
        roundNumber={1}
        totalRounds={rounds.length}
        streak={0}
        isLastRound={false}
        currentScore={0}
        onAnswerSelected={() => {}}
        onNextRound={() => {}}
      />
    );
    fireEvent.click(screen.getByLabelText(/Answer option: house/));
    expect(screen.getByRole('button', { name: /next question/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /see results/i })).not.toBeInTheDocument();
  });

  it('automatically advances to the next round after answering', () => {
    const onAnswer = vi.fn();
    const onNext = vi.fn();
    wrap(
      <GameplayScreen
        round={rounds[0]}
        roundNumber={1}
        totalRounds={rounds.length}
        streak={0}
        isLastRound={false}
        currentScore={0}
        onAnswerSelected={onAnswer}
        onNextRound={onNext}
      />
    );

    fireEvent.click(screen.getByLabelText(/Answer option: house/));
    expect(onAnswer).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(900);
    });

    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it('shows a See Results button on the last round and auto-advances after timeout', () => {
    const onNext = vi.fn();
    wrap(
      <GameplayScreen
        round={rounds[1]}
        roundNumber={2}
        totalRounds={rounds.length}
        streak={0}
        isLastRound={true}
        currentScore={0}
        onAnswerSelected={() => {}}
        onNextRound={onNext}
      />
    );
    fireEvent.click(screen.getByLabelText(/Answer option: dog/));
    expect(screen.getByRole('button', { name: /see results/i })).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(900);
    });
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it('handles timeout and ignores answer clicks afterward', () => {
    const onAnswer = vi.fn();
    wrap(
      <GameplayScreen
        round={rounds[0]}
        roundNumber={1}
        totalRounds={rounds.length}
        streak={0}
        isLastRound={false}
        currentScore={0}
        onAnswerSelected={onAnswer}
        onNextRound={() => {}}
      />
    );
    // Advance timer past timeLimit (30s) to trigger onTimeUp
    for (let i = 0; i < 31; i++) {
      act(() => void vi.advanceTimersByTime(1000));
    }
    expect(onAnswer).toHaveBeenCalledWith(false, 0, null);
    expect(screen.getByText(/Time's up/)).toBeInTheDocument();
    onAnswer.mockClear();
    fireEvent.click(screen.getByLabelText(/Answer option: house/));
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it('renders the Pause button only when onPause is provided', () => {
    const onPause = vi.fn();
    const { rerender } = wrap(
      <GameplayScreen
        round={rounds[0]}
        roundNumber={1}
        totalRounds={rounds.length}
        streak={0}
        isLastRound={false}
        currentScore={0}
        onAnswerSelected={() => {}}
        onNextRound={() => {}}
        onPause={onPause}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /pause/i }));
    expect(onPause).toHaveBeenCalled();

    rerender(
      <SettingsProvider>
        <GameplayScreen
          round={rounds[0]}
          roundNumber={1}
          totalRounds={rounds.length}
          streak={0}
          isLastRound={false}
          currentScore={0}
          onAnswerSelected={() => {}}
          onNextRound={() => {}}
        />
      </SettingsProvider>
    );
    expect(screen.queryByRole('button', { name: /pause/i })).not.toBeInTheDocument();
  });

  it('falls back to unknown image when answer image fails to load', () => {
    wrap(
      <GameplayScreen
        round={rounds[0]}
        roundNumber={1}
        totalRounds={rounds.length}
        streak={0}
        isLastRound={false}
        currentScore={0}
        onAnswerSelected={() => {}}
        onNextRound={() => {}}
      />
    );
    const img = screen.getByAltText('house') as HTMLImageElement;
    fireEvent.error(img);
    expect(img.src).toContain('/images/answers/unknown.jpg');
  });
});
