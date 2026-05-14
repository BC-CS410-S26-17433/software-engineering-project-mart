import { describe, it, expect } from 'vitest';
import { promises as fs } from 'node:fs';
import path from 'node:path';

// Anything <= this many bytes is considered a placeholder (text-on-gray) JPEG.
// Real photos in the answers folder are well above this size.
const PLACEHOLDER_MAX_BYTES = 12_000;

const ROOT = path.resolve(__dirname, '..', '..');
const DECKS_DIR = path.join(ROOT, 'public', 'decks');
const ANSWERS_DIR = path.join(ROOT, 'public', 'images', 'answers');

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

interface DeckCard {
  answers?: string[];
}
interface DeckFile {
  cards?: DeckCard[];
}

async function loadDeckAnswerWords(): Promise<string[]> {
  const entries = await fs.readdir(DECKS_DIR);
  const deckFiles = entries.filter((f) => f.endsWith('.json') && f !== 'manifest.json');
  const words = new Set<string>();
  for (const file of deckFiles) {
    const raw = await fs.readFile(path.join(DECKS_DIR, file), 'utf8');
    const deck = JSON.parse(raw) as DeckFile;
    for (const card of deck.cards ?? []) {
      for (const answer of card.answers ?? []) {
        if (typeof answer === 'string' && answer.trim()) {
          words.add(answer.trim());
        }
      }
    }
  }
  return Array.from(words).sort();
}

describe('answer image assets', () => {
  it('every deck answer word has a real photo (not a placeholder) in /images/answers', async () => {
    const words = await loadDeckAnswerWords();
    expect(words.length).toBeGreaterThan(0);

    const missing: string[] = [];
    const placeholders: { word: string; bytes: number }[] = [];

    for (const word of words) {
      const file = path.join(ANSWERS_DIR, `${slugify(word)}.jpg`);
      try {
        const stat = await fs.stat(file);
        if (stat.size <= PLACEHOLDER_MAX_BYTES) {
          placeholders.push({ word, bytes: stat.size });
        }
      } catch {
        missing.push(word);
      }
    }

    const messageParts: string[] = [];
    if (missing.length > 0) {
      messageParts.push(`Missing answer photos: ${missing.join(', ')}`);
    }
    if (placeholders.length > 0) {
      messageParts.push(
        `Placeholder-sized answer photos (<= ${PLACEHOLDER_MAX_BYTES} bytes): ${placeholders
          .map((p) => `${p.word} (${p.bytes}B)`)
          .join(', ')}`
      );
    }
    if (messageParts.length > 0) {
      messageParts.push('Run `npm run fetch:photos` to download real photos.');
    }

    expect(messageParts, messageParts.join('\n')).toEqual([]);
  });
});
