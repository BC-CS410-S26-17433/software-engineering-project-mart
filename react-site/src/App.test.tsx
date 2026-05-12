import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App', () => {
  it('navigates from the start screen to deck selection', async () => {
    const user = userEvent.setup();

    render(<App />);

    await user.click(screen.getByRole('button', { name: /start learning/i }));

    expect(screen.getByRole('heading', { name: /select a deck/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /spanish beginner/i })).toBeInTheDocument();
  });
});