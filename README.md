# ResearchLoop AI

**Evidence-First Autonomous Research Platform with a Self-Correcting Loop**

ResearchLoop AI continuously discovers, analyzes, verifies, and summarizes information from multiple sources — then reports its own limitations.

<p align="center">
  <a href="https://deepnayan832.github.io/researchloop-ai/" target="_blank">
    <img src="https://img.shields.io/badge/Live_Demo-GitHub_Pages-a855f7?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Live Demo" />
  </a>
  <a href="https://github.com/deepnayan832/researchloop-ai/actions/workflows/codeql.yml" target="_blank">
    <img src="https://img.shields.io/badge/CodeQL-Enabled-181717?style=for-the-badge&logo=github" alt="CodeQL" />
  </a>
  <a href="https://github.com/deepnayan832/researchloop-ai/actions/workflows/security-ci.yml" target="_blank">
    <img src="https://img.shields.io/badge/Security_CI-Enabled-22c55e?style=for-the-badge&logo=githubactions&logoColor=white" alt="Security CI" />
  </a>
  <a href="LICENSE" target="_blank">
    <img src="https://img.shields.io/badge/License-MIT-22c55e?style=for-the-badge" alt="License" />
  </a>
</p>

---

## What ResearchLoop AI does

ResearchLoop AI turns complex research tasks into a repeatable, evidence-driven workflow — from planning and research, through cross-checking sources and adversarial critique, to a finalized report that states what is known, what is inferred, and what remains unknown.

The loop is self-correcting within a fixed budget: at most four research iterations, four Tavily searches in the initial pass, two targeted retry tasks per iteration, and eight Tavily searches per run. It stops on a passed quality gate, no actionable gaps, repeated gaps without new sources, provider limits, or the iteration cap.

> **Honesty by design:** The planner, extractor, analyst, critic, and finalizer each report what they actually found. If a provider is not configured, the run is saved as `LIMITED` with zero iterations and an explicit provider limitation — no plan, search result, market value, evidence, or confidence score is ever invented.

## Architecture

```mermaid
flowchart TD
    A[User Query] --> B[Planner]
    B --> C[Research]
    C --> D[Evidence Extraction & Deduplication]
    D --> E[Analyst]
    E --> F[Adversarial Critic & Quality Gate]
    F --> G{Gap Detector}
    G -->|Unresolved gaps remain| H[Targeted Retry]
    H --> E
    G -->|No gaps / Gate passed| I[Finalizer]
    I --> J[SQLite Report + SSE Progress]
```

### Pipeline stages

1. **Planner** — Interprets the query and defines research scope and questions.
2. **Research** — Searches Tavily (web), GDELT (news), and an isolated Yahoo Finance market adapter.
3. **Evidence extraction** — Deduplicates URLs and normalized claims; shares one evidence record per repeated claim with source links retained.
4. **Analyst** — Identifies trends, changes, opportunities, risks, and key insights.
5. **Adversarial critic** — Stresses the analysis and identifies unresolved question IDs.
6. **Gap detector** — Determines whether targeted retry is warranted.
7. **Targeted retry** — Researches only unresolved questions; does not repeat the full plan.
8. **Finalizer** — Produces the report only after the quality gate passes (critic score ≥ 85).

## Providers

| Provider | Purpose | Notes |
|---|---|---|
| **LLM** (OpenAI-compatible) | Planning, extraction, analysis, critique, finalization | Configured via `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`. No hardcoded model name. |
| **Tavily** | Web search | Search count recorded. Credit usage stored only when the provider returns usage metadata; otherwise `DATA NOT AVAILABLE`. |
| **GDELT DOC 2.0** | News discovery | No API key required. GDELT discoveries are always secondary evidence. |
| **Yahoo Finance** | Market data | Isolated chart adapter for quotes, daily bars, and volume. A vendor feed, not an exchange filing. Evidence labeled secondary. |

Source domains are labeled **primary** only for recognized exchange, regulator, and government domains. Distinct publisher domains are counted, but this does not establish editorial independence.

## Run states and evidence rules

| State | Meaning |
|---|---|
| **COMPLETED** | Critic score ≥ 85, required questions answered, source citations validate, no critical errors or conflicts remain. |
| **LIMITED** | Run reached an honest stopping point, but evidence, a provider, the quality gate, or a critical research step was unavailable. |
| **FAILED** | Local workflow execution failed unexpectedly. |

Market statements and interpretations cite evidence IDs. Reports distinguish facts, inferences, assumptions, and unknowns. They do not issue guaranteed outcomes or buy/sell instructions. Confidence is not scored; quality scores come from an actual configured critic response.

## Local setup

Use Node.js 22.13 or newer. The database uses Node's built-in `node:sqlite` module (experimental in Node 22), so no separate database server is needed. Use a current supported runtime and keep database backups.

```bash
npm install
Copy-Item .env.example .env   # Windows PowerShell
# or: cp .env.example .env    # Linux/macOS
```

Edit `.env` on the server. Never put provider keys in `app.js`, `index.html`, browser storage, or query parameters.

```env
PORT=8787
HOST=127.0.0.1
DATABASE_PATH=data/researchloop.sqlite

LLM_BASE_URL=https://api.openai.com/v1
LLM_API_KEY=
LLM_MODEL=

TAVILY_API_KEY=

MARKET_DATA_PROVIDER=yahoo
MARKET_DATA_BASE_URL=https://query1.finance.yahoo.com
MARKET_DATA_API_KEY=
```

