/**
 * Application-wide constants. Anything reused across more than one
 * component or hook lives here so we have a single place to update
 * default assets, label maps, and visual themes.
 */

import type { DeckTheme, GameSettings } from '../types';

// ---------------------------------------------------------------------------
// Image fallbacks
// ---------------------------------------------------------------------------

/**
 * Image asset paths. Keep all hard-coded `/images/...` references here so
 * a future move to a CDN, hashed asset names, or a different folder
 * layout is a one-line change.
 */
export const IMAGES = {
  /** Shown when an answer image fails to load or no library entry exists. */
  FALLBACK: '/images/answers/unknown.jpg',
} as const;

// ---------------------------------------------------------------------------
// Difficulty labels
// ---------------------------------------------------------------------------

/**
 * Human-readable label for each difficulty multiplier value. Used by both
 * the settings screen (label + multiplier suffix) and the deck-select
 * quick chooser.
 */
export const DIFFICULTY_LABELS: Record<GameSettings['difficultyMultiplier'], string> = {
  1: 'Beginner',
  1.5: 'Normal',
  2: 'Advanced',
};

/**
 * Difficulty options in display order. Components iterate this array
 * rather than hard-coding their own `[{label, value}, ...]` lists.
 */
export const DIFFICULTY_OPTIONS: ReadonlyArray<{
  value: GameSettings['difficultyMultiplier'];
  label: string;
}> = [
  { value: 1, label: `${DIFFICULTY_LABELS[1]} (1x)` },
  { value: 1.5, label: `${DIFFICULTY_LABELS[1.5]} (1.5x)` },
  { value: 2, label: `${DIFFICULTY_LABELS[2]} (2x)` },
];

/** `Beginner (1x)`, etc. */
export function difficultyLabelWithMultiplier(value: number): string {
  const label = DIFFICULTY_LABELS[value as GameSettings['difficultyMultiplier']];
  return label ? `${label} (${value}x)` : 'Unknown';
}

// ---------------------------------------------------------------------------
// Deck themes
// ---------------------------------------------------------------------------

type DeckLevel = 'beginner' | 'intermediate' | 'advanced';

const SPANISH_PALETTES: Record<DeckLevel, string> = {
  beginner: 'linear-gradient(135deg, #FF7A45 0%, #FFC400 100%)',
  intermediate: 'linear-gradient(135deg, #E63946 0%, #FFB400 100%)',
  advanced: 'linear-gradient(135deg, #B71C1C 0%, #FF8F00 100%)',
};

const FRENCH_PALETTES: Record<DeckLevel, string> = {
  beginner: 'linear-gradient(135deg, #4A90D9 0%, #F06A6A 100%)',
  intermediate: 'linear-gradient(135deg, #0055A4 0%, #EF4135 100%)',
  advanced: 'linear-gradient(135deg, #0A2C6B 0%, #B71C2F 100%)',
};

function detectLevel(id: string): DeckLevel | undefined {
  if (id.includes('beginner')) return 'beginner';
  if (id.includes('intermediate')) return 'intermediate';
  if (id.includes('advanced')) return 'advanced';
  return undefined;
}

/**
 * Pick a `DeckTheme` from a deck id. Centralized so every screen that
 * shows a deck card stays visually consistent. Falls back to a generic
 * blue card for unknown languages.
 */
export function getDeckTheme(deckId: string): DeckTheme {
  const id = deckId.toLowerCase();
  const level = detectLevel(id);
  const levelBadge = level ? level.charAt(0).toUpperCase() + level.slice(1) : undefined;

  if (id.includes('spanish')) {
    return {
      background: SPANISH_PALETTES[level ?? 'intermediate'],
      textColor: '#FFFFFF',
      textShadow: '0 1px 2px rgba(0,0,0,0.35)',
      shadow: '0 6px 14px rgba(198, 11, 30, 0.25)',
      hoverShadow: '0 10px 22px rgba(198, 11, 30, 0.35)',
      flag: '🇪🇸',
      levelBadge,
    };
  }
  if (id.includes('french')) {
    return {
      background: FRENCH_PALETTES[level ?? 'intermediate'],
      textColor: '#FFFFFF',
      textShadow: '0 1px 2px rgba(0,0,0,0.35)',
      shadow: '0 6px 14px rgba(0, 85, 164, 0.25)',
      hoverShadow: '0 10px 22px rgba(0, 85, 164, 0.35)',
      flag: '🇫🇷',
      levelBadge,
    };
  }
  return {
    background: '#4A90D9',
    textColor: '#FFFFFF',
    shadow: '0 4px 10px rgba(0,0,0,0.15)',
    hoverShadow: '0 8px 18px rgba(0,0,0,0.2)',
    flag: '🌐',
    levelBadge,
  };
}
