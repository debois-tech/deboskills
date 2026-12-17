// Regression check for the database: runs schema.sql on an in-memory Postgres (PGlite) with stubbed Supabase auth/storage, then proves the
// Row Level Security rules for both roles (admin, student) and the atomic functions. Run with `npm run check:schema` after any change to the schema
// (it reads schema.sql, so run `npm run schema:sql` first). Migrations are built from the same schema + appendix, so this covers them too.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

const sql = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");
const db = new PGlite();
let fails = 0;
const ok = (c, m) => { console.log(`${c ? "PASS" : "FAIL"}  ${m}`); if (!c) fails++; };
/** `want` (optional): a SQLSTATE code string, or a RegExp tested against the message. Without it any error passes. */
const rejects = async (fn, m, want) => {
  try { await fn(); ok(false, `${m} (was allowed)`); } catch (e) {
    const good = !want || (want instanceof RegExp ? want.test(String(e.message)) : e.code === want);
    ok(good, `${m}  [${e.code ?? ""} ${String(e.message).slice(0, 60)}]${good ? "" : ` (expected ${want})`}`);
  }
};
/** A read that returns no rows counts as "blocked" (RLS hides rows rather than raising an error). */
const sees = async (q) => (await db.query(q)).rows.length;
/** An update that touches no rows counts as blocked for the same reason. */
const touches = async (q) => (await db.query(q)).affectedRows ?? 0;

await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}');
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
  -- Supabase grants EXECUTE on every new function to these roles by default; the schema must take it back where it matters.
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  -- Prisma's own table lives in public on the real database.
  create table public._prisma_migrations (id text primary key);
  grant usage on schema storage to authenticated, anon; grant all on storage.objects to authenticated, anon;
