#!/usr/bin/env node
/**
 * Re-encode every photo under public/images/answers/ to a sane size for the
 * gameplay UI. Tiles render at roughly 420x315 CSS pixels on desktop, so a
 * max edge of 1024 px at JPEG quality ~80 looks crisp on retina without
 * shipping multi-megabyte assets.
 *
 * Re-running is safe: a file is only rewritten if the result is smaller
 * than the original (or --force is passed).
 *
 * Usage:
 *   node scripts/resizeAnswerPhotos.mjs
 *   node scripts/resizeAnswerPhotos.mjs --force
 *   node scripts/resizeAnswerPhotos.mjs apple pen   # only these stems
 */

import { readdir, readFile, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ANSWERS_DIR = path.resolve(__dirname, '..', 'public', 'images', 'answers');
const MAX_EDGE = 1024;
const JPEG_QUALITY = 80;
// Files at or under this size are either placeholders or already small enough
// that re-encoding can drop them below the placeholder threshold enforced by
// answerImages.assets.test.ts. Leave them alone.
const SKIP_IF_UNDER_BYTES = 16 * 1024;

const args = process.argv.slice(2);
const force = args.includes('--force');
const onlyStems = new Set(args.filter((a) => !a.startsWith('--')));

const fmt = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

async function processFile(file) {
  const full = path.join(ANSWERS_DIR, file);
  const ext = path.extname(file).toLowerCase();
  if (!['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) return null;

  const stem = path.basename(file, ext);
  if (onlyStems.size > 0 && !onlyStems.has(stem)) return null;

  const original = await readFile(full);
  const before = original.length;

  if (!force && before <= SKIP_IF_UNDER_BYTES) {
    return { file, before, after: before, skipped: true };
  }

  const pipeline = sharp(original).rotate().resize({
    width: MAX_EDGE,
    height: MAX_EDGE,
    fit: 'inside',
    withoutEnlargement: true,
  });

  const output =
    ext === '.png'
      ? await pipeline.png({ compressionLevel: 9 }).toBuffer()
      : await pipeline.jpeg({ quality: JPEG_QUALITY, mozjpeg: true }).toBuffer();

  const after = output.length;
  const saved = before - after;

  if (!force && saved <= 0) {
    return { file, before, after, skipped: true };
  }

  await writeFile(full, output);
  return { file, before, after, skipped: false };
}

async function main() {
  await stat(ANSWERS_DIR).catch(() => {
    throw new Error(`Answers directory not found: ${ANSWERS_DIR}`);
  });
  const files = (await readdir(ANSWERS_DIR)).sort();

  let totalBefore = 0;
  let totalAfter = 0;
  let touched = 0;
  let skipped = 0;

  for (const file of files) {
    const result = await processFile(file);
    if (!result) continue;
    totalBefore += result.before;
    totalAfter += result.after;
    if (result.skipped) {
      skipped += 1;
      continue;
    }
    touched += 1;
    const delta = result.before - result.after;
    const pct = ((delta / result.before) * 100).toFixed(0);
    console.log(
      `  ${result.file.padEnd(20)} ${fmt(result.before).padStart(10)} -> ${fmt(result.after).padStart(10)}  (-${pct}%)`,
    );
  }

  const totalSaved = totalBefore - totalAfter;
  console.log('');
  console.log(`Rewrote ${touched} file(s), skipped ${skipped}.`);
  if (totalBefore > 0) {
    console.log(
      `Total: ${fmt(totalBefore)} -> ${fmt(totalAfter)} (saved ${fmt(totalSaved)})`,
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
