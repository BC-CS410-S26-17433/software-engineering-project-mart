/**
 * Centralized color palette used across the app.
 *
 * Add new tokens here rather than hardcoding hex values in components so we
 * have a single source of truth.
 */
export const COLORS = {
  PRIMARY: '#4A90D9',
  PRIMARY_DARK: '#3A78B8',
  SUCCESS: '#2ECC71',
  SUCCESS_DARK: '#27AE60',
  DANGER: '#E74C3C',
  DANGER_DARK: '#C0392B',
  WARNING: '#FFA500',
  WARNING_DARK: '#E69500',
  SECONDARY: '#95A5A6',
  SECONDARY_DARK: '#7F8C8D',
  WHITE: '#FFFFFF',
  BACKGROUND_LIGHT: '#F5F5F5',
  HUD_BACKGROUND: '#F9F9F9',
  TEXT_DARK: '#1F2D3D',
  TEXT_MUTED: '#4A5568',
  HIGHLIGHT_GOLD: '#FFD700',
} as const;

export type ColorToken = keyof typeof COLORS;
