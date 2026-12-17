# GIO910 web source (`github/`)

This directory contains the Vercel-facing source tree: static pages and assets, 12 serverless API handlers, the Copy Hub download map, tests, and scripts for alternate distribution targets. It is versioned with the rest of the repository; do not initialize or push this folder as a separate repository.

> **Source snapshot, not production attestation.** A green local build does not prove that Vercel is connected to this branch, that Supabase is healthy, that secrets exist, or that external pages are current. Check each provider's live project before operational decisions.

## Local checks

Requires Node.js 20+ and Bash. Run from this directory:

```sh
npm test
npm run build
npm run build:all
```

The tests include:

- GitHub API proxy and Vercel route regressions;
- Copy Hub gzip map parity against files in this directory;
- a common credential-pattern scan of text files and embedded bundles;
- KYC toolbar assertions (unit-level only, not authenticated end-to-end testing).

If editing a file already included in `copy-hub.html`, regenerate its embedded download snapshot and verify it:

```sh
node scripts/sync-copyhub-bundle.cjs --write
node scripts/sync-copyhub-bundle.cjs --check
```

The ready-to-install workflow template is `ci/verify-builds.yml` at repository root. It is not active yet: GitHub rejected creating `.github/workflows/verify-builds.yml` because the connected GitHub App lacks the `workflows` permission. Until the repository owner installs the template via an authorized route, run the checks locally.

## Project structure

- `api/` — Vercel serverless API routes.
- `assets/`, `pages/`, top-level HTML — client and public content.
- `dao/`, `seo/`, `gas-mobile/` — feature modules and retained supporting code.
- `scripts/build-opsi.sh` — builds the optional distribution targets.
- `tests/` — local regression tests.
- `vercel.toml` — routes, headers, and cron declaration; provider settings still need live confirmation.

## Change safety

- Keep production secrets in provider secret stores, never in HTML, JavaScript, test fixtures, or committed `.env` files. Firebase web API keys are browser-visible by design but still need strict API/referrer restrictions.
- Review migrations, function changes, DNS, authentication, and production deploys separately; this repository cannot validate those external effects on its own.
- Keep financial approvals and other irreversible decisions under the organization's documented human approval process.
- Use pull requests and passing CI; do not force-push, rewrite public history, or bypass branch protections.
- Older setup notes and metrics elsewhere in this tree may be archival. Verify all provider settings and counts before reusing them.
