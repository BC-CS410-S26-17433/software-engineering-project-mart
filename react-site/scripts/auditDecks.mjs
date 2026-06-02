#!/usr/bin/env node
/**
 * Deck content audit
 * ==================
 *
 * Reads every deck under react-site/public/decks/ and reports issues that
 * make a card harder for a learner to answer correctly:
 *
 *   - imageUrl / secondaryImageUrl missing on disk
 *   - image file is suspiciously small (likely a placeholder)
 *   - per-answer photo (public/images/answers/<answer>.jpg) missing or tiny
 *   - the correct answer (answers[0]) does not appear in the answers list
 *     (defensive — should never happen)
 *   - duplicate answers within a card
 *   - duplicate distractors that match the correct answer (case-insensitive)
 *   - the same English answer is used as the correct answer for more than
 *     one card in the same deck (a learner cannot tell the cards apart)
 *
 * It also generates a static HTML preview at react-site/audit/deck-audit.html
 * so you can scroll through every card and visually confirm that the photo
 * and the correct English word agree.
 *
 * Usage (run from react-site/):
 *   node scripts/auditDecks.mjs            # human-readable report + html
 *   node scripts/auditDecks.mjs --json     # machine-readable JSON only
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const DECKS_DIR = path.join(PUBLIC_DIR, 'decks');
const WORDS_DIR = path.join(PUBLIC_DIR, 'images', 'words');
const ANSWERS_DIR = path.join(PUBLIC_DIR, 'images', 'answers');
const AUDIT_DIR = path.join(ROOT, 'audit');
const HTML_OUT = path.join(AUDIT_DIR, 'deck-audit.html');

// Files smaller than this are almost certainly placeholders, not real
// photos. The original placeholder JPEGs in the repo are 4-5 KB.
const PLACEHOLDER_BYTES = 6 * 1024;

const args = new Set(process.argv.slice(2));
const jsonOnly = args.has('--json');

// ---- helpers --------------------------------------------------------------

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function publicPathToDisk(publicPath) {
  // /images/words/foo.jpg -> <PUBLIC>/images/words/foo.jpg
  if (!publicPath || typeof publicPath !== 'string') return null;
  if (publicPath.startsWith('http')) return null; // remote, skip disk check
  const trimmed = publicPath.startsWith('/') ? publicPath.slice(1) : publicPath;
  return path.join(PUBLIC_DIR, trimmed);
}

function inspectImage(publicPath) {
  if (!publicPath) return { status: 'missing-field' };
  const disk = publicPathToDisk(publicPath);
  if (!disk) return { status: 'remote', publicPath };
  if (!fs.existsSync(disk)) return { status: 'missing', publicPath, disk };
  const size = fs.statSync(disk).size;
  return {
    status: size < PLACEHOLDER_BYTES ? 'placeholder' : 'ok',
    publicPath,
    disk,
    size,
  };
}

function answerImageFor(answer) {
  // Mirrors the convention used by scripts/fetchAnswerPhotos.mjs.
  const slug = answer.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return `/images/answers/${slug}.jpg`;
}

// ---- audit ----------------------------------------------------------------

const manifest = readJson(path.join(DECKS_DIR, 'manifest.json'));
const decks = manifest.decks.map((entry) => {
  const file = path.join(DECKS_DIR, `${entry.id}.json`);
  return { entryId: entry.id, file, deck: readJson(file) };
});

const report = {
  scannedAt: new Date().toISOString(),
  decks: [],
  totals: { cards: 0, errors: 0, warnings: 0 },
};

for (const { deck } of decks) {
  const deckReport = {
    id: deck.id,
    name: deck.name,
    language: deck.language,
    cards: [],
    deckIssues: [],
  };

  // Detect duplicate correct answers across the deck.
  const correctAnswerCounts = new Map();
  for (const card of deck.cards ?? []) {
    const correct = (card.answers?.[0] ?? '').trim().toLowerCase();
    if (correct) correctAnswerCounts.set(correct, (correctAnswerCounts.get(correct) ?? 0) + 1);
  }
  for (const [answer, count] of correctAnswerCounts) {
    if (count > 1) {
      deckReport.deckIssues.push({
        severity: 'error',
        message: `Correct answer "${answer}" is used by ${count} cards — learners can't tell them apart.`,
      });
    }
  }

  for (const card of deck.cards ?? []) {
    const issues = [];
    const correct = (card.answers?.[0] ?? '').trim();
    if (!correct) {
      issues.push({ severity: 'error', message: 'Card has no correct answer (answers[0] missing).' });
    }

    // Duplicate answers.
    if (Array.isArray(card.answers)) {
      const lower = card.answers.map((a) => a.toLowerCase());
      const dupes = lower.filter((v, i) => lower.indexOf(v) !== i);
      for (const dup of new Set(dupes)) {
        issues.push({ severity: 'error', message: `Duplicate answer "${dup}" in card.` });
      }
    } else {
      issues.push({ severity: 'error', message: 'answers must be an array.' });
    }

    const primary = inspectImage(card.imageUrl);
    const secondary = inspectImage(card.secondaryImageUrl);
    if (primary.status === 'missing') {
      issues.push({ severity: 'error', message: `Primary image missing on disk: ${card.imageUrl}` });
    } else if (primary.status === 'placeholder') {
      issues.push({
        severity: 'warning',
        message: `Primary image is only ${primary.size} bytes (likely placeholder): ${card.imageUrl}`,
      });
    }
    if (card.secondaryImageUrl) {
      if (secondary.status === 'missing') {
        issues.push({
          severity: 'warning',
          message: `Secondary image missing on disk: ${card.secondaryImageUrl}`,
        });
      } else if (secondary.status === 'placeholder') {
        issues.push({
          severity: 'warning',
          message: `Secondary image is only ${secondary.size} bytes (likely placeholder): ${card.secondaryImageUrl}`,
        });
      }
    }

    // Per-answer photos (used by the answer buttons).
    const answerPhotos = (card.answers ?? []).map((a) => {
      const expected = answerImageFor(a);
      const ins = inspectImage(expected);
      if (ins.status === 'missing') {
        issues.push({
          severity: 'warning',
          message: `Answer photo missing for "${a}" — expected ${expected}.`,
        });
      } else if (ins.status === 'placeholder') {
        issues.push({
          severity: 'warning',
          message: `Answer photo for "${a}" is tiny (${ins.size} bytes): ${expected}.`,
        });
      }
      return { answer: a, ...ins };
    });

    // Pronunciation sanity: empty or just spaces.
    if (card.targetPronunciation && !String(card.targetPronunciation).trim()) {
      issues.push({ severity: 'warning', message: 'targetPronunciation is blank.' });
    }

    deckReport.cards.push({
      id: card.id,
      targetWord: card.targetWord,
      targetPronunciation: card.targetPronunciation ?? null,
      correctAnswer: correct,
      answers: card.answers ?? [],
      topic: card.topic ?? null,
      primary,
      secondary,
      answerPhotos,
      issues,
    });
    report.totals.cards += 1;
    report.totals.errors += issues.filter((i) => i.severity === 'error').length;
    report.totals.warnings += issues.filter((i) => i.severity === 'warning').length;
  }

  report.totals.errors += deckReport.deckIssues.filter((i) => i.severity === 'error').length;
  report.totals.warnings += deckReport.deckIssues.filter((i) => i.severity === 'warning').length;
  report.decks.push(deckReport);
}

// ---- output ---------------------------------------------------------------

if (jsonOnly) {
  process.stdout.write(JSON.stringify(report, null, 2));
  process.exit(report.totals.errors > 0 ? 1 : 0);
}

// Console summary
const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';
const RED = '\x1b[31m';
const YELLOW = '\x1b[33m';
const GREEN = '\x1b[32m';
const DIM = '\x1b[2m';

console.log(`${BOLD}Deck content audit${RESET}  ${DIM}${report.scannedAt}${RESET}`);
console.log(
  `Scanned ${report.totals.cards} cards across ${report.decks.length} decks — ` +
    `${RED}${report.totals.errors} error(s)${RESET}, ${YELLOW}${report.totals.warnings} warning(s)${RESET}.`,
);
console.log();

for (const deck of report.decks) {
  console.log(`${BOLD}${deck.name}${RESET}  ${DIM}${deck.id}${RESET}`);
  for (const issue of deck.deckIssues) {
    const tag = issue.severity === 'error' ? `${RED}ERROR${RESET}` : `${YELLOW}WARN${RESET}`;
    console.log(`  ${tag}  ${issue.message}`);
  }
  for (const card of deck.cards) {
    if (card.issues.length === 0) continue;
    console.log(
      `  ${DIM}${card.id}${RESET}  ${BOLD}${card.targetWord}${RESET} → "${card.correctAnswer}"`,
    );
    for (const issue of card.issues) {
      const tag = issue.severity === 'error' ? `${RED}ERROR${RESET}` : `${YELLOW}WARN${RESET}`;
      console.log(`     ${tag}  ${issue.message}`);
    }
  }
  console.log();
}

if (report.totals.errors === 0 && report.totals.warnings === 0) {
  console.log(`${GREEN}All clear — every card has matching imagery and unique correct answers.${RESET}`);
}

// HTML preview (per-card visual check)
fs.mkdirSync(AUDIT_DIR, { recursive: true });
fs.writeFileSync(HTML_OUT, renderHtml(report));
console.log(`\nVisual preview written to ${path.relative(ROOT, HTML_OUT)} — open it in a browser to spot-check images.`);

if (report.totals.errors > 0) process.exit(1);

// ---- HTML rendering -------------------------------------------------------

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderHtml(rep) {
  const css = `
    body { font-family: 'Segoe UI', Calibri, sans-serif; background:#0f172a; color:#f8fafc; margin:0; padding:24px; }
    h1 { color:#f8fafc; }
    h2 { color:#a5b4fc; margin-top:48px; border-bottom:2px solid #334155; padding-bottom:6px; }
    .summary { background:#1e293b; padding:12px 16px; border-radius:8px; display:inline-block; }
    .summary .ok { color:#4ade80; }
    .summary .err { color:#f87171; }
    .summary .warn { color:#fbbf24; }
    .grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(360px, 1fr)); gap:16px; margin-top:16px; }
    .card { background:#1e293b; border-radius:10px; padding:14px; box-shadow:0 4px 10px rgba(0,0,0,0.3); border:1px solid #334155; }
    .card.has-error { border-color:#f87171; box-shadow:0 0 0 1px #f87171, 0 4px 10px rgba(0,0,0,0.3); }
    .card.has-warning { border-color:#fbbf24; }
    .card .row { display:flex; gap:8px; margin-top:10px; }
    .card img { width:100%; height:160px; object-fit:cover; background:#0f172a; border-radius:6px; }
    .card .target { font-size:22px; font-weight:bold; }
    .card .pron { color:#94a3b8; font-style:italic; font-size:14px; }
    .card .correct { color:#4ade80; font-weight:bold; margin-top:4px; }
    .card .answers { color:#cbd5e1; font-size:14px; margin-top:4px; }
    .card .issues { margin-top:10px; }
    .card .issues .err { color:#f87171; }
    .card .issues .warn { color:#fbbf24; }
    .answer-thumbs { display:grid; grid-template-columns:repeat(4, 1fr); gap:6px; margin-top:10px; }
    .answer-thumbs figure { margin:0; text-align:center; font-size:11px; color:#cbd5e1; }
    .answer-thumbs img { width:100%; height:60px; object-fit:cover; border-radius:4px; }
    .answer-thumbs figcaption.correct { color:#4ade80; font-weight:bold; }
    .deck-issues { background:#451a1a; border-left:4px solid #f87171; padding:8px 12px; margin-top:10px; border-radius:4px; }
  `;

  const cards = (deck) =>
    deck.cards
      .map((c) => {
        const errs = c.issues.filter((i) => i.severity === 'error');
        const warns = c.issues.filter((i) => i.severity === 'warning');
        const cls = errs.length ? 'card has-error' : warns.length ? 'card has-warning' : 'card';
        const primaryImg = c.primary?.publicPath
          ? `..${escapeHtml(c.primary.publicPath)}`
          : '';
        const secondaryImg = c.secondary?.publicPath
          ? `..${escapeHtml(c.secondary.publicPath)}`
          : '';
        const answerThumbs = c.answerPhotos
          .map((ap, idx) => {
            const isCorrect = idx === 0;
            const src = ap.publicPath ? `..${escapeHtml(ap.publicPath)}` : '';
            return `
              <figure>
                <img src="${src}" alt="${escapeHtml(ap.answer)}" onerror="this.style.opacity=0.2">
                <figcaption class="${isCorrect ? 'correct' : ''}">${escapeHtml(ap.answer)}</figcaption>
              </figure>`;
          })
          .join('');
        const issuesHtml = c.issues.length
          ? `<ul class="issues">${c.issues
              .map(
                (i) =>
                  `<li class="${i.severity === 'error' ? 'err' : 'warn'}">${escapeHtml(i.message)}</li>`,
              )
              .join('')}</ul>`
          : '';
        return `
          <div class="${cls}">
            <div class="target">${escapeHtml(c.targetWord)}</div>
            ${c.targetPronunciation ? `<div class="pron">${escapeHtml(c.targetPronunciation)}</div>` : ''}
            <div class="correct">→ ${escapeHtml(c.correctAnswer)}</div>
            <div class="answers">${escapeHtml((c.answers || []).join(', '))}</div>
            <div class="row">
              ${primaryImg ? `<img src="${primaryImg}" alt="primary" onerror="this.style.opacity=0.2">` : ''}
              ${secondaryImg ? `<img src="${secondaryImg}" alt="secondary" onerror="this.style.opacity=0.2">` : ''}
            </div>
            <div class="answer-thumbs">${answerThumbs}</div>
            ${issuesHtml}
          </div>`;
      })
      .join('');

  const sections = rep.decks
    .map((d) => {
      const di = d.deckIssues.length
        ? `<div class="deck-issues">${d.deckIssues
            .map((i) => `<div>${escapeHtml(i.message)}</div>`)
            .join('')}</div>`
        : '';
      return `
        <h2>${escapeHtml(d.name)} <span style="color:#64748b;font-size:14px">(${escapeHtml(d.id)})</span></h2>
        ${di}
        <div class="grid">${cards(d)}</div>`;
    })
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>LinguaPlay deck content audit</title>
  <style>${css}</style>
</head>
<body>
  <h1>LinguaPlay deck content audit</h1>
  <div class="summary">
    Scanned <strong>${rep.totals.cards}</strong> cards across <strong>${rep.decks.length}</strong> decks —
    <span class="err"><strong>${rep.totals.errors}</strong> error(s)</span>,
    <span class="warn"><strong>${rep.totals.warnings}</strong> warning(s)</span>.
    <div style="color:#94a3b8;font-size:12px;margin-top:4px;">${escapeHtml(rep.scannedAt)}</div>
  </div>
  ${sections}
</body>
</html>`;
}
