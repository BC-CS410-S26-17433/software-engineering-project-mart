import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { Timer, HUD } from '../components/HUD';

describe('Timer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('counts down each second and calls onTimeUp at zero', () => {
    const onTimeUp = vi.fn();
    render(<Timer initialSeconds={2} onTimeUp={onTimeUp} />);
    expect(screen.getByText(/2s/)).toBeInTheDocument();
    act(() => void vi.advanceTimersByTime(1000));
    expect(screen.getByText(/1s/)).toBeInTheDocument();
    act(() => void vi.advanceTimersByTime(1000));
    expect(screen.getByText(/0s/)).toBeInTheDocument();
    // Effect runs again: secondsLeft===0 -> onTimeUp called
    expect(onTimeUp).toHaveBeenCalled();
  });

  it('renders red color when 5 seconds or less remain', () => {
    render(<Timer initialSeconds={4} onTimeUp={() => {}} />);
    const el = screen.getByText(/4s/);
    expect(el.style.color).toBe('red');
  });

  it('renders black color when more than 5 seconds remain', () => {
    render(<Timer initialSeconds={10} onTimeUp={() => {}} />);
    const el = screen.getByText(/10s/);
    expect(el.style.color).toBe('black');
  });
});

describe('HUD', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders round, score, and timer', () => {
    render(<HUD round={1} totalRounds={5} score={120} timeLimit={30} onTimeUp={() => {}} />);
    expect(screen.getByText(/Round 1 of 5/)).toBeInTheDocument();
    expect(screen.getByText(/Score: 120 pts/)).toBeInTheDocument();
  });

  it('hides streak when below 3', () => {
    render(<HUD round={1} totalRounds={5} score={0} timeLimit={30} onTimeUp={() => {}} streak={2} />);
    expect(screen.queryByText(/Streak/)).not.toBeInTheDocument();
  });

  it('shows streak when at or above 3', () => {
    render(<HUD round={1} totalRounds={5} score={0} timeLimit={30} onTimeUp={() => {}} streak={3} />);
    expect(screen.getByText(/Streak: 3/)).toBeInTheDocument();
  });
});
