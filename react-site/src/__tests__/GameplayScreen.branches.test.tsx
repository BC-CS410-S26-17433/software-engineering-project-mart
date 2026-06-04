import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GameplayScreen } from '../components/GameplayScreen';
import { SettingsProvider } from '../contexts/SettingsContext';
import { Round } from '../types';

const round: Round = {
  cardId: 'c1',
  targetWord: 'casa',
  targetPronunciation: 'KAH-sah',
  shuffledAnswers: ['house', 'car'],
  answerImageUrls: ['/img/house.jpg', '/img/car.jpg'],
  correctAnswerIndex: 0,
  timeLimit: 30,
};

function renderScreen(props: Partial<React.ComponentProps<typeof GameplayScreen>> = {}) {
  const onAnswerSelected = vi.fn();
  const onNextRound = vi.fn();
  const onPause = vi.fn();
  render(
    <SettingsProvider>
      <GameplayScreen
        round={round}
        roundNumber={1}
        totalRounds={1}
        streak={0}
        isLastRound={true}
        currentScore={0}
        onAnswerSelected={onAnswerSelected}
        onNextRound={onNextRound}
        onPause={onPause}
        {...props}
      />
    </SettingsProvider>
  );
  return { onAnswerSelected, onNextRound, onPause };
}

describe('GameplayScreen branches', () => {
  beforeEach(() => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('ignores additional answer clicks after first answer', async () => {
    const user = userEvent.setup();
    const { onAnswerSelected } = renderScreen();
    const buttons = screen.getAllByLabelText(/Answer option:/);
    await user.click(buttons[0]);
    // Clicking again should be a no-op (button is disabled, but verify branch)
    await user.click(buttons[1]).catch(() => {});
    expect(onAnswerSelected).toHaveBeenCalledTimes(1);
  });

  it('falls back to unknown image when image fails to load', () => {
    renderScreen();
    const img = screen.getAllByRole('img')[0] as HTMLImageElement;
    fireEvent.error(img);
    expect(img.src).toContain('/images/answers/unknown.jpg');
  });

  it('advances to the next round automatically without a manual continue button', async () => {
    const user = userEvent.setup();
    const { onAnswerSelected, onNextRound } = renderScreen({ isLastRound: false, totalRounds: 2 });
    await user.click(screen.getAllByLabelText(/Answer option:/)[0]);
    expect(onAnswerSelected).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /next question|see results/i })).not.toBeInTheDocument();
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 900));
    });
    expect(onNextRound).toHaveBeenCalled();
  });
});
