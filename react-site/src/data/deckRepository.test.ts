import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadDeckById, loadDeckIdsFromManifest, loadDecks, loadDecksFromManifest } from './deckRepository';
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

  it.each([
    ['javascript:alert(1)'],
    ['data:text/html,<script>alert(1)</script>'],
    ['blob:https://evil.example/abc'],
    ['http://insecure.example/pic.jpg'],
    ['vbscript:msgbox(1)'],
    ['//protocol-relative.example/pic.jpg'],
  ])('rejects unsafe imageUrl scheme %s', (badUrl) => {
    const result = validateDeck({
      ...validDeckPayload,
      cards: [{ ...validDeckPayload.cards[0], imageUrl: badUrl }],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'cards[0].imageUrl')).toBe(true);
    }
  });

  it.each([
    ['/images/answers/house.jpg'],
    ['https://example.com/pic.jpg'],
  ])('accepts safe imageUrl %s', (goodUrl) => {
    const result = validateDeck({
      ...validDeckPayload,
      cards: [{ ...validDeckPayload.cards[0], imageUrl: goodUrl }],
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.deck.cards[0].imageUrl).toBe(goodUrl);
    }
  });

  it('rejects unsafe secondaryImageUrl and audioUrl', () => {
    const result = validateDeck({
      ...validDeckPayload,
      cards: [
        {
          ...validDeckPayload.cards[0],
          secondaryImageUrl: 'javascript:alert(1)',
          audioUrl: 'data:audio/mp3;base64,AAA',
        },
      ],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      const paths = result.errors.map((e) => e.path);
      expect(paths).toContain('cards[0].secondaryImageUrl');
      expect(paths).toContain('cards[0].audioUrl');
    }
  });

  it('rejects non-string imageUrl when provided', () => {
    const result = validateDeck({
      ...validDeckPayload,
      cards: [{ ...validDeckPayload.cards[0], imageUrl: 123 }],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'cards[0].imageUrl')).toBe(true);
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

describe('manifest-driven loading', () => {
  it('loads deck ids from manifest', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          decks: [{ id: 'spanish-beginner' }, { id: 'spanish-intermediate' }, { id: 'spanish-advanced' }],
        }),
      } as Response)
    );

    const deckIds = await loadDeckIdsFromManifest();
    expect(deckIds).toEqual(['spanish-beginner', 'spanish-intermediate', 'spanish-advanced']);
  });

  it('throws INVALID_MANIFEST for malformed manifest payload', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ decks: [{ id: '' }] }),
      } as Response)
    );

    await expect(loadDeckIdsFromManifest()).rejects.toMatchObject({
      code: 'INVALID_MANIFEST',
    });
  });

  it('loads decks from manifest with no hardcoded ids', async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/decks/manifest.json')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            decks: [{ id: 'spanish-beginner' }, { id: 'spanish-intermediate' }, { id: 'spanish-advanced' }],
          }),
        } as Response);
      }

      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({
          ...validDeckPayload,
          id: url.includes('intermediate')
            ? 'spanish-intermediate'
            : url.includes('advanced')
              ? 'spanish-advanced'
              : 'spanish-beginner',
          name: url.includes('intermediate')
            ? 'Spanish Intermediate'
            : url.includes('advanced')
              ? 'Spanish Advanced'
              : 'Spanish Beginner',
        }),
      } as Response);
    });

    vi.stubGlobal('fetch', fetchMock);

    const decks = await loadDecksFromManifest();
    expect(decks.map((deck) => deck.id)).toEqual([
      'spanish-beginner',
      'spanish-intermediate',
      'spanish-advanced',
    ]);
  });

  it('uses explicit deck ids when provided to loadDecks', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => validDeckPayload,
      } as Response)
    );

    const decks = await loadDecks(['spanish-beginner']);
    expect(decks).toHaveLength(1);
    expect(decks[0].id).toBe('spanish-beginner');
  });
});
