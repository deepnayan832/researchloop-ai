# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in **ResearchLoop AI**, please avoid disclosing exploit details in public issues or pull requests.

1. Open a private GitHub Security Advisory via **Security -> Advisories -> Report a vulnerability** on this repository.
2. Include the affected file/endpoint, reproduction steps, impact assessment, and any suggested mitigation.

## Security Design Highlights

- **Memory-hard Basic Auth gate:** Production deployments verify `APP_ACCESS_PASSWORD` (minimum 16 characters enforced in `server/config.ts`) using per-process random salt + `scrypt` (`server/http.ts`) with concurrency backpressure and per-IP failed-attempt rate limiting.
- **Session & CSRF protection:** `HttpOnly`, `SameSite=Lax` (and `Secure` under HTTPS) cookies with strict same-origin validation on `POST`/`DELETE` routes.
- **Strict security headers:** Content Security Policy (`default-src 'self'; script-src 'self'`), `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`, and `nosniff`.
- **SQLite isolation & allowlisted static serving:** Parameterized `node:sqlite` queries and explicit static asset allowlists without arbitrary filesystem traversal.
