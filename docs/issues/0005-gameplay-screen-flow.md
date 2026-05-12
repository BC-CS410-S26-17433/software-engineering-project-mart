# [MART] Implement Core Gameplay Screen Flow

## Outcome
Deliver playable round-by-round UI flow that connects deck data and session engine to user interactions.

## Scope
In scope:
- Build gameplay screen with target word, answer choices, timer, score, and streak display.
- Wire answer selection events to session engine.
- Provide immediate visual correctness feedback.
- Advance to next round and handle end-of-session transition.

Out of scope:
- Advanced animations and final visual polish.
- Progress persistence.
- Optional audio pronunciation.

## Implementation Plan
- [ ] Implement GameplayScreen component.
- [ ] Add HUD elements for timer, score, and streak.
- [ ] Render answer choice cards with keyboard and pointer support.
- [ ] Show immediate feedback state and round transition.
- [ ] Navigate to Results screen at session completion.

## Acceptance Criteria
- [ ] Player can complete a full session from first round to results.
- [ ] Feedback for correct and incorrect answers is visible and timely.
- [ ] Timer expiration is handled as a timeout round outcome.
- [ ] Keyboard-only interaction works for answer selection.

## Test Plan
- Manual playthrough on desktop and mobile-sized viewport.
- Verify timing behavior with short timer configuration.
- Verify focus and keyboard controls for accessibility baseline.

## Risks and Mitigations
- Risk: UI-state desync with engine state.
  Mitigation: Keep engine as source of truth and UI as projection.
- Risk: Accessibility regressions.
  Mitigation: Include keyboard acceptance checks before completion.
