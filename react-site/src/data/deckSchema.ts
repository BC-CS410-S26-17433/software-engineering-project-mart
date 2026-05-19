import { Card, Deck } from '../types';

const VALID_DIFFICULTY = new Set(['beginner', 'intermediate', 'advanced']);

// Image / audio URLs from deck JSON end up directly in <img src> and <audio
// src> attributes. To keep deck authors (or any attacker who can influence a
// deck payload) from injecting `javascript:`, `data:`, `blob:`, or other
// active-content URIs, restrict asset URLs to either same-origin absolute
// paths (`/images/…`) or explicit `https://` URLs.
const SAFE_ASSET_URL_PATTERN = /^(?:\/[^/\\]|https:\/\/)/i;

export function isSafeAssetUrl(value: string): boolean {
  return SAFE_ASSET_URL_PATTERN.test(value);
}

export interface DeckValidationError {
  path: string;
  message: string;
}

export type DeckValidationResult =
  | { ok: true; deck: Deck }
  | { ok: false; errors: DeckValidationError[] };

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function getStringField(
  record: Record<string, unknown>,
  field: string,
  path: string,
  errors: DeckValidationError[]
): string {
  const value = record[field];

  if (typeof value !== 'string' || value.trim().length === 0) {
    errors.push({ path, message: `${field} must be a non-empty string` });
    return '';
  }

  return value.trim();
}

function readAssetUrl(
  record: Record<string, unknown>,
  field: 'imageUrl' | 'secondaryImageUrl' | 'audioUrl',
  cardPath: string,
  errors: DeckValidationError[]
): string | undefined {
  const raw = record[field];
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw !== 'string') {
    errors.push({ path: `${cardPath}.${field}`, message: `${field} must be a string when provided` });
    return undefined;
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) return undefined;
  if (!isSafeAssetUrl(trimmed)) {
    errors.push({
      path: `${cardPath}.${field}`,
      message: `${field} must be a same-origin path (\"/...\") or an https:// URL`,
    });
    return undefined;
  }
  return trimmed;
}

function validateCard(candidate: unknown, index: number): { card?: Card; errors: DeckValidationError[] } {
  const errors: DeckValidationError[] = [];
  const path = `cards[${index}]`;

  if (!isObject(candidate)) {
    errors.push({ path, message: 'card must be an object' });
    return { errors };
  }

  const id = getStringField(candidate, 'id', `${path}.id`, errors);
  const targetWord = getStringField(candidate, 'targetWord', `${path}.targetWord`, errors);
  const targetPronunciation = getStringField(
    candidate,
    'targetPronunciation',
    `${path}.targetPronunciation`,
    errors
  );
  const topic = getStringField(candidate, 'topic', `${path}.topic`, errors);

  const difficultyRaw = candidate.difficulty;
  let difficulty: Card['difficulty'] = 'beginner';
  if (typeof difficultyRaw !== 'string' || !VALID_DIFFICULTY.has(difficultyRaw)) {
    errors.push({
      path: `${path}.difficulty`,
      message: 'difficulty must be one of: beginner, intermediate, advanced',
    });
  } else {
    difficulty = difficultyRaw as Card['difficulty'];
  }

  const answersRaw = candidate.answers;
  const answersPath = `${path}.answers`;
  const answers: string[] = [];

  if (!Array.isArray(answersRaw)) {
    errors.push({ path: answersPath, message: 'answers must be an array of non-empty strings' });
  } else {
    answersRaw.forEach((value, answerIndex) => {
      if (typeof value !== 'string' || value.trim().length === 0) {
        errors.push({
          path: `${answersPath}[${answerIndex}]`,
          message: 'answer must be a non-empty string',
        });
      } else {
        answers.push(value.trim());
      }
    });

    if (answers.length < 2) {
      errors.push({
        path: answersPath,
        message: 'answers must include at least one correct answer and one distractor',
      });
    }
  }

  const imageUrl = readAssetUrl(candidate, 'imageUrl', path, errors);
  const secondaryImageUrl = readAssetUrl(candidate, 'secondaryImageUrl', path, errors);
  const audioUrl = readAssetUrl(candidate, 'audioUrl', path, errors);

  if (errors.length > 0) {
    return { errors };
  }

  return {
    card: {
      id,
      targetWord,
      targetPronunciation,
      answers,
      difficulty,
      topic,
      imageUrl,
      secondaryImageUrl,
      audioUrl,
    },
    errors,
  };
}

export function validateDeck(candidate: unknown): DeckValidationResult {
  const errors: DeckValidationError[] = [];

  if (!isObject(candidate)) {
    return { ok: false, errors: [{ path: 'deck', message: 'deck payload must be an object' }] };
  }

  const id = getStringField(candidate, 'id', 'id', errors);
  const name = getStringField(candidate, 'name', 'name', errors);
  const description = getStringField(candidate, 'description', 'description', errors);
  const language = getStringField(candidate, 'language', 'language', errors);

  const cardsRaw = candidate.cards;
  const cards: Card[] = [];

  if (!Array.isArray(cardsRaw)) {
    errors.push({ path: 'cards', message: 'cards must be an array of card objects' });
  } else {
    if (cardsRaw.length === 0) {
      errors.push({ path: 'cards', message: 'cards must include at least one card' });
    }

    cardsRaw.forEach((cardCandidate, index) => {
      const cardResult = validateCard(cardCandidate, index);
      errors.push(...cardResult.errors);
      if (cardResult.card) {
        cards.push(cardResult.card);
      }
    });
  }

  const duplicateCardIds = cards
    .map((card) => card.id)
    .filter((cardId, index, allIds) => allIds.indexOf(cardId) !== index);
  if (duplicateCardIds.length > 0) {
    errors.push({
      path: 'cards',
      message: `duplicate card id(s): ${Array.from(new Set(duplicateCardIds)).join(', ')}`,
    });
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    deck: {
      id,
      name,
      description,
      language,
      cards,
    },
  };
}