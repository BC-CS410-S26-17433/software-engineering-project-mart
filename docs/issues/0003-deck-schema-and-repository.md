# [MART] Implement Deck Schema and Repository Loader

## Outcome
Enable the app to load Spanish vocabulary deck data from local JSON with schema checks and predictable errors.

## Scope
In scope:
- Define deck JSON schema and validation rules.
- Implement repository loader for local deck files.
- Return normalized deck data for gameplay use.
- Add sample Spanish deck JSON for MVP testing.

Out of scope:
- Remote API deck loading.
- User-created deck editing UI.
- Advanced AI content validation.

## Implementation Plan
- [ ] Create deck schema module in src/data.
- [ ] Create deck repository module with load/validate functions.
- [ ] Add public/decks sample Spanish deck file.
- [ ] Add error handling paths for invalid or missing decks.
- [ ] Document required deck fields in comments or README section.

## Acceptance Criteria
- [ ] Valid Spanish deck loads successfully.
- [ ] Invalid deck shape returns clear validation errors.
- [ ] Missing required fields are detected.
- [ ] Loader output is ready for gameplay engine consumption.

## Test Plan
- Unit-test validation with valid and invalid fixtures.
- Manually run app with valid deck and verify no loader errors.
- Intentionally remove a required field and verify expected failure path.

## Risks and Mitigations
- Risk: Weak validation allows bad content into gameplay.
  Mitigation: Enforce required fields and type checks.
- Risk: Loader contracts change later.
  Mitigation: Keep returned model minimal and well-documented.
