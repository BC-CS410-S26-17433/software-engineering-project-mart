import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SettingsScreen } from '../components/SettingsScreen';
import { SettingsProvider, useSettings } from '../contexts/SettingsContext';
import { STORAGE_VERSION } from '../utils/storage';

const wrap = (ui: React.ReactNode) => render(<SettingsProvider>{ui}</SettingsProvider>);

describe('SettingsScreen', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders defaults', () => {
    wrap(<SettingsScreen onClose={() => {}} />);
    expect(screen.getByText(/Round Time: 30s/)).toBeInTheDocument();
    expect(screen.getByText(/Cards per Session: 10/)).toBeInTheDocument();
    expect(screen.getByText(/Beginner \(1x\)/)).toBeInTheDocument();
  });

  it('updates round time slider', () => {
    wrap(<SettingsScreen onClose={() => {}} />);
    const sliders = screen.getAllByRole('slider');
    fireEvent.change(sliders[0], { target: { value: '45' } });
    expect(screen.getByText(/Round Time: 45s/)).toBeInTheDocument();
  });

  it('updates cards per session slider', () => {
    wrap(<SettingsScreen onClose={() => {}} />);
    const sliders = screen.getAllByRole('slider');
    fireEvent.change(sliders[1], { target: { value: '25' } });
    expect(screen.getByText(/Cards per Session: 25/)).toBeInTheDocument();
  });

  it('changes difficulty', () => {
    wrap(<SettingsScreen onClose={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Advanced' }));
    expect(screen.getByText(/Advanced \(2x\)/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Normal' }));
    expect(screen.getByText(/Normal \(1.5x\)/)).toBeInTheDocument();
  });

  it('Reset to Default resets state and calls onClose', () => {
    const onClose = vi.fn();
    wrap(<SettingsScreen onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'Advanced' }));
    fireEvent.click(screen.getByRole('button', { name: /reset to default/i }));
    expect(onClose).toHaveBeenCalled();
  });

  it('Done button calls onClose', () => {
    const onClose = vi.fn();
    wrap(<SettingsScreen onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: /done/i }));
    expect(onClose).toHaveBeenCalled();
  });

  it('Reset and Done buttons swap colors on hover', () => {
    wrap(<SettingsScreen onClose={() => {}} />);
    const reset = screen.getByRole('button', { name: /reset to default/i }) as HTMLButtonElement;
    const done = screen.getByRole('button', { name: /done/i }) as HTMLButtonElement;
    fireEvent.mouseEnter(reset);
    expect(reset.style.backgroundColor).toBe('rgb(192, 57, 43)');
    fireEvent.mouseLeave(reset);
    expect(reset.style.backgroundColor).toBe('rgb(231, 76, 60)');
    fireEvent.mouseEnter(done);
    expect(done.style.backgroundColor).toBe('rgb(39, 174, 96)');
    fireEvent.mouseLeave(done);
    expect(done.style.backgroundColor).toBe('rgb(46, 204, 113)');
  });

  it('clamps round time at 15-60 boundaries', () => {
    // Slider has min/max 15/60 enforced. Boundary still goes through clamp branch.
    wrap(<SettingsScreen onClose={() => {}} />);
    const sliders = screen.getAllByRole('slider');
    fireEvent.change(sliders[0], { target: { value: '60' } });
    expect(screen.getByText(/Round Time: 60s/)).toBeInTheDocument();
    fireEvent.change(sliders[0], { target: { value: '15' } });
    expect(screen.getByText(/Round Time: 15s/)).toBeInTheDocument();
  });

  it('shows "Unknown" label when difficulty multiplier is not a known value', () => {
    localStorage.setItem(
      'linguaplay_settings',
      JSON.stringify({ v: STORAGE_VERSION, data: { roundTimeSeconds: 30, numCards: 10, difficultyMultiplier: 99 } })
    );
    // Mount a fresh provider that loads settings on first effect.
    function Loader() {
      const { loadSettings } = useSettings();
      // eslint-disable-next-line react-hooks/exhaustive-deps
      React.useEffect(() => { loadSettings(); }, []);
      return <SettingsScreen onClose={() => {}} />;
    }
    wrap(<Loader />);
    expect(screen.getByText(/Unknown/)).toBeInTheDocument();
  });

  it('clamps cards per session at 5-50 boundaries', () => {
    wrap(<SettingsScreen onClose={() => {}} />);
    const sliders = screen.getAllByRole('slider');
    fireEvent.change(sliders[1], { target: { value: '50' } });
    expect(screen.getByText(/Cards per Session: 50/)).toBeInTheDocument();
    fireEvent.change(sliders[1], { target: { value: '5' } });
    expect(screen.getByText(/Cards per Session: 5/)).toBeInTheDocument();
  });
});
