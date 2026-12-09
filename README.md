# ResearchLoop AI

<p align="center">
  <img src="assets/research-loop-ai-logo.svg" alt="Research Loop AI logo" width="180" />
</p>

<p align="center">
  <strong>Research Loop AI is an autonomous, evidence-driven research platform that continuously discovers, analyzes, verifies, and summarizes information from multiple sources.</strong>
</p>

<p align="center">
  <a href="https://deepnayan832.github.io/researchloop-ai/">🌐 Live Website</a> ·
  <a href="https://github.com/deepnayan832/researchloop-ai">💻 GitHub Repository</a>
</p>

Research Loop AI is designed to turn complex research tasks into a <strong>repeatable AI-powered workflow</strong> — from finding relevant information and tracking changes to cross-checking sources, analyzing trends, and generating concise, actionable insights.

## What it does

- 🔎 <strong>Deep Research</strong> — Searches and collects information from multiple sources.
- 🔄 <strong>Continuous Research Loops</strong> — Re-runs research automatically on a schedule.
- ✅ <strong>Source Verification</strong> — Cross-checks important information instead of relying on a single source.
- 🧠 <strong>AI Analysis</strong> — Identifies trends, changes, opportunities, risks, and key insights.
- 📊 <strong>Structured Intelligence</strong> — Converts raw information into clear reports and decision-ready outputs.
- ⚡ <strong>Automated Monitoring</strong> — Keeps track of topics, markets, companies, technologies, and other changing information.
- 💾 <strong>Research Memory</strong> — Stores previous findings so new research can focus on what has changed.

### Built for

<strong>Market Intelligence • Business Research • AI & Technology • Company Analysis • News Monitoring • Competitive Research • Trend Detection</strong>

<blockquote>
  <strong>Research Loop AI — Research once. Verify deeply. Track continuously. Act on better information.</strong>
</blockquote>

## Architecture

In words: each query is planned, researched through configured providers, converted into cited evidence, analyzed, and critiqued. Unresolved gaps trigger a bounded retry; finalization happens only after the quality gate passes. Runs are stored in SQLite and progress is streamed over SSE.

    User query
       ↓
    Planner
       ↓
    Research (Tavily + GDELT + market adapter)
       ↓
    Evidence extraction and URL / claim deduplication
       ↓
    Analyst
       ↓
    Adversarial critic and quality gate
       ↓
    Gap detector
       ↓
    Targeted retry (only unresolved questions)
       ↓
    Re-analysis and re-critique
       ↓
    Finalizer (only after the quality gate passes)
       ↓
    SQLite report + SSE progress

The loop is self-correcting within a fixed budget: at most four research iterations, four Tavily searches in the initial pass, two targeted retry tasks per iteration, and eight Tavily searches per run. It stops on a passed gate, no actionable gaps, repeated gaps without new sources, provider limits, or the iteration cap. An LLM JSON repair is counted separately from a research iteration.

## Providers

- **LLM:** OpenAI-compatible chat completions using LLM_BASE_URL, LLM_API_KEY, and LLM_MODEL. There is no hardcoded model name. Planner, researcher, extractor, analyst, critic, gap-resolver, and finalizer prompts are loaded from prompts/ on the server.
- **Web search:** Tavily, called only by the backend. Its search count is recorded. Credit usage is stored only when the provider returns usage metadata; otherwise the estimate is DATA NOT AVAILABLE.
- **News:** GDELT DOC 2.0, which needs no API key. GDELT discoveries are always secondary evidence.
- **Market data:** An isolated Yahoo Finance chart adapter for quotes, recent daily bars, and volume. It is a vendor feed, not an exchange filing or an official NSE/BSE quote; its evidence is labeled secondary. Company profile, shareholding, and unsupported values return DATA NOT AVAILABLE. Small-cap classification remains unknown unless retrieved primary evidence verifies it.

Search and LLM credentials are read only by the server. A missing provider is reported as unavailable; the app does not invent a plan, search result, market value, evidence, confidence score, or critic score. If the planner is not configured, a request is saved as LIMITED with zero iterations and an explicit provider limitation.

Source domains are labeled primary only for recognized exchange, regulator, and government domains. Distinct publisher domains are counted, but this does not establish that publishers are editorially independent.

## Local setup

Use Node.js 22.13 or newer. The database uses Node's built-in node:sqlite module, so no separate database server is needed. Node documents this module as experimental in Node 22, so use a current supported runtime and keep database backups.

    npm install
    Copy-Item .env.example .env

Edit .env on the server. Never put provider keys in app.js, index.html, browser storage, or query parameters.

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

At minimum, set LLM_API_KEY and LLM_MODEL for planning, extraction, analysis, critique, and finalization. Set TAVILY_API_KEY for web search. GDELT is public. The Yahoo chart adapter does not require a key. MARKET_DATA_BASE_URL and MARKET_DATA_API_KEY are server-side adapter configuration values.

