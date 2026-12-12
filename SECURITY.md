# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in **ResearchLoop AI**, please report it privately rather than opening a public issue:

1. Use [GitHub Private Vulnerability Reporting](https://github.com/deepnayan832/researchloop-ai/security/advisories/new) if enabled on this repository.
2. Include reproduction steps, affected endpoints or files, and potential impact.

## Security Architecture

- **Password Verification**: Optional Basic Auth (`ACCESS_PASSWORD`) uses memory-hard `scryptSync` key derivation with a per-process random 16-byte salt and constant-time `timingSafeEqual` comparison, plus sliding-window rate limiting (`10 req/min` per client IP).
- **Session & CSRF Protection**: API routes require an `HttpOnly; SameSite=Strict` session cookie obtained from `/api/session`; state-changing `POST`/`DELETE` requests enforce strict same-origin checks.
- **Security Headers**: Responses set strict `Content-Security-Policy` (`script-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`, and `Strict-Transport-Security` over HTTPS.
- **Static Asset Allowlist**: Only explicitly allowlisted static files and verified screenshot artifacts are served, with normalized path traversal checks.
- **Secrets Hygiene**: Never commit `.env` files, LLM API keys, or Tavily credentials. Configure secrets exclusively via environment variables.
