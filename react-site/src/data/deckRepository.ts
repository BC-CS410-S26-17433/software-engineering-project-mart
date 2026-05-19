import { Deck } from '../types';
import { DeckValidationError, validateDeck } from './deckSchema';
import { recordSecurityEvent } from '../utils/securityAudit';

export type DeckRepositoryErrorCode =
  | 'NOT_FOUND'
  | 'NETWORK'
  | 'INVALID_JSON'
  | 'INVALID_SCHEMA'
  | 'INVALID_MANIFEST';

export interface DeckManifestEntry {
  id: string;
}

interface DeckManifestPayload {
  decks: DeckManifestEntry[];
}

/**
 * Allowed shape for a deck id. Deck ids are interpolated directly into a
 * fetch URL (`/decks/{id}.json`), so we must reject anything that could
 * change the URL's meaning: path separators, protocol-relative slashes,
 * scheme markers, query strings, fragments, whitespace, or unicode. The
 * allowed alphabet is intentionally narrower than the filesystem allows
 * so we don't have to think about case folding or normalization.
 */
export const DECK_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/;

export function isValidDeckId(value: unknown): value is string {
  return typeof value === 'string' && DECK_ID_PATTERN.test(value);
}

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

export async function loadDecks(deckIds: string[] = []): Promise<Deck[]> {
  const idsToLoad = deckIds.length > 0 ? deckIds : await loadDeckIdsFromManifest();
  const uniqueDeckIds = Array.from(new Set(idsToLoad));
  return Promise.all(uniqueDeckIds.map((deckId) => loadDeckById(deckId)));
}

export async function loadDeckIdsFromManifest(
  manifestPath: string = '/decks/manifest.json'
): Promise<string[]> {
  const payload = await fetchManifestPayload(manifestPath);
  const manifest = validateManifest(payload);
  return manifest.decks.map((entry) => entry.id);
}

async function fetchManifestPayload(manifestPath: string): Promise<unknown> {
  let response: Response;

  try {
    response = await fetch(manifestPath);
  } catch {
    throw new DeckRepositoryError('NETWORK', 'Network error while loading deck manifest');
  }

  if (!response.ok) {
    if (response.status === 404) {
      throw new DeckRepositoryError('NOT_FOUND', `Deck manifest was not found at ${manifestPath}`);
    }

    throw new DeckRepositoryError(
      'NETWORK',
      `Failed to load deck manifest (HTTP ${response.status})`
    );
  }

  try {
    return await response.json();
  } catch {
    throw new DeckRepositoryError('INVALID_JSON', 'Deck manifest contains invalid JSON');
  }
}

function validateManifest(payload: unknown): DeckManifestPayload {
  if (typeof payload !== 'object' || payload === null) {
    recordSecurityEvent('deck.manifest_invalid', { reason: 'not_an_object' });
    throw new DeckRepositoryError('INVALID_MANIFEST', 'Deck manifest must be an object');
  }

  const manifest = payload as { decks?: unknown };
  if (!Array.isArray(manifest.decks) || manifest.decks.length === 0) {
    recordSecurityEvent('deck.manifest_invalid', { reason: 'missing_or_empty_decks_array' });
    throw new DeckRepositoryError('INVALID_MANIFEST', 'Deck manifest must include a non-empty decks array');
  }

  const invalidEntry = manifest.decks.find(
    (entry) =>
      typeof entry !== 'object' ||
      entry === null ||
      typeof (entry as { id?: unknown }).id !== 'string' ||
      (entry as { id: string }).id.trim().length === 0
  );

  if (invalidEntry) {
    recordSecurityEvent('deck.manifest_invalid', { reason: 'entry_missing_id' });
    throw new DeckRepositoryError('INVALID_MANIFEST', 'Each manifest deck entry requires a non-empty id');
  }

  const decks = manifest.decks.map((entry) => ({ id: (entry as { id: string }).id.trim() }));

  // Enforce the allowed-id shape on every manifest entry so an attacker who
  // can write to public/decks/manifest.json cannot inject a path-traversal
  // or protocol-relative id (`//evil.com/x`, `../secret`, `?.json`, ...).
  const badId = decks.find((entry) => !isValidDeckId(entry.id));
  if (badId) {
    throw new DeckRepositoryError(
      'INVALID_MANIFEST',
      `Deck manifest contains an id with an unsupported format: "${badId.id}"`
    );
  }

  const duplicateIds = decks
    .map((entry) => entry.id)
    .filter((id, index, allIds) => allIds.indexOf(id) !== index);
  if (duplicateIds.length > 0) {
    recordSecurityEvent('deck.manifest_invalid', {
      reason: 'duplicate_ids',
      duplicateCount: Array.from(new Set(duplicateIds)).length,
    });
    throw new DeckRepositoryError(
      'INVALID_MANIFEST',
      `Deck manifest includes duplicate ids: ${Array.from(new Set(duplicateIds)).join(', ')}`
    );
  }

  return { decks };
}

export async function loadDecksFromManifest(manifestPath?: string): Promise<Deck[]> {
  const deckIds = await loadDeckIdsFromManifest(manifestPath);
  const uniqueDeckIds = Array.from(new Set(deckIds));
  return Promise.all(uniqueDeckIds.map((deckId) => loadDeckById(deckId)));
}

async function fetchDeck(deckId: string): Promise<Response> {
  // Defense in depth: even if a caller bypasses loadDeckIdsFromManifest and
  // hands us an id from somewhere else, refuse anything that could change
  // the resolved URL.
  if (!isValidDeckId(deckId)) {
    throw new DeckRepositoryError(
      'NOT_FOUND',
      `Deck "${deckId}" was not found`
    );
  }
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
    recordSecurityEvent('deck.schema_invalid', {
      deckId,
      errorCount: validationResult.errors.length,
    });
    throw new DeckRepositoryError(
      'INVALID_SCHEMA',
      `Deck "${deckId}" failed validation`,
      validationResult.errors
    );
  }

  return validationResult.deck;
}