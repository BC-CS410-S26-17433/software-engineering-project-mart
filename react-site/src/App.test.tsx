import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';

afterEach(() => {
  vi.unstubAllGlobals();
});

function createDeckResponse() {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      id: 'spanish-beginner',
      name: 'Spanish Beginner',
      description: 'Beginner level: common words',
      language: 'Spanish',
      cards: [
        {
          id: 'es-001',
          targetWord: 'casa',
          targetPronunciation: 'KAH-sah',
          answers: ['house', 'car'],
          difficulty: 'beginner',
          topic: 'home',
        },
      ],
    }),
  } as Response;
}

function createManifestResponse() {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      decks: [{ id: 'spanish-beginner' }],
    }),
  } as Response;
}

describe('App', () => {
  it('navigates from the start screen to deck selection', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/decks/manifest.json')) {
        return Promise.resolve(createManifestResponse());
      }
      if (url.includes('/decks/spanish-beginner.json')) {
        return Promise.resolve(createDeckResponse());
      }
      return Promise.resolve({ ok: false, status: 404, json: async () => ({}) } as Response);
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    await user.click(screen.getByRole('button', { name: /start learning/i }));

    expect(screen.getByRole('heading', { name: /select a deck/i })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /spanish beginner/i })).toBeInTheDocument();
  });
});