import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { StartScreen } from '../components/StartScreen';

describe('StartScreen', () => {
  it('renders title and start button', () => {
    render(<StartScreen onStart={() => {}} />);
    expect(screen.getByText(/LinguaPlay/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /start learning/i })).toBeInTheDocument();
  });

  it('calls onStart when clicked', () => {
    const onStart = vi.fn();
    render(<StartScreen onStart={onStart} />);
    fireEvent.click(screen.getByRole('button', { name: /start learning/i }));
    expect(onStart).toHaveBeenCalled();
  });
});
