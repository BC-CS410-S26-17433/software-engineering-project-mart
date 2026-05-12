# [MART] Scaffold React + Vite MVP Foundation

## Outcome
Create a running React + Vite web app foundation in this repository that supports the LinguaPlay MVP development workflow.

## Scope
In scope:
- Initialize React + Vite project structure for the app.
- Add npm scripts for dev, build, and preview.
- Create base folders for pages, components, engine, data, and services.
- Add minimal app shell and route-ready structure.

Out of scope:
- Full gameplay logic.
- Deck loading and validation logic.
- Persistence and progress tracking.

## Implementation Plan
- [ ] Initialize app with Vite and React.
- [ ] Add directories: src/pages, src/components, src/engine, src/data, src/services.
- [ ] Create base screens: Start, Gameplay (placeholder), Results (placeholder).
- [ ] Add global styles and responsive base layout.
- [ ] Update root README with run/build commands and app location.

## Acceptance Criteria
- [ ] App starts locally with npm run dev.
- [ ] Production build completes with npm run build.
- [ ] Base screens render without runtime errors.
- [ ] Project structure matches design document direction.

## Test Plan
- Run npm install.
- Run npm run dev and verify app loads in browser.
- Run npm run build and npm run preview.
- Verify placeholder navigation between base screens.

## Risks and Mitigations
- Risk: Structure drift from design document.
  Mitigation: Create only agreed core folders and files.
- Risk: Foundation scope creep.
  Mitigation: Keep all features placeholder-only in this issue.
