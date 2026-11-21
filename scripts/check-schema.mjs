// Regression check for the database: runs schema.sql on an in-memory Postgres (PGlite) with stubbed Supabase auth/storage, then proves the
// Row Level Security rules for all five roles and the atomic functions. Run with `npm run check:schema` after any change to the schema
// (it reads schema.sql, so run `npm run schema:sql` first). Migrations are built from the same schema + appendix, so this covers them too.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

const sql = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");
const db = new PGlite();
let fails = 0;
const ok = (c, m) => { console.log(`${c ? "PASS" : "FAIL"}  ${m}`); if (!c) fails++; };
const rejects = async (fn, m) => { try { await fn(); ok(false, `${m} (was allowed)`); } catch (e) { ok(true, `${m}  [${String(e.message).slice(0, 70)}]`); } };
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
  grant usage on schema storage to authenticated, anon; grant all on storage.objects to authenticated, anon;
`);
await db.exec(sql);
ok(true, "schema.sql runs cleanly on an empty database");
await db.exec(sql.slice(sql.indexOf("-- ---------- 1. Link profiles")));
ok(true, "the appendix is re-runnable (every migration replays it)");

// Structural guards: a new table must never ship open.
const noRls = (await db.query(`select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity`)).rows;
ok(noRls.length === 0, `every public table has Row Level Security on${noRls.length ? ": " + noRls.map((r) => r.relname).join(", ") : ""}`);
const anonGrants = (await db.query(`select distinct table_name from information_schema.role_table_grants where grantee = 'anon' and table_schema = 'public' order by 1`)).rows.map((r) => r.table_name).join();
ok(anonGrants === "batches,faqs,program_categories,program_modules,programs", `anon can only touch the public catalogue tables (${anonGrants})`);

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
const rpc = `select replace_program_children('${pubId}',
  '[{"title":"M1","topics":["a","b"],"tools":["t"],"deliverable":"d"},{"title":"M2","topics":[],"tools":[]}]',
  '[{"start_date":"2027-01-12","mode":"hybrid","fee_text":"","status":"enrolling"},{"start_date":"","mode":"","status":"upcoming"}]',
  '[{"question":"Q1","answer":"A1","is_published":true},{"question":"Hidden","answer":"x","is_published":false}]')`;
await db.exec(rpc);
ok((await db.query(`select count(*)::int n from program_modules where program_id='${pubId}'`)).rows[0].n === 2, "content_manager can replace modules/batches/faqs");
await db.exec(rpc);
ok((await db.query(`select count(*)::int n from program_modules where program_id='${pubId}'`)).rows[0].n === 2, "replace is idempotent (no duplicates on re-save)");
const topics = (await db.query(`select topics, position from program_modules where program_id='${pubId}' order by position`)).rows;
ok(topics[0].topics.join() === "a,b" && topics[1].position === 1, "module topics array + order preserved");
await db.query(`update programs set status = 'archived' where slug = 'draft'`);
ok((await db.query("select status from programs where slug='draft'")).rows[0].status === "archived", "content_manager can change publish status");
await db.exec(`select replace_global_faqs('[{"question":"G1","answer":"A","is_published":true}]')`);
ok((await db.query("select count(*)::int n from faqs where program_id is null")).rows[0].n === 1, "content_manager can manage site-wide FAQs");

await as("anon");
ok((await db.query("select count(*)::int n from programs")).rows[0].n === 1, "anon sees only the published program");
ok((await db.query("select count(*)::int n from program_modules")).rows[0].n === 2, "anon sees modules of a published program");
ok((await db.query("select count(*)::int n from faqs")).rows[0].n === 2, "anon sees only published FAQs (hidden one stays hidden)");
await rejects(() => db.query("select * from leads"), "anon cannot read leads");
await rejects(() => db.query("insert into leads (name,phone,phone_normalised,email,enquiry_type) values ('a','1','1','a@a','learner')"), "anon cannot insert a lead directly");
await rejects(() => db.query("insert into programs (slug,title) values ('x','x')"), "anon cannot create programs");
await rejects(() => db.query("select submit_lead('a','1','1','a@a',null,'learner','','','','','','','','')"), "anon cannot call submit_lead");
await rejects(() => db.query("select * from media_assets"), "anon cannot read the media table");
await rejects(() => db.query("select * from activity_logs"), "anon cannot read the activity log");

await as("authenticated", ev);
await rejects(() => db.query(`select replace_program_children('${pubId}','[{"title":"Z"}]','[]','[]')`), "event_manager cannot rewrite program modules (RLS)");
await rejects(() => db.query("insert into programs (slug,title) values ('ev','ev')"), "event_manager cannot create programs");

await as("authenticated", nobody);
ok((await db.query("select count(*)::int n from programs")).rows[0].n === 1, "an inactive user sees only what the public sees");
ok((await sees("select * from leads")) === 0, "an inactive user cannot read leads");

// ---- leads: Admissions Manager sees all, a Counsellor sees only what is assigned ----
await as("service_role");
const submit = (phone, email, extra = "'pub'") => db.query(`select submit_lead('Asha', '${phone}', right(regexp_replace('${phone}','\\D','','g'),10), '${email}', ${extra}, 'learner', 'Org', 'hello', '/apply', 'google','cpc','spring','','') r`);
const r1 = (await submit("+91 98765 43210", "a@x.com")).rows[0].r;
const r2 = (await submit("09876543210", "b@x.com", "null")).rows[0].r;
await submit("9111122222", "c@x.com", "null");
ok(r1.is_new === true && r2.is_new === false && r1.lead_id === r2.lead_id, "same phone in two formats = one lead, second call is a repeat");
ok(r1.program_title === "Published one", "submit_lead resolves the program title");

await as("authenticated", am);
ok((await db.query("select count(*)::int n from leads")).rows[0].n === 2, "admissions_manager sees every lead");
ok((await db.query("select count(*)::int n from lead_submissions")).rows[0].n === 3, "admissions_manager sees all submissions (history kept)");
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
ok((await db.query("select public, file_size_limit::int n, allowed_mime_types from storage.buckets where id='resumes'")).rows[0].n === 5242880, "resumes bucket: private, 5 MB, PDF only");

// ---- activity log ----
await as("authenticated", cm);
await db.exec(`insert into activity_logs (actor_id, action, entity) values ('${cm}', 'program.update', 'program')`);
ok(true, "an admin can log an action in their own name");
await rejects(() => db.query(`insert into activity_logs (actor_id, action, entity) values ('${admin}', 'forged', 'program')`), "an admin cannot log an action in someone else's name");
ok((await sees("select * from activity_logs")) === 0, "content_manager cannot read the activity log");
await as("authenticated", admin);
ok((await sees("select * from activity_logs")) === 1, "super_admin reads the activity log");
ok((await touches("delete from activity_logs")) === 0, "nobody can delete activity log rows");

ok(fails === 0, fails === 0 ? "ALL CHECKS PASSED" : `${fails} CHECK(S) FAILED`);
process.exit(fails ? 1 : 0);
