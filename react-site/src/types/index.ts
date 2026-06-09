export interface Card {
  id: string;
  targetWord: string;
  targetPronunciation: string;
  answers: string[]; // [correct, distractor1, distractor2, distractor3]
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  topic: string;
  imageUrl?: string;
  secondaryImageUrl?: string;
  audioUrl?: string;
}

export interface Deck {
  id: string;
  name: string;
  description: string;
  language: string;
  cards: Card[];
}

export interface Round {
  cardId: string;
  targetWord: string;
  targetPronunciation: string;
  targetImageUrl?: string;
  shuffledAnswers: string[];
  answerImageUrls: string[];
  correctAnswerIndex: number;
  timeLimit: number;
}

export interface RoundResult {
  cardId: string;
  targetWord: string;
  correctAnswer: string;
  selectedAnswer: string | null; // null when the round timed out
  isCorrect: boolean;
}

export interface SessionState {
  currentDeck: Deck | null;
  currentRoundIndex: number;
  rounds: Round[];
  score: number;
  completed: boolean;
  startTime: number;
  isPaused: boolean;
  roundResults: RoundResult[];
}

export interface ProgressState {
  masteredCards: Set<string>;
  reviewCards: Set<string>;
  // number of consecutive correct answers for each card
  streaks: Record<string, number>;
}

export interface ScoreResult {
  basePoints: number;
  speedBonus: number;
  streakBonus: number;
  totalPoints: number;
}

// ---------------------------------------------------------------------------
// Shared UI types
// ---------------------------------------------------------------------------

/** Visual variants supported by the shared `Button` component. */
export type ButtonVariant = 'primary' | 'success' | 'danger' | 'warning' | 'secondary';

/** Size presets supported by the shared `Button` component. */
export type ButtonSize = 'sm' | 'md' | 'lg';

/** Mode the auth screen is currently showing. */
export type AuthMode = 'signIn' | 'signUp';

/**
 * Visual theme for a deck card on the deck-select screen. Values are
 * derived from the deck id (language + difficulty level) by
 * `getDeckTheme()` in `lib/constants.ts`.
 */
export interface DeckTheme {
  background: string;
  textColor: string;
  textShadow?: string;
  shadow: string;
  hoverShadow: string;
  flag: string;
  levelBadge?: string;
}

// ---------------------------------------------------------------------------
// Game settings
// ---------------------------------------------------------------------------

/**
 * User-tunable game settings. Lives in `types/` rather than the context
 * file so non-React code (validators, hooks) can import the shape
 * without pulling in React.
 */
export interface GameSettings {
  /** Round time in seconds. See `SETTINGS_RANGES.roundTimeSeconds`. */
  roundTimeSeconds: number;
  /** Cards per session. See `SETTINGS_RANGES.numCards`. */
  numCards: number;
  /** Difficulty multiplier applied to scoring. */
  difficultyMultiplier: 1 | 1.5 | 2;
}
