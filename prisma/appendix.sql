-- =====================================================================================================================
-- Hand-written part of the schema: everything Prisma cannot express. `npm run migrate:new` copies this whole file
-- into each new migration after the generated CREATE/ALTER statements, and `npm run schema:sql` appends it to the reference schema.sql.
-- It is written to be RE-RUNNABLE: functions use create or replace, policies are dropped before they are created, grants and
-- bucket rows are upserts. Keep it that way, because every migration replays it.
-- (Changing the RETURN TYPE or parameter list of a function needs an explicit drop in that migration.)
-- =====================================================================================================================

-- ---------- 1. Link profiles to Supabase Auth ----------
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_id_fkey') then
    alter table public.profiles
      add constraint profiles_id_fkey foreign key (id) references auth.users (id) on delete cascade;
  end if;
end $$;

-- A new auth user gets an INACTIVE profile. It cannot see or change anything until a Super Admin activates it and sets a role.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- 2. updated_at ----------
create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists programs_updated_at on public.programs;
create trigger programs_updated_at before update on public.programs for each row execute function public.set_updated_at();
drop trigger if exists certifications_updated_at on public.certifications;
create trigger certifications_updated_at before update on public.certifications for each row execute function public.set_updated_at();
drop trigger if exists leads_updated_at on public.leads;
create trigger leads_updated_at before update on public.leads for each row execute function public.set_updated_at();

-- ---------- 3. Current admin role (SECURITY DEFINER so policies on profiles cannot recurse) ----------
-- Roles: super_admin, content_manager, admissions_manager, counsellor, event_manager. NULL = not an active admin.
create or replace function public.app_role() returns text
language sql stable security definer set search_path = public as $$
  select role::text from public.profiles where id = auth.uid() and is_active
$$;
revoke all on function public.app_role() from public;
grant execute on function public.app_role() to anon, authenticated, service_role;

-- Role sets, defined ONCE here and mirrored by the ACCESS map in src/lib/admin/access.ts (a unit test compares the two).
-- Policies below call these helpers instead of repeating role lists.
create or replace function public.is_staff() returns boolean language sql stable as $$ select public.app_role() is not null $$;
create or replace function public.is_super_admin() returns boolean language sql stable as $$ select coalesce(public.app_role() = 'super_admin', false) $$;
create or replace function public.can_edit_content() returns boolean language sql stable as $$ select coalesce(public.app_role() in ('super_admin', 'content_manager'), false) $$;
create or replace function public.can_use_media() returns boolean language sql stable as $$ select coalesce(public.app_role() in ('super_admin', 'content_manager', 'event_manager'), false) $$;
create or replace function public.can_see_all_leads() returns boolean language sql stable as $$ select coalesce(public.app_role() in ('super_admin', 'admissions_manager'), false) $$;
revoke all on function public.is_staff(), public.is_super_admin(), public.can_edit_content(), public.can_use_media(), public.can_see_all_leads() from public;
grant execute on function public.is_staff(), public.is_super_admin(), public.can_edit_content(), public.can_use_media(), public.can_see_all_leads() to anon, authenticated, service_role;

-- ---------- 4. Grants (the outer gate; Row Level Security below is the inner one) ----------
grant usage on schema public to anon, authenticated, service_role;
-- Supabase gives anon every privilege on new tables by default. Take that back (now and for future tables), then grant only what is needed.
revoke all on all tables in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;
grant select on public.programs, public.program_modules, public.batches, public.faqs, public.program_categories,
  public.certification_providers, public.certifications, public.program_certifications to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
-- Prisma's migration history is not app data. Supabase's default grants would let any signed-in user read and rewrite it; take them back
-- (the owner role that runs `prisma migrate deploy` is unaffected). Guarded so it is a no-op where the table does not exist yet.
do $$ begin
  if to_regclass('public._prisma_migrations') is not null then
    revoke all on table public._prisma_migrations from anon, authenticated;
  end if;
end $$;

