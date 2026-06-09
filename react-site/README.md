# LinguaPlay React App

Interactive Spanish-vocabulary learning game built with React 19 + Vite + TypeScript. This is the as-built MVP that backs the LinguaPlay Design Document v4.

## Screenshots

| Start | Auth | Deck Select | Gameplay |
| --- | --- | --- | --- |
| ![Start screen](docs/screenshots/01-start-screen.png) | ![Auth](docs/screenshots/02-auth-screen.png) | ![Deck select](docs/screenshots/03-deck-select.png) | ![Gameplay](docs/screenshots/04-gameplay.png) |

| Pause | Results | Settings |
| --- | --- | --- |
| ![Pause](docs/screenshots/05-pause-overlay.png) | ![Results](docs/screenshots/06-results.png) | ![Settings](docs/screenshots/07-settings.png) |

Regenerate with `npm run dev` + `node scripts/captureScreenshots.mjs`
(requires `npm install --no-save playwright && npx playwright install chromium`
the first time).

## Features

- **Start Screen** – Welcome page with launch button and "How to Play" dialog
- **Auth Screen** – Local sign-up / sign-in with per-user data scoping (no remote server)
- **Account Header** – Active user, sign-out, and settings entry point
- **Deck Selection** – Choose from beginner / intermediate / advanced Spanish decks loaded from `public/decks/`
- **Gameplay** – Multiple-choice cards with a 30-second timer, real-time scoring, and immediate visual feedback
- **Pause Overlay** – Resume, restart, or quit mid-session
- **Results Screen** – Final score, accuracy, and progress persisted per user
- **Settings Screen** – Audio, theme, and reset-progress controls

## Quick Start

```bash
npm install
npm run dev
```

Visit `http://127.0.0.1:5173` to play.

## Quality Checks

```bash
npm run lint           # ESLint, max-warnings 0
npm run test           # Vitest run
npm run test:coverage  # Vitest + Istanbul coverage report (writes coverage/)
npm run build          # tsc + vite build (writes dist/)
npm run audit:decks    # validate every deck JSON against the schema
```

Use `npm run test:watch` while developing.

## Architecture

Based on the **LinguaPlay Design Document v4** (see [`../linguaplay-design-document-v4.json`](../linguaplay-design-document-v4.json) and [`../linguaplay-design-document.docx`](../linguaplay-design-document.docx)).

- **Screens** (`src/components/`):
  - `StartScreen`, `AuthScreen`, `DeckSelectScreen`, `GameplayScreen`,
    `PauseScreen`, `ResultsScreen`, `SettingsScreen`
- **Shared UI** (`src/components/`):
  - `HUD` (timer + score), `Button`, `ScreenContainer`, `AccountHeader`, `ErrorBoundary`
- **Contexts** (`src/contexts/`):
  - `AuthContext`, `SettingsContext`
- **Auth** (`src/auth/`):
  - `userRepository`, `session`, `scope`, `crypto` – local credentials with per-user scopes
- **Hooks** (`src/hooks/`):
  - `useSession` (game session state), `useProgress` (mastered / review cards), `useScopeAware`
- **Data** (`src/data/`):
  - `deckSchema.ts` – deck payload validation rules
  - `deckRepository.ts` – JSON deck loader with typed errors
- **Persistence** (`src/db/` + `src/utils/storage.ts`):
  - IndexedDB via Dexie for progress; versioned `localStorage` envelope for settings
- **Utilities** (`src/utils/`):
  - `scoring.ts` (base + speed + streak bonus), `securityAudit.ts` (in-memory + mirror), `imageLibrary.ts`, `spanishDeck.ts` (legacy sample seed)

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

Included MVP deck assets:
- `spanish-beginner`
- `spanish-intermediate`
- `spanish-advanced`

## Sample Deck

10 beginner/intermediate Spanish words:
- casa (house), gato (cat), perro (dog), manzana (apple), agua (water)
- caminar (walk), hablar (speak), puerta (door), mesa (table), libro (book)

## Scoring Algorithm

- **Base Points**: 100 for correct, 0 for incorrect
- **Speed Bonus**: Up to 50 points (faster = more bonus)
- **Streak Bonus**: +25 points at 3x correct streak

## Technologies

- **React 19**: UI framework
- **Vite 8**: Build tool (fast HMR)
- **TypeScript (strict)**: Type-safe implementation, zero-warning lint policy
- **Dexie / IndexedDB**: Per-user progress persistence
- **Vitest + Testing Library**: Component, hook, and integration tests (`fake-indexeddb` for the persistence layer)
- **CSS-in-JS**: Inline style objects driven by `src/theme.ts` color tokens
