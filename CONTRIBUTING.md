# Contributing to ResearchLoop AI

Contributions that improve research quality, evaluation accuracy, security, or usability are welcome.

## Local Workflow

1. Fork the repository and create a feature branch from `main`:
   ```bash
   git checkout -b feat/your-change
   ```
2. Install dependencies and verify Node.js `>=22.13.0`:
   ```bash
   npm install
   ```
3. Run the full test suite and TypeScript build before opening a PR:
   ```bash
   npm test
   npm run build
   ```

## Guidelines

- Keep external providers cleanly abstracted under `server/providers/`.
- Never fabricate market data, citations, or evaluation scores.
- Add or update tests under `tests/` for any API, security, static asset, or orchestrator changes.
- Follow the existing strict TypeScript configuration without disabling type checks.
