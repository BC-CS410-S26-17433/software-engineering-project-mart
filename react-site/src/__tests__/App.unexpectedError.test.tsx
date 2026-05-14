import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../data/deckRepository', async () => {
  const actual = await vi.importActual<typeof import('../data/deckRepository')>(
    '../data/deckRepository'
  );
  return {
    ...actual,
    loadDecksFromManifest: vi.fn().mockRejectedValue(new TypeError('plain error, not DeckRepositoryError')),
  };
});

import { App } from '../App';

describe('App unexpected error path', () => {
  beforeEach(() => {
    localStorage.clear();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows "Unexpected error" message when loadDecksFromManifest throws non-DeckRepositoryError', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /start learning/i }));
    expect(await screen.findByText(/unexpected error while loading decks/i)).toBeInTheDocument();
  });
});
