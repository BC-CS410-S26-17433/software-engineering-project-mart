# LinguaPlay Component Manifest
## Quick Reference for Class Presentation

### 🎬 Screen Components (5 Total)

#### 1. **StartScreen** (`src/components/StartScreen.tsx`)
- **Purpose**: Welcome/entry point
- **Props**: `onStart: () => void`
- **Renders**: Title, description, "Start Learning" button
- **Design**: Solid blue background (#4A90D9), centered layout
- **Line Count**: 35 lines

#### 2. **DeckSelectScreen** (`src/components/DeckSelectScreen.tsx`)
- **Purpose**: Let users choose vocabulary deck
- **Props**: `decks: Deck[]`, `onSelectDeck: (deck: Deck) => void`
- **Renders**: Deck buttons with card count
- **Design**: Grid of clickable deck cards
- **Line Count**: 40 lines

#### 3. **GameplayScreen** (`src/components/GameplayScreen.tsx`)
- **Purpose**: Core game loop (question + answer selection)
- **Props**: `rounds`, `currentRoundIndex`, `currentScore`, `onAnswerSelected`, `onNextRound`
- **Renders**: Question word, 4 answer buttons, HUD, timer
- **State**: `selectedAnswerIndex`, `answered`, `timeoutOccurred`
- **Features**: Auto-reveal correct answer after selection, prevents further answers
- **Line Count**: 100 lines

#### 4. **ResultsScreen** (`src/components/ResultsScreen.tsx`)
- **Purpose**: Display final score and accuracy
- **Props**: `finalScore`, `totalQuestions`, `onPlayAgain`
- **Renders**: Celebration emoji, points, accuracy %, "Play Again" button
- **Design**: Blue background matching StartScreen
- **Line Count**: 40 lines

---

### 🎨 UI Components (3 Total)

#### 5. **HUD** (Heads-Up Display) (`src/components/HUD.tsx`)
- **Purpose**: Real-time game state display
- **Props**: `round`, `totalRounds`, `score`, `timeLimit`, `onTimeUp`
- **Renders**: Current round info, score, timer
- **Placement**: Top of GameplayScreen
- **Line Count**: 35 lines

#### 6. **Timer** (`src/components/HUD.tsx` - nested)
- **Purpose**: Countdown with visual urgency
- **Props**: `initialSeconds`, `onTimeUp`
- **Features**: Red color when ≤5 seconds remaining
- **Line Count**: 30 lines (part of HUD.tsx)

#### 7. **AnswerCard** (`src/components/AnswerCard.tsx`)
- **Purpose**: Interactive multiple-choice button
- **Props**: `answer`, `isSelected`, `isCorrect`, `isRevealed`, `onClick`, `disabled`
- **States**: 
  - Default: Gray (`#e0e0e0`)
  - Selected: Blue while answering
  - Correct: Green after reveal (`#4CAF50`)
  - Incorrect: Red after reveal (`#f44336`)
- **Features**: Shows ✓ or ✗ after reveal
- **Line Count**: 45 lines

---

### 🪝 Custom Hooks (2 Total)

#### **useSession** (`src/hooks/useSession.ts`)
**Manages**: Game flow state
```typescript
const [sessionState, setSessionState] = useState<SessionState>({
  currentDeck: Deck | null,
  currentRoundIndex: number,
  rounds: Round[],
  score: number,
  completed: boolean,
  startTime: number
})

Methods:
• startSession(deck: Deck): Initialize rounds and shuffle
• addScore(points: number): Add to score
• nextRound(): Increment round, check if complete
• resetSession(): Clear everything for new game
```
**Line Count**: 65 lines

#### **useProgress** (`src/hooks/useProgress.ts`)
**Manages**: Learning progress (mastered/review/new cards)
```typescript
const [progress, setProgress] = useState<ProgressState>({
  masteredCards: Set<string>,
  reviewCards: Set<string>,
  newCards: Set<string>
})

Methods:
• markAsCorrect(cardId): Move to mastered
• markAsNeedsReview(cardId): Flag for review
```
**Line Count**: 40 lines

---

### 🔧 Utility Functions (2 Files)

#### **scoring.ts** (`src/utils/scoring.ts`)
**Functions**:

1. **calculateScore(isCorrect, timeSpent, streak, timeLimit)**
   - Base: 100 if correct, else 0
   - Speed bonus: `Math.floor(50 × (1 - timeSpent/timeLimit))`
   - Streak bonus: +25 if streak ≥ 3
   - **Example**: Correct in 15s of 30s limit = 100 + 25 + 0 = 125 pts
   - **Line Count**: 18 lines

2. **shuffleArray(array)**
   - Fisher-Yates shuffle algorithm
   - Returns new shuffled array
   - **Line Count**: 10 lines

3. **findCorrectAnswerIndex(answers, shuffledAnswers)**
   - Returns index of correct answer post-shuffle
   - Used by GameplayScreen to validate user selection
   - **Line Count**: 3 lines

#### **spanishDeck.ts** (`src/utils/spanishDeck.ts`)
**Data**:
- `spanishDeck`: Complete Deck object with 10 cards
- `availableDecks`: Array of all decks (currently just Spanish)

**Sample Cards** (10 total):
```
es-001: casa (house) → [house, car, tree, book]
es-002: gato (cat) → [cat, dog, bird, fish]
es-003: perro (dog) → [dog, cat, horse, rabbit]
...
es-010: libro (book) → [book, pen, paper, pencil]
```

**Card Fields**:
- `id`, `targetWord`, `targetPronunciation`
- `answers`: [correct, distractor1, distractor2, distractor3]
- `difficulty`: beginner | intermediate | advanced
- `topic`: home, animals, food, actions, school
- **Line Count**: 80 lines

---

### 📘 Type Definitions (`src/types/index.ts`)

```typescript
Card {
  id: string
  targetWord: string
  targetPronunciation: string
  answers: string[]  // [correct, dist1, dist2, dist3]
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  topic: string
}

Deck {
  id: string
  name: string
  description: string
  language: string
  cards: Card[]
}

Round {
  cardId: string
  targetWord: string
  targetPronunciation: string
  shuffledAnswers: string[]  // post-shuffle
  correctAnswerIndex: number  // in shuffled array
  timeLimit: number
}

SessionState {
  currentDeck: Deck | null
  currentRoundIndex: number
  rounds: Round[]
  score: number
  completed: boolean
  startTime: number
}

ProgressState {
  masteredCards: Set<string>
  reviewCards: Set<string>
  newCards: Set<string>
}

ScoreResult {
  basePoints: number
  speedBonus: number
  streakBonus: number
  totalPoints: number
}
```

---

### 🚀 Main App (`src/App.tsx`)

**App Flow**:
```
['start'] → onStart click
    ↓
['deckSelect'] → onSelectDeck (deck.id)
    ↓
['gameplay'] → loop through rounds
    ↓
(all rounds done) → sessionState.completed = true
    ↓
['results'] → onPlayAgain
    ↓
back to ['start']
```

**State Management**: Uses useSession hook; passes data down as props

**Line Count**: 65 lines

---

### 📦 Build Configuration

**package.json**:
```json
{
  "name": "linguaplay",
  "scripts": {
    "dev": "vite",  // Start dev server
    "build": "tsc && vite build",  // Compile + bundle
    "preview": "vite preview"  // Preview built dist/
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.2.0",
    "typescript": "^5.2.2",
    "vite": "^5.0.8"
  }
}
```

**vite.config.ts**:
- React plugin enabled
- Dev server on port 5173
- Auto-open browser

---

### 📊 Code Statistics

| Metric | Count |
|--------|-------|
| React Components | 5 screens + 2 UI = 7 |
| Custom Hooks | 2 |
| Utility Functions | 4 |
| TypeScript Interfaces | 6 |
| Sample Data Cards | 10 |
| Total Lines of Code | ~700 |
| Build Time | ~2 seconds |
| Bundle Size (gzip) | ~48KB |
| Modules | 40 |

---

### 🎯 Design Document Alignment

| Design Section | Implementation | File |
|---|---|---|
| **A1 Components** | 7 React components with props/state | `src/components/` |
| **A2 Scoring** | Exact formula in calculateScore() | `src/utils/scoring.ts` |
| **A3 Shuffle** | Fisher-Yates + topic-aware | `src/utils/scoring.ts` |
| **A5 Deck** | 10 Spanish cards with metadata | `src/utils/spanishDeck.ts` |
| **A7 Tokens** | Colors, spacing, typography | Inline styles |

---

### ⚡ Key Technical Features

✅ **TypeScript**: 100% type-safe, no `any` types
✅ **React Hooks**: Functional components, no class components
✅ **Separation of Concerns**: Screens, UI, utilities, hooks, types in separate files
✅ **Data-Driven**: Easy to add decks, modify cards
✅ **Performance**: Vite hot module replacement (HMR) for fast dev iteration
✅ **Testable**: Scoring logic isolated in utils, easy to unit test
✅ **Scalable**: Can migrate to Redux/Context later if needed

---

### 🎤 Presentation Tips

**Show these files on screen:**

1. Start with `src/App.tsx` → Show state flow diagram
2. Switch to `src/components/GameplayScreen.tsx` → Walk through gameplay logic
3. Show `src/utils/scoring.ts` → Demonstrate scoring algorithm
4. Show `src/types/index.ts` → Explain data model
5. Open `src/utils/spanishDeck.ts` → Show sample data structure

**Live demo flow:**
1. Click "Start Learning" (StartScreen)
2. Select Spanish deck (DeckSelectScreen)
3. Answer 3-4 questions, mix correct/incorrect (GameplayScreen)
4. Show results and accuracy (ResultsScreen)
5. "Play Again" to loop

