import { ScoreResult } from '../types';

// Scoring algorithm from design doc A2
export function calculateScore(
  isCorrect: boolean,
  timeSpent: number,
  streak: number,
  timeLimit: number = 30,
  difficultyMultiplier: number = 1
): ScoreResult {
  const basePoints = isCorrect ? 100 : 0;

  // Speed bonus: up to 50 points based on how quickly answered
  const speedBonus = isCorrect
    ? Math.max(0, Math.floor(50 * (1 - timeSpent / timeLimit)))
    : 0;

  // Streak bonus: +25 points at 3x streak threshold
  const streakBonus = isCorrect && streak >= 3 ? 25 : 0;

  const rawTotal = basePoints + speedBonus + streakBonus;
  const totalPoints = Math.floor(rawTotal * difficultyMultiplier);

  return {
    basePoints,
    speedBonus,
    streakBonus,
    totalPoints,
  };
}

export function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// Find index of correct answer after shuffling
export function findCorrectAnswerIndex(
  answers: string[],
  shuffledAnswers: string[]
): number {
  return shuffledAnswers.indexOf(answers[0]);
}
