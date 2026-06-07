/**
 * Centralized validation rules and clamping helpers.
 *
 * Anything that enforces a numeric range, length, or character class
 * lives here so divergence between, say, the settings screen and the
 * deck-select quick chooser cannot happen.
 */

import type { GameSettings } from '../types';

// ---------------------------------------------------------------------------
// Settings ranges
// ---------------------------------------------------------------------------

export const SETTINGS_RANGES = {
  /** Minimum and maximum round time in seconds, inclusive. */
  roundTimeSeconds: { min: 15, max: 60 },
  /** Minimum and maximum cards per session, inclusive. */
  numCards: { min: 5, max: 50 },
} as const;

const ALLOWED_DIFFICULTY_MULTIPLIERS: ReadonlySet<GameSettings['difficultyMultiplier']> = new Set([
  1,
  1.5,
  2,
]);

function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.max(min, Math.min(max, value));
}

/** Clamp a round-time value to the allowed range. */
export function clampRoundTime(seconds: number): number {
  const { min, max } = SETTINGS_RANGES.roundTimeSeconds;
  return clamp(seconds, min, max);
}

/** Clamp a numCards value to the allowed range. */
export function clampNumCards(count: number): number {
  const { min, max } = SETTINGS_RANGES.numCards;
  return clamp(count, min, max);
}

/**
 * Type guard for the difficulty multiplier. Useful when accepting input
 * from URL params or untrusted storage payloads.
 */
export function isDifficultyMultiplier(
  value: unknown,
): value is GameSettings['difficultyMultiplier'] {
  return ALLOWED_DIFFICULTY_MULTIPLIERS.has(value as GameSettings['difficultyMultiplier']);
}

// ---------------------------------------------------------------------------
// Auth rules
// ---------------------------------------------------------------------------

/**
 * Username constraints. Mirrors the existing rules enforced by
 * `auth/userRepository.ts` -- this module re-exports them so UI code can
 * read the values for inline `<input minLength=...>` attributes without
 * pulling in the auth module directly.
 */
export const USERNAME_RULES = {
  min: 3,
  max: 32,
  pattern: /^[A-Za-z0-9_.-]+$/,
} as const;

export const PASSWORD_RULES = {
  min: 8,
} as const;