-- ---------- 5. Row Level Security ----------
-- Policies are permissive and OR together, so a policy that was renamed or removed from this file would otherwise stay live.
-- Drop every policy on public tables first; every one that should exist is recreated below.
do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public' loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- Every table in public gets Row Level Security, so a new table can never ship open. Policies below then grant what is allowed.
do $$ declare r record; begin
  for r in select tablename from pg_tables where schemaname = 'public' and tablename <> '_prisma_migrations' loop
    execute format('alter table public.%I enable row level security', r.tablename);
  end loop;
end $$;

-- profiles: you can read your own row; Super Admin and Admissions Manager can list people (to assign leads); only Super Admin edits.
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.can_see_all_leads());
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- programs: the public sees published ones; every active admin can read everything (leads and events point at programs).
-- Content Manager (and Super Admin) create, edit and delete.
drop policy if exists programs_read on public.programs;
create policy programs_read on public.programs for select to anon, authenticated
  using (status = 'published' or public.is_staff());
drop policy if exists programs_insert on public.programs;
create policy programs_insert on public.programs for insert to authenticated
  with check (public.can_edit_content());
drop policy if exists programs_update on public.programs;
create policy programs_update on public.programs for update to authenticated
  using (public.can_edit_content())
  with check (public.can_edit_content());
drop policy if exists programs_delete on public.programs;
create policy programs_delete on public.programs for delete to authenticated
  using (public.can_edit_content());

-- modules and batches: visible whenever their program is visible (the subquery is itself filtered by programs_read).
drop policy if exists modules_read on public.program_modules;
create policy modules_read on public.program_modules for select to anon, authenticated
  using (exists (select 1 from public.programs p where p.id = program_id));
drop policy if exists modules_write on public.program_modules;
create policy modules_write on public.program_modules for all to authenticated
  using (public.can_edit_content())
  with check (public.can_edit_content());

drop policy if exists batches_read on public.batches;
create policy batches_read on public.batches for select to anon, authenticated
  using (exists (select 1 from public.programs p where p.id = program_id) and (is_published or public.is_staff()));
drop policy if exists batches_write on public.batches;
create policy batches_write on public.batches for all to authenticated
  using (public.can_edit_content())
  with check (public.can_edit_content());

-- faqs: the public sees published FAQs (site-wide, or on a visible program); content staff manage them.
drop policy if exists faqs_read on public.faqs;
create policy faqs_read on public.faqs for select to anon, authenticated
  using (
    (is_published
      and (program_id is null or exists (select 1 from public.programs p where p.id = program_id))
      and (certification_id is null or exists (select 1 from public.certifications c where c.id = certification_id)))
    or public.can_edit_content()
  );
drop policy if exists faqs_write on public.faqs;
create policy faqs_write on public.faqs for all to authenticated
  using (public.can_edit_content())
  with check (public.can_edit_content());

-- categories: public read (the programs page filters by them); content staff manage them.
drop policy if exists categories_read on public.program_categories;
create policy categories_read on public.program_categories for select to anon, authenticated using (true);
drop policy if exists categories_write on public.program_categories;
create policy categories_write on public.program_categories for all to authenticated
  using (public.can_edit_content())
  with check (public.can_edit_content());

-- certification providers: public read; content staff manage.
drop policy if exists providers_read on public.certification_providers;
create policy providers_read on public.certification_providers for select to anon, authenticated using (true);
drop policy if exists providers_write on public.certification_providers;
create policy providers_write on public.certification_providers for all to authenticated
  using (public.can_edit_content())
  with check (public.can_edit_content());

-- certifications: the public sees published ones; every active admin can read all (enquiries point at them).
drop policy if exists certifications_read on public.certifications;
create policy certifications_read on public.certifications for select to anon, authenticated
  using (status = 'published' or public.is_staff());
drop policy if exists certifications_write on public.certifications;
create policy certifications_write on public.certifications for all to authenticated
  using (public.can_edit_content())
  with check (public.can_edit_content());

