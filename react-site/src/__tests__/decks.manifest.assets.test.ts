import { describe, it, expect } from 'vitest';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { validateDeck } from '../data/deckSchema';

const ROOT = path.resolve(__dirname, '..', '..');
const DECKS_DIR = path.join(ROOT, 'public', 'decks');
const WORD_IMAGES_DIR = path.join(ROOT, 'public', 'images', 'words');
const MANIFEST_PATH = path.join(DECKS_DIR, 'manifest.json');

interface ManifestEntry {
  id: string;
}
interface Manifest {
  decks: ManifestEntry[];
}

async function readJson<T>(filePath: string): Promise<T> {
  const raw = await fs.readFile(filePath, 'utf8');
  return JSON.parse(raw) as T;
}

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.stat(filePath);
    return true;
  } catch {
    return false;
  }
}

describe('decks manifest assets', () => {
  it('every manifest entry points to an existing, schema-valid deck file', async () => {
    const manifest = await readJson<Manifest>(MANIFEST_PATH);
    expect(manifest.decks.length).toBeGreaterThan(0);

    const failures: string[] = [];
    for (const entry of manifest.decks) {
      const deckPath = path.join(DECKS_DIR, `${entry.id}.json`);
      if (!(await fileExists(deckPath))) {
        failures.push(`Missing deck file for manifest id "${entry.id}" (${deckPath})`);
        continue;
      }
      const payload = await readJson<unknown>(deckPath);
      const result = validateDeck(payload);
      if (!result.ok) {
        const errs = result.errors.map((e) => `${e.path}: ${e.message}`).join('; ');
        failures.push(`Deck "${entry.id}" failed validation: ${errs}`);
      }
    }

    expect(failures, failures.join('\n')).toEqual([]);
  });

  it('has no duplicate card ids across all decks', async () => {
    const manifest = await readJson<Manifest>(MANIFEST_PATH);
    const seen = new Map<string, string>(); // cardId -> deckId
    const duplicates: string[] = [];

    for (const entry of manifest.decks) {
      const payload = await readJson<{ cards: { id: string }[] }>(
        path.join(DECKS_DIR, `${entry.id}.json`)
      );
      for (const card of payload.cards ?? []) {
        const previous = seen.get(card.id);
        if (previous) {
          duplicates.push(`Card id "${card.id}" appears in both "${previous}" and "${entry.id}"`);
        } else {
          seen.set(card.id, entry.id);
        }
      }
    }

    expect(duplicates, duplicates.join('\n')).toEqual([]);
  });

  it('every referenced card image exists in /images/words', async () => {
    const manifest = await readJson<Manifest>(MANIFEST_PATH);
    const missing: string[] = [];

    for (const entry of manifest.decks) {
      const payload = await readJson<{
        cards: { id: string; imageUrl?: string; secondaryImageUrl?: string }[];
      }>(path.join(DECKS_DIR, `${entry.id}.json`));

      for (const card of payload.cards ?? []) {
        for (const url of [card.imageUrl, card.secondaryImageUrl]) {
          if (!url) continue;
          // Strip leading "/images/words/" and resolve under WORD_IMAGES_DIR.
          const prefix = '/images/words/';
          if (!url.startsWith(prefix)) {
            missing.push(`Deck "${entry.id}" card "${card.id}" has unexpected image path: ${url}`);
            continue;
          }
          const filePath = path.join(WORD_IMAGES_DIR, url.slice(prefix.length));
          if (!(await fileExists(filePath))) {
            missing.push(`Deck "${entry.id}" card "${card.id}" references missing image: ${url}`);
          }
        }
      }
    }

    expect(missing, missing.join('\n')).toEqual([]);
  });
});
