# [MART] Add Results Summary and Local Progress Persistence

## Outcome
Provide end-of-session summary and local progress tracking for mastered and review words using browser storage.

## Scope
In scope:
- Build results summary screen with score, accuracy, and streak highlights.
- Store mastered and review terms in local storage.
- Persist high-level session stats and reload on app startup.
- Add replay and return-to-start actions.

Out of scope:
- Cloud sync or accounts.
- Cross-device persistence.
- Instructor reporting dashboards.

## Implementation Plan
- [ ] Implement progressService and storage key definitions.
- [ ] Persist session outcomes at end-of-game.
- [ ] Load existing progress on app start.
- [ ] Build ResultsScreen with summary and next actions.
- [ ] Handle storage read/write failures gracefully.

## Acceptance Criteria
- [ ] Results screen shows session metrics accurately.
- [ ] Mastered and review lists persist after page refresh.
- [ ] Replay path starts a new clean session.
- [ ] Storage failures do not crash the app.

## Test Plan
- Complete a session and verify stored values in browser local storage.
- Refresh app and confirm progress is restored.
- Corrupt stored data manually and verify fallback behavior.

## Risks and Mitigations
- Risk: Data model changes break stored state compatibility.
  Mitigation: Version storage payload and default safely.
- Risk: Browser storage limits or disabled storage.
  Mitigation: Add defensive error handling and user-safe fallback.