Run the app:

    npm run dev

Open http://127.0.0.1:8787. npm run server:dev is an alias. After building, npm run server:start starts the compiled server. The backend serves the existing HTML, CSS, JavaScript, and logo asset, so the browser uses same-origin API requests. For a public production instance, configure `NODE_ENV=production`, `APP_ACCESS_PASSWORD`, and `PUBLIC_ORIGIN` as described below before starting the service.

## Commands

    npm install
    npm run dev
    npm run server:dev
    npm run build
    npm test
    npm run server:start
    npm run evaluate
    npm run benchmark

npm run evaluate executes the deterministic offline cases in evaluation/cases/. npm run benchmark computes metrics from runs actually saved in the configured SQLite database; with no runs it reports that there is no benchmark data.

## API

- GET /api/health — backend and database status.
- GET /api/providers/health — provider configuration state without returning credentials.
- GET /api/session — establishes an HttpOnly, SameSite local browser session.
- POST /api/research/run — validates and starts a run; returns its run_id.
- GET /api/research/runs — saved run summaries.
- GET /api/research/runs/:id — run, iteration, evidence, and report details.
- GET /api/research/runs/:id/events — replays persisted progress events, then streams new SSE events.
- GET /api/research/runs/:id/export — report JSON with sources, evidence, iterations, critiques, and metrics.
- GET /api/watchlist, POST /api/watchlist, DELETE /api/watchlist/:symbol — SQLite-backed watchlist. Adding a symbol does not verify its listing.

Write endpoints require a same-origin HttpOnly session and reject requests with a mismatched or missing Origin header. In local development the session is intentionally unauthenticated; it is not multi-user identity or account management.

### Production deployment security

**Do not expose the backend publicly without setting the access gate.** When `NODE_ENV=production`, the server refuses to start unless `APP_ACCESS_PASSWORD` is at least 16 characters and `PUBLIC_ORIGIN` is an HTTPS origin such as `https://research.example.com`. The app uses the browser's native HTTP Basic Authentication prompt with username `researchloop` and the configured password. This is a shared-password gate for a single-user/private workspace, not a multi-user account system. Keep the Node service behind HTTPS and preferably bind it to a private interface behind your reverse proxy.

Set `PUBLIC_ORIGIN` to the browser-visible origin when TLS terminates at a proxy. This canonical value is used for origin validation, HSTS, and the cookie `Secure` attribute; the server does not blindly trust `X-Forwarded-Proto`. Set `TRUST_PROXY=true` only when the edge proxy overwrites incoming spoofed `X-Forwarded-For` values with the actual client address. Otherwise, per-IP rate limits will use the direct peer address (often the proxy itself).

Default controls are 5 research runs per IP per minute, 10 session requests per IP per minute, at most 3 concurrent research runs across the server, and 10 failed HTTP Basic Authentication attempts per client per minute. Tune research/session/concurrency limits with `RESEARCH_RUNS_PER_MINUTE`, `SESSION_REQUESTS_PER_MINUTE`, and `MAX_CONCURRENT_RESEARCH_RUNS`; the Basic Auth failure threshold is currently fixed at 10 per minute. These in-memory limits are intended for a single Node process; multi-instance hosting requires shared rate-limit/session state or edge-level controls.

Research history retention is opt-in: `RESEARCH_RETENTION_DAYS=0` keeps saved history indefinitely, while a value from 1 to 3650 enables deletion of runs older than that many days at startup and once per day. Related records are deleted through SQLite foreign-key cascades. Choose this setting deliberately; it permanently deletes old research history.

### Single-server Docker Compose deployment (recommended)

For a self-hosted VPS, `compose.yaml` runs the app with a persistent SQLite volume, health checks, and Caddy for automatic HTTPS. This setup keeps the Node port private and serves the app behind the HTTPS proxy.

Before deploying, point a DNS A/AAAA record for `DOMAIN` at your server, allow inbound TCP ports 80 and 443 (and optionally UDP 443), and install Docker Engine with the Compose plugin.

1. Copy `.env.example` to `.env`.
2. Set `DOMAIN` to your real hostname, `APP_ACCESS_PASSWORD` to a long unique secret (at least 16 characters), and configure `LLM_API_KEY`, `LLM_MODEL`, and `TAVILY_API_KEY` if you need live research.
3. Start the services:

```sh
docker compose up -d --build
docker compose ps
docker compose logs -f app
```

The app should be reachable at `https://DOMAIN`; the basic health endpoint is `https://DOMAIN/api/health`. The app container is only exposed to the Compose network. Caddy terminates TLS and forwards a sanitized client-IP header to the app.

