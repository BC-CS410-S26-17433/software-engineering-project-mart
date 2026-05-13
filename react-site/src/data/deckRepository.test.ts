import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadDeckById } from './deckRepository';
import { validateDeck } from './deckSchema';

afterEach(() => {
  vi.unstubAllGlobals();
});

const validDeckPayload = {
  id: 'spanish-beginner',
  name: 'Spanish Beginner',
  description: 'Beginner level deck',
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
};

describe('validateDeck', () => {
  it('returns normalized deck for valid payload', () => {
    const result = validateDeck(validDeckPayload);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.deck.id).toBe('spanish-beginner');
      expect(result.deck.cards).toHaveLength(1);
      expect(result.deck.cards[0].answers[0]).toBe('house');
    }
  });

  it('returns clear errors for missing required fields', () => {
    const result = validateDeck({ id: 'broken' });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.map((error) => error.path)).toContain('name');
      expect(result.errors.map((error) => error.path)).toContain('cards');
    }
  });
});

describe('loadDeckById', () => {
  it('loads and validates a valid deck', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => validDeckPayload,
      } as Response)
    );

    const deck = await loadDeckById('spanish-beginner');
    expect(deck.id).toBe('spanish-beginner');
    expect(deck.cards[0].targetWord).toBe('casa');
  });

  it('throws NOT_FOUND for missing deck file', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: async () => ({}),
      } as Response)
    );

    await expect(loadDeckById('missing-deck')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('throws INVALID_SCHEMA for invalid deck shape', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ ...validDeckPayload, cards: [] }),
      } as Response)
    );

    await expect(loadDeckById('spanish-beginner')).rejects.toMatchObject({
      code: 'INVALID_SCHEMA',
    });
  });
});
