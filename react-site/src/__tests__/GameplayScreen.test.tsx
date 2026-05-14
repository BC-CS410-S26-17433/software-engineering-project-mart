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
  {
    cardId: 'c3',
    targetWord: 'libro',
    targetPronunciation: 'LEE-broh',
    shuffledAnswers: ['book', 'pen'],
    answerImageUrls: ['/images/answers/book.jpg', '/images/answers/pen.jpg'],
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
        rounds={rounds}
        currentRoundIndex={0}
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
        rounds={rounds}
        currentRoundIndex={0}
        currentScore={0}
        onAnswerSelected={onAnswer}
        onNextRound={() => {}}
      />
    );
    fireEvent.click(screen.getByLabelText(/Answer option: house/));
    expect(onAnswer).toHaveBeenCalled();
    const [isCorrect, points, details] = onAnswer.mock.calls[0];
    expect(isCorrect).toBe(true);
    expect(points).toBeGreaterThan(0);
    expect(details).toMatchObject({
      targetWord: 'casa',
      selectedAnswer: 'house',
      correctAnswer: 'house',
    });
  });

  it('calls onAnswerSelected with isCorrect=false on wrong answer and ignores subsequent clicks', () => {
    const onAnswer = vi.fn();
    wrap(
      <GameplayScreen
        rounds={rounds}
        currentRoundIndex={0}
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

  it('shows "Next Question" when there are more rounds', () => {
    wrap(
      <GameplayScreen
        rounds={rounds}
        currentRoundIndex={0}
        currentScore={0}
        onAnswerSelected={() => {}}
        onNextRound={() => {}}
      />
    );
    fireEvent.click(screen.getByLabelText(/Answer option: house/));
    expect(screen.getByRole('button', { name: /next question/i })).toBeInTheDocument();
  });

  it('shows "See Results" on the last round and triggers onNextRound', () => {
    const onNext = vi.fn();
    wrap(
      <GameplayScreen
        rounds={rounds}
        currentRoundIndex={rounds.length - 1}
        currentScore={0}
        onAnswerSelected={() => {}}
        onNextRound={onNext}
      />
    );
    fireEvent.click(screen.getByLabelText(/Answer option: book/));
    const continueBtn = screen.getByRole('button', { name: /see results/i });
    fireEvent.click(continueBtn);
    expect(onNext).toHaveBeenCalled();
  });

  it('handles timeout and ignores answer clicks afterward', () => {
    const onAnswer = vi.fn();
    wrap(
      <GameplayScreen
        rounds={rounds}
        currentRoundIndex={0}
        currentScore={0}
        onAnswerSelected={onAnswer}
        onNextRound={() => {}}
      />
    );
    // Advance timer past timeLimit (30s) to trigger onTimeUp
    for (let i = 0; i < 31; i++) {
      act(() => void vi.advanceTimersByTime(1000));
    }
    expect(onAnswer).toHaveBeenCalledWith(
      false,
      0,
      expect.objectContaining({
        targetWord: 'casa',
        selectedAnswer: 'Timed out',
      })
    );
    expect(screen.getByText(/Time's up/)).toBeInTheDocument();
    onAnswer.mockClear();
    fireEvent.click(screen.getByLabelText(/Answer option: house/));
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it('renders the Pause button only when onPause is provided', () => {
    const onPause = vi.fn();
    const { rerender } = wrap(
      <GameplayScreen
        rounds={rounds}
        currentRoundIndex={0}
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
          rounds={rounds}
          currentRoundIndex={0}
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
        rounds={rounds}
        currentRoundIndex={0}
        currentScore={0}
        onAnswerSelected={() => {}}
        onNextRound={() => {}}
      />
    );
    const img = screen.getByAltText('house') as HTMLImageElement;
    fireEvent.error(img);
    expect(img.src).toContain('/images/answers/unknown.jpg');
  });

  it('shows live progress heatmap statuses', () => {
    wrap(
      <GameplayScreen
        rounds={rounds}
        currentRoundIndex={0}
        currentScore={0}
        onAnswerSelected={() => {}}
        onNextRound={() => {}}
      />
    );
    expect(screen.getByLabelText(/Live progress heatmap/i)).toBeInTheDocument();
    expect(screen.getByLabelText('Round 1 status: active')).toBeInTheDocument();
    expect(screen.getByLabelText('Round 2 status: upcoming')).toBeInTheDocument();
  });

  it('updates current heatmap status to correct after answering correctly', () => {
    wrap(
      <GameplayScreen
        rounds={rounds}
        currentRoundIndex={0}
        currentScore={0}
        onAnswerSelected={() => {}}
        onNextRound={() => {}}
      />
    );
    fireEvent.click(screen.getByLabelText(/Answer option: house/));
    expect(screen.getByLabelText('Round 1 status: correct')).toBeInTheDocument();
  });
});
