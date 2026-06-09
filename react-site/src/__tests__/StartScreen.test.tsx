import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { StartScreen } from '../components/StartScreen';

describe('StartScreen', () => {
  it('renders title and start button', () => {
    render(<StartScreen onStart={() => {}} />);
    expect(screen.getByText(/LinguaPlay/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /start learning/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /how to play/i })).toBeInTheDocument();
  });

  it('calls onStart when clicked', () => {
    const onStart = vi.fn();
    render(<StartScreen onStart={onStart} />);
    fireEvent.click(screen.getByRole('button', { name: /start learning/i }));
    expect(onStart).toHaveBeenCalled();
  });

  it('opens and closes help dialog', () => {
    render(<StartScreen onStart={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: /how to play/i }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/Choose the deck you want to practice/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /close/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
