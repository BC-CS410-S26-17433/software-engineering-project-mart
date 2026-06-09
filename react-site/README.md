# LinguaPlay React Prototype

Interactive prototype for the LinguaPlay Spanish vocabulary learning game built with React + Vite.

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

- **Start Screen**: Welcome page with launch button
- **Deck Selection**: Choose from available Spanish vocabulary decks
- **Gameplay**: Interactive card-based learning with:
  - Multiple choice answers
  - 30-second timer per question
  - Real-time scoring with speed bonuses
  - Visual feedback (correct/incorrect)
- **Results Screen**: Final score with accuracy percentage

## Quick Start

```bash
npm install
npm run dev
```

Visit `http://localhost:5173` to see the prototype in action.

## Quality Checks

```bash
npm run lint
npm run test
npm run build
```

Use `npm run test:watch` for local development and `npm run test:coverage` to generate a coverage report.

## Architecture

Based on the LinguaPlay Design Document v2.0:

- **Components** (5 screens + UI):
  - StartScreen, DeckSelectScreen, GameplayScreen, ResultsScreen
  - HUD (heads-up display with timer), AnswerCard

- **Hooks** (state management):
  - useSession: Manages game session state
  - useProgress: Tracks mastered/review cards

- **Utilities**:
  - `scoring.ts`: Scoring algorithm (base points + speed bonus + streak bonus)
  - `spanishDeck.ts`: Sample 10-card Spanish vocabulary deck
  - `data/deckSchema.ts`: Local deck payload validation rules
  - `data/deckRepository.ts`: JSON deck loader with typed errors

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

- **React 18**: UI framework
- **Vite**: Build tool (fast HMR)
- **TypeScript**: Type-safe implementation
- **CSS-in-JS**: Inline styles for simplicity