-- program <-> certification links: visible when both ends are visible to the caller.
drop policy if exists program_certs_read on public.program_certifications;
create policy program_certs_read on public.program_certifications for select to anon, authenticated
  using (exists (select 1 from public.programs p where p.id = program_id) and exists (select 1 from public.certifications c where c.id = certification_id));
drop policy if exists program_certs_write on public.program_certifications;
create policy program_certs_write on public.program_certifications for all to authenticated
  using (public.can_edit_content())
  with check (public.can_edit_content());

-- media library rows: only the staff who may upload (the files themselves are public, see section 8).
drop policy if exists media_all on public.media_assets;
create policy media_all on public.media_assets for all to authenticated
  using (public.can_use_media())
  with check (public.can_use_media());

-- activity log: any active admin may append a row in their own name; only Super Admin reads. Nobody edits or deletes.
drop policy if exists activity_insert on public.activity_logs;
create policy activity_insert on public.activity_logs for insert to authenticated
  with check (public.is_staff() and actor_id = auth.uid());
drop policy if exists activity_read on public.activity_logs;
create policy activity_read on public.activity_logs for select to authenticated
  using (public.is_super_admin());

-- leads, submissions, notes: no public access at all. The website inserts through submit_lead() with the service-role key.
-- Super Admin and Admissions Manager see every lead. A Counsellor sees only leads assigned to them, and cannot hand them to someone else.
drop policy if exists leads_read on public.leads;
create policy leads_read on public.leads for select to authenticated
  using (public.can_see_all_leads() or (public.app_role() = 'counsellor' and assigned_to = auth.uid()));
drop policy if exists leads_update on public.leads;
create policy leads_update on public.leads for update to authenticated
  using (public.can_see_all_leads() or (public.app_role() = 'counsellor' and assigned_to = auth.uid()))
  with check (public.can_see_all_leads() or (public.app_role() = 'counsellor' and assigned_to = auth.uid()));

-- A Counsellor may change only the status of a lead (plus the bookkeeping column updated_at). RLS cannot restrict columns,
-- so this trigger rejects any other change made by a counsellor, even through a direct API call.
create or replace function public.leads_counsellor_guard() returns trigger language plpgsql as $$
begin
  if public.app_role() = 'counsellor'
     and (to_jsonb(new) - 'status' - 'updated_at') is distinct from (to_jsonb(old) - 'status' - 'updated_at') then
    raise exception 'A counsellor can only change the status of a lead' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists leads_counsellor_guard on public.leads;
create trigger leads_counsellor_guard before update on public.leads for each row execute function public.leads_counsellor_guard();

drop policy if exists submissions_read on public.lead_submissions;
create policy submissions_read on public.lead_submissions for select to authenticated
  using (exists (select 1 from public.leads l where l.id = lead_id));

drop policy if exists notes_read on public.lead_notes;
create policy notes_read on public.lead_notes for select to authenticated
  using (exists (select 1 from public.leads l where l.id = lead_id));
drop policy if exists notes_insert on public.lead_notes;
create policy notes_insert on public.lead_notes for insert to authenticated
  with check (author_id = auth.uid() and exists (select 1 from public.leads l where l.id = lead_id));

-- ---------- 5b. (retired) ----------
-- A stand-alone batch_is_open() predicate was removed: a predicate alone is not race-free. The registration functions in Stage 2 check
-- seats and deadline inside the same statement that takes the seat. The TypeScript twin batchIsOpen() is for display only.
drop function if exists public.batch_is_open(public.batches);

