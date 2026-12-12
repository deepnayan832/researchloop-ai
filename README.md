# ResearchLoop AI

[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.13-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![SQLite](https://img.shields.io/badge/SQLite-node%3Asqlite-003B57?logo=sqlite&logoColor=white)](https://nodejs.org/api/sqlite.html)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**Evidence-first iterative equity research workbench for Indian listed companies (NSE / BSE).**

Live Static Preview: [deepnayan832.github.io/researchloop-ai](https://deepnayan832.github.io/researchloop-ai/)

## Overview

ResearchLoop AI orchestrates a multi-step **Plan -> Retrieve -> Synthesize -> Critique -> Refine** loop for analyzing Indian equities. Runs persist in local SQLite (`node:sqlite`), stream progress over Server-Sent Events (SSE), and export structured JSON reports with explicit evidence provenance.

## Architecture

```mermaid
flowchart LR
  UI["Web UI (index.html + app.js)"] -->|"Cookie Session + SSE"| HTTP["Node HTTP Server (server/http.ts)"]
  HTTP -->|"Rate Limit + scrypt Auth"| ORCH["ResearchOrchestrator"]
  ORCH -->|"Web Search"| TAV["Tavily / Search Provider"]
  ORCH -->|"Market Data"| MKT["Yahoo / Market Provider"]
  ORCH -->|"Synthesis & Critique"| LLM["OpenAI-Compatible LLM"]
  ORCH -->|"Persist Runs & Events"| DB[("SQLite ResearchStore")]
```

## Key Features

- **Iterative Research Loop**: Automated query planning, source retrieval, structured synthesis, critique scoring, and refinement with bounded concurrency.
- **Real-Time SSE Streaming**: Live event streaming via `/api/research/runs/:id/events` with `Last-Event-ID` resume support.
- **Persistent SQLite Storage**: Stores research runs, event streams, citations, and NSE/BSE watchlists using Node's built-in SQLite driver (zero native compilation required).
- **Hardened HTTP Layer**:
  - `scryptSync` + per-process random salt + `timingSafeEqual` Basic Auth when `ACCESS_PASSWORD` is configured.
  - `HttpOnly; SameSite=Strict` sessions and same-origin enforcement on `POST`/`DELETE` routes.
  - Sliding-window rate limiting with bounded memory footprint (`10,000` bucket cap).
  - Strict CSP (`script-src 'self'`), `X-Frame-Options: DENY`, COOP/CORP, and allowlisted static asset serving.
- **Evaluation & Benchmarking**: Built-in evaluation harness (`npm run evaluate`, `npm run benchmark`) for regression testing research outputs.

## Getting Started

### Prerequisites

- Node.js `>=22.13.0` (required for `node:sqlite`)

### Installation & Running Locally

```bash
git clone https://github.com/deepnayan832/researchloop-ai.git
cd researchloop-ai
npm install
cp .env.example .env   # Configure LLM / Tavily keys as needed
npm run dev
```

Build and run production JavaScript:

```bash
npm run build
npm run server:start
```

## API Endpoints

| Method | Endpoint | Auth / Session | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Liveness and SQLite database health check |
| `GET` | `/api/providers/health` | Basic Auth (if enabled) | Provider configuration and DB health status |
| `GET` | `/api/session` | Rate-limited | Issues `HttpOnly; SameSite=Strict` session cookie |
| `GET` | `/api/research/runs` | Session | Lists stored research runs |
| `POST` | `/api/research/runs` | Session + Same-Origin | Starts a new NSE/BSE research run (`202 Accepted`) |
| `GET` | `/api/research/runs/:id` | Session | Fetches a specific run and its evidence/report |
| `GET` | `/api/research/runs/:id/events` | Session | Streams SSE progress events (`Last-Event-ID` supported) |
| `GET` | `/api/research/runs/:id/export` | Session | Downloads structured JSON report attachment |
| `GET` / `POST` / `DELETE` | `/api/watchlist` | Session (+ Same-Origin on writes) | Manage NSE/BSE watchlist symbols |

## Testing

```bash
npm test
npm run build
```

Test suites cover HTTP API routes, authentication & rate limiting, static asset allowlisting (`/assets/neural-graph-3d.js`), SQLite persistence, orchestrator execution, provider integrations, and evaluation metrics.

## Security & Disclaimer

See [SECURITY.md](SECURITY.md) for security controls and vulnerability reporting. Research outputs are for informational and educational workflows only and do not constitute financial or investment advice.

## License

MIT License — see [LICENSE](LICENSE).
