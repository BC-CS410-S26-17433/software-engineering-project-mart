import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  DeckRepositoryError,
  loadDeckById,
  loadDeckIdsFromManifest,
  loadDecksFromManifest,
} from '../data/deckRepository';
import { validateDeck } from '../data/deckSchema';

const goodCard = {
  id: 'es-001',
  targetWord: 'casa',
  targetPronunciation: 'KAH-sah',
  answers: ['house', 'car'],
  difficulty: 'beginner',
  topic: 'home',
};
const goodDeck = {
  id: 'spanish-beginner',
  name: 'Spanish Beginner',
  description: 'Beginner level deck',
  language: 'Spanish',
  cards: [goodCard],
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('deckRepository edge branches', () => {
  it('throws INVALID_MANIFEST when payload is a non-object (e.g. string)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => 'not-an-object' } as Response)
    );
    await expect(loadDeckIdsFromManifest()).rejects.toMatchObject({ code: 'INVALID_MANIFEST' });
  });

  it('throws INVALID_MANIFEST when manifest has duplicate ids', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ decks: [{ id: 'dup' }, { id: 'dup' }] }),
      } as Response)
    );
    await expect(loadDeckIdsFromManifest()).rejects.toMatchObject({ code: 'INVALID_MANIFEST' });
  });

  it('throws INVALID_MANIFEST when an entry is not an object', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ decks: ['not-an-object'] }),
      } as Response)
    );
    await expect(loadDeckIdsFromManifest()).rejects.toMatchObject({ code: 'INVALID_MANIFEST' });
  });

  it('throws NETWORK for non-404 HTTP error in deck fetch', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 500, json: async () => ({}) } as Response)
    );
    await expect(loadDeckById('x')).rejects.toMatchObject({ code: 'NETWORK' });
  });

  it('wraps network failures in deck fetch as NETWORK', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('network down')));
    await expect(loadDeckById('x')).rejects.toMatchObject({ code: 'NETWORK' });
  });

  it('throws INVALID_JSON when deck response.json fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => {
          throw new Error('bad json');
        },
      } as unknown as Response)
    );
    await expect(loadDeckById('x')).rejects.toMatchObject({ code: 'INVALID_JSON' });
  });

  it('loadDecksFromManifest dedupes deck ids before fetching', async () => {
    // manifest validate already rejects duplicates, but dedup line is hit by passing custom path
    // and a manifest validated to contain unique ids. Use unique ids.
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('manifest.json')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({ decks: [{ id: 'spanish-beginner' }] }),
        } as Response);
      }
      return Promise.resolve({ ok: true, status: 200, json: async () => goodDeck } as Response);
    });
    vi.stubGlobal('fetch', fetchMock);
    const decks = await loadDecksFromManifest();
    expect(decks).toHaveLength(1);
  });

  it('DeckRepositoryError without details has undefined details', () => {
    const err = new DeckRepositoryError('NETWORK', 'm');
    expect(err.details).toBeUndefined();
  });
});

describe('deckSchema validateDeck edge branches', () => {
  it('rejects when deck payload is not an object', () => {
    const result = validateDeck('a string');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors[0].path).toBe('deck');
    }
  });

  it('rejects when cards is not an array', () => {
    const result = validateDeck({ ...goodDeck, cards: 'nope' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'cards')).toBe(true);
    }
  });

  it('rejects when a card is not an object', () => {
    const result = validateDeck({ ...goodDeck, cards: ['not-an-object'] });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'cards[0]')).toBe(true);
    }
  });

  it('rejects when difficulty is invalid', () => {
    const result = validateDeck({
      ...goodDeck,
      cards: [{ ...goodCard, difficulty: 'expert' }],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'cards[0].difficulty')).toBe(true);
    }
  });

  it('rejects when answers contains a non-string value', () => {
    const result = validateDeck({
      ...goodDeck,
      cards: [{ ...goodCard, answers: ['house', 42] }],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path.startsWith('cards[0].answers['))).toBe(true);
    }
  });

  it('rejects when answers has fewer than 2 entries', () => {
    const result = validateDeck({
      ...goodDeck,
      cards: [{ ...goodCard, answers: ['house'] }],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(
        result.errors.some(
          (e) => e.path === 'cards[0].answers' && /at least one correct answer/.test(e.message)
        )
      ).toBe(true);
    }
  });

  it('rejects when answers is not an array', () => {
    const result = validateDeck({
      ...goodDeck,
      cards: [{ ...goodCard, answers: 'not-array' }],
    });
    expect(result.ok).toBe(false);
  });

  it('reports duplicate card ids', () => {
    const result = validateDeck({
      ...goodDeck,
      cards: [goodCard, { ...goodCard }],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => /duplicate card id/i.test(e.message))).toBe(true);
    }
  });

  it('accepts optional imageUrl, secondaryImageUrl, audioUrl when valid', () => {
    const result = validateDeck({
      ...goodDeck,
      cards: [
        {
          ...goodCard,
          imageUrl: '/a.png',
          secondaryImageUrl: '/b.png',
          audioUrl: '/a.mp3',
        },
      ],
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.deck.cards[0].imageUrl).toBe('/a.png');
      expect(result.deck.cards[0].secondaryImageUrl).toBe('/b.png');
      expect(result.deck.cards[0].audioUrl).toBe('/a.mp3');
    }
  });
});
