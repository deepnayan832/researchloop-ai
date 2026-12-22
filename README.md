# ResearchLoop AI

[![Node.js >= 22.13](https://img.shields.io/badge/Node.js-%3E%3D22.13-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![SQLite](https://img.shields.io/badge/SQLite-node%3Asqlite-003B57?logo=sqlite&logoColor=white)](https://nodejs.org/api/sqlite.html)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Evidence-first multi-stage verification workflow and live web workspace for researching **Indian listed companies (NSE / BSE)** with strict source attribution, critic quality gating, and targeted retry loops.

---

[Static workspace preview](https://deepnayan832.github.io/researchloop-ai/) · Start the Node server to run research and save results.

## Website preview

![Center company research around an interactive seven-stage evidence graph](docs/workspace.jpg)

The screenshot shows the local Pages preview with a bundled sample report. Run npm ci, npm run build and npm run server:start for saved research and watchlists. Choose a stage from the diagram or selector to inspect its purpose. Provider availability is listed in Settings.

## Overview

**ResearchLoop AI** refuses to fabricate investment conclusions or fill missing evidence with plausible claims. Every research run decomposes a question into atomic sub-questions, retrieves sources, classifies primary vs. secondary evidence, scores completeness against an explicit critic gate (passing threshold: `85`, maximum `4` iterations), performs targeted retries only for unanswered required gaps, and outputs either a cited synthesis or an explicit `LIMITED` / `DATA NOT AVAILABLE` report.

When providers are unavailable, research reports identify missing evidence and limitations. The static preview has no backend.

---

## Architecture

```mermaid
flowchart LR
  UI["Web Workspace<br/>HTML / CSS / JS + 3D Nexus"] -->|Cookie + Same-Origin| HTTP["HTTP + SSE Server<br/>server/http.ts"]
  HTTP --> Auth["scrypt Basic Auth<br/>+ Sliding-Window Limiters"]
  Auth --> Orch["Orchestrator<br/>server/loop/orchestrator.ts"]
  Orch --> Plan["Planner Prompt"]
  Plan --> Search["Tavily / GDELT / Yahoo Finance"]
  Search --> Ev["Evidence Store & Classifier<br/>primary vs secondary"]
  Ev --> Analyst["Analyst + Critic Gate<br/>Score >= 85 check"]
  Analyst -->|Critical gap & iter < 4| Retry["Targeted Retry Controller"]
  Retry --> Search
  Analyst -->|Pass or cap reached| Final["Finalizer<br/>Cited or LIMITED Report"]
  Orch --> DB[("SQLite<br/>node:sqlite")]
```

The browser sends queries to the server over HTTP. Each query is planned, researched with configured providers, converted into cited evidence, analyzed and critiqued. Unresolved gaps trigger bounded retries. The final report identifies any remaining limitations. Runs are stored in SQLite and progress streams to the browser over Server-Sent Events (SSE).

---

## Key Capabilities

- **Structured Multi-Agent Loop:** Separated `planner`, `researcher`, `extractor`, `analyst`, `critic`, `gap-resolver`, and `finalizer` prompts in `prompts/`.
- **Strict Source Verification:** Tracks canonical URLs, deduplicates identical claims while preserving distinct publisher counts, flags stale evidence, and distinguishes `FACT`, `INFERENCE`, `ASSUMPTION`, and `UNKNOWN`.
- **Quality Gate & Bounded Retries:** Enforces `PASS_SCORE = 85` and `MAX_ITERATIONS = 4`; unresolved required evidence produces a transparent `LIMITED` report instead of speculation.
- **Live SSE Streaming & Persistence:** Streams real-time stage transitions (`plan`, `research`, `evidence`, `analysis`, `critique`, `retry`, `finalize`) and persists runs, sources, evidence, iterations, and watchlists in `node:sqlite`.
- **Production Security Controls:** Memory-hard `scrypt` Basic Auth validation with concurrency limiting (`503` backpressure above 4 concurrent validations), sliding-window per-IP rate limiting, strict Content Security Policy, `HttpOnly` `SameSite=Strict` session cookies, and same-origin write checks.
- **Deterministic Evaluation Harness:** Ships with 12 JSON evaluation cases covering missing evidence, conflicting disclosures, stale data, primary-source requirements, provider failures, and retry caps.

---

## Technology Stack

| Layer | Technology |
|---|---|
| **Runtime** | Node.js `>=22.13.0` (`node:http`, `node:crypto`, built-in `node:sqlite`) |
| **Language** | TypeScript (`strict`, `noUncheckedIndexedAccess`, `NodeNext`) |
| **Frontend** | Vanilla HTML5, CSS research workspace (`styles.css`, `styles-3d.css`), Vanilla JS SPA (`app.js`), HTML5 Canvas 3D graph (`assets/neural-graph-3d.js`) |
| **External Providers (Optional)** | OpenAI-compatible Chat Completions LLM API, Tavily Search API, GDELT Doc API, Yahoo Finance chart endpoint |
| **Testing** | Node built-in test runner (`node:test` via `tsx --test`) + deterministic CLI evaluator |
| **Deployment** | Docker, Docker Compose + Caddy reverse proxy (`compose.yaml`, `deploy/Caddyfile`), Render Blueprint (`render.yaml`) |

---

## Workspace Previews

Verified screenshots captured in [`artifacts/screenshots/`](artifacts/screenshots/):

| View | Preview |
|---|---|
| **Desktop Dashboard** | ![Desktop dashboard](artifacts/screenshots/researchloop-dashboard-desktop.png) |
| **Desktop Report** | ![Desktop report](artifacts/screenshots/researchloop-report-desktop.png) |
| **Mobile Dashboard** | ![Mobile dashboard](artifacts/screenshots/researchloop-dashboard-mobile.png) |

---

## Getting Started

### Prerequisites

- **Node.js** `>= 22.13.0` (required for `node:sqlite`)
- **npm** `>= 10`

### Installation & Local Run

```bash
git clone https://github.com/deepnayan832/researchloop-ai.git
cd researchloop-ai
npm ci
cp .env.example .env
npm run build
npm run server:start
```

For hot-reloading development mode:

```bash
npm run dev
```

Open `http://127.0.0.1:8787` in your browser.

---

## Configuration

Copy `.env.example` to `.env` and configure the variables appropriate for your environment:

| Variable | Purpose | Production Requirement |
|---|---|---|
| `NODE_ENV` | `development` or `production` | Set `production` behind TLS |
| `HOST` / `PORT` | Bind host & HTTP port (`127.0.0.1:8787` locally, `0.0.0.0:8787` in Docker) | Managed by Docker/Render |
| `DATABASE_PATH` | SQLite database file path (`./data/researchloop.sqlite`) | Mount persistent storage |
| `APP_ACCESS_PASSWORD` | Basic Auth gate password (`researchloop` username) | **Required (`>= 16` chars)** in `production` |
| `PUBLIC_ORIGIN` | Allowed browser origin (`https://...`) | **Required HTTPS URL** in `production` (or `RENDER_EXTERNAL_URL`) |
| `TRUST_PROXY` | Trust single-hop `X-Forwarded-For` / `X-Forwarded-Proto` | `true` behind Caddy |
| `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` | OpenAI-compatible inference endpoint | Optional (falls back to honest offline demo mode) |
| `TAVILY_API_KEY` | Web search provider key | Optional |
| `MARKET_DATA_PROVIDER`, `MARKET_DATA_BASE_URL` | Quote lookup provider (`yahoo` / `none`) | Optional |

---

## API Endpoints

| Method | Path | Auth Required | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public readiness probe | Returns `{ status, database }` |
| `GET` | `/api/providers/health` | Basic Auth (prod) | Reports configured provider readiness & DB status |
| `GET` | `/api/session` | Basic Auth (prod) | Issues or refreshes `HttpOnly` session cookie |
| `GET` | `/api/research/runs` | Session + Basic Auth | Lists persisted research runs |
| `POST` | `/api/research/run` | Session + Same-Origin | Starts a new bounded research loop (`limit`, rate-limited) |
| `GET` | `/api/research/runs/:id` | Session | Fetches full run details, sources, evidence, iterations, report |
| `GET` | `/api/research/runs/:id/events` | Session | Streams live progress over Server-Sent Events (SSE) |
| `GET` | `/api/research/runs/:id/export` | Session | Downloads structured JSON research dossier |
| `GET` / `POST` / `DELETE` | `/api/watchlist` | Session (+ Same-Origin writes) | Manages tracked NSE/BSE equity symbols |

---

## Verification & Testing

Run the full build, unit/integration suite, deterministic evaluator, and dependency audit:

```bash
npm audit --audit-level=high
npm run build
npm test
npm run evaluate
```

---

## Security & Deployment

- Review [`SECURITY.md`](SECURITY.md) before deploying externally.
- Docker Compose deployment with automatic TLS via Caddy is defined in [`compose.yaml`](compose.yaml) and [`deploy/Caddyfile`](deploy/Caddyfile).
- Render deployment configuration is defined in [`render.yaml`](render.yaml) (note: Render's free plan uses an ephemeral filesystem; attach a persistent disk at `/app/data` for durable SQLite storage).

---

## Project Structure

```text
researchloop-ai/
├── assets/                   # Logo SVG & 3D Neural Nexus canvas script
├── artifacts/                # Recorded UI screenshots & fidelity notes
├── deploy/Caddyfile          # Reverse-proxy configuration
├── evaluation/cases/         # 12 deterministic verification scenarios
├── prompts/                  # Role-specific system & agent prompts
├── server/
│   ├── config.ts             # Environment & production safety validation
│   ├── db/index.ts           # node:sqlite persistence & retention
│   ├── evaluation/           # Quality gate critic & deterministic CLI evaluator
│   ├── evidence/             # Deduplication & primary classification rules
│   ├── llm/provider.ts       # OpenAI-compatible JSON repair client
│   ├── loop/                 # Orchestrator, retry controller & schema validators
│   ├── market/provider.ts    # Yahoo India market data adapter
│   ├── research/             # Tavily & GDELT search adapters
│   └── http.ts               # Hardened HTTP, SSE, static & scrypt auth server
├── tests/                    # API, DB, evaluator, orchestrator & provider tests
├── app.js                    # Client SPA controller
├── index.html                # Workspace shell
├── styles.css                # Core responsive dark UI styles
└── styles-3d.css             # Dark glass depth, spotlight glare & reduced-motion layer
```

---

## Contributing & License

Contributions are welcome — see [`CONTRIBUTING.md`](CONTRIBUTING.md).  
Released under the [MIT License](LICENSE).
