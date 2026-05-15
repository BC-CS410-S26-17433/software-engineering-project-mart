import { describe, it, expect } from 'vitest';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { validateDeck } from '../data/deckSchema';
import type { Deck } from '../types';

const DECKS_DIR = path.resolve(__dirname, '..', '..', 'public', 'decks');

async function loadDeck(deckId: string): Promise<Deck> {
  const raw = await fs.readFile(path.join(DECKS_DIR, `${deckId}.json`), 'utf8');
  const result = validateDeck(JSON.parse(raw));
  if (!result.ok) {
    throw new Error(
      `Deck "${deckId}" is invalid: ${result.errors.map((e) => `${e.path}: ${e.message}`).join('; ')}`
    );
  }
  return result.deck;
}

const cases: { id: string; difficulty: 'beginner' | 'intermediate' | 'advanced'; expectedCount: number }[] = [
  { id: 'french-beginner', difficulty: 'beginner', expectedCount: 8 },
  { id: 'french-intermediate', difficulty: 'intermediate', expectedCount: 5 },
  { id: 'french-advanced', difficulty: 'advanced', expectedCount: 3 },
];

describe('French decks', () => {
  it.each(cases)(
    '$id loads, has language "French", $expectedCount cards, all "fr-" ids and "$difficulty" difficulty',
    async ({ id, difficulty, expectedCount }) => {
      const deck = await loadDeck(id);

      expect(deck.language).toBe('French');
      expect(deck.cards).toHaveLength(expectedCount);

      for (const card of deck.cards) {
        expect(card.id, `card id should be prefixed "fr-": ${card.id}`).toMatch(/^fr-/);
        expect(card.difficulty, `card "${card.id}" difficulty should match deck tier`).toBe(difficulty);
        expect(card.answers.length, `card "${card.id}" should have at least 2 answers`).toBeGreaterThanOrEqual(2);
      }
    }
  );

  it('French card ids are unique across all three French decks', async () => {
    const decks = await Promise.all(cases.map((c) => loadDeck(c.id)));
    const allIds = decks.flatMap((d) => d.cards.map((c) => c.id));
    const duplicates = allIds.filter((id, i) => allIds.indexOf(id) !== i);
    expect(duplicates).toEqual([]);
  });
});
