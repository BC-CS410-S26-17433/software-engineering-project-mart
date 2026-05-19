# Security Policy

## Supported versions

Only the default branch (`main`) is actively maintained. Security fixes are released as PRs against `main` and ship in the next deploy of the React site under `react-site/`.

## Reporting a vulnerability

**Please do not open a public GitHub issue for a security report.**

If you believe you have found a security vulnerability in MART / LinguaPlay:

1. Open a private security advisory via the GitHub UI:
   <https://github.com/BC-CS410-S26-17433/software-engineering-project-mart/security/advisories/new>
2. Or email the maintainers listed in the repo's `CODEOWNERS` (if absent, contact the course instructor).

Please include:

- A description of the issue and the impact you observed.
- The minimum steps required to reproduce, ideally against a fresh clone with `npm ci && npm run dev`.
- Any logs, screenshots, or proof-of-concept code that helps reproduce the finding.
- Whether you would like to be credited in the advisory.

We will acknowledge the report within **5 business days** and aim to ship a fix or mitigation within **30 days** for high-severity issues. We will keep you informed of progress and coordinate disclosure timing with you.

## Scope

In scope:

- The React SPA in [`react-site/`](react-site/) (source under `src/`, build config, public deck JSON, build-time fetch script).
- GitHub Actions workflows under [`.github/workflows/`](.github/workflows/).
- Repository configuration that affects the supply chain (Dependabot config, action pinning).

Out of scope:

- Vulnerabilities in upstream dependencies that already have a published CVE and a Dependabot PR open against this repo.
- Social engineering of project maintainers.
- Anything requiring physical access to a maintainer's device.
- Findings against third-party hosting / CDN providers (report to them).

## Hardening already in place

- All third-party GitHub Actions are pinned to commit SHAs.
- CI runs `npm audit --audit-level=high` as a blocking step and `--audit-level=moderate` non-blocking.
- Strict Content Security Policy is shipped both in `index.html` and via `public/_headers`.
- Deck JSON is schema-validated and only `/...` and `https://...` asset URLs are accepted.
- Deck ids from `manifest.json` must match `/^[a-z0-9][a-z0-9-]{0,63}$/` -- path traversal and protocol-relative ids are rejected.
- `localStorage` payloads are stored under a versioned envelope and anything that doesn't match is dropped.
- Build-time photo fetch script verifies HTTPS, magic bytes, and a 5 MB size cap.

If you find a gap in any of the above, that counts as in scope.
