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

  it('omits the answer review section when no roundResults are provided', () => {
    render(<ResultsScreen finalScore={0} totalQuestions={1} onPlayAgain={() => {}} />);
    expect(screen.queryByRole('region', { name: /answer review/i })).not.toBeInTheDocument();
  });

  it('renders right and wrong answer words from roundResults', () => {
    render(
      <ResultsScreen
        finalScore={200}
        totalQuestions={3}
        onPlayAgain={() => {}}
        roundResults={[
          { cardId: 'c1', targetWord: 'casa', correctAnswer: 'house', selectedAnswer: 'house', isCorrect: true },
          { cardId: 'c2', targetWord: 'perro', correctAnswer: 'dog', selectedAnswer: 'cat', isCorrect: false },
          { cardId: 'c3', targetWord: 'gato', correctAnswer: 'cat', selectedAnswer: null, isCorrect: false },
        ]}
      />
    );

    const review = screen.getByRole('region', { name: /answer review/i });
    expect(review).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Got Right \(1\)/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Needs Review \(2\)/ })).toBeInTheDocument();
    expect(screen.getByText('casa')).toBeInTheDocument();
    expect(screen.getByText('perro')).toBeInTheDocument();
    expect(screen.getByText('gato')).toBeInTheDocument();
    expect(screen.getByText(/Your answer: cat/)).toBeInTheDocument();
    expect(screen.getByText(/no answer/)).toBeInTheDocument();
  });
});