-- ---------- 6. submit_lead(): the one door for public enquiries ----------
-- Takes ONE jsonb payload so adding a field never changes the function signature (no overloads left behind).
-- Atomic and race-free: one lead per phone_normalised; a repeat enquiry adds a lead_submissions row and refreshes the lead.
-- source and utm_* on the lead are first-touch and are never overwritten. A repeat from a lead marked not_interested or lost reopens it as new.
-- The program and certification titles are copied onto the lead and the submission, so history survives later edits and deletes.
drop function if exists public.submit_lead(text, text, text, text, text, public.enquiry_type, text, text, text, text, text, text, text, text);
create or replace function public.submit_lead(p jsonb) returns jsonb
language plpgsql as $$
declare
  v_program uuid; v_ptitle text := '';
  v_cert uuid; v_cname text := '';
  v_type public.enquiry_type := coalesce(nullif(p ->> 'enquiry_type', ''), 'enquiry')::public.enquiry_type;
  v_lead uuid; v_new boolean;
begin
  select id, title into v_program, v_ptitle from public.programs where slug = nullif(p ->> 'program_slug', '') and status = 'published' limit 1;
  select id, name into v_cert, v_cname from public.certifications where slug = nullif(p ->> 'certification_slug', '') and status = 'published' limit 1;
  v_ptitle := coalesce(v_ptitle, ''); v_cname := coalesce(v_cname, '');

  insert into public.leads (name, phone, phone_normalised, email, program_id, certification_id, program_title, certification_name, enquiry_type, source,
                            utm_source, utm_medium, utm_campaign, utm_term, utm_content, consent, consented_at)
  values (p ->> 'name', p ->> 'phone', p ->> 'phone_normalised', p ->> 'email', v_program, v_cert, v_ptitle, v_cname, v_type, coalesce(p ->> 'source', ''),
          coalesce(p ->> 'utm_source', ''), coalesce(p ->> 'utm_medium', ''), coalesce(p ->> 'utm_campaign', ''), coalesce(p ->> 'utm_term', ''), coalesce(p ->> 'utm_content', ''), true, now())
  on conflict (phone_normalised) do update set
    name = excluded.name,
    phone = excluded.phone,
    email = excluded.email,
    program_id = coalesce(excluded.program_id, public.leads.program_id),
    program_title = case when excluded.program_id is not null then excluded.program_title else public.leads.program_title end,
    certification_id = coalesce(excluded.certification_id, public.leads.certification_id),
    certification_name = case when excluded.certification_id is not null then excluded.certification_name else public.leads.certification_name end,
    enquiry_type = excluded.enquiry_type,
    status = case when public.leads.status in ('not_interested', 'lost') then 'new'::public.lead_status else public.leads.status end,
    consent = true,
    consented_at = now(),
    last_submitted_at = now()
  returning id, (xmax = 0) into v_lead, v_new;

  insert into public.lead_submissions (lead_id, enquiry_type, program_id, certification_id, program_title, certification_name, organization, message, source,
                                       utm_source, utm_medium, utm_campaign, utm_term, utm_content)
  values (v_lead, v_type, v_program, v_cert, v_ptitle, v_cname, coalesce(p ->> 'organization', ''), coalesce(p ->> 'message', ''), coalesce(p ->> 'source', ''),
          coalesce(p ->> 'utm_source', ''), coalesce(p ->> 'utm_medium', ''), coalesce(p ->> 'utm_campaign', ''), coalesce(p ->> 'utm_term', ''), coalesce(p ->> 'utm_content', ''));

  return jsonb_build_object('lead_id', v_lead, 'is_new', v_new, 'program_title', v_ptitle, 'certification_name', v_cname);
end $$;
revoke all on function public.submit_lead(jsonb) from public, anon, authenticated;
grant execute on function public.submit_lead(jsonb) to service_role;

