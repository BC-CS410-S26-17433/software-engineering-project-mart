import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ResultsScreen } from '../components/ResultsScreen';

describe('ResultsScreen', () => {
  it('renders zero accuracy when totalQuestions is 0', () => {
    render(
      <ResultsScreen finalScore={0} totalQuestions={0} onPlayAgain={() => {}} />
    );
    expect(screen.getByText(/Accuracy: 0%/)).toBeInTheDocument();
  });

  it('renders accuracy as a clamped percentage', () => {
    render(
      <ResultsScreen finalScore={500} totalQuestions={5} onPlayAgain={() => {}} />
    );
    // 500/(5*100) = 100%
    expect(screen.getByText(/Accuracy: 100%/)).toBeInTheDocument();
  });

  it('shows new high score badge when isNewHighScore', () => {
    render(
      <ResultsScreen
        finalScore={300}
        totalQuestions={3}
        isNewHighScore
        onPlayAgain={() => {}}
      />
    );
    expect(screen.getByText(/NEW HIGH SCORE/)).toBeInTheDocument();
  });

  it('hides high score line when 0 and shows when greater than 0', () => {
    const { rerender } = render(
      <ResultsScreen finalScore={100} totalQuestions={2} highScore={0} onPlayAgain={() => {}} />
    );
    expect(screen.queryByText(/High Score:/)).not.toBeInTheDocument();
    rerender(
      <ResultsScreen finalScore={100} totalQuestions={2} highScore={250} onPlayAgain={() => {}} />
    );
    expect(screen.getByText(/High Score:/)).toBeInTheDocument();
  });

  it('shows best streak line only when > 0', () => {
    const { rerender } = render(
      <ResultsScreen finalScore={50} totalQuestions={1} bestStreak={0} onPlayAgain={() => {}} />
    );
    expect(screen.queryByText(/Best Streak:/)).not.toBeInTheDocument();
    rerender(
      <ResultsScreen finalScore={50} totalQuestions={1} bestStreak={4} onPlayAgain={() => {}} />
    );
    expect(screen.getByText(/Best Streak:/)).toBeInTheDocument();
  });

  it('calls onPlayAgain when clicked', () => {
    const onPlayAgain = vi.fn();
    render(<ResultsScreen finalScore={0} totalQuestions={1} onPlayAgain={onPlayAgain} />);
    fireEvent.click(screen.getByRole('button', { name: /play again/i }));
    expect(onPlayAgain).toHaveBeenCalled();
  });

  it('renders session replay summary when replay data is provided', () => {
    render(
      <ResultsScreen
        finalScore={150}
        totalQuestions={2}
        replay={[
          {
            roundNumber: 1,
            targetWord: 'casa',
            selectedAnswer: 'house',
            correctAnswer: 'house',
            isCorrect: true,
            timeSpentSeconds: 3.2,
            pointsEarned: 145,
          },
        ]}
        onPlayAgain={() => {}}
      />
    );
    expect(screen.getByText(/Session Replay Summary/i)).toBeInTheDocument();
    expect(screen.getByText(/#1 casa → house/i)).toBeInTheDocument();
  });
});
