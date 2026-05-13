import { Deck } from '../types';
import { DeckValidationError, validateDeck } from './deckSchema';

export type DeckRepositoryErrorCode = 'NOT_FOUND' | 'NETWORK' | 'INVALID_JSON' | 'INVALID_SCHEMA';

export class DeckRepositoryError extends Error {
  code: DeckRepositoryErrorCode;
  details?: DeckValidationError[];

  constructor(code: DeckRepositoryErrorCode, message: string, details?: DeckValidationError[]) {
    super(message);
    this.code = code;
    this.details = details;
  }
}

export async function loadDeckById(deckId: string): Promise<Deck> {
  const response = await fetchDeck(deckId);
  const payload = await parseDeckJson(deckId, response);
  return validateDeckPayload(deckId, payload);
}

export async function loadDecks(deckIds: string[]): Promise<Deck[]> {
  const uniqueDeckIds = Array.from(new Set(deckIds));
  return Promise.all(uniqueDeckIds.map((deckId) => loadDeckById(deckId)));
}

async function fetchDeck(deckId: string): Promise<Response> {
  try {
    const response = await fetch(`/decks/${deckId}.json`);

    if (!response.ok) {
      if (response.status === 404) {
        throw new DeckRepositoryError('NOT_FOUND', `Deck "${deckId}" was not found`);
      }

      throw new DeckRepositoryError(
        'NETWORK',
        `Failed to load deck "${deckId}" (HTTP ${response.status})`
      );
    }

    return response;
  } catch (error) {
    if (error instanceof DeckRepositoryError) {
      throw error;
    }

    throw new DeckRepositoryError('NETWORK', `Network error while loading deck "${deckId}"`);
  }
}

async function parseDeckJson(deckId: string, response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new DeckRepositoryError('INVALID_JSON', `Deck "${deckId}" contains invalid JSON`);
  }
}

function validateDeckPayload(deckId: string, payload: unknown): Deck {
  const validationResult = validateDeck(payload);

  if (!validationResult.ok) {
    throw new DeckRepositoryError(
      'INVALID_SCHEMA',
      `Deck "${deckId}" failed validation`,
      validationResult.errors
    );
  }

  return validationResult.deck;
}