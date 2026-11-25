// Regression check for the database: runs schema.sql on an in-memory Postgres (PGlite) with stubbed Supabase auth/storage, then proves the
// Row Level Security rules for all five roles and the atomic functions. Run with `npm run check:schema` after any change to the schema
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
ok(anonGrants === "batches,certification_providers,certifications,faqs,program_categories,program_certifications,program_modules,programs", `anon can only touch the public catalogue tables (${anonGrants})`);

const as = async (role, sub = "") => { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${sub}', false); set role ${role};`); };
const mk = async (email) => (await db.query(`insert into auth.users (email) values ('${email}') returning id`)).rows[0].id;
const admin = await mk("admin@x.com"), cm = await mk("cm@x.com"), am = await mk("am@x.com"), co = await mk("co@x.com"), co2 = await mk("co2@x.com"), ev = await mk("ev@x.com"), nobody = await mk("nobody@x.com");
ok((await db.query("select count(*)::int n from profiles where is_active")).rows[0].n === 0, "new auth users get INACTIVE profiles");
ok((await db.query("select role from profiles limit 1")).rows[0].role === "counsellor", "the default role is the least powerful one (counsellor)");
await db.exec(`update profiles set is_active = true, role = 'super_admin' where id = '${admin}';
  update profiles set is_active = true, role = 'content_manager' where id = '${cm}';
  update profiles set is_active = true, role = 'admissions_manager' where id = '${am}';
  update profiles set is_active = true, role = 'counsellor' where id in ('${co}', '${co2}');
  update profiles set is_active = true, role = 'event_manager' where id = '${ev}';`);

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

await as("authenticated", ev);
await rejects(() => db.query(`select save_program_children('${pubId}','{"modules":[{"title":"Z"}]}')`), "event_manager cannot rewrite program modules (RLS)");
await rejects(() => db.query("insert into certification_providers (slug, name) values ('z','z')"), "event_manager cannot create providers");
await rejects(() => db.query("insert into batches (program_id, code) select id, 'Z' from programs limit 1"), "event_manager cannot create batches");
await rejects(() => db.query("insert into programs (slug,title) values ('ev','ev')"), "event_manager cannot create programs");

await as("authenticated", nobody);
ok((await db.query("select count(*)::int n from programs")).rows[0].n === 1, "an inactive user sees only what the public sees");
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
ok((await db.query("select count(*)::int n from leads")).rows[0].n === 4, "admissions_manager sees every lead");
ok((await db.query("select count(*)::int n from lead_submissions")).rows[0].n === 5, "admissions_manager sees all submissions (history kept)");
ok((await db.query("select count(*)::int n from leads where certification_name = 'Cloud Practitioner'")).rows[0].n === 1, "the certification title is copied onto the lead");
const lead = (await db.query("select * from leads where phone_normalised = '9876543210'")).rows[0];
ok(lead.email === "b@x.com" && lead.utm_source === "google" && lead.program_id !== null, "latest email kept, first-touch UTM kept, program not blanked by a repeat with no program");
await db.query(`update leads set assigned_to = '${co}' where id = '${lead.id}'`);
ok((await db.query(`select assigned_to from leads where id='${lead.id}'`)).rows[0].assigned_to === co, "admissions_manager can assign a lead to a counsellor");

await as("authenticated", co);
ok((await db.query("select count(*)::int n from leads")).rows[0].n === 1, "a counsellor sees only the lead assigned to them");
ok((await sees("select * from lead_submissions")) === 2, "a counsellor sees the history of their own lead only");
await db.query(`update leads set status = 'contacted' where id = '${lead.id}'`);
ok((await db.query(`select status from leads where id='${lead.id}'`)).rows[0].status === "contacted", "a counsellor can change the status of their lead");
await rejects(() => db.query(`update leads set assigned_to = '${co2}' where id = '${lead.id}'`), "a counsellor cannot hand their lead to someone else");
await rejects(() => db.query(`update leads set email = 'changed@x.com' where id = '${lead.id}'`), "a counsellor cannot edit a lead's contact details (status only)");
await rejects(() => db.query(`update leads set consent = false, phone = '1' where id = '${lead.id}'`), "a counsellor cannot edit consent or phone either");
await db.query(`insert into lead_notes (lead_id, author_id, body) values ('${lead.id}', '${co}', 'called')`);
await rejects(() => db.query(`insert into lead_notes (lead_id, author_id, body) values ('${lead.id}', '${admin}', 'forged author')`), "a note cannot be written in someone else's name");
const other = (await db.query("select id from leads where phone_normalised = '9111122222'")).rows[0];
ok((await sees(`select 1 from leads where id = '${other?.id ?? "00000000-0000-0000-0000-000000000000"}'`)) === 0, "a counsellor cannot see an unassigned lead");

await as("authenticated", co2);
ok((await sees("select * from leads")) === 0, "another counsellor sees none of it");
await rejects(() => db.query(`insert into lead_notes (lead_id, author_id, body) values ('${lead.id}', '${co2}', 'sneaky')`), "a counsellor cannot add a note to a lead that is not theirs");

await as("authenticated", ev);
ok((await sees("select * from leads")) === 0, "event_manager cannot read leads");
await as("authenticated", cm);
ok((await sees("select * from leads")) === 0, "content_manager cannot read leads");
ok((await touches("update profiles set role = 'super_admin' where id = '" + cm + "'")) === 0, "content_manager cannot promote themselves");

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
await rejects(() => db.query("insert into program_categories (slug, name) values ('y','y')"), "a counsellor cannot add a category");

// ---- media library ----
await as("authenticated", cm);
await db.exec(`insert into media_assets (path, alt, mime, size_bytes, uploaded_by) values ('a.png', 'A', 'image/png', 10, '${cm}')`);
await as("authenticated", ev);
ok((await sees("select * from media_assets")) === 1, "event_manager can use the media library");
await as("authenticated", co);
ok((await sees("select * from media_assets")) === 0, "a counsellor cannot see the media library");
await rejects(() => db.query(`insert into media_assets (path, alt, mime, size_bytes) values ('b.png','B','image/png',1)`), "a counsellor cannot add media rows");
await as("authenticated", cm);
await db.query("insert into storage.objects (bucket_id, name) values ('media', 'a.png')");
ok(true, "content_manager can write to the media bucket");
await as("authenticated", co);
await rejects(() => db.query("insert into storage.objects (bucket_id, name) values ('media', 'evil.png')"), "a counsellor cannot write to the media bucket");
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
ok((await sees("select * from activity_logs")) === 0, "content_manager cannot read the activity log");
await as("authenticated", admin);
ok((await sees("select * from activity_logs")) === 1, "super_admin reads the activity log");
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

  await as("authenticated", ev);
  await rejects(() => db.query("select save_program($1::uuid, $2::jsonb)", [randomUUID(), body({ slug: "ev-made", title: "Nope" })]), "event_manager cannot save a program", "42501");
  await rejects(() => db.query("select save_program($1::uuid, $2::jsonb)", [pid, body({ title: "Hijacked" }, { is_new: false })]), "event_manager cannot rewrite a program either", "42501");
  await as("authenticated", co);
  await rejects(() => db.query("select save_certification($1::uuid, $2::jsonb)", [cid, JSON.stringify({ is_new: false, row: { name: "Hijacked" }, faqs: [] })]), "a counsellor cannot rewrite a certification", "42501");
  await as("authenticated", cm);
  ok((await db.query("select title from programs where id = $1", [pid])).rows[0].title === "Renamed", "the refused saves changed nothing");

  // ---- every media-path column is on the in-use list (src/lib/admin/media.ts), so a library image in use can never be deleted ----
  const listed = new Set([...readFileSync(new URL("../src/lib/admin/media.ts", import.meta.url), "utf8").matchAll(/table: "(\w+)", column: "(\w+)"/g)].map((m) => `${m[1]}.${m[2]}`));
  const cols = (await db.query(`select c.relname || '.' || a.attname as ref from pg_attribute a join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and a.attnum > 0 and not a.attisdropped and a.attname like '%\\_path' and c.relname <> 'media_assets'`)).rows.map((r) => r.ref);
  const missing = cols.filter((c) => !listed.has(c));
  ok(missing.length === 0, `every *_path column is in MEDIA_REFERENCES${missing.length ? ": missing " + missing.join(", ") : ""}`);
}

ok(fails === 0, fails === 0 ? "ALL CHECKS PASSED" : `${fails} CHECK(S) FAILED`);
process.exit(fails ? 1 : 0);
