# SECURITY.md — Threat Model & Controls

## 1. Cross-Site Scripting (XSS)
- User-submitted text is rendered strictly as React text nodes (no `dangerouslySetInnerHTML`, no user HTML).
- Strict Content Security Policy (`object-src 'none'`, `frame-ancestors 'none'`, `base-uri 'self'`) configured in `next.config.ts`.
- SVG uploads are rejected at both filename/MIME check and magic-byte/header inspection (`<svg`, `<script`, `<!doctype html`).

## 2. SQL Injection & IDOR
- All database access uses parameterized Supabase queries and typed Zod schemas.
- Anonymous users have zero direct table access (`RLS` enabled with default deny on all 8 tables).
- Public showcase reads go through `public_showcase_submissions`, which filters `upload_completed = true AND public_showcase_consent = true AND status IN ('approved','shortlisted','winner')` and excludes `email`, `phone`, `roll_number`, and `internal_notes`.
- Judges can only read/insert/update their own `evaluations` (`judge_id = auth.uid()`).

## 3. SSRF & Dangerous URLs
- `project_url` is validated by `isSafeHttpsUrl()` in `src/lib/validation.ts` and DB `CHECK (project_url ~ '^https://')`.
- `javascript:`, `data:`, `http:`, `localhost`, loopback (`127.*`, `::1`), link-local (`169.254.*`), and RFC1918 private IP ranges are rejected.

## 4. File Upload Abuse
- Direct-to-Storage signed upload URLs are issued only after server-side validation of deadline, rate limits, file counts, and sizes (5 MB/image, 10 MB PDF, 15 MB PPT/PPTX, 30 MB total).
- `/api/submissions/finalize` downloads each object from the private `submission-files` bucket and verifies exact byte length + magic-byte signature (`FF D8 FF`, `89 50 4E 47`, `RIFF..WEBP`, `%PDF-`, OLE2 `D0 CF 11 E0`, ZIP `PK 03 04`) before marking `upload_completed = true`. Invalid objects are deleted immediately.
- Executable signatures (`MZ`, `ELF`, `#!`) and double extensions (`.pdf.exe`) are rejected.

## 5. CSV Formula Injection
- `/api/admin/export` uses `escapeCsvCell()` in `src/lib/security/csv.ts`, prefixing any cell beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` with `'`.

## 6. Bot & Abuse Protection
- Server-side `Asia/Kolkata` deadline & `submission_open` enforcement.
- Rate limiting per IP and per email (Upstash Redis or Postgres `rate_limits`).
- Cloudflare Turnstile server-side verification, honeypot field, minimum-time-to-submit check, idempotency key, and normalized duplicate hash (`email + title`).