-- ---------- 7. Saving a program or certification with its children, in ONE transaction ----------
-- One jsonb payload each, so the signature never changes. They run as the calling admin, so Row Level Security still decides who may change
-- what. If anything fails, nothing changes. (Batches have their own admin screen and are plain rows.)
drop function if exists public.replace_program_children(uuid, jsonb, jsonb, jsonb);
create or replace function public.save_program_children(p_program uuid, p jsonb) returns void language plpgsql as $$
begin
  delete from public.program_modules where program_id = p_program;
  insert into public.program_modules (program_id, position, title, topics, tools, deliverable)
  select p_program, (t.ord - 1)::int, t.m ->> 'title',
         coalesce(array(select jsonb_array_elements_text(t.m -> 'topics')), '{}'),
         coalesce(array(select jsonb_array_elements_text(t.m -> 'tools')), '{}'),
         coalesce(t.m ->> 'deliverable', '')
  from jsonb_array_elements(coalesce(p -> 'modules', '[]'::jsonb)) with ordinality as t(m, ord);

  delete from public.faqs where program_id = p_program;
  insert into public.faqs (program_id, question, answer, position, is_published)
  select p_program, t.f ->> 'question', coalesce(t.f ->> 'answer', ''), (t.ord - 1)::int, coalesce((t.f ->> 'is_published')::boolean, true)
  from jsonb_array_elements(coalesce(p -> 'faqs', '[]'::jsonb)) with ordinality as t(f, ord);

  delete from public.program_certifications where program_id = p_program;
  insert into public.program_certifications (program_id, certification_id, relationship)
  select distinct on (t.c ->> 'certification_id') p_program, (t.c ->> 'certification_id')::uuid, coalesce(nullif(t.c ->> 'relationship', ''), 'preparation')::public.cert_relationship
  from jsonb_array_elements(coalesce(p -> 'certifications', '[]'::jsonb)) as t(c);
end $$;
revoke all on function public.save_program_children(uuid, jsonb) from public, anon;
grant execute on function public.save_program_children(uuid, jsonb) to authenticated, service_role;

create or replace function public.save_certification_children(p_cert uuid, p jsonb) returns void language plpgsql as $$
begin
  delete from public.faqs where certification_id = p_cert;
  insert into public.faqs (certification_id, question, answer, position, is_published)
  select p_cert, t.f ->> 'question', coalesce(t.f ->> 'answer', ''), (t.ord - 1)::int, coalesce((t.f ->> 'is_published')::boolean, true)
  from jsonb_array_elements(coalesce(p -> 'faqs', '[]'::jsonb)) with ordinality as t(f, ord);
end $$;
revoke all on function public.save_certification_children(uuid, jsonb) from public, anon;
grant execute on function public.save_certification_children(uuid, jsonb) to authenticated, service_role;

-- Insert OR update ONE row from a jsonb object, touching only the columns present in the object. The caller says which (p_is_new), so a
-- stale form for a row deleted in another tab can never re-create it. Table names are allow-listed and column names come from the
-- catalog and are quoted, so the dynamic SQL cannot be steered; keys that are not columns are an error (a typo never saves silently).
-- Runs as the caller, so Row Level Security decides who may write. An update that matched nothing raises 42501.
drop function if exists public.upsert_row(text, uuid, jsonb);
create or replace function public.upsert_row(p_table text, p_id uuid, p_row jsonb, p_is_new boolean) returns void language plpgsql as $$
declare
  cols text; bad text; n bigint;
begin
  if p_table not in ('programs', 'certifications') then raise exception 'upsert_row: table not allowed' using errcode = '42501'; end if;
  if p_is_new is null then raise exception 'upsert_row: is_new must be true or false'; end if;
  if jsonb_typeof(p_row) is distinct from 'object' then raise exception 'upsert_row: row must be a JSON object'; end if;
  select string_agg(k, ', ') into bad from jsonb_object_keys(p_row) k
  where not exists (select 1 from pg_attribute a where a.attrelid = ('public.' || quote_ident(p_table))::regclass and a.attnum > 0 and not a.attisdropped and a.attname = k);
  if bad is not null then raise exception 'upsert_row: unknown column(s) %', bad using errcode = '42703'; end if;
  select string_agg(quote_ident(a.attname), ', ') into cols
  from pg_attribute a
  where a.attrelid = ('public.' || quote_ident(p_table))::regclass and a.attnum > 0 and not a.attisdropped
    and a.attname not in ('id', 'created_at', 'updated_at') and p_row ? a.attname;
  if cols is null then raise exception 'upsert_row: nothing to save'; end if;
  if p_is_new then
    execute format('insert into public.%I (id, %s) select $1, %s from jsonb_populate_record(null::public.%I, $2)', p_table, cols, cols, p_table) using p_id, p_row;
  else
    execute format('update public.%I set (%s) = (select %s from jsonb_populate_record(null::public.%I, $2)) where id = $1', p_table, cols, cols, p_table) using p_id, p_row;
    get diagnostics n = row_count;
    if n = 0 then raise exception 'not found or not allowed' using errcode = '42501'; end if;
  end if;
