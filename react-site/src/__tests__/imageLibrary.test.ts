import { describe, it, expect, vi } from 'vitest';
import { Deck } from '../types';
import {
  buildImageLibrary,
  getImageForWord,
  getLocalImageForWord,
  pickConfuserWord,
} from '../utils/imageLibrary';

const baseDeck: Deck = {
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

describe('imageLibrary', () => {
  describe('getLocalImageForWord', () => {
    it('slugifies words to image paths', () => {
      expect(getLocalImageForWord('Hello World')).toBe('/images/answers/hello-world.jpg');
    });

    it('returns unknown image for empty/unslugifiable words', () => {
      expect(getLocalImageForWord('!!!')).toBe('/images/answers/unknown.jpg');
      expect(getLocalImageForWord('')).toBe('/images/answers/unknown.jpg');
    });
  });

  describe('buildImageLibrary', () => {
    it('builds entries for all unique answer words', () => {
      const lib = buildImageLibrary(baseDeck);
      expect(Object.keys(lib).sort()).toEqual(['car', 'cat', 'dog', 'house']);
      expect(lib.house.correctImageUrl).toBe('/images/answers/house.jpg');
      expect(lib.house.confuserImageUrls).toEqual(['/images/answers/car.jpg']);
    });

    it('keeps per-answer slug image even when card.imageUrl is provided', () => {
      // card.imageUrl is reserved for the target-word prompt, not the answer
      // tile, so the answer tile should use the per-answer slug image.
      const deck: Deck = {
        ...baseDeck,
        cards: [
          {
            id: 'c1',
            targetWord: 'manzana',
            targetPronunciation: 'mahn-SAH-nah',
            answers: ['apple', 'orange'],
            difficulty: 'beginner',
            topic: 'food',
            imageUrl: '/images/words/es-004-primary.jpg',
          },
        ],
      };
      const lib = buildImageLibrary(deck);
      expect(lib.apple.correctImageUrl).toBe('/images/answers/apple.jpg');
      expect(lib.orange.correctImageUrl).toBe('/images/answers/orange.jpg');
    });

    it('seeds entries for cards whose correct answer was missing from set', () => {
      // Construct a deck where the first card's answer set is filtered out artificially
      const deck: Deck = {
        ...baseDeck,
        cards: [
          {
            id: 'c1',
            targetWord: 'gato',
            targetPronunciation: 'GAH-toh',
            answers: ['kitty', 'puppy'],
            difficulty: 'beginner',
            topic: 'animals',
          },
        ],
      };
      const lib = buildImageLibrary(deck);
      expect(lib.kitty.correctImageUrl).toBe('/images/answers/kitty.jpg');
      expect(lib.kitty.confuserImageUrls).toEqual(['/images/answers/puppy.jpg']);
    });
  });

  describe('getImageForWord', () => {
    it('returns the library entry url', () => {
      const lib = buildImageLibrary(baseDeck);
      expect(getImageForWord('house', lib)).toBe('/images/answers/house.jpg');
    });

    it('returns fallback when not found', () => {
      expect(getImageForWord('missing', {})).toBe('/images/answers/unknown.jpg');
    });
  });

  describe('pickConfuserWord', () => {
    it('chooses a word from another card not in the answers set', () => {
      const card = baseDeck.cards[0];
      const word = pickConfuserWord(card, baseDeck);
      expect(word).toBe('dog');
    });

    it('falls back to another card when candidates filtered out', () => {
      const deck: Deck = {
        ...baseDeck,
        cards: [
          baseDeck.cards[0],
          // second card's first answer matches an answer in card 1, so candidates will be empty
          {
            id: 'c2',
            targetWord: 'auto',
            targetPronunciation: 'OW-toh',
            answers: ['car', 'house'],
            difficulty: 'beginner',
            topic: 'transport',
          },
        ],
      };
      const word = pickConfuserWord(deck.cards[0], deck);
      expect(word).toBe('car');
    });

    it('returns own first answer when no other cards exist', () => {
      const deck: Deck = { ...baseDeck, cards: [baseDeck.cards[0]] };
      const word = pickConfuserWord(deck.cards[0], deck);
      expect(word).toBe('house');
    });

    it('uses Math.random to select among multiple candidates', () => {
      const deck: Deck = {
        ...baseDeck,
        cards: [
          baseDeck.cards[0],
          baseDeck.cards[1],
          {
            id: 'c3',
            targetWord: 'libro',
            targetPronunciation: 'LEE-broh',
            answers: ['book', 'pen'],
            difficulty: 'beginner',
            topic: 'school',
          },
        ],
      };
      const spy = vi.spyOn(Math, 'random').mockReturnValue(0.99);
      try {
        const word = pickConfuserWord(deck.cards[0], deck);
        expect(['dog', 'book']).toContain(word);
      } finally {
        spy.mockRestore();
      }
    });
  });
});
