import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { PauseScreen } from '../components/PauseScreen';

describe('PauseScreen', () => {
  it('calls onResume when Resume clicked', () => {
    const onResume = vi.fn();
    const onQuit = vi.fn();
    render(<PauseScreen onResume={onResume} onQuit={onQuit} />);
    fireEvent.click(screen.getByRole('button', { name: /resume/i }));
    expect(onResume).toHaveBeenCalled();
  });

  it('calls onQuit when Quit clicked', () => {
    const onResume = vi.fn();
    const onQuit = vi.fn();
    render(<PauseScreen onResume={onResume} onQuit={onQuit} />);
    fireEvent.click(screen.getByRole('button', { name: /quit/i }));
    expect(onQuit).toHaveBeenCalled();
  });

  it('changes background colors on hover', () => {
    render(<PauseScreen onResume={() => {}} onQuit={() => {}} />);
    const resume = screen.getByRole('button', { name: /resume/i }) as HTMLButtonElement;
    const quit = screen.getByRole('button', { name: /quit/i }) as HTMLButtonElement;

    fireEvent.mouseEnter(resume);
    expect(resume.style.backgroundColor).toBe('rgb(39, 174, 96)');
    fireEvent.mouseLeave(resume);
    expect(resume.style.backgroundColor).toBe('rgb(46, 204, 113)');

    fireEvent.mouseEnter(quit);
    expect(quit.style.backgroundColor).toBe('rgb(192, 57, 43)');
    fireEvent.mouseLeave(quit);
    expect(quit.style.backgroundColor).toBe('rgb(231, 76, 60)');
  });
});
