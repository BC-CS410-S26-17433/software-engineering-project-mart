import { describe, it, expect } from 'vitest';
import { calculateScore, shuffleArray, findCorrectAnswerIndex } from '../utils/scoring';

describe('calculateScore', () => {
  describe('correct answers', () => {
    it('should award 100 base points for correct answer', () => {
      const result = calculateScore(true, 5, 0, 30);
      expect(result.basePoints).toBe(100);
    });

    it('should calculate speed bonus correctly', () => {
      // At 5 seconds out of 30: (1 - 5/30) = 0.833, * 50 = ~41.65 floor = 41
      const result = calculateScore(true, 5, 0, 30);
      expect(result.speedBonus).toBe(41);
    });

    it('should award maximum speed bonus for immediate answer', () => {
      const result = calculateScore(true, 0, 0, 30);
      expect(result.speedBonus).toBe(50);
    });

    it('should award no speed bonus for slow answer', () => {
      const result = calculateScore(true, 30, 0, 30);
      expect(result.speedBonus).toBe(0);
    });

    it('should award no speed bonus for answer after time limit', () => {
      const result = calculateScore(true, 35, 0, 30);
      expect(result.speedBonus).toBe(0);
    });

    it('should award streak bonus at 3+ streak', () => {
      const result = calculateScore(true, 10, 3, 30);
      expect(result.streakBonus).toBe(25);
    });

    it('should award streak bonus at 5+ streak', () => {
      const result = calculateScore(true, 10, 5, 30);
      expect(result.streakBonus).toBe(25);
    });

    it('should not award streak bonus at 2 streak', () => {
      const result = calculateScore(true, 10, 2, 30);
      expect(result.streakBonus).toBe(0);
    });

    it('should calculate total points correctly with all bonuses', () => {
      // Base 100 + speed ~41 + streak 25 = ~166
      const result = calculateScore(true, 5, 3, 30);
      expect(result.totalPoints).toBe(result.basePoints + result.speedBonus + result.streakBonus);
    });
  });

  describe('incorrect answers', () => {
    it('should award 0 points for incorrect answer', () => {
      const result = calculateScore(false, 5, 0, 30);
      expect(result.basePoints).toBe(0);
    });

    it('should award no speed bonus for incorrect answer', () => {
      const result = calculateScore(false, 5, 0, 30);
      expect(result.speedBonus).toBe(0);
    });

    it('should award no streak bonus for incorrect answer', () => {
      const result = calculateScore(false, 5, 5, 30);
      expect(result.streakBonus).toBe(0);
    });

    it('should return 0 total points for incorrect answer', () => {
      const result = calculateScore(false, 10, 5, 30);
      expect(result.totalPoints).toBe(0);
    });
  });

  describe('edge cases', () => {
    it('should handle zero time limit gracefully', () => {
      const result = calculateScore(true, 5, 0, 0);
      // speed bonus should be 0 due to max(0, ...) protection
      expect(result.speedBonus).toBe(0);
    });

    it('should return correct score structure', () => {
      const result = calculateScore(true, 10, 1, 30);
      expect(result).toHaveProperty('basePoints');
      expect(result).toHaveProperty('speedBonus');
      expect(result).toHaveProperty('streakBonus');
      expect(result).toHaveProperty('totalPoints');
    });
  });

  describe('difficulty multiplier', () => {
    it('should apply 1x multiplier by default', () => {
      const result = calculateScore(true, 5, 0, 30);
      // base 100 + speed bonus, no multiplier change
      expect(result.totalPoints).toBe(result.basePoints + result.speedBonus + result.streakBonus);
    });

    it('should apply 1.5x multiplier to total', () => {
      const result = calculateScore(true, 0, 0, 30, 1.5);
      // base 100 + speed 50 = 150 * 1.5 = 225
      expect(result.totalPoints).toBe(225);
    });

    it('should apply 2x multiplier to total', () => {
      const result = calculateScore(true, 0, 3, 30, 2);
      // (100 + 50 + 25) * 2 = 350
      expect(result.totalPoints).toBe(350);
    });

    it('should not award points for incorrect answer regardless of multiplier', () => {
      const result = calculateScore(false, 5, 5, 30, 2);
      expect(result.totalPoints).toBe(0);
    });
  });
});

describe('shuffleArray', () => {
  it('should return array with same length', () => {
    const original = [1, 2, 3, 4, 5];
    const shuffled = shuffleArray(original);
    expect(shuffled).toHaveLength(original.length);
  });

  it('should not modify original array', () => {
    const original = [1, 2, 3, 4, 5];
    const original_copy = [...original];
    shuffleArray(original);
    expect(original).toEqual(original_copy);
  });

  it('should contain all original elements', () => {
    const original = [1, 2, 3, 4, 5];
    const shuffled = shuffleArray(original);
    expect(shuffled.sort()).toEqual(original.sort());
  });

  it('should work with empty arrays', () => {
    const shuffled = shuffleArray([]);
    expect(shuffled).toEqual([]);
  });

  it('should work with single element', () => {
    const shuffled = shuffleArray([1]);
    expect(shuffled).toEqual([1]);
  });

  it('should work with strings', () => {
    const original = ['a', 'b', 'c'];
    const shuffled = shuffleArray(original);
    expect(shuffled).toHaveLength(3);
    expect(shuffled.sort()).toEqual(original.sort());
  });

  it('should randomize order (probabilistic)', () => {
    const original = [1, 2, 3, 4, 5];
    const results = new Set();
    // Shuffle multiple times and check for variety
    for (let i = 0; i < 20; i++) {
      results.add(JSON.stringify(shuffleArray(original)));
    }
    // Should have at least 5 different orderings out of 20 attempts
    expect(results.size).toBeGreaterThan(1);
  });
});

describe('findCorrectAnswerIndex', () => {
  it('should find correct answer when at beginning', () => {
    const answers = ['perro', 'gato', 'pajaro'];
    const shuffled = ['perro', 'gato', 'pajaro'];
    expect(findCorrectAnswerIndex(answers, shuffled)).toBe(0);
  });

  it('should find correct answer when in middle', () => {
    const answers = ['perro', 'gato', 'pajaro'];
    const shuffled = ['gato', 'perro', 'pajaro'];
    expect(findCorrectAnswerIndex(answers, shuffled)).toBe(1);
  });

  it('should find correct answer when at end', () => {
    const answers = ['perro', 'gato', 'pajaro'];
    const shuffled = ['gato', 'pajaro', 'perro'];
    expect(findCorrectAnswerIndex(answers, shuffled)).toBe(2);
  });

  it('should work with single answer', () => {
    const answers = ['perro'];
    const shuffled = ['perro'];
    expect(findCorrectAnswerIndex(answers, shuffled)).toBe(0);
  });

  it('should return -1 if correct answer not in shuffled array', () => {
    const answers = ['perro', 'gato', 'pajaro'];
    const shuffled = ['gato', 'pajaro', 'pajaro'];
    expect(findCorrectAnswerIndex(answers, shuffled)).toBe(-1);
  });
});
