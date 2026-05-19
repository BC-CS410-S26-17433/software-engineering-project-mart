# Security Audit Log

This document is the **rolling audit log of security work** on this repository. Each entry references the PR that landed the change so anything claimed here can be verified against the git history.

For the **disclosure process** (how to report a vulnerability), see [`SECURITY.md`](SECURITY.md).

> **In-app runtime audit log.** The React app also keeps a bounded, on-device audit log of security-relevant events at runtime (envelope rejections, schema failures, deck-id rejections). It is stored in `localStorage` under the key `linguaplay_security_audit`, capped at 50 entries, and accessible from devtools via `window.__martSecurityAudit()`. See [`react-site/src/utils/securityAudit.ts`](react-site/src/utils/securityAudit.ts).

---

## Application threat model summary

The deployed artifact is a **static single-page React app** with:

- No backend, no authentication, no authorization, no user accounts.
- No PII collected or stored. Only gameplay progress + UI settings live in `localStorage`.
- One outbound network surface: same-origin `fetch()` of `/decks/manifest.json` and `/decks/{id}.json`.
- One build-time network surface: `scripts/fetchAnswerPhotos.mjs` downloads vocabulary photos from Wikipedia / LoremFlickr.

STRIDE coverage:

| Category | Status | Notes |
|---|---|---|
| **S**poofing | N/A | No identities to spoof. |
| **T**ampering | Mitigated | Deck JSON schema-validated, deck ids whitelisted, asset URLs restricted to `/` or `https://`, `localStorage` payloads wrapped in a versioned envelope. |
| **R**epudiation | Mitigated (process) | Runtime audit log + this document + GitHub PR history. |
| **I**nformation Disclosure | Mitigated | No PII; CSP `connect-src 'self'`; source maps disabled in production; referrer-policy `strict-origin-when-cross-origin`. |
| **D**enial of Service | Mitigated | Build-time photo fetch capped at 5 MB; `localStorage` writes wrapped in try/catch; schema validation rejects oversized / malformed input. |
| **E**levation of Privilege | N/A | No roles, no auth, no admin surface. |

---

## Changelog of security measures

Entries are listed newest-first. Each row links to the merged PR.

### 2026-05 — Round 3: forensic audit log

- **PR #TBD — `security/audit-log`** (this PR)
  - New `react-site/src/utils/securityAudit.ts`: bounded ring buffer (50 entries) of `{ timestamp, type, detail }` records mirrored to `localStorage` under the existing versioned envelope.
  - Best-effort and non-throwing — audit logging is never allowed to break the app it audits.
  - Wired into:
    - `utils/storage.ts` — envelope rejection, version mismatch, JSON parse error.
    - `data/deckRepository.ts` — schema validation failure, manifest validation failure.
  - Exposed via `window.__martSecurityAudit()` (installed in `main.tsx`) for operator / auditor inspection from devtools.
  - This `SECURITY-AUDIT.md` added to give external reviewers a single page that summarizes the threat model and every security PR.

### 2026-05 — Round 2: STRIDE follow-up

- **PR #72 — `security/stride-round2`**
  - Deck ids whitelisted to `^[a-z0-9][a-z0-9-]{0,63}$` at manifest parse time and inside `fetchDeck()`. Blocks `//attacker/x`, `../secret`, scheme/query/fragment injection.
  - `build.sourcemap: false` pinned explicitly in `vite.config.ts`.
  - `SECURITY.md` (disclosure policy) added.

### 2026-05 — Round 1: threat-model recommendations

- **PR #63 — `security/localstorage-versioning`** — `{ v: 1, data: T }` envelope for all `localStorage` reads/writes; unknown shape or version-mismatch dropped on read.
- **PR #62 — `security/csp-and-headers`** — Strict CSP (`script-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`, ...) in `index.html`; same policy + nosniff / X-Frame-Options / Permissions-Policy / HSTS in `public/_headers`.
- **PR #61 — `security/vite-localhost-bind`** — Vite dev + preview bound to `127.0.0.1`, `strictPort: true`.
- **PR #60 — `security/pin-actions-and-perms`** — All GitHub Actions pinned to commit SHAs with version comments; `permissions: contents: read` at workflow and job level for both `ci.yml` and `react-site-ci.yml`.
- **PR #59 — `security/dependabot`** — Dependabot enabled for npm (`/react-site`) and github-actions, grouped minor/patch updates.

### 2026-05 — Initial security review

- **PR #58 — `security/ci-npm-ci-and-audit`** — CI uses `npm ci` (lockfile integrity); adds blocking `npm audit --audit-level=high` step and non-blocking moderate scan.
- **PR #57 — `security/harden-fetch-photos-script`** — Build-time photo fetch script: 5 MB cap, HTTPS-only (also after redirect), `Content-Type: image/*` check, JPEG/PNG magic-byte validation, path-traversal guard via `resolveSafeAnswerPath()`.
- **PR #56 — `security/validate-asset-url-schemes`** — Deck schema rejects asset URLs unless they match `^/[^/\\]|^https://`. Blocks `javascript:`, `data:`, `blob:`, `vbscript:`, `http:`, protocol-relative.

---

## How to verify

```bash
# Run the full security-affecting test surface
cd react-site
npm ci
npm test -- --run
npm audit --omit=dev --audit-level=high   # CI gate; should exit 0

# Reproduce the runtime audit log in a browser
npm run dev
# In the browser devtools console:
window.__martSecurityAudit()
```

A clean log is `[]`. Schema/envelope/manifest failures will surface as entries with a `timestamp`, `type`, and structured `detail` containing no user content.