At minimum, set `LLM_API_KEY` and `LLM_MODEL` for planning, extraction, analysis, critique, and finalization. Set `TAVILY_API_KEY` for web search. GDELT is public. The Yahoo chart adapter does not require a key.

Run the app:

```bash
npm run dev
```

Open `http://127.0.0.1:8787`. `npm run server:dev` is an alias. After building, `npm run server:start` starts the compiled server.

## Commands

| Command | Purpose |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Start development server with file watching |
| `npm run server:start` | Start the compiled production server |
| `npm run build` | TypeScript type-check and compile |
| `npm test` | Run the full test suite |
| `npm run evaluate` | Execute deterministic offline evaluation cases |
| `npm run benchmark` | Compute metrics from runs saved in the configured SQLite database |

## API

| Method | Endpoint | Purpose | Auth |
|---|---|---|---|
| GET | `/api/health` | Backend and database status | Public |
| GET | `/api/providers/health` | Provider configuration state (no credentials) | Public |
| GET | `/api/session` | Establish HttpOnly, SameSite local session | Session |
| POST | `/api/research/run` | Validate and start a research run; returns `run_id` | Session |
| GET | `/api/research/runs` | Saved run summaries | Session |
| GET | `/api/research/runs/:id` | Run, iteration, evidence, and report details | Session |
| GET | `/api/research/runs/:id/events` | Replay persisted progress events, then stream SSE | Session |
| GET | `/api/research/runs/:id/export` | Report JSON with sources, evidence, iterations, critiques, metrics | Session |
| GET/POST/DELETE | `/api/watchlist` | SQLite-backed watchlist | Session |

Write endpoints require a same-origin `HttpOnly` session and reject requests with a missing or mismatched `Origin` header.

### Production deployment security

When `NODE_ENV=production`, the server refuses to start unless `APP_ACCESS_PASSWORD` is at least 16 characters and `PUBLIC_ORIGIN` is an HTTPS origin. The app uses the browser's native HTTP Basic Authentication prompt (username `researchloop`). This is a shared-password gate for a single-user/private workspace, not multi-user identity management.

Default controls: 5 research runs per IP per minute, 10 session requests per IP per minute, at most 3 concurrent research runs, and 10 failed Basic Authentication attempts per client per minute. These in-memory limits are for a single Node process; multi-instance hosting requires shared rate-limit/session state or edge-level controls.

Research history retention is opt-in: `RESEARCH_RETENTION_DAYS=0` keeps history indefinitely; a value from 1–3650 enables deletion of runs older than that many days at startup and once per day.

## Deployment

### Single-server Docker Compose (recommended)

```sh
docker compose up -d --build
```

Point a DNS A/AAAA record at your server, allow inbound TCP ports 80 and 443, and install Docker Engine with the Compose plugin. Caddy terminates TLS and forwards a sanitized client-IP header.

### Render staging (free)

A `render.yaml` Blueprint is included. Connect the repository to Render and set `APP_ACCESS_PASSWORD`, `LLM_API_KEY`, `LLM_MODEL`, and `TAVILY_API_KEY`. The free Render filesystem is ephemeral — treat this as staging/demo only.

## Evaluation

`npm run evaluate` executes the deterministic offline cases in `evaluation/cases/`. `npm run benchmark` computes metrics from runs actually saved in the configured SQLite database; with no runs it reports that there is no benchmark data.

Evaluation cases cover missing evidence, conflicting evidence, outdated evidence, missing primary source, unknown classification, unsupported causality, duplicate evidence, provider failure, targeted retry, one-pass completion, max-iteration stop, and critic false positive.

## Technology stack

- **Backend:** Node.js, TypeScript (`tsx`), `node:sqlite` (built-in), Fastify-style HTTP router
- **Frontend:** Vanilla JavaScript, HTML5, CSS3 with dark/light theme support and an interactive 2D/3D Neural Knowledge Nexus canvas (`assets/neural-graph-3d.js`, served by the backend same-origin or statically on GitHub Pages)
- **Database:** SQLite with WAL mode, foreign-key cascades
- **Deployment:** Docker, Docker Compose, Caddy (HTTPS/TLS), GitHub Pages (static preview), Render (staging)
- **CI/CD:** GitHub Actions, CodeQL, security-ci, Dependabot

## Security

- Provider keys are used only in backend requests; excluded from logs, browser responses, URLs, local storage, and report exports
- Session cookie is `HttpOnly` and `SameSite=Strict`
- Strict Content Security Policy (`script-src 'self'`, `style-src 'self'`, no third-party font CDNs)
- Write endpoints require same-origin `HttpOnly` session and origin validation
- Sliding-window rate limiting for research runs, sessions, and Basic Auth failures
- Salted `scryptSync` + `timingSafeEqual` Basic Auth verification required in production (`APP_ACCESS_PASSWORD` ≥ 16 chars, `PUBLIC_ORIGIN` HTTPS)
- No provider keys committed; `.env` is Git-ignored

See [SECURITY.md](SECURITY.md) for the vulnerability reporting policy.

## License

Released under the [MIT License](LICENSE).
