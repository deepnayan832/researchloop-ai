# Security Policy

## Supported versions

The `main` branch is the supported version; there are no tagged releases yet.

## Reporting a vulnerability

Report suspected vulnerabilities privately through
[GitHub's private vulnerability reporting](https://github.com/deepnayan832/researchloop-ai/security/advisories/new).

Do not open a public issue, and never paste an API key, session cookie, or
exported research database into an issue or pull request. Include the affected endpoint, steps to reproduce the problem and its impact.

## Secrets this service needs

Copy `.env.example` to `.env` and fill it in locally. `.env` is git-ignored
and must stay that way. The real credentials are:

| Variable | Purpose |
|---|---|
| `APP_ACCESS_PASSWORD` | HTTP Basic Authentication password. Required in production; use a long random value. |
| `LLM_API_KEY` | Upstream model provider key used by the orchestrator. |
| `TAVILY_API_KEY` | Search provider key used for evidence retrieval. |
| `MARKET_DATA_API_KEY` | Optional market-data provider key. |

Keys are read from the environment only. If a key is ever committed, revoke
and rotate it at the provider — removing it from the working tree does not
remove it from history.

## How the service is meant to run

- **Loopback by default.** `HOST` defaults to `127.0.0.1`. Binding to
  `0.0.0.0` exposes the app to the network, so only do it behind a TLS
  terminating proxy.
- **HTTPS origin in production.** `PUBLIC_ORIGIN` must be an `https://` origin
  with no path. When TLS terminates at a proxy, set it explicitly.
- **Proxy headers are opt-in.** `TRUST_PROXY=true` makes the app believe
  `X-Forwarded-For`. Set it only when the edge proxy overwrites that header;
  otherwise a client can spoof its address and defeat the rate limits.
- **Rate limits exist for a reason.** `RESEARCH_RUNS_PER_MINUTE`,
  `SESSION_REQUESTS_PER_MINUTE` and `MAX_CONCURRENT_RESEARCH_RUNS` bound spend
  on the LLM and search providers. Raising them raises worst-case cost.
- **Retention.** `RESEARCH_RETENTION_DAYS=0` keeps history indefinitely. If
  the instance handles anything sensitive, set a finite value.

## Data handling

Research history is stored in SQLite at `DATABASE_PATH`. Queries, retrieved
evidence and generated reports can contain material you did not author, so
treat the database file as sensitive and never commit it. `data/` and the
SQLite file are git-ignored.

## Automated checks

`.github/workflows/security-ci.yml` and `.github/workflows/codeql.yml` run
security checks.

## Security Design Highlights

- **Memory-hard Basic Auth gate:** Production deployments verify `APP_ACCESS_PASSWORD` (minimum 16 characters enforced in `server/config.ts`) using per-process random salt + `scrypt` (`server/http.ts`) with concurrency backpressure and per-IP failed-attempt rate limiting.
- **Session & CSRF protection:** `HttpOnly`, `SameSite=Strict` (and `Secure` under HTTPS) cookies with strict same-origin validation on `POST`/`DELETE` routes.
- **Strict security headers:** Content Security Policy (`default-src 'self'; script-src 'self'`), `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`, and `nosniff`.
- **SQLite isolation & allowlisted static serving:** Parameterized `node:sqlite` queries and explicit static asset allowlists without arbitrary filesystem traversal.
