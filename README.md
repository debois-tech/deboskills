# DeboSkills website

Training and program marketing site for DeboSkills, a DeboisTech initiative. Next.js 16 (App Router) + TypeScript + Tailwind v4, Supabase (Postgres, Auth, Storage), Resend for lead emails.

Phase 1 (PRD MVP) is built: public site (home, programs, program pages, about, contact, apply, FAQs, privacy, terms), enquiry form with lead capture, WhatsApp button, and an admin (`/admin`) for programs, FAQs, leads and team roles.

## Quick start (no database needed)

```bash
npm install
npm run dev          # http://localhost:3000, with SAMPLE_DATA=1 from .env.local
```

`SAMPLE_DATA=1` shows two clearly labelled placeholder programs so the UI can be reviewed with an empty database. The enquiry form says honestly that nothing was saved, and `/admin` explains it is not connected. Sample mode is refused when `APP_ENV=production`.

## Connect Supabase (once you have credentials)

1. Create a Supabase project. Copy `.env.example` to `.env.local` and fill the Supabase variables (project URL, anon key, service-role key). Remove `SAMPLE_DATA`.
2. Supabase dashboard, **SQL Editor**, paste all of [`schema.sql`](./schema.sql), run it **once** on the fresh project.
3. **Authentication > Users**: create your admin user (email and password).
4. In the SQL editor, make that user the first admin:
   ```sql
   update public.profiles set role = 'admin', is_active = true, full_name = 'Your Name'
   where id = (select id from auth.users where email = 'you@example.com');
   ```
5. Sign in at `/login` (admins and students share it). Anyone who signs up at `/signup` is a student; make someone an admin under **Admin > Users**.
   In Supabase, under **Authentication > URL Configuration**, set the Site URL and add `<site url>/auth/callback` to the redirect URLs, or confirmation emails will not return to the site. Keep **Confirm email** on (otherwise anyone can sign up with someone else's address), only make an account an admin when you know who created it, and set up custom SMTP before launch (the built-in mailer is heavily rate limited).
6. Add programs under **Admin > Programs**. Set a program to **Published** and it appears on the site within seconds.

### Lead emails (Resend)
Set `RESEND_API_KEY`, `LEAD_EMAIL_FROM` (an address on a domain verified in Resend) and `LEAD_EMAIL_TO` (comma-separated). Without them leads are still saved; no email is sent and a warning is logged.

### Optional site details
`NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_CONTACT_PHONE`, `NEXT_PUBLIC_WHATSAPP_NUMBER` (digits with country code) and `NEXT_PUBLIC_GA_ID` each switch on the matching part of the site. While empty, that part is hidden. Nothing is invented.

## Roles

| Role | Can |
|---|---|
| Admin | Everything under `/admin` |
| Student | Sign up, log in, see their own account |

Rules are enforced twice: in the app (`src/lib/admin/auth.ts`) and in the database by Row Level Security.

## Database schema

`prisma/schema.prisma` defines the tables. `prisma/appendix.sql` holds what Prisma cannot express (link to `auth.users`, Row Level Security, triggers, the atomic `submit_lead()` and `replace_program_children()` functions, storage bucket). After changing either:

```bash
npm run schema:sql      # regenerates schema.sql (no database connection needed)
npm run check:schema    # runs it on an in-memory Postgres and proves the RLS rules and functions
```

The app reads and writes through `supabase-js`; Prisma only manages the schema. Leads are de-duplicated by the last 10 digits of the phone number: a repeat enquiry adds to the lead's history instead of creating a second lead.

## Checks

```bash
npm run lint && npm run typecheck && npm test      # unit tests
npm run build && SAMPLE_DATA=1 npm start -- -p 3100
npx playwright test                                # in another terminal; needs Google Chrome
```

The Playwright suite is the enforced design contract (accessibility at 320px, no horizontal scroll, black/white section rhythm, pixel-edge seams, nav, hero, lead endpoint, admin privacy). If you run it twice within ten minutes, restart the server first or set `LEAD_RATE_LIMIT=100` (the form is rate limited).

## Deploying

- Set every variable from `.env.example` that you use, and **`APP_ENV=production`** (this refuses `SAMPLE_DATA`).
- Set `NEXT_PUBLIC_SITE_URL` to the real origin (used for canonical links, the sitemap and links in lead emails).
- Public pages are cached for a minute and refreshed immediately whenever an admin saves.
- Add the real logo files and replace the placeholder in `src/components/Logo.tsx`.
- The privacy notice and terms are marked **Draft** on the site until `LEGAL_REVIEWED` is set to `true` in `src/content/pages.ts` after DeboisTech approves the text.

## Where things live

```
src/app/(site)/        public pages (header, footer, WhatsApp button)
src/app/admin/         login + the signed-in admin (/admin/(app))
src/app/api/leads/     the public enquiry endpoint
src/components/        UI primitives (ui.tsx), scenes, admin/ pieces
src/content/           typed copy: site facts, page copy, legal text
src/lib/data/          reads for the public site (database or labelled sample data)
src/lib/admin/         roles, program form parsing, lead filters
src/proxy.ts           session refresh + first gate for /admin
prisma/                schema + SQL appendix;  schema.sql is generated
docs/                  local planning notes (git-ignored): PRD, design doc, plan, THEME.md
```
