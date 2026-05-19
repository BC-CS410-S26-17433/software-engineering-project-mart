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
