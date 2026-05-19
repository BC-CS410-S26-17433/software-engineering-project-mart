import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import {
  DeckRepositoryError,
  loadDeckIdsFromManifest,
  loadDeckById,
  isValidDeckId,
} from '../data/deckRepository';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

const mockManifest = {
  decks: [
    { id: 'spanish-beginner' },
    { id: 'spanish-intermediate' },
  ],
};

describe('DeckRepositoryError', () => {
  it('should create error with code and message', () => {
    const error = new DeckRepositoryError('NOT_FOUND', 'Deck not found');
    expect(error.code).toBe('NOT_FOUND');
    expect(error.message).toBe('Deck not found');
  });

  it('should include validation details if provided', () => {
    const details = [{ path: 'name', message: 'Name is required' }];
    const error = new DeckRepositoryError('INVALID_SCHEMA', 'Invalid schema', details);
    expect(error.details).toEqual(details);
  });

  it('should be instanceof Error', () => {
    const error = new DeckRepositoryError('NETWORK', 'Network error');
    expect(error).toBeInstanceOf(Error);
  });
});

describe('loadDeckIdsFromManifest', () => {
  beforeEach(() => {
    mockFetch.mockClear();
  });

  afterEach(() => {
    mockFetch.mockClear();
  });

  it('should load deck IDs from manifest', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockManifest,
    });

    const ids = await loadDeckIdsFromManifest();
    expect(ids).toEqual(['spanish-beginner', 'spanish-intermediate']);
  });

  it('should throw NOT_FOUND error when manifest is 404', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 404,
    });

    try {
      await loadDeckIdsFromManifest();
      expect.fail('Should have thrown');
    } catch (error) {
      expect(error).toBeInstanceOf(DeckRepositoryError);
      expect((error as DeckRepositoryError).code).toBe('NOT_FOUND');
    }
  });

  it('should throw NETWORK error on fetch failure', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Network failed'));

    try {
      await loadDeckIdsFromManifest();
      expect.fail('Should have thrown');
    } catch (error) {
      expect(error).toBeInstanceOf(DeckRepositoryError);
      expect((error as DeckRepositoryError).code).toBe('NETWORK');
    }
  });

  it('should throw INVALID_JSON error for malformed JSON', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => {
        throw new Error('Invalid JSON');
      },
    });

    try {
      await loadDeckIdsFromManifest();
      expect.fail('Should have thrown');
    } catch (error) {
      expect(error).toBeInstanceOf(DeckRepositoryError);
      expect((error as DeckRepositoryError).code).toBe('INVALID_JSON');
    }
  });

  it('should throw INVALID_MANIFEST error for missing decks array', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({}),
    });

    try {
      await loadDeckIdsFromManifest();
      expect.fail('Should have thrown');
    } catch (error) {
      expect(error).toBeInstanceOf(DeckRepositoryError);
      expect((error as DeckRepositoryError).code).toBe('INVALID_MANIFEST');
    }
  });

  it('should throw INVALID_MANIFEST error for empty decks array', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ decks: [] }),
    });

    try {
      await loadDeckIdsFromManifest();
      expect.fail('Should have thrown');
    } catch (error) {
      expect(error).toBeInstanceOf(DeckRepositoryError);
      expect((error as DeckRepositoryError).code).toBe('INVALID_MANIFEST');
    }
  });

  it('should throw INVALID_MANIFEST error for entry without id', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ decks: [{ name: 'No ID' }] }),
    });

    try {
      await loadDeckIdsFromManifest();
      expect.fail('Should have thrown');
    } catch (error) {
      expect(error).toBeInstanceOf(DeckRepositoryError);
      expect((error as DeckRepositoryError).code).toBe('INVALID_MANIFEST');
    }
  });

  it('should trim whitespace from deck IDs', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        decks: [
          { id: '  spanish-beginner  ' },
          { id: 'spanish-intermediate' },
        ],
      }),
    });

    const ids = await loadDeckIdsFromManifest();
    expect(ids[0]).toBe('spanish-beginner');
  });

  it('should call fetch with correct default path', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockManifest,
    });

    await loadDeckIdsFromManifest();
    expect(mockFetch).toHaveBeenCalledWith('/decks/manifest.json');
  });

  it('should call fetch with custom path if provided', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockManifest,
    });

    await loadDeckIdsFromManifest('/custom/manifest.json');
    expect(mockFetch).toHaveBeenCalledWith('/custom/manifest.json');
  });

  it('should handle non-200 HTTP status codes', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
    });

    try {
      await loadDeckIdsFromManifest();
      expect.fail('Should have thrown');
    } catch (error) {
      expect(error).toBeInstanceOf(DeckRepositoryError);
      expect((error as DeckRepositoryError).code).toBe('NETWORK');
    }
  });
});

describe('deck id validation', () => {
  beforeEach(() => {
    mockFetch.mockClear();
  });

  describe('isValidDeckId', () => {
    it.each([
      ['spanish-beginner', true],
      ['es-001', true],
      ['a', true],
      ['0', true],
      ['', false],
      ['-leading-dash', false],
      ['Spanish-Beginner', false], // uppercase not allowed -> avoids case-fold ambiguity
      ['has space', false],
      ['../etc/passwd', false],
      ['..%2fsecret', false],
      ['//evil.com/x', false],
      ['javascript:alert(1)', false],
      ['x?query=1', false],
      ['x#frag', false],
      ['has.dot', false],
      ['has/slash', false],
      ['has\\backslash', false],
      ['x'.repeat(65), false], // length cap
    ])('isValidDeckId(%j) === %s', (input, expected) => {
      expect(isValidDeckId(input)).toBe(expected);
    });

    it('rejects non-strings', () => {
      expect(isValidDeckId(123 as unknown)).toBe(false);
      expect(isValidDeckId(null)).toBe(false);
      expect(isValidDeckId(undefined)).toBe(false);
      expect(isValidDeckId({})).toBe(false);
    });
  });

  it('rejects a manifest with a protocol-relative deck id without fetching it', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ decks: [{ id: '//evil.example/x' }] }),
    });

    await expect(loadDeckIdsFromManifest()).rejects.toMatchObject({
      code: 'INVALID_MANIFEST',
    });
    // exactly one fetch (the manifest itself) -- the bad id never reached fetch()
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('rejects a manifest with a path-traversal deck id', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ decks: [{ id: '../../etc/passwd' }] }),
    });

    await expect(loadDeckIdsFromManifest()).rejects.toMatchObject({
      code: 'INVALID_MANIFEST',
    });
  });

  it('loadDeckById refuses an invalid id without calling fetch', async () => {
    await expect(loadDeckById('//evil.example/x')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    expect(mockFetch).not.toHaveBeenCalled();
  });
});
