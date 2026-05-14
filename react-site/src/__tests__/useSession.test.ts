import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useSession } from '../hooks/useSession';
import { Deck } from '../types';

const deck: Deck = {
  id: 'd1',
  name: 'Test',
  description: '',
  language: 'Spanish',
  cards: [
    {
      id: 'c1',
      targetWord: 'casa',
      targetPronunciation: 'KAH-sah',
      answers: ['house', 'car'],
      difficulty: 'beginner',
      topic: 'home',
    },
    {
      id: 'c2',
      targetWord: 'perro',
      targetPronunciation: 'PEH-roh',
      answers: ['dog', 'cat'],
      difficulty: 'beginner',
      topic: 'animals',
    },
  ],
};

describe('useSession', () => {
  beforeEach(() => {
    // Make shuffle deterministic
    vi.spyOn(Math, 'random').mockReturnValue(0);
  });

  it('initializes with empty session', () => {
    const { result } = renderHook(() => useSession());
    expect(result.current.sessionState.currentDeck).toBeNull();
    expect(result.current.sessionState.rounds).toEqual([]);
    expect(result.current.sessionState.score).toBe(0);
    expect(result.current.sessionState.isPaused).toBe(false);
  });

  it('startSession builds rounds limited by numCards and uses default settings', () => {
    const { result } = renderHook(() => useSession());
    act(() => result.current.startSession(deck));
    expect(result.current.sessionState.currentDeck).toBe(deck);
    expect(result.current.sessionState.rounds.length).toBeLessThanOrEqual(deck.cards.length);
    expect(result.current.sessionState.rounds[0].timeLimit).toBe(30);
  });

  it('startSession respects custom settings', () => {
    const { result } = renderHook(() => useSession());
    act(() =>
      result.current.startSession(deck, {
        roundTimeSeconds: 45,
        numCards: 1,
        difficultyMultiplier: 2,
      })
    );
    expect(result.current.sessionState.rounds).toHaveLength(1);
    expect(result.current.sessionState.rounds[0].timeLimit).toBe(45);
  });

  it('startSession picks a confuser when card has only one answer', () => {
    const oneAnswerDeck: Deck = {
      ...deck,
      cards: [
        {
          id: 'c1',
          targetWord: 'casa',
          targetPronunciation: 'KAH-sah',
          answers: ['house'],
          difficulty: 'beginner',
          topic: 'home',
        },
        {
          id: 'c2',
          targetWord: 'perro',
          targetPronunciation: 'PEH-roh',
          answers: ['dog'],
          difficulty: 'beginner',
          topic: 'animals',
        },
      ],
    };
    const { result } = renderHook(() => useSession());
    act(() => result.current.startSession(oneAnswerDeck));
    const round = result.current.sessionState.rounds[0];
    expect(round.shuffledAnswers).toHaveLength(2);
  });

  it('addScore increments the score', () => {
    const { result } = renderHook(() => useSession());
    act(() => result.current.startSession(deck));
    act(() => result.current.addScore(150));
    expect(result.current.sessionState.score).toBe(150);
  });

  it('nextRound advances index and marks completed at the end', () => {
    const { result } = renderHook(() => useSession());
    act(() =>
      result.current.startSession(deck, { roundTimeSeconds: 30, numCards: 2, difficultyMultiplier: 1 })
    );
    act(() => result.current.nextRound());
    expect(result.current.sessionState.currentRoundIndex).toBe(1);
    expect(result.current.sessionState.completed).toBe(false);
    act(() => result.current.nextRound());
    expect(result.current.sessionState.completed).toBe(true);
  });

  it('pauseSession and resumeSession toggle isPaused', () => {
    const { result } = renderHook(() => useSession());
    act(() => result.current.startSession(deck));
    act(() => result.current.pauseSession());
    expect(result.current.sessionState.isPaused).toBe(true);
    act(() => result.current.resumeSession());
    expect(result.current.sessionState.isPaused).toBe(false);
  });

  it('resetSession returns to initial empty state', () => {
    const { result } = renderHook(() => useSession());
    act(() => result.current.startSession(deck));
    act(() => result.current.addScore(50));
    act(() => result.current.resetSession());
    expect(result.current.sessionState.currentDeck).toBeNull();
    expect(result.current.sessionState.rounds).toEqual([]);
    expect(result.current.sessionState.score).toBe(0);
  });

  it('rounds use FALLBACK_IMAGE when image lookup yields nothing', () => {
    // A deck with answers comprising only special chars would slugify to "" -> unknown.jpg
    const specialDeck: Deck = {
      ...deck,
      cards: [
        {
          id: 'c1',
          targetWord: 'x',
          targetPronunciation: 'x',
          answers: ['!!!', '???'],
          difficulty: 'beginner',
          topic: 't',
        },
      ],
    };
    const { result } = renderHook(() => useSession());
    act(() => result.current.startSession(specialDeck));
    expect(result.current.sessionState.rounds[0].answerImageUrls).toEqual([
      '/images/answers/unknown.jpg',
      '/images/answers/unknown.jpg',
    ]);
  });
});
