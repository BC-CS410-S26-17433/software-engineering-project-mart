# Open MART Issues with GitHub CLI

Use these commands after running `gh auth login`.

## 1) Create labels

```powershell
gh label create mart --color 1d76db --description "MART project work" 2>$null
gh label create work-item --color 0052cc --description "Scoped implementation issue" 2>$null
gh label create frontend --color a2eeef --description "UI and client app work" 2>$null
gh label create backend --color d93f0b --description "Server or API work" 2>$null
gh label create docs --color 0e8a16 --description "Documentation updates" 2>$null
gh label create testing --color fbca04 --description "Tests and quality checks" 2>$null
gh label create "priority:high" --color b60205 --description "High priority" 2>$null
gh label create "priority:medium" --color d4c5f9 --description "Medium priority" 2>$null
```

## 2) Create milestone

```powershell
gh api repos/{owner}/{repo}/milestones -f title="MART - Phase 1 MVP" -f description="MVP implementation baseline for LinguaPlay" 2>$null
```

Replace `{owner}` and `{repo}` first, for example `megan/software-engineering-project-mart-main`.

## 3) Open issues from draft files

```powershell
gh issue create --title "[MART] Project Bootstrap and Delivery Guardrails" --label mart --label work-item --label "priority:high" --body-file docs/issues/0001-mart-project-bootstrap.md
gh issue create --title "[MART] Scaffold React + Vite MVP Foundation" --label mart --label work-item --label frontend --label "priority:high" --body-file docs/issues/0002-react-vite-foundation.md
gh issue create --title "[MART] Implement Deck Schema and Repository Loader" --label mart --label work-item --label frontend --label "priority:high" --body-file docs/issues/0003-deck-schema-and-repository.md
gh issue create --title "[MART] Build Session Engine and Scoring Logic" --label mart --label work-item --label frontend --label "priority:high" --body-file docs/issues/0004-session-engine-and-scoring.md
gh issue create --title "[MART] Implement Core Gameplay Screen Flow" --label mart --label work-item --label frontend --label "priority:high" --body-file docs/issues/0005-gameplay-screen-flow.md
gh issue create --title "[MART] Add Results Summary and Local Progress Persistence" --label mart --label work-item --label frontend --label "priority:medium" --body-file docs/issues/0006-results-and-progress-persistence.md
gh issue create --title "[MART] Add MVP Quality Gates (Tests, Lint, and CI)" --label mart --label work-item --label testing --label "priority:medium" --body-file docs/issues/0007-mvp-quality-gates.md
```

## 4) Attach issues to milestone

```powershell
# Get milestone number
gh api repos/{owner}/{repo}/milestones --jq '.[] | select(.title=="MART - Phase 1 MVP") | .number'

# Update issue milestone, replace ISSUE_NUMBER and MILESTONE_NUMBER
gh issue edit ISSUE_NUMBER --milestone MILESTONE_NUMBER
```
