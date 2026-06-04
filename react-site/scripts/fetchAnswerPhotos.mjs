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
  // 'Pen' on Wikipedia currently resolves to an article whose lead image
  // is a star-trail night sky — not at all readable as a writing pen.
  // 'Ballpoint pen' opens with a clean photo of a single ballpoint pen.
  pen: 'Ballpoint pen',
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
  // 'Water' resolves to a generic blue water surface (sky/ocean look).
  // 'Drinking water' opened with a tap that read more like plumbing than
  // a drink. 'Bottled water' opens with a clear plastic water bottle —
  // immediately recognizable as drinkable water.
  water: 'Bottled water',
  coffee: 'Coffee',
  bed: 'Bed',
  chair: 'Chair',
  // 'Table (furniture)' uses an ornate antique table that doesn't read
  // as the everyday "table" a learner expects. 'Picnic table' opens with
  // a plain wooden table photo that unambiguously reads as a table.
  table: 'Picnic table',
  desk: 'Desk',
  door: 'Door',
  window: 'Window',
  wall: 'Wall',
  floor: 'Floor',
  walk: 'Walking',
  run: 'Running',
  jump: 'Jumping',
  sit: 'Sitting',
  // 'Sleep' opens with a 17th-century oil painting. 'Nap' opens with a clean,
  // modern photograph of a person napping in a hammock — immediately
  // recognizable as the act of sleeping.
  sleep: 'Nap',
  cook: 'Cooking',
  read: 'Reading',
  // 'Writing' resolves to an article whose lead image is the Rosetta Stone — an
  // ancient artifact, not someone in the act of writing. 'Penmanship' opens
  // with a clean photo of cursive on lined paper, which reads unambiguously
  // as the act of writing.
  write: 'Penmanship',
  draw: 'Drawing',
  erase: 'Eraser',
  count: 'Counting',
  // 'Speech' uses a generic abstract diagram. 'Public speaking' opens with a
  // photo of a person at a podium giving a speech, which clearly depicts the
  // act of speaking.
  speak: 'Public speaking',
  // 'Hearing' opens with a video-still diagram of how sound travels to the
  // brain — abstract, not visually recognizable as the act of listening.
  // 'Listening' opens with a photo of a person actively listening.
  listen: 'Listening',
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

// Defensive cap so a runaway/redirected source cannot fill the repo with a
// multi-hundred-MB "image". Real answer photos are well under this.
const MAX_DOWNLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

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

// Defense in depth: even though slugify only emits [a-z0-9-], assert that the
// resolved destination stays inside ANSWERS_DIR so future callers (or arg
// parsing changes) cannot trick this script into writing outside the answers
// folder via path traversal.
function resolveSafeAnswerPath(slug) {
  const dest = path.resolve(ANSWERS_DIR, `${slug}.jpg`);
  const root = path.resolve(ANSWERS_DIR) + path.sep;
  if (!dest.startsWith(root)) {
    throw new Error(`Refusing to write outside ANSWERS_DIR: ${dest}`);
  }
  return dest;
}

// Only allow https sources. http:// is a downgrade risk and javascript:/file:/
// data: are obviously unsafe to fetch and persist as image bytes.
function assertHttpsUrl(url, sourceName) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`Invalid URL from ${sourceName}: ${url}`);
  }
  if (parsed.protocol !== 'https:') {
    throw new Error(`Refusing non-https URL from ${sourceName}: ${parsed.protocol}//`);
  }
  return parsed;
}

// JPEG: FF D8 FF, PNG: 89 50 4E 47 0D 0A 1A 0A. Reject anything else so a
// compromised/typosquatted host cannot ship arbitrary bytes (HTML, scripts,
// executables) into the bundled assets folder.
function looksLikeImageBuffer(buffer) {
  if (buffer.length < 8) return false;
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;
  return isJpeg || isPng;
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
  // Prefer the sized thumbnail (typically 320px wide, ~30-80 KB) over the
  // originalimage which can be multi-MB. Fall back to originalimage only
  // if no thumbnail exists.
  const imageUrl = json?.thumbnail?.source ?? json?.originalimage?.source ?? null;
  if (!imageUrl) return null;
  return imageUrl;
}

