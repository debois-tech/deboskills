// Regression check for schema.sql: runs it on an in-memory Postgres (PGlite) with stubbed Supabase auth/storage, then proves the
// Row Level Security rules and the two atomic functions. Run with `npm run check:schema` after any change to the schema.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

const sql = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");
const db = new PGlite();
let fails = 0;
const ok = (c, m) => { console.log(`${c ? "PASS" : "FAIL"}  ${m}`); if (!c) fails++; };
const rejects = async (fn, m) => { try { await fn(); ok(false, `${m} (was allowed)`); } catch (e) { ok(true, `${m}  [${String(e.message).slice(0, 70)}]`); } };

await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}');
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
`);
await db.exec(sql);
ok(true, "schema.sql runs cleanly on an empty database");

const as = async (role, sub = "") => { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${sub}', false); set role ${role};`); };
const mk = async (email) => (await db.query(`insert into auth.users (email) values ('${email}') returning id`)).rows[0].id;
const admin = await mk("admin@x.com"), pm = await mk("pm@x.com"), cm = await mk("cm@x.com"), lm = await mk("lm@x.com"), nobody = await mk("nobody@x.com");
ok((await db.query("select count(*)::int n from profiles where is_active")).rows[0].n === 0, "new auth users get INACTIVE profiles");
await db.exec(`update profiles set is_active = true, role = 'super_admin' where id = '${admin}';
  update profiles set is_active = true, role = 'program_manager' where id = '${pm}';
  update profiles set is_active = true, role = 'content_manager' where id = '${cm}';
  update profiles set is_active = true, role = 'lead_manager' where id = '${lm}';`);

// ---- programs and the public ----
await as("authenticated", pm);
await db.exec(`insert into programs (slug, title, status) values ('pub', 'Published one', 'published'), ('draft', 'Draft one', 'draft');`);
const pubId = (await db.query("select id from programs where slug='pub'")).rows[0].id;
const rpc = `select replace_program_children('${pubId}',
  '[{"title":"M1","topics":["a","b"],"tools":["t"],"deliverable":"d"},{"title":"M2","topics":[],"tools":[]}]',
  '[{"start_date":"2027-01-12","mode":"hybrid","fee_text":"","status":"enrolling"},{"start_date":"","mode":"","status":"upcoming"}]',
  '[{"question":"Q1","answer":"A1","is_published":true},{"question":"Hidden","answer":"x","is_published":false}]')`;
await db.exec(rpc);
ok((await db.query(`select count(*)::int n from program_modules where program_id='${pubId}'`)).rows[0].n === 2, "program_manager can replace modules/batches/faqs");
await db.exec(rpc);
ok((await db.query(`select count(*)::int n from program_modules where program_id='${pubId}'`)).rows[0].n === 2, "replace is idempotent (no duplicates on re-save)");
const topics = (await db.query(`select topics, position from program_modules where program_id='${pubId}' order by position`)).rows;
ok(topics[0].topics.join() === "a,b" && topics[1].position === 1, "module topics array + order preserved");

await as("anon");
ok((await db.query("select count(*)::int n from programs")).rows[0].n === 1, "anon sees only the published program");
ok((await db.query("select count(*)::int n from program_modules")).rows[0].n === 2, "anon sees modules of a published program");
ok((await db.query("select count(*)::int n from faqs")).rows[0].n === 1, "anon sees only published FAQs (hidden one stays hidden)");
await rejects(() => db.query("select * from leads"), "anon cannot read leads");
await rejects(() => db.query("insert into leads (name,phone,phone_normalised,email,enquiry_type) values ('a','1','1','a@a','learner')"), "anon cannot insert a lead directly");
await rejects(() => db.query("insert into programs (slug,title) values ('x','x')"), "anon cannot create programs");
await rejects(() => db.query("select submit_lead('a','1','1','a@a',null,'learner','','','','','','','','')"), "anon cannot call submit_lead");

await as("authenticated", cm);
await db.query(`update programs set status = 'archived' where slug = 'draft'`);
ok((await db.query("select status from programs where slug='draft'")).rows[0].status === "archived", "content_manager can change publish status");
await rejects(() => db.query(`select replace_program_children('${pubId}','[{"title":"Z"}]','[]','[]')`), "content_manager cannot rewrite modules (RLS)");
await db.exec(`select replace_global_faqs('[{"question":"G1","answer":"A","is_published":true}]')`);
ok((await db.query("select count(*)::int n from faqs where program_id is null")).rows[0].n === 1, "content_manager can manage site-wide FAQs");

await as("authenticated", nobody);
ok((await db.query("select count(*)::int n from programs")).rows[0].n === 1, "an inactive user sees only what the public sees");
await rejects(() => db.query("select * from leads").then((r) => { if (r.rows.length === 0) throw new Error("empty"); }), "an inactive user cannot read leads");

// ---- leads ----
await as("service_role");
const submit = (phone, email, extra = "'pub'") => db.query(`select submit_lead('Asha', '${phone}', right(regexp_replace('${phone}','\\D','','g'),10), '${email}', ${extra}, 'learner', 'Org', 'hello', '/apply', 'google','cpc','spring','','') r`);
const r1 = (await submit("+91 98765 43210", "a@x.com")).rows[0].r;
const r2 = (await submit("09876543210", "b@x.com", "null")).rows[0].r;
ok(r1.is_new === true && r2.is_new === false && r1.lead_id === r2.lead_id, "same phone in two formats = one lead, second call is a repeat");
ok(r1.program_title === "Published one", "submit_lead resolves the program title");
await as("authenticated", lm);
ok((await db.query("select count(*)::int n from leads")).rows[0].n === 1, "exactly one lead row exists");
ok((await db.query("select count(*)::int n from lead_submissions")).rows[0].n === 2, "both submissions kept as history");
const lead = (await db.query("select * from leads")).rows[0];
ok(lead.email === "b@x.com" && lead.utm_source === "google" && lead.program_id !== null, "latest email kept, first-touch UTM kept, program not blanked by a repeat with no program");

await db.query(`update leads set status = 'lost'`);
await as("service_role");
await submit("9876543210", "b@x.com", "null");
await as("authenticated", lm);
ok((await db.query("select status from leads")).rows[0].status === "new", "a repeat enquiry reopens a lost lead");
await db.query(`insert into lead_notes (lead_id, author_id, body) values ('${lead.id}', '${lm}', 'called')`);
await rejects(() => db.query(`insert into lead_notes (lead_id, author_id, body) values ('${lead.id}', '${admin}', 'forged author')`), "a note cannot be written in someone else's name");
await as("authenticated", pm);
await rejects(() => db.query("select * from leads").then((r) => { if (r.rows.length === 0) throw new Error("empty"); }), "program_manager cannot read leads");
await as("authenticated", cm);
await rejects(() => db.query("update profiles set role = 'super_admin' where id = '" + cm + "'").then((r) => { if (r.affectedRows === 0) throw new Error("0 rows"); }), "content_manager cannot promote themselves");

ok(fails === 0, fails === 0 ? "ALL CHECKS PASSED" : `${fails} CHECK(S) FAILED`);
process.exit(fails ? 1 : 0);
