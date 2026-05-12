# [MART] Build Session Engine and Scoring Logic

## Outcome
Implement deterministic gameplay session logic for rounds, timer handling, answer checking, score updates, and streak tracking.

## Scope
In scope:
- Create session state model.
- Implement round progression and completion logic.
- Implement correctness evaluation and timeout handling.
- Implement score and streak calculations.

Out of scope:
- Visual UI polish.
- Persistence across browser restarts.
- Multiplayer or online synchronization.

## Implementation Plan
- [ ] Create src/engine/sessionEngine module.
- [ ] Create src/engine/scoring module.
- [ ] Create src/engine/roundSelector module.
- [ ] Add pure functions for state transitions and round results.
- [ ] Add unit tests for scoring, streak resets, and timeout behavior.

## Acceptance Criteria
- [ ] Correct answers increase score and streak by defined rules.
- [ ] Incorrect or timeout answers reset or adjust streak per rules.
- [ ] Session ends cleanly at deck completion or configured stop condition.
- [ ] Engine behavior is covered by unit tests.

## Test Plan
- Run unit tests for scoring and engine transitions.
- Simulate a session with mixed correct/incorrect/timeout rounds.
- Verify deterministic output for same seeded input sequence.

## Risks and Mitigations
- Risk: Hidden state mutations create hard-to-reproduce bugs.
  Mitigation: Use pure transition functions and immutable updates.
- Risk: Rule ambiguity between docs and code.
  Mitigation: Capture scoring assumptions in test names and comments.
