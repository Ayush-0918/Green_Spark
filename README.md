# GREEN SPARK 2026 — Innovation for a Greener Tomorrow

Environmental innovation ideathon platform for **Institution's Innovation Council (IIC), CT Group of Institutions, Shahpur Campus, Jalandhar**.

## 1. Local Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

## 2. Supabase Setup

1. Create a new Supabase project.
2. In **Authentication -> Providers -> Email**, disable **Allow new users to sign up** (public admin/judge sign-up must remain disabled; participants do not log in).
3. Run the ordered SQL migrations in `supabase/migrations/`:
   - `supabase/migrations/0001_schema.sql`
   - `supabase/migrations/0002_rls_and_views.sql`
   - `supabase/migrations/0003_storage.sql`
   - `supabase/migrations/0004_extend_deadline_midnight.sql`
   - `supabase/migrations/0005_extend_deadline_dec4_1159pm.sql`
4. Run `supabase/seed.sql` to initialize the singleton `event_settings` row (`2026-12-04T23:59:59+05:30`).
5. Optionally run `supabase/tests/rls_tests.sql` inside the Supabase SQL Editor to verify default-deny RLS and PII exclusion.

## 3. Creating the First Admin & Judges

1. In Supabase Dashboard -> **Authentication -> Users**, create your first admin user (email + password) and copy their UUID.
2. Run in SQL Editor:
   ```sql
   INSERT INTO public.profiles (id, full_name, role)
   VALUES ('<AUTH_USER_UUID>', 'IIC Event Admin', 'admin');
   ```
3. Once signed in at `/login`, admins can invite judges via `/api/admin/judges` or directly via Supabase Auth + `profiles` with `role = 'judge'`.

## 4. Environment Variables

See `.env.example`:
- `NEXT_PUBLIC_SITE_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (optional)
- `SUPABASE_SECRET_KEY` (server-only, or legacy `SUPABASE_SERVICE_ROLE_KEY`)
- `TURNSTILE_SECRET_KEY` (server-only, optional)
- `CRON_SECRET` (server-only, protects `/api/cron/cleanup`)
- `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` (optional; falls back to Postgres `rate_limits` table)

## 5. Abandoned Upload Cleanup Cron

`vercel.json` schedules a daily `GET /api/cron/cleanup` job (Hobby & Pro compatible), and `POST /api/cron/cleanup` is also supported with `Authorization: Bearer <CRON_SECRET>` to purge incomplete drafts older than 2 hours.

## 6. Official Brand Assets

Official CT Institute of Technology (CTIT), CT Group 30+ Years, and IIC brand assets live in `public/brand/ctit-logo.png`, `public/brand/ct-30-years.jpg`, and `public/brand/iic-logo-official.jpg`, rendered with aspect-ratio lock and clear space via `src/components/BrandLogos.tsx`.
