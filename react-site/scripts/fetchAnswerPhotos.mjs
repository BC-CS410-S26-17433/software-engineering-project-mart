#!/usr/bin/env node
/**
 * Download real photos for every distinct answer word referenced by the
 * bundled decks. Existing files larger than the placeholder threshold are
 * left untouched, so this script is safe to re-run.
 *
 * Source: Wikipedia REST API page-summary thumbnail (free, no API key,
 * CC-licensed). Falls back to LoremFlickr keyword search if Wikipedia has
 * no thumbnail for the term.
 *
 * Usage:
 *   node scripts/fetchAnswerPhotos.mjs           # fill missing/placeholder
 *   node scripts/fetchAnswerPhotos.mjs --force   # redownload everything
 *   node scripts/fetchAnswerPhotos.mjs apple pen # only these words
 */

// Per-word overrides for Wikipedia article titles. Used when the bare word
// resolves to a disambiguation page or unrelated topic.
const WIKI_TITLE_OVERRIDES = {
  apple: 'Apple',
  pen: 'Pen',
  paper: 'Paper',
  pencil: 'Pencil',
  book: 'Book',
  car: 'Car',
  // 'House' resolves to a Japanese villa on Wikipedia; the single-family
  // detached home article uses a clearer everyday house photo.
  house: 'Single-family detached home',
  tree: 'Tree',
  dog: 'Dog',
  cat: 'Cat',
  bird: 'Bird',
  fish: 'Fish',
  horse: 'Horse',
  rabbit: 'Rabbit',
  banana: 'Banana',
  grape: 'Grape',
  orange: 'Orange (fruit)',
  milk: 'Milk',
  juice: 'Juice',
  water: 'Water',
  coffee: 'Coffee',
  bed: 'Bed',
  chair: 'Chair',
  table: 'Table (furniture)',
  desk: 'Desk',
  door: 'Door',
  window: 'Window',
  wall: 'Wall',
  floor: 'Floor',
  walk: 'Walking',
  run: 'Running',
  jump: 'Jumping',
  sit: 'Sitting',
  sleep: 'Sleep',
  cook: 'Cooking',
  read: 'Reading',
  write: 'Writing',
  draw: 'Drawing',
  erase: 'Eraser',
  count: 'Counting',
  speak: 'Speech',
  listen: 'Hearing',
  measure: 'Measurement',
  predict: 'Prediction',
  analyze: 'Analysis',
  research: 'Research',
  develop: 'Software development',
  destroy: 'Demolition',
  ignore: 'Attention',
  admire: 'Admiration',
  arrive: 'Arrival',
  assemble: 'Assembly line',
  repair: 'Maintenance',
};

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT = path.resolve(__dirname, '..');
const DECKS_DIR = path.join(ROOT, 'public', 'decks');
const ANSWERS_DIR = path.join(ROOT, 'public', 'images', 'answers');

// Placeholders in this folder are ~4-9 KB. Real photos are >> 12 KB.
const PLACEHOLDER_MAX_BYTES = 12_000;

const WIDTH = 480;
const HEIGHT = 360;

const args = process.argv.slice(2);
const force = args.includes('--force');
const onlyWords = args.filter((a) => !a.startsWith('--'));

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

async function loadDeckWords() {
  const entries = await fs.readdir(DECKS_DIR);
  const deckFiles = entries.filter((f) => f.endsWith('.json') && f !== 'manifest.json');
  const words = new Set();
  for (const file of deckFiles) {
    const raw = await fs.readFile(path.join(DECKS_DIR, file), 'utf8');
    const deck = JSON.parse(raw);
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

async function fileSizeOrZero(filePath) {
  try {
    const stat = await fs.stat(filePath);
    return stat.size;
  } catch {
    return 0;
  }
}

async function fetchWikipediaThumbnail(word) {
  const title = WIKI_TITLE_OVERRIDES[word.toLowerCase()] ?? word;
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
  const response = await fetch(url, {
    headers: { 'User-Agent': 'mart-deck-photo-fetcher/1.0 (local dev)' },
  });
  if (!response.ok) return null;
  const json = await response.json();
  // Prefer originalimage (full-size) but cap by request width below.
  const imageUrl = json?.originalimage?.source ?? json?.thumbnail?.source ?? null;
  if (!imageUrl) return null;
  // Wikipedia thumbnail URLs accept a trailing /<width>px-... transform; if we
  // got an originalimage, request a sized thumbnail for bandwidth.
  return imageUrl;
}

async function fetchLoremFlickr(word) {
  return `https://loremflickr.com/${WIDTH}/${HEIGHT}/${encodeURIComponent(word)}`;
}

async function downloadPhoto(word, destPath) {
  const sources = [];
  const wiki = await fetchWikipediaThumbnail(word);
  if (wiki) sources.push({ name: 'wikipedia', url: wiki });
  sources.push({ name: 'loremflickr', url: await fetchLoremFlickr(word) });

  let lastError;
  for (const source of sources) {
    try {
      const response = await fetch(source.url, {
        redirect: 'follow',
        headers: { 'User-Agent': 'mart-deck-photo-fetcher/1.0 (local dev)' },
      });
      if (!response.ok) {
        lastError = new Error(`HTTP ${response.status} from ${source.name}`);
        continue;
      }
      const buffer = Buffer.from(await response.arrayBuffer());
      if (buffer.length < 5_000) {
        lastError = new Error(`Suspiciously small (${buffer.length} bytes) from ${source.name}`);
        continue;
      }
      await fs.writeFile(destPath, buffer);
      return { size: buffer.length, source: source.name };
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError ?? new Error('No source succeeded');
}

async function main() {
  await fs.mkdir(ANSWERS_DIR, { recursive: true });

  const allWords = await loadDeckWords();
  const targets = onlyWords.length > 0 ? onlyWords : allWords;

  console.log(`Checking ${targets.length} answer word(s) in ${ANSWERS_DIR}`);

  let downloaded = 0;
  let skipped = 0;
  let failed = 0;

  for (const word of targets) {
    const slug = slugify(word);
    if (!slug) continue;
    const dest = path.join(ANSWERS_DIR, `${slug}.jpg`);
    const existingSize = await fileSizeOrZero(dest);

    if (!force && existingSize > PLACEHOLDER_MAX_BYTES) {
      skipped++;
      continue;
    }

    try {
      const result = await downloadPhoto(word, dest);
      console.log(`  + ${word.padEnd(14)} ${(result.size / 1024).toFixed(1)} KB  [${result.source}]`);
      downloaded++;
    } catch (error) {
      console.warn(`  ! ${word.padEnd(14)} failed: ${error.message}`);
      failed++;
    }
  }

  console.log(`\nDone. downloaded=${downloaded} skipped=${skipped} failed=${failed}`);
  if (failed > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