end $$;
revoke all on function public.upsert_row(text, uuid, jsonb, boolean) from public, anon;
grant execute on function public.upsert_row(text, uuid, jsonb, boolean) to authenticated, service_role;

-- A program and everything under it, atomically. p = { is_new, row: {...columns}, modules, faqs, certifications }.
create or replace function public.save_program(p_id uuid, p jsonb) returns uuid language plpgsql as $$
begin
  perform public.upsert_row('programs', p_id, p -> 'row', (p ->> 'is_new')::boolean);
  perform public.save_program_children(p_id, p);
  return p_id;
end $$;
revoke all on function public.save_program(uuid, jsonb) from public, anon;
grant execute on function public.save_program(uuid, jsonb) to authenticated, service_role;

-- A certification and its FAQs, atomically. p = { is_new, row: {...columns}, faqs }.
create or replace function public.save_certification(p_id uuid, p jsonb) returns uuid language plpgsql as $$
begin
  perform public.upsert_row('certifications', p_id, p -> 'row', (p ->> 'is_new')::boolean);
  perform public.save_certification_children(p_id, p);
  return p_id;
end $$;
revoke all on function public.save_certification(uuid, jsonb) from public, anon;
grant execute on function public.save_certification(uuid, jsonb) to authenticated, service_role;

-- A published certification must name its issuing provider. NOT VALID: enforced for every new write, without rescanning old rows.
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'certifications_published_needs_provider') then
    alter table public.certifications add constraint certifications_published_needs_provider
      check (status <> 'published' or provider_id is not null) not valid;
  end if;
end $$;

-- Site-wide FAQs (no program, no certification).
create or replace function public.replace_global_faqs(p_faqs jsonb) returns void language plpgsql as $$
begin
  delete from public.faqs where program_id is null and certification_id is null;
  insert into public.faqs (program_id, question, answer, position, is_published)
  select null, t.f ->> 'question', coalesce(t.f ->> 'answer', ''), (t.ord - 1)::int, coalesce((t.f ->> 'is_published')::boolean, true)
  from jsonb_array_elements(coalesce(p_faqs, '[]'::jsonb)) with ordinality as t(f, ord);
end $$;
revoke all on function public.replace_global_faqs(jsonb) from public, anon;
grant execute on function public.replace_global_faqs(jsonb) to authenticated, service_role;

-- ---------- 8. Storage ----------
-- `media`: the shared public image library (images only, 2 MB). Staff who manage content or events may write.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp'];

drop policy if exists "media is public" on storage.objects;
create policy "media is public" on storage.objects for select using (bucket_id = 'media');
drop policy if exists "media staff upload" on storage.objects;
create policy "media staff upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.can_use_media());
drop policy if exists "media staff replace" on storage.objects;
create policy "media staff replace" on storage.objects for update to authenticated
  using (bucket_id = 'media' and public.can_use_media());
drop policy if exists "media staff delete" on storage.objects;
create policy "media staff delete" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.can_use_media());

-- `resumes`: PRIVATE, PDF only, 4 MB. No policy is created for anon or authenticated, so only the server (service-role key) can
-- write to it. Stage 2 adds a read policy for the admissions roles so admins can open files through short-lived signed links.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('resumes', 'resumes', false, 4194304, array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 4194304, allowed_mime_types = array['application/pdf'];

-- ---------- 9. First Super Admin ----------
-- Done by hand once: see scripts/first-admin.sql.