async function fetchLoremFlickr(word) {
  return `https://loremflickr.com/${WIDTH}/${HEIGHT}/${encodeURIComponent(word)}`;
}

async function downloadPhoto(word, destPath) {
  const sources = [];
  const wiki = await fetchWikipediaThumbnail(word);
  if (wiki) sources.push({ name: 'wikipedia', url: wiki });
  // NOTE: We intentionally do not fall back to LoremFlickr here. Random Flickr
  // photos tagged with a short English verb (e.g. "listen", "speak", "draw")
  // are heavily polluted with unrelated content (album titles, place names,
  // tour photos), which produced wildly misleading answer images. If a word
  // has no usable Wikipedia thumbnail, the file is left untouched and the
  // operator should add a WIKI_TITLE_OVERRIDES entry pointing at a better
  // article.

  let lastError;
  for (const source of sources) {
    try {
      assertHttpsUrl(source.url, source.name);
      const response = await fetch(source.url, {
        redirect: 'follow',
        headers: { 'User-Agent': 'mart-deck-photo-fetcher/1.0 (local dev)' },
      });
      if (!response.ok) {
        lastError = new Error(`HTTP ${response.status} from ${source.name}`);
        continue;
      }
      // Re-check after redirects: the final URL must still be https.
      assertHttpsUrl(response.url || source.url, `${source.name} (final)`);

      const contentType = response.headers.get('content-type') ?? '';
      if (!/^image\//i.test(contentType)) {
        lastError = new Error(`Non-image content-type "${contentType}" from ${source.name}`);
        continue;
      }

      const declaredLength = Number(response.headers.get('content-length') ?? '0');
      if (declaredLength > MAX_DOWNLOAD_BYTES) {
        lastError = new Error(
          `Declared size ${declaredLength} exceeds cap ${MAX_DOWNLOAD_BYTES} from ${source.name}`
        );
        continue;
      }

      const buffer = Buffer.from(await response.arrayBuffer());
      // Wikipedia 330px thumbnails for simple line-art / diagram leads can be
      // as small as ~2 KB but are still legitimate. We only reject responses
      // that are too small to be a real image header + a few pixels.
      if (buffer.length < 1_500) {
        lastError = new Error(`Suspiciously small (${buffer.length} bytes) from ${source.name}`);
        continue;
      }
      if (buffer.length > MAX_DOWNLOAD_BYTES) {
        lastError = new Error(
          `Downloaded ${buffer.length} bytes exceeds cap ${MAX_DOWNLOAD_BYTES} from ${source.name}`
        );
        continue;
      }
      if (!looksLikeImageBuffer(buffer)) {
        lastError = new Error(`Bytes do not match JPEG/PNG magic header from ${source.name}`);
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
  let firstNetworkCall = true;

  for (const word of targets) {
    const slug = slugify(word);
    if (!slug) continue;
    let dest;
    try {
      dest = resolveSafeAnswerPath(slug);
    } catch (error) {
      console.warn(`  ! ${word.padEnd(14)} unsafe slug: ${error.message}`);
      failed++;
      continue;
    }
    const existingSize = await fileSizeOrZero(dest);

    if (!force && existingSize > PLACEHOLDER_MAX_BYTES) {
      skipped++;
      continue;
    }

    // Wikipedia's REST API will start returning 429 if we hammer it back to
    // back. A short delay between fetches keeps us comfortably under the
    // public rate limit while still finishing the full word list quickly.
    if (!firstNetworkCall) {
      await new Promise((resolve) => setTimeout(resolve, 700));
    }
    firstNetworkCall = false;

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
