# Security Policy

## Supported Versions

Only the latest state on the `main` branch is maintained with security fixes.

## Reporting a Vulnerability

Please report security issues privately through GitHub Security Advisories or by contacting the repository owner rather than opening a public issue with exploit details.

## Implemented Safeguards

- **Authentication:** Optional production Basic Auth uses `scryptSync` (`N=16384`, `r=8`, `p=1`) with timing-safe digest comparison (`timingSafeEqual`) and per-IP sliding-window throttling (`429` + `Retry-After`).
- **Session & CSRF Protection:** Same-origin `HttpOnly; SameSite=Strict` session cookies with `Origin` enforcement on mutating API calls.
- **Content Security Policy:** Strict `script-src 'self'`, `style-src 'self'`, `object-src 'none'`, and `frame-ancestors 'none'` headers.
- **Secret Isolation:** LLM and search API keys remain exclusively on the Node server via environment variables and are never sent to browser clients.