`);
await db.exec(sql);
ok(true, "schema.sql runs cleanly on an empty database");
{
  const g = (await db.query(`select has_table_privilege('authenticated', 'public._prisma_migrations', 'select') a, has_table_privilege('anon', 'public._prisma_migrations', 'select') b`)).rows[0];
  ok(!g.a && !g.b, "signed-in users and anon cannot touch Prisma's migration history");
}
await db.exec(sql.slice(sql.indexOf("-- ---------- 1. Link profiles")));
ok(true, "the appendix is re-runnable (every migration replays it)");

// Structural guards: a new table must never ship open.
const noRls = (await db.query(`select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity and c.relname <> '_prisma_migrations'`)).rows;
ok(noRls.length === 0, `every public table (except Prisma's own, whose grants are revoked) has Row Level Security on${noRls.length ? ": " + noRls.map((r) => r.relname).join(", ") : ""}`);
const anonGrants = (await db.query(`select distinct table_name from information_schema.role_table_grants where grantee = 'anon' and table_schema = 'public' order by 1`)).rows.map((r) => r.table_name).join();
ok(anonGrants === "batches,certification_providers,certifications,event_resources,event_speakers,events,faqs,homepage_sections,internships,mentors,nav_items,pages,program_categories,program_certifications,program_mentors,program_modules,programs,seo_overrides,site_settings,student_projects,tags,testimonials", `anon can only touch the public catalogue tables (${anonGrants})`);

ok((await db.query(`select count(*)::int n from pg_tables where schemaname = 'public' and tablename <> '_prisma_migrations' and has_table_privilege('authenticated', format('%I.%I', schemaname, tablename), 'TRUNCATE')`)).rows[0].n === 0, "signed-in users cannot TRUNCATE any table");

const as = async (role, sub = "") => { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${sub}', false); set role ${role};`); };
const mk = async (email) => (await db.query(`insert into auth.users (email) values ('${email}') returning id`)).rows[0].id;
// admin, cm, am and ev are four separate ADMINS (the names say which area each one exercises); co and co2 are students; nobody is deactivated.
const admin = await mk("admin@x.com"), cm = await mk("cm@x.com"), am = await mk("am@x.com"), co = await mk("co@x.com"), co2 = await mk("co2@x.com"), ev = await mk("ev@x.com"), nobody = await mk("nobody@x.com");
ok((await db.query("select count(*)::int n from profiles where is_active and role = 'student'")).rows[0].n === 7, "every new auth user is an active STUDENT");
{
  const id = (await db.query(`insert into auth.users (email, raw_user_meta_data) values ('sneaky@x.com', '{"full_name":"S","phone":"9876543210","role":"admin"}') returning id`)).rows[0].id;
  const p = (await db.query(`select role, phone from profiles where id = '${id}'`)).rows[0];
  ok(p.role === "student" && p.phone === "9876543210", "sign-up metadata sets name and phone but can never set the role");
}
await db.exec(`update profiles set role = 'admin' where id in ('${admin}', '${cm}', '${am}', '${ev}');
  update profiles set role = 'admin', is_active = false where id = '${nobody}';`);

// ---- programs and the public ----
await as("authenticated", cm);
await db.exec(`insert into programs (slug, title, status) values ('pub', 'Published one', 'published'), ('draft', 'Draft one', 'draft');`);
const pubId = (await db.query("select id from programs where slug='pub'")).rows[0].id;
await db.exec(`insert into certification_providers (slug, name) values ('aws', 'Amazon Web Services')`);
await db.exec(`insert into certifications (slug, name, provider_id, status) select 'ccp', 'Cloud Practitioner', id, 'published' from certification_providers where slug = 'aws'`);
await db.exec(`insert into certifications (slug, name, status) values ('hidden-cert', 'Hidden cert', 'draft')`);
const ccpId = (await db.query("select id from certifications where slug = 'ccp'")).rows[0].id;
const hiddenId = (await db.query("select id from certifications where slug = 'hidden-cert'")).rows[0].id;
const rpc = `select save_program_children('${pubId}', '${JSON.stringify({
  modules: [{ title: "M1", topics: ["a", "b"], tools: ["t"], deliverable: "d" }, { title: "M2", topics: [], tools: [] }],
  faqs: [{ question: "Q1", answer: "A1", is_published: true }, { question: "Hidden", answer: "x", is_published: false }],
  certifications: [{ certification_id: ccpId, relationship: "exam_guidance" }, { certification_id: hiddenId, relationship: "preparation" }],
})}')`;
await db.exec(`insert into batches (program_id, code, status, registration_open, is_published) values ('${pubId}', 'B1', 'registration_open', true, true), ('${pubId}', 'B2', 'upcoming', false, false)`);
await db.exec(rpc);
ok((await db.query(`select count(*)::int n from program_modules where program_id='${pubId}'`)).rows[0].n === 2, "content_manager can save modules, FAQs and certification links in one call");
await db.exec(rpc);
ok((await db.query(`select count(*)::int n from program_modules where program_id='${pubId}'`)).rows[0].n === 2, "replace is idempotent (no duplicates on re-save)");
const topics = (await db.query(`select topics, position from program_modules where program_id='${pubId}' order by position`)).rows;
ok(topics[0].topics.join() === "a,b" && topics[1].position === 1, "module topics array + order preserved");
await db.query(`update programs set status = 'archived' where slug = 'draft'`);
ok((await db.query("select status from programs where slug='draft'")).rows[0].status === "archived", "content_manager can change publish status");
await db.exec(`select replace_global_faqs('[{"question":"G1","answer":"A","is_published":true}]')`);
ok((await db.query("select count(*)::int n from faqs where program_id is null and certification_id is null")).rows[0].n === 1, "content_manager can manage site-wide FAQs");
await db.exec(`select save_certification_children('${ccpId}', '{"faqs":[{"question":"CQ","answer":"CA","is_published":true}]}')`);
ok((await db.query(`select count(*)::int n from faqs where certification_id = '${ccpId}'`)).rows[0].n === 1, "content_manager can save certification FAQs");
ok((await db.query("select count(*)::int n from faqs where program_id is null and certification_id is null")).rows[0].n === 1, "certification FAQs do not leak into the site-wide list");
await db.exec(`select replace_global_faqs('[{"question":"G1","answer":"A","is_published":true}]')`);
ok((await db.query(`select count(*)::int n from faqs where certification_id = '${ccpId}'`)).rows[0].n === 1, "replacing site-wide FAQs leaves certification FAQs alone");

await as("anon");
ok((await db.query("select count(*)::int n from programs")).rows[0].n === 1, "anon sees only the published program");
ok((await db.query("select count(*)::int n from program_modules")).rows[0].n === 2, "anon sees modules of a published program");
ok((await db.query("select count(*)::int n from faqs")).rows[0].n === 3, "anon sees only published FAQs (hidden one stays hidden)");
ok((await db.query("select count(*)::int n from batches")).rows[0].n === 1, "anon sees only published batches");
ok((await db.query("select count(*)::int n from certifications")).rows[0].n === 1, "anon sees only published certifications");
ok((await db.query("select count(*)::int n from certification_providers")).rows[0].n === 1, "anyone can read certification providers");
ok((await db.query("select count(*)::int n from program_certifications")).rows[0].n === 1, "anon sees a program-certification link only when both ends are public");
await rejects(() => db.query("insert into certifications (slug, name) values ('x','x')"), "anon cannot create certifications");
await rejects(() => db.query("select * from leads"), "anon cannot read leads");
await rejects(() => db.query("insert into leads (name,phone,phone_normalised,email,enquiry_type) values ('a','1','1','a@a','learner')"), "anon cannot insert a lead directly");
await rejects(() => db.query("insert into programs (slug,title) values ('x','x')"), "anon cannot create programs");
await rejects(() => db.query(`select submit_lead('{"name":"a"}'::jsonb)`), "anon cannot call submit_lead");
await rejects(() => db.query("select * from media_assets"), "anon cannot read the media table");
await rejects(() => db.query("select * from activity_logs"), "anon cannot read the activity log");

await as("authenticated", co);
ok((await db.query("select count(*)::int n from programs")).rows[0].n === 1, "a student sees only published programs (no drafts)");
ok((await db.query("select count(*)::int n from certifications")).rows[0].n === 1, "a student sees no draft certifications");
ok((await db.query("select public.is_staff() v")).rows[0].v === false, "a student is not staff");
ok((await sees("select * from profiles")) === 1, "a student can read their own profile and nobody else's");
ok((await touches(`update profiles set role = 'admin' where id = '${co}'`)) === 0, "a student cannot promote themselves");
await rejects(() => db.query(`select save_program_children('${pubId}','{"modules":[{"title":"Z"}]}')`), "a student cannot rewrite program modules (RLS)");
await rejects(() => db.query("insert into certification_providers (slug, name) values ('z','z')"), "a student cannot create providers");
await rejects(() => db.query("insert into batches (program_id, code) select id, 'Z' from programs limit 1"), "a student cannot create batches");
await rejects(() => db.query("insert into programs (slug,title) values ('ev','ev')"), "a student cannot create programs");

await as("authenticated", nobody);
ok((await db.query("select count(*)::int n from programs")).rows[0].n === 1, "a deactivated admin sees only what the public sees");
ok((await db.query("select count(*)::int n from certifications")).rows[0].n === 1, "an inactive user sees no draft certifications");
ok((await sees("select * from leads")) === 0, "an inactive user cannot read leads");

// ---- leads: Admissions Manager sees all, a Counsellor sees only what is assigned ----
await as("service_role");
const submit = (phone, email, extra = "'pub'", cert = "null") => db.query(`select submit_lead(jsonb_build_object('name','Asha','phone','${phone}','phone_normalised', right(regexp_replace('${phone}','\\D','','g'),10), 'email','${email}', 'program_slug', ${extra}, 'certification_slug', ${cert}, 'enquiry_type','learner','organization','Org','message','hello','source','/apply','utm_source','google','utm_medium','cpc','utm_campaign','spring')) r`);
const r1 = (await submit("+91 98765 43210", "a@x.com")).rows[0].r;
const r2 = (await submit("09876543210", "b@x.com", "null")).rows[0].r;
await submit("9111122222", "c@x.com", "null");
ok(r1.is_new === true && r2.is_new === false && r1.lead_id === r2.lead_id, "same phone in two formats = one lead, second call is a repeat");
ok(r1.program_title === "Published one", "submit_lead resolves the program title");
const rc = (await submit("9222233333", "d@x.com", "null", "'ccp'")).rows[0].r;
ok(rc.certification_name === "Cloud Practitioner", "submit_lead resolves a published certification");
const rd = (await submit("9333344444", "e@x.com", "null", "'hidden-cert'")).rows[0].r;
ok(rd.certification_name === "", "submit_lead ignores a draft certification");

await as("authenticated", am);
ok((await db.query("select count(*)::int n from leads")).rows[0].n === 4, "an admin sees every lead");
ok((await db.query("select count(*)::int n from lead_submissions")).rows[0].n === 5, "an admin sees all submissions (history kept)");
ok((await db.query("select count(*)::int n from leads where certification_name = 'Cloud Practitioner'")).rows[0].n === 1, "the certification title is copied onto the lead");
const lead = (await db.query("select * from leads where phone_normalised = '9876543210'")).rows[0];
ok(lead.email === "b@x.com" && lead.utm_source === "google" && lead.program_id !== null, "latest email kept, first-touch UTM kept, program not blanked by a repeat with no program");
await db.query(`update leads set assigned_to = '${cm}' where id = '${lead.id}'`);
ok((await db.query(`select assigned_to from leads where id='${lead.id}'`)).rows[0].assigned_to === cm, "an admin can assign a lead to another admin");
await db.query(`insert into lead_notes (lead_id, author_id, body) values ('${lead.id}', '${am}', 'called')`);
await rejects(() => db.query(`insert into lead_notes (lead_id, author_id, body) values ('${lead.id}', '${admin}', 'forged author')`), "a note cannot be written in someone else's name");

await as("authenticated", co);
ok((await sees("select * from leads")) === 0, "a student cannot read leads");
ok((await sees("select * from lead_submissions")) === 0, "a student cannot read lead history");
ok((await sees("select * from lead_notes")) === 0, "a student cannot read lead notes");
ok((await touches(`update leads set status = 'contacted' where id = '${lead.id}'`)) === 0, "a student cannot change a lead");
await rejects(() => db.query(`insert into lead_notes (lead_id, author_id, body) values ('${lead.id}', '${co}', 'sneaky')`), "a student cannot add a note to a lead");

await as("authenticated", am);
await db.query(`update leads set status = 'lost'`);
await as("service_role");
await submit("9876543210", "b@x.com", "null");
await as("authenticated", am);
ok((await db.query(`select status from leads where id='${lead.id}'`)).rows[0].status === "new", "a repeat enquiry reopens a lost lead");

// ---- history survives deleting what it points at ----
await as("authenticated", cm);
await db.exec("delete from certifications where slug = 'ccp'");
await as("authenticated", am);
const kept = (await db.query("select certification_id, certification_name from leads where phone_normalised = '9222233333'")).rows[0];
ok(kept.certification_id === null && kept.certification_name === "Cloud Practitioner", "deleting a certification keeps the lead and the title it asked about");

// ---- categories ----
await as("authenticated", cm);
await db.exec("insert into program_categories (slug, name, position) values ('cloud', 'Cloud', 1)");
await as("anon");
ok((await db.query("select count(*)::int n from program_categories")).rows[0].n === 1, "anyone can read categories");
await rejects(() => db.query("insert into program_categories (slug, name) values ('x','x')"), "anon cannot add a category");
await as("authenticated", co);
await rejects(() => db.query("insert into program_categories (slug, name) values ('y','y')"), "a student cannot add a category");

// ---- media library ----
await as("authenticated", cm);
await db.exec(`insert into media_assets (path, alt, mime, size_bytes, uploaded_by) values ('a.png', 'A', 'image/png', 10, '${cm}')`);
await as("authenticated", ev);
ok((await sees("select * from media_assets")) === 1, "an admin can use the media library");
await as("authenticated", co);
ok((await sees("select * from media_assets")) === 0, "a student cannot see the media library");
await rejects(() => db.query(`insert into media_assets (path, alt, mime, size_bytes) values ('b.png','B','image/png',1)`), "a student cannot add media rows");
await as("authenticated", cm);
await db.query("insert into storage.objects (bucket_id, name) values ('media', 'a.png')");
ok(true, "an admin can write to the media bucket");
await as("authenticated", co);
await rejects(() => db.query("insert into storage.objects (bucket_id, name) values ('media', 'evil.png')"), "a student cannot write to the media bucket");
await rejects(() => db.query("insert into storage.objects (bucket_id, name) values ('resumes', 'cv.pdf')"), "nobody but the server can write to the private resumes bucket");
await as("anon");
ok((await sees("select * from storage.objects where bucket_id = 'media'")) === 1, "media files are publicly readable");
ok((await sees("select * from storage.objects where bucket_id = 'resumes'")) === 0, "resumes are not publicly readable");
await db.exec("reset role");
ok((await db.query("select public, file_size_limit::int n, allowed_mime_types from storage.buckets where id='resumes'")).rows[0].n === 4194304, "resumes bucket: private, 4 MB, PDF only");

// ---- activity log ----
await as("authenticated", cm);
await db.exec(`insert into activity_logs (actor_id, action, entity) values ('${cm}', 'program.update', 'program')`);
ok(true, "an admin can log an action in their own name");
await rejects(() => db.query(`insert into activity_logs (actor_id, action, entity) values ('${admin}', 'forged', 'program')`), "an admin cannot log an action in someone else's name");
await as("authenticated", co);
ok((await sees("select * from activity_logs")) === 0, "a student cannot read the activity log");
await as("authenticated", admin);
ok((await sees("select * from activity_logs")) === 1, "an admin reads the activity log");
ok((await touches("delete from activity_logs")) === 0, "nobody can delete activity log rows");

// ---- one call saves a program (or certification) with everything under it, or nothing ----
{
  const { randomUUID } = await import("node:crypto");
  await as("authenticated", cm);
  const body = (row, extra = {}) => JSON.stringify({ is_new: true, row, modules: [{ title: "Only module", topics: ["t"], tools: [] }], faqs: [], certifications: [], ...extra });
  const pid = randomUUID();
  await db.query("select save_program($1::uuid, $2::jsonb)", [pid, body({ slug: "atomic", title: "Atomic one", status: "draft", fee_amount: 1500, tools: ["a", "b"] })]);
  let row = (await db.query("select slug, title, fee_amount, tools from programs where id = $1", [pid])).rows[0];
  ok(row.slug === "atomic" && row.fee_amount === 1500 && row.tools.join() === "a,b", "save_program creates the program row from one jsonb object");
  ok((await db.query("select count(*)::int n from program_modules where program_id = $1", [pid])).rows[0].n === 1, "save_program writes the modules in the same call");
  await db.query("select save_program($1::uuid, $2::jsonb)", [pid, body({ title: "Renamed" }, { is_new: false })]);
  row = (await db.query("select slug, title, fee_amount from programs where id = $1", [pid])).rows[0];
  ok(row.title === "Renamed" && row.slug === "atomic" && row.fee_amount === 1500, "a partial update changes only the columns it names");
  const badId = randomUUID();
  await rejects(() => db.query("select save_program($1::uuid, $2::jsonb)", [badId, body({ slug: "atomic-fail", title: "Fails" }, { certifications: [{ certification_id: randomUUID() }] })]), "a child that fails (unknown certification) fails the whole save", "23503");
  ok((await db.query("select count(*)::int n from programs where slug = 'atomic-fail'")).rows[0].n === 0, "and nothing of the failed save was kept (the program row rolled back too)");
  await rejects(() => db.query("select save_program($1::uuid, $2::jsonb)", [randomUUID(), body({ slug: "atomic", title: "Same address" })]), "a duplicate web address is refused", "23505");
  await rejects(() => db.query("select save_program($1::uuid, $2::jsonb)", [randomUUID(), body({ title: "Stale form" }, { is_new: false })]), "saving an edit for a program that no longer exists is refused, not re-created", "42501");
  ok((await db.query("select count(*)::int n from programs where title = 'Stale form'")).rows[0].n === 0, "and nothing was created");
  await rejects(() => db.query("select save_program($1::uuid, $2::jsonb)", [randomUUID(), body({ slug: "typo-one", titel: "Typo" })]), "a key that is not a column is an error, not silently dropped", "42703");
  await rejects(() => db.query("select save_program($1::uuid, $2::jsonb)", [randomUUID(), JSON.stringify({ row: { slug: "no-flag", title: "No flag" }, modules: [] })]), "a save without is_new is refused");
  await rejects(() => db.query("select save_program($1::uuid, $2::jsonb)", [pid, body({ slug: "dup-id", title: "Same id again" })]), "creating with an id that already exists is refused", "23505");
  await as("authenticated", admin);
  await rejects(() => db.query("select upsert_row('profiles', $1::uuid, $2::jsonb, false)", [cm, JSON.stringify({ role: "super_admin" })]), "upsert_row refuses non-allow-listed tables even for a Super Admin", /table not allowed/);
  await as("authenticated", cm);
  const cid = randomUUID();
  await db.query("select save_certification($1::uuid, $2::jsonb)", [cid, JSON.stringify({ is_new: true, row: { slug: "atomic-cert", name: "Atomic cert" }, faqs: [{ question: "Q", answer: "A", is_published: true }] })]);
  ok((await db.query("select count(*)::int n from faqs where certification_id = $1", [cid])).rows[0].n === 1, "save_certification saves the certification and its FAQs together");

  // a published certification must name its provider (the database enforces it, not only the form)
  await rejects(() => db.query("select save_certification($1::uuid, $2::jsonb)", [randomUUID(), JSON.stringify({ is_new: true, row: { slug: "no-provider", name: "No provider", status: "published" }, faqs: [] })]), "a certification cannot be published without a provider", "23514");
  await db.exec("insert into certifications (slug, name, provider_id, status) select 'pub-with-provider', 'Published with provider', id, 'published' from certification_providers where slug = 'aws'");
  await rejects(() => db.query("delete from certification_providers where slug = 'aws'"), "a provider used by a published certification cannot be removed", "23514");

  await as("anon");
  await rejects(() => db.query("select save_program(gen_random_uuid(), '{}'::jsonb)"), "anon cannot call save_program", /permission denied for function save_program\b/);
  await rejects(() => db.query("select save_certification(gen_random_uuid(), '{}'::jsonb)"), "anon cannot call save_certification", /permission denied for function save_certification\b/);
  await rejects(() => db.query("select upsert_row('programs', gen_random_uuid(), '{}'::jsonb, true)"), "anon cannot call upsert_row", /permission denied for function upsert_row\b/);
  ok((await db.query("select public.can_edit_content() v, public.is_staff() s")).rows.every((x) => x.v === false && x.s === false), "role helpers answer false (never null) for anon");

  await as("authenticated", co);
  await rejects(() => db.query("select save_program($1::uuid, $2::jsonb)", [randomUUID(), body({ slug: "student-made", title: "Nope" })]), "a student cannot save a program", "42501");
  await rejects(() => db.query("select save_program($1::uuid, $2::jsonb)", [pid, body({ title: "Hijacked" }, { is_new: false })]), "a student cannot rewrite a program either", "42501");
  await rejects(() => db.query("select save_certification($1::uuid, $2::jsonb)", [cid, JSON.stringify({ is_new: false, row: { name: "Hijacked" }, faqs: [] })]), "a student cannot rewrite a certification", "42501");
  await as("authenticated", cm);
  ok((await db.query("select title from programs where id = $1", [pid])).rows[0].title === "Renamed", "the refused saves changed nothing");

  // ---- every media-path column is on the in-use list (src/lib/admin/media.ts), so a library image in use can never be deleted ----
  const listed = new Set([...readFileSync(new URL("../src/lib/admin/media.ts", import.meta.url), "utf8").matchAll(/table: "(\w+)", column: "(\w+)"/g)].map((m) => `${m[1]}.${m[2]}`));
  const cols = (await db.query(`select c.relname || '.' || a.attname as ref from pg_attribute a join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and a.attnum > 0 and not a.attisdropped and a.attname like '%\\_path' and c.relname <> 'media_assets'`)).rows.map((r) => r.ref);
  // Columns that hold a path into a PRIVATE bucket, not the public media library, so they are not media references.
  const privatePaths = new Set(["internship_applications.resume_path"]);
  const missing = cols.filter((c) => !listed.has(c) && !privatePaths.has(c));
  ok(missing.length === 0, `every *_path column is in MEDIA_REFERENCES${missing.length ? ": missing " + missing.join(", ") : ""}`);
}

// ---- applications (Stage 2) ----
{
  const n = async (q, params = []) => (await db.query(q, params)).rows[0].n;
  await as("service_role");
  const b1 = (await db.query("select id from batches where code = 'B1'")).rows[0].id;
  const b2 = (await db.query("select id from batches where code = 'B2'")).rows[0].id;
  const submitApp = (extra = {}) => db.query("select submit_application($1::jsonb) r", [JSON.stringify({
    name: "Ravi", phone: "+91 90000 11111", phone_normalised: "9000011111", email: "r@x.com", program_slug: "pub", certification_slug: "",
    organization: "College X", education: "BTech", message: "hi", source: "/apply", ...extra })]);
  const a1 = (await submitApp({ batch_id: b1 })).rows[0].r;
  ok(a1.program_title === "Published one" && a1.batch_code === "B1" && a1.application_id, "submit_application stores the application with program and batch labels");
  ok((await submitApp({ batch_id: b2 })).rows[0].r.batch_code === "", "a batch that is not published or not open is left blank, the application still goes through");
  ok((await submitApp({ batch_id: "not-a-uuid" })).rows[0].r.batch_code === "", "a malformed batch id is ignored, not an error");
  ok((await submitApp({ program_slug: "draft", batch_id: b1 })).rows[0].r.batch_code === "", "a batch of a different program is never attached");
  ok(await n("select count(*)::int n from leads where phone_normalised = '9000011111'") === 1, "the same person is one lead however many times they apply");
  ok(await n("select count(*)::int n from lead_submissions where lead_id = (select id from leads where phone_normalised = '9000011111')") === 4, "and every application is also an enquiry in the lead history");
  ok(await n("select count(*)::int n from applications where lead_id is not null") === 3, "each distinct application is linked to that lead (an identical resend within 10 minutes returns the existing one)");

  await as("authenticated", am);
  ok(await n("select count(*)::int n from applications") === 3, "an admin sees every application");
  const appId = a1.application_id;
  await db.query("update applications set assigned_to = $1, status = 'contacted' where id = $2", [cm, appId]);
  const kinds = (await db.query("select kind from application_events where application_id = $1 order by kind", [appId])).rows.map((r) => r.kind);
  ok(kinds.join() === "assign,status", "a status change and an owner change are written to the history by the database");
  await db.query("insert into application_events (application_id, actor_id, kind, detail) values ($1, $2, 'note', 'called')", [appId, am]);
  await rejects(() => db.query("insert into application_events (application_id, actor_id, kind, detail) values ($1, $2, 'note', 'forged')", [appId, admin]), "a note cannot be written in someone else's name", "42501");
  await rejects(() => db.query("insert into application_events (application_id, actor_id, kind, detail) values ($1, $2, 'status', 'fake history')", [appId, am]), "history entries cannot be forged directly (only notes can be inserted)", "42501");

  await as("authenticated", co2);
  ok(await n("select count(*)::int n from applications") === 0, "a student cannot read applications");
  ok(await n("select count(*)::int n from application_events") === 0, "nor their history");
  ok(await touches(`update applications set status = 'qualified' where id = '${appId}'`) === 0, "nor change one");
  await rejects(() => db.query("insert into application_events (application_id, actor_id, kind, detail) values ($1, $2, 'note', 'sneaky')", [appId, co2]), "and cannot add a note to it", "42501");
  await as("authenticated", am);
  await rejects(() => db.query("insert into applications (name, email, phone) values ('a','a@a','1')"), "nobody inserts an application directly (only submit_application)", "42501");
  await as("anon");
  await rejects(() => db.query("select * from applications"), "anon cannot read applications");
  await rejects(() => db.query("select submit_application('{}'::jsonb)"), "anon cannot call submit_application", /permission denied for function submit_application\b/);
  await as("authenticated", am);
  await rejects(() => db.query("select submit_application('{}'::jsonb)"), "a signed-in admin cannot call submit_application either", /permission denied for function submit_application\b/);
}

// ---- internships (Stage 2) ----
{
  const { randomUUID } = await import("node:crypto");
  const n = async (q, params = []) => (await db.query(q, params)).rows[0].n;
  const today = "(now() at time zone 'Asia/Kolkata')::date";
  await as("authenticated", cm);
  const mk = async (slug, row) => {
    const id = randomUUID();
    await db.query("select save_internship($1::uuid, $2::jsonb)", [id, JSON.stringify({ is_new: true, row: { slug, title: slug, ...row }, faqs: [{ question: "Q", answer: "A", is_published: true }] })]);
    return id;
  };
  const open = await mk("int-open", { status: "published", phase: "open" });
  await mk("int-draft", { status: "draft", phase: "open" });
  await mk("int-closed", { status: "published", phase: "closed" });
  await mk("int-late", { status: "published", phase: "open", application_deadline: "2020-01-01" });
  await mk("int-today", { status: "published", phase: "open" });
  await db.exec(`update internships set application_deadline = ${today} where slug = 'int-today'`);
  ok(await n("select count(*)::int n from faqs where internship_id = $1", [open]) === 1, "save_internship saves the internship and its FAQs together");
  await rejects(() => db.query("select save_internship($1::uuid, $2::jsonb)", [randomUUID(), JSON.stringify({ is_new: false, row: { title: "Ghost" } })]), "editing an internship that does not exist is refused", "42501");

  await as("anon");
  ok(await n("select count(*)::int n from internships") === 4, "anon sees published internships only");
  ok(await n("select count(*)::int n from faqs where internship_id is not null") === 4, "and the FAQs of published internships only (the draft's FAQ stays hidden)");
  await rejects(() => db.query("select * from internship_applications"), "anon cannot read internship applications");
  await rejects(() => db.query("select submit_internship_application('{}'::jsonb)"), "anon cannot call submit_internship_application", /permission denied for function submit_internship_application\b/);
  await rejects(() => db.query("insert into internships (slug, title) values ('x', 'x')"), "anon cannot create internships");

  await as("service_role");
  const apply = (slug, extra = {}) => db.query("select submit_internship_application($1::jsonb) r", [JSON.stringify({
    internship_slug: slug, name: "Meera", email: "Meera@x.com", phone: "9000033333", college: "C", education: "BTech", skills: "Python", resume_path: `uploads/${randomUUID()}.pdf`,
    linkedin_url: "https://www.linkedin.com/in/meera", github_url: "", message: "hi", source: "/internships/int-open", ...extra })]);
  const ok1 = (await apply("int-open")).rows[0].r;
  ok(ok1.application_id && ok1.internship_title === "int-open", "an open internship takes an application and returns its reference");
  await rejects(() => apply("int-open", { email: "MEERA@x.com" }), "the same person (email, any letter case) cannot apply twice", "23505");
  await rejects(() => apply("int-draft", { email: "a@x.com" }), "a draft internship takes no applications", /closed/);
  await rejects(() => apply("int-closed", { email: "b@x.com" }), "a closed internship takes no applications", /closed/);
  await rejects(() => apply("int-late", { email: "c@x.com" }), "an internship past its deadline takes no applications", /closed/);
  ok((await apply("int-today", { email: "d@x.com" })).rows[0].r.application_id, "the deadline day itself is still open");
  await rejects(() => apply("no-such", { email: "e@x.com" }), "an unknown internship takes no applications", /closed/);
  const sameFile = `uploads/${randomUUID()}.pdf`;
  await apply("int-open", { email: "f@x.com", resume_path: sameFile });
  await rejects(() => apply("int-today", { email: "g@x.com", resume_path: sameFile }), "one resume file cannot belong to two applications", "23505");

  await as("authenticated", am);
  ok(await n("select count(*)::int n from internship_applications") === 3, "an admin sees internship applications");
  await db.query("update internship_applications set status = 'contacted' where email = 'd@x.com'");
  ok(await n("select count(*)::int n from internship_applications where status = 'contacted'") === 1, "an admin can change an internship application's status");
  await as("authenticated", co);
  ok(await n("select count(*)::int n from internship_applications") === 0, "a student cannot see internship applications");
  await rejects(() => db.query("insert into internship_applications (name, email, phone) values ('a','a@a','1')"), "nobody inserts an internship application directly");
  await as("authenticated", cm);
  await rejects(() => db.query("select submit_internship_application('{}'::jsonb)"), "a signed-in admin cannot call submit_internship_application", /permission denied for function submit_internship_application\b/);

  // resume files: only admissions staff can read or delete them; nobody but the server can add them
  await db.exec("reset role");
  await db.exec("insert into storage.objects (bucket_id, name) values ('resumes', 'uploads/seed.pdf')");
  await as("authenticated", am);
  ok(await n("select count(*)::int n from storage.objects where bucket_id = 'resumes'") === 1, "an admin can open resume files");
  await as("authenticated", co);
  ok(await n("select count(*)::int n from storage.objects where bucket_id = 'resumes'") === 0, "a student cannot open resume files");
  await as("anon");
  ok(await n("select count(*)::int n from storage.objects where bucket_id = 'resumes'") === 0, "the public cannot open resume files");
  await as("authenticated", am);
  await rejects(() => db.query("insert into storage.objects (bucket_id, name) values ('resumes', 'uploads/direct.pdf')"), "even an admin cannot upload a resume directly", "42501");
}

// ---- events (Stage 2) ----
{
  const { randomUUID } = await import("node:crypto");
  const n = async (q, params = []) => (await db.query(q, params)).rows[0].n;
  const today = "(now() at time zone 'Asia/Kolkata')::date";
  await as("authenticated", ev);
  const mk = async (slug, row, extra = {}) => {
    const id = randomUUID();
    await db.query("select save_event($1::uuid, $2::jsonb)", [id, JSON.stringify({ is_new: true, row: { slug, title: slug, ...row }, speakers: [{ name: "Dr A", designation: "Engineer" }], resources: [{ title: "Slides", url: "https://x.test/s" }], faqs: [{ question: "Q", answer: "A", is_published: true }], ...extra })]);
    return id;
  };
  const evOpen = await mk("ev-open", { status: "published", phase: "registration_open", capacity: 2 });
  await mk("ev-draft", { status: "draft", phase: "registration_open" });
  await mk("ev-closed", { status: "published", phase: "registration_closed" });
  await mk("ev-upcoming", { status: "published", phase: "upcoming" });
  await mk("ev-late", { status: "published", phase: "registration_open", registration_deadline: "2020-01-01" });
  const evToday = await mk("ev-today", { status: "published", phase: "registration_open" });
  await db.exec(`update events set registration_deadline = ${today} where id = '${evToday}'`);
  ok(await n("select count(*)::int n from event_speakers where event_id = $1", [evOpen]) === 1 && await n("select count(*)::int n from event_resources where event_id = $1", [evOpen]) === 1 && await n("select count(*)::int n from faqs where event_id = $1", [evOpen]) === 1, "save_event saves the event with its speakers, resources and FAQs together");
  await db.query("select save_event($1::uuid, $2::jsonb)", [evOpen, JSON.stringify({ is_new: false, row: { title: "Renamed" }, speakers: [], resources: [], faqs: [] })]);
  ok(await n("select count(*)::int n from event_speakers where event_id = $1", [evOpen]) === 0, "saving again replaces the children");
  await db.query("select save_event($1::uuid, $2::jsonb)", [evOpen, JSON.stringify({ is_new: false, row: { title: "ev-open" }, speakers: [{ name: "Dr A" }], resources: [], faqs: [{ question: "Q", answer: "A", is_published: true }] })]);
  await rejects(() => db.query("select save_event($1::uuid, $2::jsonb)", [randomUUID(), JSON.stringify({ is_new: false, row: { title: "Ghost" } })]), "editing an event that does not exist is refused", "42501");

  await as("authenticated", co);
  await rejects(() => db.query("select save_event($1::uuid, $2::jsonb)", [randomUUID(), JSON.stringify({ is_new: true, row: { slug: "cm-made", title: "cm" } })]), "a student cannot create events", "42501");
  await as("authenticated", cm);
  ok(await n("select count(*)::int n from faqs where event_id = $1", [evOpen]) === 1, "an admin can read the FAQs of an event");
  await db.query("update faqs set answer = 'edited by content' where event_id = $1", [evOpen]);
  await as("authenticated", co);
  await rejects(() => db.query("select replace_global_faqs('[{\"question\":\"x\",\"answer\":\"y\"}]'::jsonb)"), "a student cannot rewrite the site-wide FAQs", "42501");
  await as("authenticated", ev);
  ok(await n("select count(*)::int n from faqs where event_id is not null") === 6, "an admin sees all event FAQs, drafts included");

  await as("anon");
  ok(await n("select count(*)::int n from events") === 5, "anon sees published events only");
  ok(await n("select count(*)::int n from event_speakers") === 5, "and the speakers of published events only");
  ok(await n("select count(*)::int n from faqs where event_id is not null") === 5, "and FAQs of published events only");
  await rejects(() => db.query("select * from event_registrations"), "anon cannot read registrations");
  await rejects(() => db.query("select submit_event_registration('{}'::jsonb)"), "anon cannot call submit_event_registration", /permission denied for function submit_event_registration\b/);

  await as("service_role");
  const reg = (slug, extra = {}) => db.query("select submit_event_registration($1::jsonb) r", [JSON.stringify({ event_slug: slug, name: "Nia", email: "nia@x.com", phone: "9000044444", organization: "Org", source: "/events/x", ...extra })]);
  ok((await reg("ev-open")).rows[0].r.registration_id, "an open event takes a registration and returns its reference");
  await rejects(() => reg("ev-open", { email: "NIA@x.com" }), "the same person (any letter case) cannot register twice", "23505");
  await reg("ev-open", { email: "b@x.com" });
  await rejects(() => reg("ev-open", { email: "c@x.com" }), "a full event (capacity 2) takes no more registrations", /full/);
  await db.exec("update event_registrations set status = 'cancelled' where email = 'b@x.com'");
  ok((await reg("ev-open", { email: "c@x.com" })).rows[0].r.registration_id, "a cancelled registration frees its seat");
  for (const [slug, why] of [["ev-draft", "a draft"], ["ev-closed", "a closed"], ["ev-upcoming", "an upcoming (not yet open)"], ["ev-late", "a past-deadline"], ["no-such", "an unknown"]])
    await rejects(() => reg(slug, { email: `${slug}@x.com` }), `${why} event takes no registrations`, /closed/);
  ok((await reg("ev-today", { email: "d@x.com" })).rows[0].r.registration_id, "the deadline day itself is still open");

  await as("authenticated", ev);
  ok(await n("select count(*)::int n from event_registrations") === 4, "an admin sees registrations");
  await db.query("update event_registrations set status = 'attended' where email = 'nia@x.com'");
  ok(await n("select count(*)::int n from event_registrations where status = 'attended'") === 1, "and can mark someone as attended");
  await as("authenticated", co);
  ok(await n("select count(*)::int n from event_registrations") === 0, "a student cannot see event registrations");
  await as("authenticated", ev);
  await rejects(() => db.query("insert into event_registrations (event_id, name, email, phone) select id, 'a', 'a@a', '1' from events limit 1"), "nobody inserts a registration directly");
}

// ---- Stage 2 audit fixes ----
{
  const { randomUUID } = await import("node:crypto");
  const n = async (q, params = []) => (await db.query(q, params)).rows[0].n;
  const evId = (await db.query("select id from events where slug = 'ev-open'")).rows[0].id;
  const progId = (await db.query("select id from programs where slug = 'pub'")).rows[0].id;

  // an FAQ has one parent, and a student writes none
  await as("authenticated", co);
  await rejects(() => db.query("insert into faqs (program_id, question, answer) values ($1, 'EVIL', 'x')", [progId]), "a student cannot write a program FAQ", "42501");
  await as("authenticated", cm);
  await rejects(() => db.query("insert into faqs (event_id, program_id, question, answer) values ($1, $2, 'EVIL', 'x')", [evId, progId]), "even an admin cannot give an FAQ two parents", "23514");
  await as("anon");
  ok(await n("select count(*)::int n from faqs where question = 'EVIL'") === 0, "and the public never sees such an FAQ");
  ok(await n("select count(*)::int n from faqs where program_id is null and certification_id is null and internship_id is null and event_id is null") === 1, "internship and event FAQs never count as site-wide FAQs");

  // a cancelled registrant can register again; restoring respects capacity
  await as("service_role");
  const regAgain = (email) => db.query("select submit_event_registration($1::jsonb) r", [JSON.stringify({ event_slug: "ev-open", name: "Z", email, phone: "9000099999" })]);
  await db.exec("delete from event_registrations where event_id = '" + evId + "'");
  await regAgain("a@x.com"); await regAgain("b@x.com");
  await db.exec("update event_registrations set status = 'cancelled' where email = 'a@x.com'");
  ok((await regAgain("a@x.com")).rows[0].r.registration_id, "a person who cancelled can register again");
  await rejects(() => regAgain("c@x.com"), "the event (capacity 2) is full again", /full/);
  await as("authenticated", ev);
  const cancelledA = (await db.query("select id from event_registrations where email = 'a@x.com' and status = 'cancelled'")).rows[0].id;
  await rejects(() => db.query("update event_registrations set status = 'registered' where id = $1", [cancelledA]), "restoring a cancelled registration into a full event is refused", /full|23505|unique/);
  await db.exec("update event_registrations set status = 'cancelled' where email = 'b@x.com'");
  await db.query("update event_registrations set status = 'registered' where email = 'b@x.com'");
  ok(await n("select count(*)::int n from event_registrations where status <> 'cancelled' and event_id = $1", [evId]) === 2, "restoring works while seats remain");

  // an event that has happened takes no registrations, a resource link must be a web address
  await as("authenticated", ev);
  const past = randomUUID();
  await db.query("select save_event($1::uuid, $2::jsonb)", [past, JSON.stringify({ is_new: true, row: { slug: "ev-past", title: "ev-past", status: "published", phase: "registration_open", starts_at: "2020-01-01T10:00:00Z" } })]);
  await as("service_role");
  await rejects(() => db.query("select submit_event_registration($1::jsonb)", [JSON.stringify({ event_slug: "ev-past", name: "Z", email: "p@x.com", phone: "9000099999" })]), "an event whose date has passed takes no registrations even if still marked open", /closed/);
  await as("authenticated", ev);
  await rejects(() => db.query("select save_event($1::uuid, $2::jsonb)", [randomUUID(), JSON.stringify({ is_new: true, row: { slug: "ev-js", title: "ev-js" }, resources: [{ title: "x", url: "javascript:alert(1)" }] })]), "an event resource link must be a web address", "23514");
}

// ---- mentors, student stories, student projects (Stage 3) ----
{
  const { randomUUID } = await import("node:crypto");
  const n = async (q, params = []) => (await db.query(q, params)).rows[0].n;
  const save = (fn, id, row, extra = {}, isNew = true) => db.query(`select ${fn}($1::uuid, $2::jsonb)`, [id, JSON.stringify({ is_new: isNew, row, ...extra })]);
  const draftProg = (await db.query("select id from programs where slug = 'draft'")).rows[0].id;

  await as("authenticated", cm);
  const m1 = randomUUID(), m2 = randomUUID(), m3 = randomUUID();
  await save("save_mentor", m1, { name: "Mentor Pub", status: "published", expertise: ["Cloud", "Linux"], linkedin_url: "https://www.linkedin.com/in/x" }, { programs: [pubId] });
  await save("save_mentor", m2, { name: "Mentor Draft", status: "draft" }, { programs: [pubId] });
  await save("save_mentor", m3, { name: "Mentor Draft Program", status: "published" }, { programs: [draftProg] });
  ok(await n("select count(*)::int n from program_mentors") === 3, "save_mentor saves the mentor and the programs they teach together");
  await save("save_mentor", m1, { name: "Mentor Pub" }, { programs: [] }, false);
  ok(await n("select count(*)::int n from program_mentors where mentor_id = $1", [m1]) === 0, "saving a mentor again replaces the program links");
  await save("save_mentor", m1, { name: "Mentor Pub" }, { programs: [pubId, pubId] }, false);
  ok(await n("select count(*)::int n from program_mentors where mentor_id = $1", [m1]) === 1, "a program listed twice is linked once");
  await rejects(() => save("save_mentor", m1, { name: "Mentor Pub" }, { programs: [randomUUID()] }, false), "linking a program that does not exist is refused", "23503");
  ok(await n("select count(*)::int n from program_mentors where mentor_id = $1", [m1]) === 1, "and the failed save changed nothing (the old link is still there)");
  await rejects(() => save("save_mentor", randomUUID(), { name: "Ghost" }, {}, false), "editing a mentor that does not exist is refused", "42501");
  await rejects(() => save("save_mentor", randomUUID(), { name: "Bad link", linkedin_url: "javascript:alert(1)" }), "a mentor's profile link must be a web address", "23514");

  const t1 = randomUUID(), t2 = randomUUID(), t3 = randomUUID();
  const b1 = (await db.query("select id from batches where code = 'B1'")).rows[0].id;
  await save("save_testimonial", t1, { student_name: "Sita", quote: "Great", status: "published", program_id: pubId, batch_id: b1 });
  await save("save_testimonial", t2, { student_name: "Ravi", video_url: "https://video.test/v", status: "published" });
  await save("save_testimonial", t3, { student_name: "Draft Dan", status: "draft" });
  await rejects(() => save("save_testimonial", randomUUID(), { student_name: "Empty", status: "published" }), "a published story needs a quote or a video", "23514");
  await rejects(() => save("save_testimonial", randomUUID(), { student_name: "Bad", quote: "x", video_url: "javascript:alert(1)" }), "a story's video link must be a web address", "23514");
  await rejects(() => save("save_testimonial", t1, { quote: "" }, {}, false), "an edit cannot blank the only content of a published story", "23514");
  const p1 = randomUUID();
  await save("save_student_project", p1, { title: "Project Pub", team: "Team A", technologies: ["Python", "Docker"], repo_url: "https://git.test/r", status: "published", program_id: pubId });
  await save("save_student_project", randomUUID(), { title: "Project Draft", status: "draft" });
  await rejects(() => save("save_student_project", randomUUID(), { title: "Bad", repo_url: "ftp://x" }), "a project's links must be web addresses", "23514");

  await as("anon");
  ok(await n("select count(*)::int n from mentors") === 2, "anon sees published mentors only");
  ok(await n("select count(*)::int n from program_mentors") === 1, "and a program link only when both the mentor and the program are published");
  ok(await n("select count(*)::int n from testimonials") === 2, "anon sees published stories only");
  ok(await n("select count(*)::int n from student_projects") === 1, "anon sees published projects only");
  ok((await db.query("select batches.code from testimonials join batches on batches.id = testimonials.batch_id")).rows.length === 1, "a story's published batch is readable");
  for (const [tbl, row] of [["mentors", "(name) values ('x')"], ["testimonials", "(student_name) values ('x')"], ["student_projects", "(title) values ('x')"], ["program_mentors", `(program_id, mentor_id) values ('${pubId}', '${m1}')`]])
    await rejects(() => db.query(`insert into ${tbl} ${row}`), `anon cannot write ${tbl}`);
  await rejects(() => db.query("select save_mentor($1::uuid, '{}'::jsonb)", [randomUUID()]), "anon cannot call save_mentor", /permission denied for function save_mentor\b/);

  await as("authenticated", co);
  ok(await n("select count(*)::int n from mentors") === 2 && await n("select count(*)::int n from testimonials") === 2, "a student sees published mentors and stories only");
  await rejects(() => save("save_mentor", randomUUID(), { name: "Nope" }), "a student cannot create mentors", "42501");
  await rejects(() => save("save_testimonial", randomUUID(), { student_name: "Nope", quote: "x" }), "a student cannot create stories", "42501");
  await rejects(() => save("save_student_project", randomUUID(), { title: "Nope" }), "a student cannot create projects", "42501");
  await as("authenticated", admin);
  await save("save_mentor", randomUUID(), { name: "By super admin" });
  ok(await n("select count(*)::int n from mentors") === 4, "any admin can manage mentors");

  // deleting a program leaves the story and the project (SET NULL); deleting a mentor removes only its links
  await as("authenticated", cm);
  const tmp = randomUUID(), tt = randomUUID(), tp = randomUUID();
  await save("save_program", tmp, { slug: "tmp-prog", title: "Tmp", status: "draft" }, { modules: [], faqs: [], certifications: [] });
  await save("save_testimonial", tt, { student_name: "Keeper", quote: "kept", program_id: tmp });
  await save("save_student_project", tp, { title: "Kept project", program_id: tmp });
  await db.query("delete from programs where id = $1", [tmp]);
  ok(await n("select count(*)::int n from testimonials where id = $1 and program_id is null", [tt]) === 1 && await n("select count(*)::int n from student_projects where id = $1 and program_id is null", [tp]) === 1, "deleting a program keeps its stories and projects (the link is cleared)");
  await db.query("delete from mentors where id = $1", [m1]);
  ok(await n("select count(*)::int n from program_mentors where mentor_id = $1", [m1]) === 0 && await n("select count(*)::int n from programs where id = $1", [pubId]) === 1, "deleting a mentor removes its links and nothing else");
}

// ---- site settings, navigation, pages, SEO, form settings, homepage (Stage 4) ----
{
  const n = async (q, params = []) => (await db.query(q, params)).rows[0].n;
  const sections = (keys, extra = {}) => ({ sections: keys.map((key, i) => ({ key, position: i, is_enabled: true, content: { title: `T ${key}` }, image_path: "", ...extra })) });
  const draft = (p) => db.query("select save_homepage_draft($1::jsonb)", [JSON.stringify(p)]);
  const nav = (area, items) => db.query("select save_nav_items($1::jsonb)", [JSON.stringify({ area, items })]);

  // navigation: content staff write, anyone reads enabled items, links must be safe
  await as("authenticated", cm);
  await nav("header", [{ label: "Home", href: "/" }, { label: "Hidden", href: "/x", is_enabled: false }, { label: "Partner", href: "https://example.org" }]);
  await nav("footer", [{ group_label: "Learn", label: "Programs", href: "/programs" }]);
  ok(await n("select count(*)::int n from nav_items") === 4, "save_nav_items saves the header and the footer menus");
  await nav("header", [{ label: "Home", href: "/" }, { label: "Hidden", href: "/x", is_enabled: false }]);
  ok(await n("select count(*)::int n from nav_items where area = 'header'") === 2 && await n("select count(*)::int n from nav_items where area = 'footer'") === 1, "saving one menu replaces only that menu");
  await rejects(() => nav("header", [{ label: "Fine", href: "/ok" }, { label: "Bad", href: "javascript:alert(1)" }]), "a menu link must be a site path or a web address", "23514");
  ok(await n("select count(*)::int n from nav_items where area = 'header' and label = 'Fine'") === 0, "and the failed menu save changed nothing");
  await rejects(() => nav("header", [{ label: "", href: "/blank" }]), "a menu item needs a label", "23514");
  await rejects(() => nav("header", [{ label: "Slash", href: "//evil.example" }]), "a menu link cannot be protocol-relative", "23514");
  await as("anon");
  ok(await n("select count(*)::int n from nav_items") === 2, "anon sees enabled menu items only");
  await rejects(() => nav("header", []), "anon cannot save a menu", /permission denied for function save_nav_items\b/);
  await as("authenticated", co);
  await rejects(() => nav("header", [{ label: "Nope", href: "/n" }]), "a student cannot edit the menus", "42501");

  // pages and SEO: content staff write, anyone reads
  await as("authenticated", cm);
  await db.query("insert into pages (slug, title, body) values ('about', 'About', 'Text')");
  await db.query("update pages set reviewed = true where slug = 'about'");
  await rejects(() => db.query("insert into pages (slug, title) values ('other', 'Other')"), "only About, Privacy Policy and Terms can be pages", "23514");
  await db.query("insert into seo_overrides (path, title, noindex) values ('/programs', 'Programs title', false)");
  await rejects(() => db.query("insert into seo_overrides (path) values ('Programs')"), "an SEO path must start with a slash and use plain characters", "23514");
  await as("anon");
  ok(await n("select count(*)::int n from pages") === 1 && await n("select count(*)::int n from seo_overrides") === 1, "anon can read pages and SEO overrides");
  await rejects(() => db.query("insert into pages (slug, title) values ('terms', 'T')"), "anon cannot write pages", "42501");
  await rejects(() => db.query("insert into seo_overrides (path) values ('/x')"), "anon cannot write SEO overrides", "42501");
  await as("authenticated", co);
  await rejects(() => db.query("insert into pages (slug, title) values ('terms', 'T')"), "a student cannot write pages", "42501");

  // site settings: Super Admin writes, anyone reads
  await as("authenticated", admin);
  await db.query("insert into site_settings (key, value) values ('contact', '{\"email\":\"a@b.co\"}')");
  await rejects(() => db.query("insert into site_settings (key, value) values ('bogus', '{}')"), "an unknown settings key is refused", "23514");
  await rejects(() => db.query("insert into site_settings (key, value) values ('social', '[]')"), "a settings value must be an object", "23514");
  await as("authenticated", co);
  await rejects(() => db.query("insert into site_settings (key, value) values ('social', '{}')"), "a student cannot change site settings", "42501");
  await as("anon");
  ok(await n("select count(*)::int n from site_settings") === 1, "anon can read site settings (they hold nothing secret)");
  await rejects(() => db.query("update site_settings set value = '{}'"), "anon cannot change site settings", "42501");

  // form settings: Super Admin only, invisible to everyone else
  await as("authenticated", admin);
  await db.query("insert into form_settings (form_key, notify_emails) values ('lead', array['team@x.com'])");
  await rejects(() => db.query("insert into form_settings (form_key) values ('contact')"), "an unknown form key is refused", "23514");
  await as("authenticated", co);
  ok(await n("select count(*)::int n from form_settings") === 0, "a student cannot see who is emailed");
  await rejects(() => db.query("insert into form_settings (form_key) values ('event')"), "a student cannot change form settings", "42501");
  await as("anon");
  await rejects(() => db.query("select * from form_settings"), "anon cannot read form settings", "42501");

  // homepage: drafts are staff only, publish copies the draft to live in one step
  await as("authenticated", cm);
  await draft(sections(["hero", "programs", "cta"]));
  ok(await n("select count(*)::int n from homepage_drafts") === 3, "save_homepage_draft stores the draft");
  await as("anon");
  ok(await n("select count(*)::int n from homepage_sections") === 0, "nothing is live before the first publish");
  await rejects(() => db.query("select * from homepage_drafts"), "anon cannot read the draft", "42501");
  await rejects(() => db.query("select publish_homepage()"), "anon cannot publish", /permission denied for function publish_homepage\b/);
  await as("authenticated", cm);
  await db.query("select publish_homepage()");
  await as("anon");
  ok(await n("select count(*)::int n from homepage_sections") === 3, "publish copies the draft to the live homepage");
  await as("authenticated", cm);
  await draft(sections(["hero", "cta"], { is_enabled: false }));
  await as("anon");
  ok(await n("select count(*)::int n from homepage_sections") === 3 && await n("select count(*)::int n from homepage_sections where is_enabled") === 3, "a new draft does not change the live homepage");
  await as("authenticated", cm);
  await rejects(() => draft(sections(["hero", "not-a-section"])), "an unknown section key is refused", "23514");
  ok(await n("select count(*)::int n from homepage_drafts") === 2, "and a failed draft save leaves the old draft in place");
  await db.query("select publish_homepage()");
  await as("anon");
  ok(await n("select count(*)::int n from homepage_sections") === 2, "publishing again replaces the live homepage");
  await as("authenticated", cm);
  await db.query("select discard_homepage_draft()");
  ok(await n("select count(*)::int n from homepage_drafts") === 0, "discard clears the draft");
  await rejects(() => db.query("select publish_homepage()"), "publishing with no draft is refused", "P0002");
  await as("anon");
  ok(await n("select count(*)::int n from homepage_sections") === 2, "and the live homepage is untouched");
  await as("authenticated", co);
  ok(await n("select count(*)::int n from homepage_drafts") === 0, "a student sees no draft rows");
  await rejects(() => draft(sections(["hero"])), "a student cannot save a homepage draft", "42501");

  // the activity log: admins only, for reading and for writing
  await as("authenticated", co);
  await rejects(() => db.query("insert into activity_logs (actor_id, action, entity) values ($1, 'page.update', 'page')", [co]), "a student cannot write to the activity log", "42501");
  ok(await n("select count(*)::int n from activity_logs") === 0, "nor read it");
  await as("authenticated", admin);
  ok(await n("select count(*)::int n from activity_logs") >= 1, "an admin reads the activity log");
}

// ---- shared rate limit (hardening) ----
{
  const hit = async (key, max, secs = 600) => (await db.query("select rate_limit_hit($1, $2, $3) r", [key, max, secs])).rows[0].r;
  await as("service_role");
  const seen = [await hit("k1", 2), await hit("k1", 2), await hit("k1", 2), await hit("k1", 2)];
  ok(seen.join() === "true,true,false,false", "rate_limit_hit allows the allowance, then refuses");
  ok(await hit("k2", 2) === true, "each key counts on its own");
  await db.query("update rate_limits set window_start = now() - interval '11 minutes' where key = 'k1'");
  ok(await hit("k1", 2) === true, "a new window starts after the old one expires");
  await as("authenticated", admin);
  await rejects(() => db.query("select rate_limit_hit('x', 1, 60)"), "a signed-in admin cannot call rate_limit_hit", /permission denied for function rate_limit_hit\b/);
  await rejects(() => db.query("select * from rate_limits"), "a signed-in admin cannot read the counters", "42501");
  await as("anon");
  await rejects(() => db.query("select rate_limit_hit('x', 1, 60)"), "anon cannot call rate_limit_hit", /permission denied for function rate_limit_hit\b/);
  await rejects(() => db.query("select * from rate_limits"), "anon cannot read the counters", "42501");
}

// ---- parity: the SQL gates and the TypeScript predicates must agree (Stage 2 follow-up) ----
// Each public form has an "is it open" rule written twice: in SQL (what really decides) and in TypeScript (what the page shows). The same
// fixtures, including the deadline day itself and the seat edges, go through both, so one cannot drift without this failing.
// Limits: both sides read the same system clock, so a wrong time zone is only caught between 18:30 and 24:00 UTC (types.test.ts covers
// the TypeScript side with a fixed time). Needs Node 22.18+ (it imports types.ts directly), so types.ts must stay free of imports.
{
  const { randomUUID } = await import("node:crypto");
  const T = await import("../src/lib/data/types.ts");
  const day = (offset) => { const d = new Date(`${T.todayIst()}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + offset); return d.toISOString().slice(0, 10); };
  const deadlines = [null, day(-1), day(0), day(1)]; // none, yesterday, today (still open), tomorrow
  let seq = 0;
  const uniq = () => { seq++; return { email: `parity${seq}@x.com`, phone: `90000${String(10000 + seq)}` }; };
  let rows = 0, bad = [];
  const agree = (label, sqlOpen, tsOpen) => { rows++; if (sqlOpen !== tsOpen) bad.push(`${label}: sql=${sqlOpen} ts=${tsOpen}`); };

  // batches (through submit_application: a batch is attached only when it is open)
  await as("authenticated", cm);
  const cases = [];
  for (const status of T.BATCH_STATUSES) for (const registrationOpen of [true, false]) for (const seats of [null, 0, 1]) for (const dl of deadlines) cases.push({ status, registrationOpen, seats, dl });
  const ids = [];
  for (const [i, c] of cases.entries()) {
    const id = randomUUID(); ids.push(id);
    await db.query("insert into batches (id, program_id, code, status, registration_open, is_published, seats_available, registration_deadline) values ($1, $2, $3, $4, $5, true, $6, $7)", [id, pubId, `PAR${i}`, c.status, c.registrationOpen, c.seats, c.dl]);
  }
  await as("service_role");
  for (const [i, c] of cases.entries()) {
    const u = uniq();
    const r = (await db.query("select submit_application($1::jsonb) r", [JSON.stringify({ name: "P", phone: u.phone, phone_normalised: u.phone.slice(-10), email: u.email, program_slug: "pub", batch_id: ids[i], source: "/parity" })])).rows[0].r;
    agree(`batch ${JSON.stringify(c)}`, r.batch_code !== "", T.batchIsOpen({ registrationOpen: c.registrationOpen, status: c.status, seatsAvailable: c.seats, registrationDeadline: c.dl }));
  }

  // internships
  await as("authenticated", cm);
  const internships = [];
  for (const phase of T.INTERNSHIP_PHASES) for (const dl of deadlines) {
    const slug = `par-i-${internships.length}`;
    await db.query("select save_internship($1::uuid, $2::jsonb)", [randomUUID(), JSON.stringify({ is_new: true, row: { slug, title: slug, status: "published", phase, application_deadline: dl } })]);
    internships.push({ slug, phase, dl });
  }
  await as("service_role");
  for (const c of internships) {
    const u = uniq();
    let sqlOpen = true;
    try { await db.query("select submit_internship_application($1::jsonb)", [JSON.stringify({ internship_slug: c.slug, name: "P", email: u.email, phone: u.phone, college: "C", resume_path: `uploads/${randomUUID()}.pdf`, linkedin_url: "", github_url: "" })]); }
    catch (e) { if (!/closed/.test(String(e.message))) throw e; sqlOpen = false; }
    agree(`internship ${JSON.stringify({ phase: c.phase, dl: c.dl })}`, sqlOpen, T.internshipIsOpen({ phase: c.phase, applicationDeadline: c.dl }));
  }

  // events (capacity is the database's job and is covered above, so these have none)
  await as("authenticated", ev);
  const events = [];
  for (const phase of T.EVENT_PHASES) for (const dl of deadlines) for (const startsAt of [null, "2099-01-01T10:00:00Z", "2020-01-01T10:00:00Z"]) {
    const slug = `par-e-${events.length}`;
    await db.query("select save_event($1::uuid, $2::jsonb)", [randomUUID(), JSON.stringify({ is_new: true, row: { slug, title: slug, status: "published", phase, registration_deadline: dl, starts_at: startsAt } })]);
    events.push({ slug, phase, dl, startsAt });
  }
  await as("service_role");
  for (const c of events) {
    const u = uniq();
    let sqlOpen = true;
    try { await db.query("select submit_event_registration($1::jsonb)", [JSON.stringify({ event_slug: c.slug, name: "P", email: u.email, phone: u.phone })]); }
    catch (e) { if (!/closed/.test(String(e.message))) throw e; sqlOpen = false; }
    agree(`event ${JSON.stringify({ phase: c.phase, dl: c.dl, startsAt: c.startsAt })}`, sqlOpen, T.eventAcceptsRegistration({ phase: c.phase, registrationDeadline: c.dl, startsAt: c.startsAt, endsAt: null }));
  }
  ok(bad.length === 0, `SQL and TypeScript agree on whether batches, internships and events are open (${rows} fixtures)${bad.length ? ": " + bad.slice(0, 5).join("; ") : ""}`);
}

// ---- students: tags, profile, enrollments, lesson content, tickets ----
const { randomUUID } = await import("node:crypto");
{
  const one = async (q) => (await db.query(q)).rows[0];
  await as("authenticated", cm);
  await db.exec(`insert into tags (slug, name) values ('ai', 'AI'), ('web', 'Web')`);
  const ai = (await one("select id from tags where slug = 'ai'")).id;
  const free = randomUUID(), paid = randomUUID();
  const lessons = [{ id: "l1", title: "One", video_url: "https://youtu.be/abcdefghijk" }];
  await db.query("select save_program($1::uuid, $2::jsonb)", [free, JSON.stringify({ is_new: true, row: { slug: "free-one", title: "Free one", status: "published", is_paid: false, tag_ids: [ai], lesson_titles: ["One"] }, content: { lessons, booklet: "Read me", links: [] } })]);
  await db.query("select save_program($1::uuid, $2::jsonb)", [paid, JSON.stringify({ is_new: true, row: { slug: "paid-one", title: "Paid one", status: "published" }, content: { lessons, booklet: "Paid notes", links: [] } })]);
  ok((await one(`select tag_ids[1] t from programs where id = '${free}'`)).t === ai, "tags are saved on a program");

  await as("anon");
  ok((await sees("select * from tags")) === 2, "visitors can read tags");
  await rejects(() => db.query("select * from program_content"), "visitors cannot read lesson content");
  await rejects(() => db.query("select * from enrollments"), "visitors cannot read enrollments");
  await rejects(() => db.query("select * from event_secrets"), "visitors cannot read event join links");
  await rejects(() => db.query("select enroll_free($1)", [free]), "visitors cannot enroll");

  await as("authenticated", co);
  await rejects(() => db.query("insert into tags (slug, name) values ('x', 'x')"), "a student cannot create tags");
  ok((await sees("select * from program_content")) === 0, "a student who is not enrolled cannot read lessons");
  await rejects(() => db.query(`insert into enrollments (user_id, program_id) values ('${co}', '${paid}')`), "a student cannot grant themselves access");
  await rejects(() => db.query("select enroll_free($1)", [paid]), "a student cannot self-enroll in a paid program", /closed/);
  await db.query("select enroll_free($1)", [free]);
  await db.query("select enroll_free($1)", [free]);
  ok((await sees("select * from enrollments")) === 1, "a student can enroll in a free program, once");
  ok((await db.query("select booklet from program_content")).rows.map((r) => r.booklet).join() === "Read me", "an enrolled student reads that program's content and no other");
  await db.query("select mark_lesson($1, 'l1', true)", [free]);
  await db.query("select mark_lesson($1, 'l1', true)", [free]);
  ok((await one("select done_lesson_ids d from enrollments")).d.join() === "l1", "a student can tick a lesson done, without duplicates");
  await rejects(() => db.query("select mark_lesson($1, 'nope', true)", [free]), "a lesson that is not in the program cannot be ticked", "42501");
  await rejects(() => db.query("select mark_lesson($1, 'l1', true)", [paid]), "a lesson of a program they are not in cannot be ticked", "42501");
  ok((await touches(`update enrollments set amount = 9`)) === 0, "a student cannot edit their enrollment row");

  await db.query(`select update_my_profile($1::jsonb)`, [JSON.stringify({ city: "Pune", role: "admin", is_active: false, interest_ids: [ai, randomUUID()] })]);
  const me = await one(`select city, role, is_active, interest_ids from profiles where id = '${co}'`);
  ok(me.city === "Pune" && me.role === "student" && me.is_active === true, "update_my_profile changes profile fields and can never change role or is_active");
  ok(me.interest_ids.join() === ai, "interests keep only ids of real tags");

  await as("authenticated", co2);
  ok((await sees("select * from enrollments")) === 0, "a student cannot see another student's enrollments");

  await as("authenticated", admin);
  await db.exec(`insert into enrollments (user_id, program_id, amount) values ('${co2}', '${paid}', 4999)`);
  await as("authenticated", co2);
  ok((await db.query("select booklet from program_content")).rows.map((r) => r.booklet).join() === "Paid notes", "access granted by an admin opens the paid content");

  // tickets
  await as("authenticated", ev);
  const freeEv = randomUUID(), paidEv = randomUUID(), fullEv = randomUUID();
  const save = (id, slug, row, extra = {}) => db.query("select save_event($1::uuid, $2::jsonb)", [id, JSON.stringify({ is_new: true, row: { slug, title: slug, status: "published", phase: "registration_open", starts_at: "2099-01-01T10:00:00Z", ...row }, ...extra })]);
  await save(freeEv, "free-webinar", {}, { join_url: "https://meet.example.com/x" });
  await save(paidEv, "paid-webinar", { is_paid: true, price: 199 });
  await save(fullEv, "one-seat", { capacity: 1 });

  await as("authenticated", co);
  ok((await sees("select * from event_secrets")) === 0, "no ticket, no join link");
  const t1 = (await db.query("select attend_event($1) r", [freeEv])).rows[0].r;
  const t2 = (await db.query("select attend_event($1) r", [freeEv])).rows[0].r;
  ok(/^DT-[0-9A-F]{10}$/.test(t1.ticket_code) && t1.is_new === true && t2.is_new === false && t1.ticket_code === t2.ticket_code, "Attend issues one ticket, and pressing it again returns the same one");
  ok((await db.query("select join_url from event_secrets")).rows[0]?.join_url === "https://meet.example.com/x", "a ticket holder can read the join link");
  await rejects(() => db.query("select attend_event($1)", [paidEv]), "Attend refuses a paid event", /paid/);
  await db.query("select attend_event($1)", [fullEv]);
  ok((await sees("select * from event_registrations")) === 2, "a student reads their own tickets");

  await db.exec("reset role");
  await rejects(() => db.query(`select submit_event_registration(jsonb_build_object('event_slug', (select slug from events where id = $1), 'name', 'X', 'email', 'x@x.com', 'phone', '1'))`, [paidEv]), "the public form cannot register for a paid event", /closed/);
  await db.query(`insert into event_registrations (event_id, name, email, phone) select $1, 'X', email, '' from profiles where id = $2`, [paidEv, co]);
  await as("authenticated", co);
  await rejects(() => db.query("select attend_event($1)", [paidEv]), "an unpaid registration under the same email is not a paid ticket", /paid/);
  await db.exec("reset role");
  await db.query("delete from event_registrations where event_id = $1", [paidEv]);
  await db.query("update event_registrations set status = 'cancelled' where event_id = $1 and user_id = $2", [freeEv, co]);
  await as("authenticated", co);
  await rejects(() => db.query("select attend_event($1)", [freeEv]), "a seat an admin cancelled cannot be taken back with Attend", /closed/);
  await db.exec("reset role");
  await db.query("update event_registrations set status = 'registered' where event_id = $1 and user_id = $2", [freeEv, co]);
  const kept = (await one(`insert into programs (slug, title, status) values ('kept-after-archive', 'Kept', 'archived') returning id`)).id;
  await db.query("insert into enrollments (user_id, program_id, amount) values ($1, $2, 4999)", [co, kept]);
  await rejects(() => db.query("delete from programs where id = $1", [kept]), "a program with enrolled students cannot be deleted", /foreign key|violates/);
  await as("authenticated", co);
  ok((await sees(`select * from programs where slug = 'kept-after-archive'`)) === 1, "an enrolled student still sees an archived program");
  await as("authenticated", co2);
  ok((await sees(`select * from programs where slug = 'kept-after-archive'`)) === 0, "nobody else sees that archived program");
  await as("authenticated", co);

  await as("authenticated", co2);
  ok((await sees("select * from event_registrations")) === 0, "a student cannot read other people's tickets");
  await rejects(() => db.query("select attend_event($1)", [fullEv]), "Attend refuses when the seats are gone", /full/);

  // free self-enrollment closes with the deadline and with the batches
  await db.exec("reset role");
  const prog = async (slug, extra = "") => (await one(`insert into programs (slug, title, status, is_paid${extra ? ", registration_deadline" : ""}) values ('${slug}', '${slug}', 'published', false${extra}) returning id`)).id;
  const late = await prog("free-late", ", '2000-01-01'"), batched = await prog("free-batched");
  await db.query("insert into batches (program_id, registration_open, status, seats_available) values ($1, true, 'registration_open', 0)", [batched]);
  await as("authenticated", co);
  await rejects(() => db.query("select enroll_free($1)", [late]), "a free program past its deadline is closed", /closed/);
  await rejects(() => db.query("select enroll_free($1)", [batched]), "a free program whose batches have no seats is closed", /closed/);
  await db.exec("reset role");
  await db.query("update batches set seats_available = 5 where program_id = $1", [batched]);
  await as("authenticated", co);
  await db.query("select enroll_free($1)", [batched]);
  ok((await sees(`select * from enrollments where program_id = '${batched}'`)) === 1, "a free program with an open batch can be joined");
  await db.exec("reset role");
  await db.query("update batches set registration_open = false where program_id = $1", [batched]);
  await as("authenticated", co);
  await db.query("select enroll_free($1)", [batched]);
  ok((await sees(`select * from enrollments where program_id = '${batched}'`)) === 1, "closing registration does not break Enroll for someone already in");

  // free certifications
  await db.exec("reset role");
  const cert = async (slug, paidCert) => (await one(`insert into certifications (slug, name, provider_id, status, is_paid) select '${slug}', '${slug}', id, 'published', ${paidCert} from certification_providers limit 1 returning id`)).id;
  const freeCert = await cert("free-cert", false), paidCert = await cert("paid-cert", true);
  await as("anon");
  await rejects(() => db.query("select enroll_free_certification($1)", [freeCert]), "visitors cannot claim a certification");
  await as("authenticated", co);
  await rejects(() => db.query("select enroll_free_certification($1)", [paidCert]), "a paid certification cannot be claimed", /closed/);
  await db.query("select enroll_free_certification($1)", [freeCert]);
  await db.query("select enroll_free_certification($1)", [freeCert]);
  ok((await sees(`select * from enrollments where certification_id = '${freeCert}'`)) === 1, "a student can claim a free certification, once");

  // tickets given by an admin
  await rejects(() => db.query("select grant_event_ticket($1, $2)", [paidEv, co]), "a student cannot give themselves a paid ticket", "42501");
  await as("authenticated", admin);
  const g1 = (await db.query("select grant_event_ticket($1, $2) r", [paidEv, co])).rows[0].r;
  const g2 = (await db.query("select grant_event_ticket($1, $2) r", [paidEv, co])).rows[0].r;
  ok(g1.is_new === true && g2.is_new === false && g1.ticket_code === g2.ticket_code, "an admin gives one ticket for a paid event, and giving it again returns the same one");
  await as("authenticated", co);
  ok((await db.query("select attend_event($1) r", [paidEv])).rows[0].r.ticket_code === g1.ticket_code, "the student then holds that paid ticket");

  // cart, coupons, preview lessons
  {
    await db.exec("reset role");
    const id1 = async (q) => (await one(q)).id;
    const cFree = await id1(`insert into programs (slug, title, status, is_paid) values ('cart-free', 'Cart free', 'published', false) returning id`);
    const cPaid = await id1(`insert into programs (slug, title, status, is_paid, fee_amount, discounted_fee_amount) values ('cart-paid', 'Cart paid', 'published', true, 1000, 800) returning id`);
    const cAsk = await id1(`insert into programs (slug, title, status, is_paid) values ('cart-ask', 'Cart ask', 'published', true) returning id`);
    const cDraft = await id1(`insert into programs (slug, title, is_paid) values ('cart-draft', 'Cart draft', false) returning id`);
    const cEv = await id1(`insert into events (slug, title, status, phase, is_paid, price, capacity, starts_at) values ('cart-event', 'Cart event', 'published', 'registration_open', true, 200, 5, '2099-01-01') returning id`);
    const items = (...xs) => JSON.stringify(xs.map(([kind, id]) => ({ kind, id })));
    const quote = async (i, code = "") => (await db.query("select cart_quote($1::jsonb, $2) q", [i, code])).rows[0].q;
    const mixed = items(["program", cFree], ["program", cPaid], ["program", cPaid], ["event", cEv], ["program", cAsk], ["program", cDraft]);

    await as("anon");
    let q = await quote(mixed);
    ok(q.lines.length === 5 && q.subtotal === 1000 && q.total === 1000, "a visitor can price a cart: duplicates count once, and only buyable lines are added up");
    ok(q.lines.map((l) => l.status).sort().join() === "ok,ok,ok,on_request,unavailable", "a paid item with no price is on request, a draft is unavailable");
    ok(q.lines.find((l) => l.id === cDraft).title === "", "a draft's title is not revealed through the cart");
    ok((await quote(mixed, "WELCOME")).coupon_error === "login", "a coupon needs a signed-in account");
    await rejects(() => db.query("select * from coupons"), "visitors cannot read coupons");
    await rejects(() => db.query("select cart_checkout_free($1::jsonb)", [items(["program", cFree])]), "visitors cannot check out");

    await as("authenticated", admin);
    await db.exec(`insert into coupons (code, percent_off, max_uses) values ('FULLFREE', 100, 1), ('TENOFF', 10, null)`);
    await db.exec(`insert into coupons (code, amount_off) values ('FLAT5000', 5000)`);
    await db.exec(`insert into coupons (code, percent_off, expires_on) values ('OLD', 50, '2000-01-01')`);
    await rejects(() => db.query(`insert into coupons (code, percent_off, amount_off) values ('BOTH', 10, 10)`), "a coupon is a percentage or an amount, not both", "23514");

    await as("authenticated", co);
    ok((await sees("select * from coupons")) === 0, "a student cannot list coupons");
    await rejects(() => db.query(`insert into coupons (code, percent_off) values ('MINE', 100)`), "a student cannot create coupons");
    q = await quote(mixed, " tenoff ");
    ok(q.coupon === "TENOFF" && q.discount === 100 && q.total === 900, "a percentage code is taken off the subtotal, in any letter case");
    ok((await quote(mixed, "FLAT5000")).total === 0, "a flat code never takes the total below zero");
    ok((await quote(mixed, "OLD")).coupon_error === "invalid", "an expired code is refused");
    await rejects(() => db.query("select cart_checkout_free($1::jsonb, '')", [mixed]), "a cart with money to pay is not given away", /payment/);
    await rejects(() => db.query("select cart_checkout_free($1::jsonb, 'TENOFF')", [mixed]), "a partial discount does not give the cart away", /payment/);
    await rejects(() => db.query("select cart_checkout_free($1::jsonb, 'NOPE')", [mixed]), "a wrong code gives nothing", /coupon/);
    ok((await sees(`select * from enrollments where program_id in ('${cFree}', '${cPaid}')`)) === 0, "a refused checkout grants nothing at all");

    let done = (await db.query("select cart_checkout_free($1::jsonb, '') r", [items(["program", cFree])])).rows[0].r;
    ok(done.granted === 1 && done.tickets.length === 0, "a cart that costs nothing is granted at once");
    ok((await quote(items(["program", cFree]))).lines[0].status === "owned", "what they already have shows as owned");
    await rejects(() => db.query("select cart_checkout_free($1::jsonb, '')", [items(["program", cFree])]), "checking out only owned items does nothing", /empty/);
    done = (await db.query("select cart_checkout_free($1::jsonb, 'FULLFREE') r", [mixed])).rows[0].r;
    ok(done.granted === 2 && done.tickets.length === 1, "a 100% code unlocks the paid program and issues the paid event's ticket, and skips the rest");
    ok((await sees(`select * from enrollments where program_id = '${cAsk}'`)) === 0, "a price-on-request item is never granted by a coupon");
    await as("authenticated", co2);
    ok((await quote(items(["program", cPaid]), "FULLFREE")).coupon_error === "invalid", "a code that has used up its uses stops working");

    await db.exec("reset role");
    ok((await one(`select uses from coupons where code = 'FULLFREE'`)).uses === 1, "a redeemed code counts one use");
    {
      const tp = await id1(`insert into programs (slug, title, status, is_paid, fee_amount) values ('cart-test-pay', 'Cart test pay', 'published', true, 4999) returning id`);
      const cart = items(["program", tp]);
      await as("authenticated", co2);
      await rejects(() => db.query("select cart_checkout_test($1, $2::jsonb)", [co2, cart]), "a student cannot call the test payment from the browser", "42501");
      await rejects(() => db.query("select cart_grant($1::jsonb, '', true)", [cart]), "nor the grant behind it", "42501");
      await as("anon");
      await rejects(() => db.query("select cart_checkout_test($1, $2::jsonb)", [co2, cart]), "nor can a visitor", "42501");
      await as("service_role");
      const paid = (await db.query("select cart_checkout_test($1, $2::jsonb) r", [co2, cart])).rows[0].r;
      await db.exec("reset role");
      const row = await one(`select source, amount from enrollments where program_id = '${tp}' and user_id = '${co2}'`);
      ok(paid.granted === 1 && row.source === "test" && row.amount === 4999, "the server's test payment gives access and records it as a test payment");
      await db.query("delete from enrollments where program_id = $1", [tp]);
    }
    {
      const again = await id1(`insert into programs (slug, title, status, is_paid, fee_amount) values ('cart-again', 'Cart again', 'published', true, 300) returning id`);
      await db.exec(`update coupons set max_uses = null where code = 'FULLFREE'`);
      await as("authenticated", co);
      ok((await quote(items(["program", again]), "FULLFREE")).coupon_error === "invalid", "the same student cannot use a code twice");
      await as("authenticated", co2);
      ok((await quote(items(["program", again]), "FULLFREE")).total === 0, "another student still can");
      await db.exec("reset role");
      const early = await id1(`insert into events (slug, title, status, phase, capacity, starts_at) values ('cart-early', 'Cart early', 'published', 'registration_open', 1, '2099-01-01') returning id`);
      await db.query(`insert into event_registrations (event_id, event_title, name, email, phone) select $1, 'Cart early', 'Early', email, '' from profiles where id = $2`, [early, co2]);
      await as("authenticated", co2);
      ok((await quote(items(["event", early]))).lines[0].status === "ok", "a free seat booked before signing up can be claimed, even when the event is now full");
      await db.query("select cart_checkout_free($1::jsonb, '')", [JSON.stringify([{ kind: "event", id: early.toUpperCase() }])]);
      await db.exec("reset role");
      const seats = (await db.query("select user_id from event_registrations where event_id = $1", [early])).rows;
      ok(seats.length === 1 && seats[0].user_id === co2, "claiming it links the existing seat to the account instead of taking another");
    }
    await db.query("update events set capacity = 1 where id = $1", [cEv]);
    await as("authenticated", co2);
    ok((await quote(items(["event", cEv]))).lines[0].status === "full", "an event with no seats left shows as full");

    await db.exec("reset role");
    await db.query(`insert into program_content (program_id, lessons) values ($1, $2::jsonb), ($3, $2::jsonb)`, [cPaid, JSON.stringify([{ id: "a", title: "Open one", video_url: "https://youtu.be/abcdefghijk", preview: true }, { id: "b", title: "Locked one", video_url: "https://youtu.be/secretsecre" }]), cDraft]);
    await as("anon");
    let pv = (await db.query("select preview_lessons($1) r", [cPaid])).rows[0].r;
    ok(pv.length === 1 && pv[0].title === "Open one" && !JSON.stringify(pv).includes("secret"), "visitors get only the lessons marked as free preview");
    pv = (await db.query("select preview_lessons($1) r", [cDraft])).rows[0].r;
    ok(pv.length === 0, "a draft program has no public preview");

    // archived things stay with their owners
    await db.exec("reset role");
    const aCert = await id1(`insert into certifications (slug, name, status) values ('kept-cert', 'Kept cert', 'archived') returning id`);
    await db.query("insert into enrollments (user_id, certification_id) values ($1, $2)", [co, aCert]);
    await db.query("update events set status = 'archived' where id = $1", [cEv]);
    await as("authenticated", co);
    ok((await sees(`select * from certifications where id = '${aCert}'`)) === 1, "an owner still sees an archived certification");
    ok((await sees(`select * from events where id = '${cEv}'`)) === 1, "a ticket holder still sees an archived event");
    await as("authenticated", co2);
    ok((await sees(`select * from certifications where id = '${aCert}'`)) === 0 && (await sees(`select * from events where id = '${cEv}'`)) === 0, "nobody else sees either of them");
  }

  await as("authenticated", nobody);
  await rejects(() => db.query("select attend_event($1)", [freeEv]), "a deactivated account cannot attend", "42501");
  await rejects(() => db.query("select enroll_free($1)", [free]), "a deactivated account cannot enroll", "42501");
  await rejects(() => db.query(`select update_my_profile('{"city":"x"}')`), "a deactivated account cannot edit its profile", "42501");

  await db.exec("reset role");
  const id = (await one(`insert into auth.users (email, raw_user_meta_data) values ('tagged@x.com', '{"interest_ids":["${ai}","not-a-tag"]}') returning id`)).id;
  ok((await one(`select interest_ids from profiles where id = '${id}'`)).interest_ids.join() === ai, "sign-up metadata sets interests, keeping only real tags");
}

ok(fails === 0, fails === 0 ? "ALL CHECKS PASSED" : `${fails} CHECK(S) FAILED`);
process.exit(fails ? 1 : 0);
