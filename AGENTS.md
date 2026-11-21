<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes: APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices. (Examples already hit here: `middleware` is now `proxy.ts`; `params` and `searchParams` are Promises; a `loading.tsx` makes every page under it stream and need JavaScript.)

<!-- END:nextjs-agent-rules -->

# DeboSkills website: agent rules

Read `docs/THEME.md` (local, git-ignored) before any UI change; its top section lists how DeboSkills differs from the main DeboisTech site. If `docs/` is missing, stop and ask for it. `docs/plan.md` has the decisions and open items; `docs/deboskills.md` is the PRD.

Non-negotiables:
- Black/white section rhythm with `PixelEdge` seams (use `rhythm()` in `src/components/rhythm.tsx`), one green accent, tokens only (no raw hex in JSX), server HTML always visible, `prefers-reduced-motion` honoured, WCAG 2.2 AA at 320px.
- No em dashes in visible copy. Copy lives in `src/content/*` or the database, never in components. Never invent facts (fees, dates, mentors, testimonials, numbers).
- No new dependency for something CSS or the standard library does.
- Sample data (`SAMPLE_DATA=1`) is for local UI work only and must stay labelled "Sample".
- Every admin page and server action calls `requireRole()`; the database enforces the same rules with Row Level Security. The service-role key is used only in `src/app/api/leads/route.ts`.
- Schema changes: edit `prisma/schema.prisma` or `prisma/appendix.sql` (the appendix must stay re-runnable, every migration replays it), then `npm run migrate:new -- <name>`, `npm run schema:sql && npm run check:schema`, and apply with `npm run migrate:deploy`. Never use `prisma migrate dev` (its shadow database has no Supabase `auth` schema) and never edit a migration that has been applied.
- The database becomes production. Test rows are labelled `Sample:` (test sign-ins `sample-*@example.test`); `npm run db:test-rows -- check` must report none before launch, `-- clean` removes them. Add each new table's label column to `scripts/test-rows.mjs`.
- Git is read-only for agents: do not stage, commit or push.

Verify before calling work done: `npm run lint && npm run typecheck && npm test`, `npm run check:schema`, then build, start with `SAMPLE_DATA=1 npm start -- -p 3100` and run `npx playwright test`.