Persistent SQLite data uses the named `researchloop_data` volume. Back up the database regularly and test restoring it before updating the application. Do not run `docker compose down -v` unless you intentionally want to delete the persistent database and Caddy state.

Useful maintenance commands:

```sh
docker compose logs --tail=200 app
docker compose up -d --build
docker compose down
```

The configuration is for one app instance. It does not replicate SQLite, sessions, or in-memory rate limits across multiple servers. Use a single instance and persistent storage for this deployment pattern.

### Container deployment

The repository includes a production `Dockerfile`. Run it behind a TLS-terminating reverse proxy so the Node port is not directly exposed to the internet. Keep a persistent volume mounted at `/app/data` for SQLite and inject secrets through the host's secret manager rather than baking them into the image.

```sh
docker build -t researchloop-ai .
docker run --rm \
  -p 127.0.0.1:8787:8787 \
  -e NODE_ENV=production \
  -e APP_ACCESS_PASSWORD="<long-random-secret-at-least-16-characters>" \
  -e PUBLIC_ORIGIN="https://your-real-domain.example" \
  -e HOST=0.0.0.0 \
  -e PORT=8787 \
  -e DATABASE_PATH=/app/data/researchloop.sqlite \
  -e LLM_API_KEY="<provider-key>" \
  -e LLM_MODEL="<model-id>" \
  -e TAVILY_API_KEY="<tavily-key>" \
  -v researchloop-data:/app/data \
  researchloop-ai
```

Replace the example domain and placeholders before deploying. Set the service's public origin to the exact HTTPS origin users visit. The loopback-only port binding is intended for a reverse proxy on the same host; managed container platforms should use their documented private service/networking configuration instead. The current public GitHub Pages site will remain demo-only until a Node-capable backend is deployed and the public web entry point is routed to that backend.

### Render staging deployment

A `render.yaml` Blueprint is included for a **free staging service**. Connect the GitHub repository to Render and create a Blueprint from the repository's `main` branch. When prompted, set a strong `APP_ACCESS_PASSWORD`, `LLM_API_KEY`, `LLM_MODEL`, and `TAVILY_API_KEY` if live research is required. Render supplies `RENDER_EXTERNAL_URL`; the server uses it automatically as the public HTTPS origin unless `PUBLIC_ORIGIN` is explicitly set.

**Important:** the free Render filesystem is ephemeral, so SQLite history can be lost when the instance is replaced or redeployed. Treat this free Blueprint as staging/demo only. For production, upgrade to a plan that supports a persistent disk, attach the disk at `/app/data`, confirm the expected cost in Render before creating/upgrading the service, and use a strong password stored in Render's environment settings. Keep automatic deploys disabled until you have reviewed the initial deployment and its environment variables.

## Run states and evidence rules

- **COMPLETED:** the critic score is at least 85, required questions are answered, source citations validate, and no critical errors or conflicts remain.
- **LIMITED:** the run reached an honest stopping point but evidence, a provider, the quality gate, or a critical research step was unavailable.
- **FAILED:** local workflow execution failed unexpectedly.

Market statements and interpretations must cite evidence IDs. Reports distinguish facts, inferences, assumptions, and unknowns. They do not issue guaranteed outcomes or buy/sell instructions. Confidence is not scored; quality scores come from an actual configured critic response. Unsupported material claims, unknown small-cap status, or missing primary evidence block completion when relevant.

Each iteration stores its questions, source counts, critic result, and gaps. A retry is generated only from the critic's unresolved question IDs; it does not repeat the full first-pass plan. Duplicate URLs are ignored. Repeated normalized claims share one evidence record with source links retained.

## Demo mode and limitations

- The three bundled examples are static and explicitly marked Demo only. No live claims or scores appear in them.
- GDELT discovers news; it does not verify filings. Tavily results are search evidence, not proof of source authority.
- The Yahoo chart endpoint can be delayed, unavailable, or incomplete. Verify price and volume against an exchange source before relying on them.
- No integrated adapter currently verifies small-cap classification, company shareholding, institutional ownership, or a full financial-statement dataset. Those remain unknown unless retrieved sources establish them.
- Provider output and model critique can be wrong. The critic and final gate reduce unsupported claims but do not guarantee factual correctness.
- SQLite is intended for a local, single-instance workspace. Back up the database file and use persistent storage if hosting it.
- GitHub Pages can serve the static shell but cannot run this Node backend or perform live research. Run the application on a Node host to use the APIs.

## Security and data handling

.env is ignored by Git. Provider keys are used in backend requests and are excluded from logs, browser responses, URLs, local storage, and report exports. The local session cookie is HttpOnly and SameSite=Strict. SQLite stores research queries, provider evidence, watchlist symbols, progress events, and reports on the configured server path.
