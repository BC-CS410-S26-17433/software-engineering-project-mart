# LinguaPlay

[![CI](https://github.com/BC-CS410-S26-17433/software-engineering-project-mart/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/BC-CS410-S26-17433/software-engineering-project-mart/actions/workflows/ci.yml)
[![React Site CI](https://github.com/BC-CS410-S26-17433/software-engineering-project-mart/actions/workflows/react-site-ci.yml/badge.svg?branch=main)](https://github.com/BC-CS410-S26-17433/software-engineering-project-mart/actions/workflows/react-site-ci.yml)
[![Coverage](https://img.shields.io/badge/coverage-99%25%20lines-brightgreen)](react-site/coverage/coverage-summary.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue)](react-site/tsconfig.json)
[![React](https://img.shields.io/badge/React-19-61DAFB)](react-site/package.json)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF)](react-site/vite.config.ts)

> A fast-paced, browser-based vocabulary game. See a Spanish or French word,
> pick the correct image before the timer runs out, build streaks, and track
> the words you've mastered &mdash; all without a backend.

This repository contains the LinguaPlay MVP and its supporting design
artifacts. The app is a static React + TypeScript single-page application
built with Vite and delivered as plain static assets.

**Team MART** &mdash; Megan, Andrew, Ryan, Tristan
&middot; Software Engineering, Spring 2026

---

## Screenshots

<table>
  <tr>
    <td align="center" width="50%">
      <img src="react-site/docs/screenshots/01-start-screen.png" alt="Start screen with sign-in pill and Start Learning button" />
      <br /><sub><b>Start &mdash; pick up where you left off or play as guest</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="react-site/docs/screenshots/03-deck-select.png" alt="Deck Select screen showing six gradient deck cards across Spanish and French" />
      <br /><sub><b>Deck Select &mdash; six decks across two languages and three tiers</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="react-site/docs/screenshots/04-gameplay.png" alt="Gameplay screen prompting What does puerta mean? with two image answers and a 30-second timer" />
      <br /><sub><b>Gameplay &mdash; timed image multiple-choice with scoring HUD</b></sub>
    </td>
    <td align="center">
      <img src="react-site/docs/screenshots/06-results.png" alt="Results screen showing final score, accuracy, best streak, and a per-card review of right and wrong answers" />
      <br /><sub><b>Results &mdash; per-round answer review and mastered/needs-review counts</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="react-site/docs/screenshots/07-settings.png" alt="Settings screen with sliders for round time and cards per session and a difficulty toggle" />
      <br /><sub><b>Settings &mdash; round time, cards per session, difficulty multiplier</b></sub>
    </td>
    <td align="center">
      <img src="react-site/docs/screenshots/05-pause-overlay.png" alt="Pause overlay with Resume and Quit buttons over a dimmed gameplay screen" />
      <br /><sub><b>Pause &mdash; freeze the timer mid-round; resume or quit</b></sub>
    </td>
  </tr>
</table>

---

## Table of Contents

- [Highlights](#highlights)
- [Repository Layout](#repository-layout)
- [Quick Start](#quick-start)
- [Quality Gates](#quality-gates)
- [Architecture at a Glance](#architecture-at-a-glance)
- [Design Documents](#design-documents)
- [Engineering Practices](#engineering-practices)

---

## Highlights

- **Two languages, three difficulty tiers each** &mdash; Spanish and French
  decks at beginner, intermediate, and advanced levels, all loaded from
  validated JSON.
- **Timed multiple-choice gameplay** with a 30-second-per-round default,
  speed bonuses, and streak rewards.
- **Pause / resume**, **per-session settings** (round time, cards per
  session, difficulty multiplier), and a **round-by-round answer review**
  on the results screen.
- **Local accounts with guest mode** &mdash; usernames and progress are
  stored on the device via IndexedDB (Dexie); the game is fully playable
  without signing up.
- **Per-deck progress tracking** with mastered / needs-review counts and
  a per-deck high score.
- **Security-first defaults** &mdash; strict Content Security Policy,
  versioned storage envelope, deck-id and asset-URL allowlists, and a
  ring-buffer security audit log.
- **High test coverage** &mdash; 25 Vitest suites covering screens,
  hooks, persistence, scoring, and the security audit, with line
  coverage at ~99%.

## Repository Layout

```text
software-engineering-project-mart/
├── react-site/                            # The application (see its README for details)
│   ├── src/                               # React + TypeScript source
│   ├── public/decks/                      # Deck JSON files + manifest
│   ├── public/images/                     # Word and answer images
│   └── README.md                          # Build, run, test, deck format
├── docs/issues/                           # Tracked engineering issues (0001–0007)
├── linguaplay-design-document-v4.json     # Current design doc (as-built)
├── linguaplay-design-document.docx        # Design doc, Word format
├── linguaplay-functional-specification.*  # Functional specification
├── linguaplay-security-model.*            # Security model + STRIDE analysis
├── architecture-diagram.svg               # System architecture diagram
├── class-diagram.png                      # Class diagram
├── LinguaPlayComponentDiagram.png         # Component diagram
├── LinguaPlay User Interface Diagrams.pdf # UI mockups
├── SecurityDiagram.jpg                    # Security architecture diagram
└── generate-security-docx.mjs             # Builds the security model .docx from JSON
```

## Quick Start

The application lives in [`react-site/`](react-site). From a fresh clone:

```bash
cd react-site
npm install
npm run dev
```

Then open <http://localhost:5173>.

For the full set of commands (lint, test, coverage, production build, deck
audit), see [react-site/README.md](react-site/README.md).

## Quality Gates

Run from `react-site/`:

```bash
npm run lint           # ESLint, max-warnings 0
npm test               # Vitest unit + integration suite
npm run test:coverage  # Coverage report under react-site/coverage/
npm run build          # tsc --noEmit + production Vite build
npm run audit:decks    # Validate every deck against the schema
```

All four are expected to pass on `main`.

## Architecture at a Glance

LinguaPlay is a client-only static SPA. There is no server &mdash; deck
JSON is fetched from `public/decks/`, and progress is persisted in the
browser via a versioned localStorage envelope plus IndexedDB (Dexie) for
the optional account / multi-user store.

```mermaid
graph TD
    A[User Input] --> B[UI Layer<br/>src/components, App.tsx]
    B --> SC[SettingsContext]
    B --> AC[AuthContext]
    B --> US[useSession]
    B --> UP[useProgress]
    US --> SE[scoring.ts]
    US --> IL[imageLibrary.ts]
    B --> DR[deckRepository.ts]
    DR --> DS[deckSchema.ts]
    DR --> M[/decks/manifest.json/]
    DR --> DJ[/decks/spanish-* and french-*.json/]
    UP --> ST[utils/storage.ts]
    SC --> ST
    ST --> LS[(localStorage)]
    AC --> DB[(IndexedDB / Dexie)]
    DR --> SA[securityAudit.ts]
    ST --> SA
    DS --> SA
```

A higher-fidelity diagram is in [architecture-diagram.svg](architecture-diagram.svg);
component and class views are in [LinguaPlayComponentDiagram.png](LinguaPlayComponentDiagram.png)
and [class-diagram.png](class-diagram.png).

## Design Documents

| Document | JSON (source of truth) | Word |
| --- | --- | --- |
| Functional Specification | [linguaplay-functional-specification.json](linguaplay-functional-specification.json) | [linguaplay-functional-specification.docx](linguaplay-functional-specification.docx) |
| Design Document (as-built, v4) | [linguaplay-design-document-v4.json](linguaplay-design-document-v4.json) | [linguaplay-design-document.docx](linguaplay-design-document.docx) |
| Security Model (STRIDE) | [linguaplay-security-model.json](linguaplay-security-model.json) | [LinguaPlay-Security-Model-with-Diagram.docx](LinguaPlay-Security-Model-with-Diagram.docx) |
| UI Diagrams | &mdash; | [LinguaPlay User Interface Diagrams.pdf](LinguaPlay%20User%20Interface%20Diagrams.pdf) |
| Slide Deck | &mdash; | [LiguaPlay Spec .pptx](LiguaPlay%20Spec%20.pptx) |

Older revisions of the design doc (`linguaplay-design-document.json`,
`linguaplay-design-document-v3.json`, `linguaplay-design-document-v2*.docx`)
are kept for traceability; **v4 is the current as-built reference.**

## Engineering Practices

- **TypeScript strict mode** across the entire codebase.
- **ESLint flat config** with `max-warnings 0` &mdash; lint failures
  block builds.
- **Vitest** for unit and integration tests, with `@testing-library/react`
  for component tests and `fake-indexeddb` for the persistence layer.
- **Strict Content Security Policy** declared in
  [react-site/index.html](react-site/index.html) &mdash; no inline scripts,
  no remote origins, `frame-ancestors 'none'`.
- **Versioned storage envelope** in
  [react-site/src/utils/storage.ts](react-site/src/utils/storage.ts) so
  schema migrations are safe.
- **Security audit log** &mdash; rejected deck payloads and storage
  envelopes are recorded to a 50-entry ring buffer
  ([securityAudit.ts](react-site/src/utils/securityAudit.ts)).
- **Issue-driven development** &mdash; the seven foundational issues that
  shaped the MVP are checked into [docs/issues/](docs/issues/), each one
  tying acceptance criteria to a delivered PR.

---

_For build, run, test, and deck-authoring details, continue to_
**[react-site/README.md](react-site/README.md)**.
