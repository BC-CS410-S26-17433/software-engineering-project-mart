# LinguaPlay React App

[![CI](https://github.com/BC-CS410-S26-17433/software-engineering-project-mart/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/BC-CS410-S26-17433/software-engineering-project-mart/actions/workflows/ci.yml)
[![React Site CI](https://github.com/BC-CS410-S26-17433/software-engineering-project-mart/actions/workflows/react-site-ci.yml/badge.svg?branch=main)](https://github.com/BC-CS410-S26-17433/software-engineering-project-mart/actions/workflows/react-site-ci.yml)
[![Coverage](https://img.shields.io/badge/coverage-99%25%20lines-brightgreen)](coverage/coverage-summary.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue)](tsconfig.json)
[![React](https://img.shields.io/badge/React-19-61DAFB)](package.json)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF)](vite.config.ts)

Static React + TypeScript single-page app for LinguaPlay &mdash; a fast-paced
Spanish &amp; French vocabulary game with timed multiple-choice rounds,
streak scoring, and per-deck progress tracking. No backend; all data lives
in the browser.

## Screenshots

| Start | Deck Select | Gameplay |
| --- | --- | --- |
| ![Start screen](docs/screenshots/01-start-screen.png) | ![Deck select](docs/screenshots/03-deck-select.png) | ![Gameplay](docs/screenshots/04-gameplay.png) |

| Results | Settings | Pause |
| --- | --- | --- |
| ![Results](docs/screenshots/06-results.png) | ![Settings](docs/screenshots/07-settings.png) | ![Pause](docs/screenshots/05-pause-overlay.png) |

Regenerate with `npm run dev` + `node scripts/captureScreenshots.mjs`
(requires `npm install --no-save playwright && npx playwright install chromium`
the first time).

## Features

- **Two languages, three difficulty tiers each** &mdash; six bundled decks
  across Spanish (`spanish-beginner`, `spanish-intermediate`,
  `spanish-advanced`) and French (`french-beginner`,
  `french-intermediate`, `french-advanced`).
- **Timed multiple-choice gameplay** &mdash; 30-second-per-round default,
  speed bonuses, streak rewards, and a per-deck difficulty multiplier.
- **Pause / resume** &mdash; overlay actually freezes the round timer
  (it does not just cover it visually).
- **Keyboard shortcuts** in gameplay &mdash; press `1` / `2` to pick an
  answer, `Space` to pause, and `Space` again after answering to advance.
- **Settings screen** &mdash; round time, cards per session, and
  difficulty multiplier, persisted to localStorage.
- **Local accounts with guest mode** &mdash; usernames and per-deck
  progress are stored on the device via IndexedDB (Dexie). The game is
  fully playable without signing up.
- **Per-deck progress tracking** &mdash; mastered / needs-review counts,
  best streak, and per-deck high score.
- **Round-by-round answer review** on the results screen, split into
  "got right" and "needs review" lists.
- **Security-first defaults** &mdash; strict Content Security Policy in
  [index.html](index.html), versioned localStorage envelope, deck-id and
  asset-URL allowlists, PBKDF2-HMAC-SHA-256 (600k iterations) for local
  account passwords, and a ring-buffer security audit log.
- **Mobile-friendly** &mdash; fluid typography (`clamp()`) on key
  headings, wrapping HUD, and auto-fit results grid.

## Quick Start

```bash
npm install
npm run dev
```

Visit `http://localhost:5173` to see the app.

## Quality Checks

```bash
npm run lint           # ESLint, max-warnings 0
npm test               # Vitest unit + integration suite
npm run test:coverage  # Coverage report under coverage/
npm run build          # tsc --noEmit + production Vite build
npm run audit:decks    # Validate every deck against the schema
```

Use `npm run test:watch` for local development.

## Architecture

Based on the LinguaPlay Design Document v4.0:

- **Components** (screens + UI):
  - `StartScreen`, `AuthScreen`, `DeckSelectScreen`, `GameplayScreen`,
    `PauseScreen`, `ResultsScreen`, `SettingsScreen`
  - `HUD` (round / score / streak / timer), `AccountHeader`, `Button`,
    `ScreenContainer`
- **Hooks** (state management):
  - `useSession`: rounds, score, pause state, round-result log
  - `useProgress`: per-deck mastered / review / high-score tracking
- **Contexts**:
  - `SettingsContext`: round time, cards per session, difficulty multiplier
  - `AuthContext`: optional local account session
- **Utilities**:
  - [src/utils/scoring.ts](src/utils/scoring.ts) &mdash; base + speed +
    streak scoring
  - [src/utils/imageLibrary.ts](src/utils/imageLibrary.ts) &mdash; per-deck
    image lookup with allowlisted URL paths
  - [src/data/deckSchema.ts](src/data/deckSchema.ts) &mdash; deck JSON
    validation rules
  - [src/data/deckRepository.ts](src/data/deckRepository.ts) &mdash;
    manifest-driven deck loader with typed errors
  - [src/utils/storage.ts](src/utils/storage.ts) &mdash; versioned
    localStorage envelope
  - [src/auth/crypto.ts](src/auth/crypto.ts) &mdash; PBKDF2 password
    hashing with constant-time compare
  - [src/utils/securityAudit.ts](src/utils/securityAudit.ts) &mdash;
    ring-buffer audit log for security-relevant events

## Engineering Practices

- **TypeScript strict mode** across the codebase.
- **ESLint flat config**, `--max-warnings 0`. Lint failures block CI.
- **Vitest** with `@testing-library/react` and `fake-indexeddb`. ~99%
  line coverage; high-value flows (session lifecycle, scoring, deck
  loading, auth) covered by integration tests.
- **GitHub Actions CI** runs lint + test + build on every push and PR.
  Node 20 and 22 are tested in matrix.
- **Strict Content Security Policy** declared in [index.html](index.html)
  &mdash; no inline scripts, no remote origins, `frame-ancestors 'none'`.
- **Versioned storage envelopes** so that an older client's data is
  detected and rejected instead of silently misread.
- **Schema-validated deck JSON** loaded only from a manifest-driven
  allowlist; image URLs are pinned to `/images/...`.
- **PBKDF2-HMAC-SHA-256 (600k iterations, 16-byte random salt, 32-byte
  derived key, constant-time verify)** for local account passwords.

## Deck JSON Format

Decks are loaded from `public/decks/*.json`.
The deck list is driven by `public/decks/manifest.json`.

Manifest format:
- `decks` is a non-empty array
- each entry requires a non-empty `id`
- each `id` maps to `public/decks/{id}.json`

Required top-level fields:
- `id`, `name`, `description`, `language` as non-empty strings
- `cards` as a non-empty array

Required card fields:
- `id`, `targetWord`, `targetPronunciation`, `topic` as non-empty strings
- `difficulty` must be `beginner`, `intermediate`, or `advanced`
- `answers` must include at least two non-empty strings (`answers[0]` is the correct answer)

Optional card fields:
- `imageUrl`, `secondaryImageUrl`, `audioUrl`

Bundled deck assets:
- `spanish-beginner`, `spanish-intermediate`, `spanish-advanced`
- `french-beginner`, `french-intermediate`, `french-advanced`

## Scoring Algorithm

- **Base Points**: 100 for correct, 0 for incorrect
- **Speed Bonus**: Up to 50 points (faster = more bonus)
- **Streak Bonus**: +25 points at 3x correct streak
- **Difficulty Multiplier**: 1x / 1.5x / 2x, set in Settings

## Technologies

- **React 19** + **Vite 8** + **TypeScript 6 (strict)**
- **Vitest 4** for tests, **@testing-library/react** for components,
  **fake-indexeddb** for the persistence layer
- **Dexie 4** + IndexedDB for the local accounts store
- **CSS-in-JS** &mdash; inline styles + a shared `Button` component and
  `COLORS` design tokens ([src/theme.ts](src/theme.ts))
