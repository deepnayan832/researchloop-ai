# Contributing to ResearchLoop AI

Thank you for helping improve ResearchLoop AI.

## Development Workflow

1. Fork or branch from `main` using a descriptive branch name (e.g., `fix/auth-hardening` or `feat/evaluator-case`).
2. Install dependencies with Node.js >= 22.13.0:
   ```bash
   npm ci
   ```
3. Run the verification suite before committing:
   ```bash
   npm run build
   npm test
   npm run evaluate
   ```
4. Never commit `.env` files, SQLite databases, API keys, or fabricated benchmark data.

## Pull Request Expectations

- Keep changes focused and preserve the evidence-first design principles (`DATA NOT AVAILABLE` when unverified).
- Add tests under `tests/` and/or evaluation fixtures under `evaluation/cases/` when changing server, provider, or verification logic.
- Update `README.md` if endpoints, scripts, or environment variables change.
- Never fabricate market data, citations, or evaluation scores.
- Add or update tests for changes to static assets and keep strict TypeScript checks enabled.
