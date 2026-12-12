# Security Policy

## Security Controls

ResearchLoop AI implements defense-in-depth protections for its Node.js/TypeScript server and web workspace:

- **Memory-Hard Basic Auth**: Production access gate verifies passwords using `crypto.scryptSync` with a per-process random salt and `crypto.timingSafeEqual`, plus per-IP sliding-window rate limiting on failed attempts.
- **Session & Origin Protection**: `HttpOnly`, `SameSite=Lax` (and `Secure` over HTTPS) session cookies paired with same-origin checks on state-changing routes.
- **Strict Static Allowlist & Security Headers**: Only explicitly allowlisted static assets are served; responses include strict CSP, `X-Frame-Options: DENY`, `Referrer-Policy`, `COOP`, `CORP`, and `HSTS` over HTTPS.
- **Zero Hardcoded Secrets**: API keys (`OPENAI_API_KEY`, `TAVILY_API_KEY`, `RESEARCHLOOP_ACCESS_PASSWORD`) are read strictly from environment variables.

## Reporting a Vulnerability

Please report security issues privately via GitHub Security Advisories on this repository.
