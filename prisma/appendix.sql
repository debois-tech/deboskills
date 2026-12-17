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

-- A new auth user is a STUDENT (the column defaults). Only name, phone and interests are read from the sign-up metadata, which the visitor controls:
-- the role is never taken from it. `name` is what Google and GitHub send. Interests are kept only where they match a real tag.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, phone, interest_ids)
  values (new.id, coalesce(new.email, ''), left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 120), left(coalesce(new.raw_user_meta_data ->> 'phone', ''), 20),
          coalesce(array(select t.id from public.tags t
                         where jsonb_typeof(new.raw_user_meta_data -> 'interest_ids') = 'array' and (new.raw_user_meta_data -> 'interest_ids') ? t.id::text), '{}'))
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
drop trigger if exists events_updated_at on public.events;
create trigger events_updated_at before update on public.events for each row execute function public.set_updated_at();
drop trigger if exists internships_updated_at on public.internships;
create trigger internships_updated_at before update on public.internships for each row execute function public.set_updated_at();
drop trigger if exists internship_applications_updated_at on public.internship_applications;
create trigger internship_applications_updated_at before update on public.internship_applications for each row execute function public.set_updated_at();
drop trigger if exists applications_updated_at on public.applications;
create trigger applications_updated_at before update on public.applications for each row execute function public.set_updated_at();
drop trigger if exists leads_updated_at on public.leads;
create trigger leads_updated_at before update on public.leads for each row execute function public.set_updated_at();
drop trigger if exists mentors_updated_at on public.mentors;
create trigger mentors_updated_at before update on public.mentors for each row execute function public.set_updated_at();
drop trigger if exists testimonials_updated_at on public.testimonials;
create trigger testimonials_updated_at before update on public.testimonials for each row execute function public.set_updated_at();
drop trigger if exists student_projects_updated_at on public.student_projects;
create trigger student_projects_updated_at before update on public.student_projects for each row execute function public.set_updated_at();
drop trigger if exists site_settings_updated_at on public.site_settings;
create trigger site_settings_updated_at before update on public.site_settings for each row execute function public.set_updated_at();
drop trigger if exists pages_updated_at on public.pages;
create trigger pages_updated_at before update on public.pages for each row execute function public.set_updated_at();
drop trigger if exists seo_overrides_updated_at on public.seo_overrides;
create trigger seo_overrides_updated_at before update on public.seo_overrides for each row execute function public.set_updated_at();
drop trigger if exists form_settings_updated_at on public.form_settings;
create trigger form_settings_updated_at before update on public.form_settings for each row execute function public.set_updated_at();
drop trigger if exists homepage_sections_updated_at on public.homepage_sections;
create trigger homepage_sections_updated_at before update on public.homepage_sections for each row execute function public.set_updated_at();
drop trigger if exists homepage_drafts_updated_at on public.homepage_drafts;
create trigger homepage_drafts_updated_at before update on public.homepage_drafts for each row execute function public.set_updated_at();

-- ---------- 3. Current role (SECURITY DEFINER so policies on profiles cannot recurse) ----------
-- Roles: admin, student. NULL = signed out or deactivated. Anyone on the internet can become a student, so "signed in" grants nothing:
-- every staff permission goes through the helpers below, and every one of them means "active admin".
create or replace function public.app_role() returns text
language sql stable security definer set search_path = public as $$
  select role::text from public.profiles where id = auth.uid() and is_active
$$;
revoke all on function public.app_role() from public;
grant execute on function public.app_role() to anon, authenticated, service_role;

-- Defined ONCE here and mirrored by the ACCESS map in src/lib/admin/access.ts (a unit test compares the two).
-- Policies below call these helpers instead of repeating the role. They stay separate so one area can be opened up later without touching policies.
create or replace function public.is_staff() returns boolean language sql stable as $$ select coalesce(public.app_role() = 'admin', false) $$;
create or replace function public.is_super_admin() returns boolean language sql stable as $$ select coalesce(public.app_role() = 'admin', false) $$;
create or replace function public.can_edit_content() returns boolean language sql stable as $$ select coalesce(public.app_role() = 'admin', false) $$;
create or replace function public.can_use_media() returns boolean language sql stable as $$ select coalesce(public.app_role() = 'admin', false) $$;
create or replace function public.can_manage_events() returns boolean language sql stable as $$ select coalesce(public.app_role() = 'admin', false) $$;
create or replace function public.can_see_all_leads() returns boolean language sql stable as $$ select coalesce(public.app_role() = 'admin', false) $$;
revoke all on function public.is_staff(), public.is_super_admin(), public.can_edit_content(), public.can_use_media(), public.can_manage_events(), public.can_see_all_leads() from public;
grant execute on function public.is_staff(), public.is_super_admin(), public.can_edit_content(), public.can_use_media(), public.can_manage_events(), public.can_see_all_leads() to anon, authenticated, service_role;

-- ---------- 4. Grants (the outer gate; Row Level Security below is the inner one) ----------
grant usage on schema public to anon, authenticated, service_role;
-- Supabase gives anon every privilege on new tables by default. Take that back (now and for future tables), then grant only what is needed.
revoke all on all tables in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;
grant select on public.programs, public.program_modules, public.batches, public.faqs, public.program_categories,
  public.certification_providers, public.certifications, public.program_certifications, public.internships, public.events, public.event_speakers, public.event_resources,
  public.mentors, public.program_mentors, public.testimonials, public.student_projects,
  public.site_settings, public.nav_items, public.pages, public.seo_overrides, public.homepage_sections, public.tags to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
-- "authenticated" includes every student, and Row Level Security does not apply to TRUNCATE, so take back what Supabase grants by default.
revoke truncate, references, trigger on all tables in schema public from authenticated;
alter default privileges in schema public revoke truncate, references, trigger on tables from authenticated;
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

-- profiles: you can read your own row; admins list and edit people. A student cannot update their row, so they cannot change their role.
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
-- A FAQ belongs to at most one parent (program, certification, internship or event). Without this an event manager could attach an FAQ to a program page.
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'faqs_one_parent') then
    alter table public.faqs add constraint faqs_one_parent check (num_nonnulls(program_id, certification_id, internship_id, event_id) <= 1) not valid;
  end if;
  alter table public.faqs validate constraint faqs_one_parent;
end $$;
drop policy if exists faqs_read on public.faqs;
create policy faqs_read on public.faqs for select to anon, authenticated
  using (
    (is_published
      and (program_id is null or exists (select 1 from public.programs p where p.id = program_id))
      and (certification_id is null or exists (select 1 from public.certifications c where c.id = certification_id))
      and (internship_id is null or exists (select 1 from public.internships i where i.id = internship_id))
      and (event_id is null or exists (select 1 from public.events e where e.id = event_id)))
    or public.can_edit_content()
    or (public.can_manage_events() and event_id is not null and program_id is null and certification_id is null and internship_id is null)
  );
drop policy if exists faqs_write on public.faqs;
create policy faqs_write on public.faqs for all to authenticated
  using (public.can_edit_content() or (public.can_manage_events() and event_id is not null and program_id is null and certification_id is null and internship_id is null))
  with check (public.can_edit_content() or (public.can_manage_events() and event_id is not null and program_id is null and certification_id is null and internship_id is null));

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

-- leads, submissions, notes: admins only. The website inserts through submit_lead() with the service-role key.
drop policy if exists leads_read on public.leads;
create policy leads_read on public.leads for select to authenticated
  using (public.can_see_all_leads());
drop policy if exists leads_update on public.leads;
create policy leads_update on public.leads for update to authenticated
  using (public.can_see_all_leads())
  with check (public.can_see_all_leads());

-- Retired with the counsellor role.
drop trigger if exists leads_counsellor_guard on public.leads;
drop trigger if exists applications_counsellor_guard on public.applications;
drop function if exists public.leads_counsellor_guard();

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

-- ---------- 5c. Applications ----------
-- Same shape as leads: admins only. Nobody inserts directly: submit_application() is the one door.
drop policy if exists applications_read on public.applications;
create policy applications_read on public.applications for select to authenticated
  using (public.can_see_all_leads());
drop policy if exists applications_update on public.applications;
create policy applications_update on public.applications for update to authenticated
  using (public.can_see_all_leads())
  with check (public.can_see_all_leads());

-- History: visible wherever the application is visible. Notes are added by staff in their own name; status and counsellor changes are
-- written by the trigger below (so a direct API call cannot skip them).
drop policy if exists application_events_read on public.application_events;
create policy application_events_read on public.application_events for select to authenticated
  using (exists (select 1 from public.applications a where a.id = application_id));
drop policy if exists application_events_insert on public.application_events;
create policy application_events_insert on public.application_events for insert to authenticated
  with check (kind = 'note' and actor_id = auth.uid() and exists (select 1 from public.applications a where a.id = application_id));

create or replace function public.applications_history() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status then
    insert into public.application_events (application_id, actor_id, kind, detail) values (new.id, auth.uid(), 'status', old.status::text || ' -> ' || new.status::text);
  end if;
  if new.assigned_to is distinct from old.assigned_to then
    insert into public.application_events (application_id, actor_id, kind, detail)
    values (new.id, auth.uid(), 'assign', coalesce((select full_name from public.profiles where id = new.assigned_to), 'unassigned'));
  end if;
  return new;
end $$;
drop trigger if exists applications_history on public.applications;
create trigger applications_history after update on public.applications for each row execute function public.applications_history();

-- submit_application(): the public application form. One jsonb payload. Reuses submit_lead() so the person also lands in the lead inbox
-- (one lead per phone, repeat applications add history there), then stores the application with the program and batch labels copied.
-- A preferred batch is kept only if it belongs to that program, is published and can still be joined; otherwise it is left blank (the
-- team follows up) so a stale page never blocks someone from applying.
create or replace function public.submit_application(p jsonb) returns jsonb language plpgsql as $$
declare
  v_lead jsonb; v_program uuid; v_ptitle text := ''; v_batch uuid; v_bcode text := ''; v_id uuid; v_dropped boolean;
begin
  v_lead := public.submit_lead(p || jsonb_build_object('enquiry_type', 'learner'));
  select id, title into v_program, v_ptitle from public.programs where slug = nullif(p ->> 'program_slug', '') and status = 'published' limit 1;
  v_ptitle := coalesce(v_ptitle, '');
  if v_program is not null and (p ->> 'batch_id') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    select b.id, coalesce(nullif(b.code, ''), 'Batch') into v_batch, v_bcode from public.batches b
    where b.id = (p ->> 'batch_id')::uuid and b.program_id = v_program and b.is_published and b.registration_open
      and b.status in ('upcoming', 'registration_open', 'filling_fast') and b.seats_available is distinct from 0
      and (b.registration_deadline is null or b.registration_deadline >= (now() at time zone 'Asia/Kolkata')::date);
  end if;
  v_dropped := nullif(p ->> 'batch_id', '') is not null and v_batch is null;
  -- The same person sending the same application again within 10 minutes (a double click, a retry) gets the existing one back.
  select id into v_id from public.applications
  where lead_id = (v_lead ->> 'lead_id')::uuid and program_id is not distinct from v_program and batch_id is not distinct from v_batch and created_at > now() - interval '10 minutes'
  order by created_at desc limit 1;
  if v_id is not null then
    return jsonb_build_object('application_id', v_id, 'lead_id', v_lead ->> 'lead_id', 'program_title', v_ptitle, 'batch_code', coalesce(v_bcode, ''), 'batch_dropped', v_dropped, 'duplicate', true);
  end if;
  insert into public.applications (lead_id, program_id, batch_id, program_title, batch_code, name, email, phone, college, education, message,
                                   source, utm_source, utm_medium, utm_campaign, utm_term, utm_content)
  values ((v_lead ->> 'lead_id')::uuid, v_program, v_batch, v_ptitle, coalesce(v_bcode, ''), p ->> 'name', p ->> 'email', p ->> 'phone',
          coalesce(p ->> 'organization', ''), coalesce(p ->> 'education', ''), coalesce(p ->> 'message', ''), coalesce(p ->> 'source', ''),
          coalesce(p ->> 'utm_source', ''), coalesce(p ->> 'utm_medium', ''), coalesce(p ->> 'utm_campaign', ''), coalesce(p ->> 'utm_term', ''), coalesce(p ->> 'utm_content', ''))
  returning id into v_id;
  return jsonb_build_object('application_id', v_id, 'lead_id', v_lead ->> 'lead_id', 'program_title', v_ptitle, 'batch_code', coalesce(v_bcode, ''), 'batch_dropped', v_dropped, 'duplicate', false);
end $$;
revoke all on function public.submit_application(jsonb) from public, anon, authenticated;
grant execute on function public.submit_application(jsonb) to service_role;

-- ---------- 5d. Internships ----------
-- The public sees published internships; every active admin can read all. Content staff manage them (the Final PRD gives internships to the content role).
drop policy if exists internships_read on public.internships;
create policy internships_read on public.internships for select to anon, authenticated using (status = 'published' or public.is_staff());
drop policy if exists internships_write on public.internships;
create policy internships_write on public.internships for all to authenticated using (public.can_edit_content()) with check (public.can_edit_content());

-- Internship applications hold personal details and a resume: Super Admin and Admissions Manager only (no counsellor, no content roles).
-- Nobody inserts directly: submit_internship_application() is the one door.
drop policy if exists internship_applications_read on public.internship_applications;
create policy internship_applications_read on public.internship_applications for select to authenticated using (public.can_see_all_leads());
drop policy if exists internship_applications_update on public.internship_applications;
create policy internship_applications_update on public.internship_applications for update to authenticated using (public.can_see_all_leads()) with check (public.can_see_all_leads());
drop policy if exists internship_applications_delete on public.internship_applications;
create policy internship_applications_delete on public.internship_applications for delete to authenticated using (public.can_see_all_leads());
-- One application per person per internship (compared case-insensitively on the email address).
create unique index if not exists internship_applications_once on public.internship_applications (internship_id, lower(email)) where internship_id is not null;
-- A resume file can belong to only one application.
create unique index if not exists internship_applications_resume_once on public.internship_applications (resume_path) where resume_path <> '';

-- Saving an internship with its FAQs, atomically (same shape as programs and certifications).
create or replace function public.save_internship_children(p_id uuid, p jsonb) returns void language plpgsql as $$
begin
  delete from public.faqs where internship_id = p_id;
  insert into public.faqs (internship_id, question, answer, position, is_published)
  select p_id, t.f ->> 'question', coalesce(t.f ->> 'answer', ''), (t.ord - 1)::int, coalesce((t.f ->> 'is_published')::boolean, true)
  from jsonb_array_elements(coalesce(p -> 'faqs', '[]'::jsonb)) with ordinality as t(f, ord);
end $$;
revoke all on function public.save_internship_children(uuid, jsonb) from public, anon;
grant execute on function public.save_internship_children(uuid, jsonb) to authenticated, service_role;

create or replace function public.save_internship(p_id uuid, p jsonb) returns uuid language plpgsql as $$
begin
  perform public.upsert_row('internships', p_id, p -> 'row', (p ->> 'is_new')::boolean);
  perform public.save_internship_children(p_id, p);
  return p_id;
end $$;
revoke all on function public.save_internship(uuid, jsonb) from public, anon;
grant execute on function public.save_internship(uuid, jsonb) to authenticated, service_role;

-- submit_internship_application(): the public internship form. Only a published internship that is Open and whose deadline (inclusive,
-- India time) has not passed takes applications; otherwise it raises 'closed'. A repeat from the same email raises 23505 (once per person).
create or replace function public.submit_internship_application(p jsonb) returns jsonb language plpgsql as $$
declare
  v_internship uuid; v_title text; v_id uuid;
begin
  select i.id, i.title into v_internship, v_title from public.internships i
  where i.slug = nullif(p ->> 'internship_slug', '') and i.status = 'published' and i.phase = 'open'
    and (i.application_deadline is null or i.application_deadline >= (now() at time zone 'Asia/Kolkata')::date);
  if v_internship is null then raise exception 'closed' using errcode = 'P0001'; end if;
  insert into public.internship_applications (internship_id, internship_title, name, email, phone, college, education, skills, resume_path, linkedin_url, github_url, message,
                                              source, utm_source, utm_medium, utm_campaign, utm_term, utm_content)
  values (v_internship, v_title, p ->> 'name', p ->> 'email', p ->> 'phone', coalesce(p ->> 'college', ''), coalesce(p ->> 'education', ''), coalesce(p ->> 'skills', ''),
          coalesce(p ->> 'resume_path', ''), coalesce(p ->> 'linkedin_url', ''), coalesce(p ->> 'github_url', ''), coalesce(p ->> 'message', ''),
          coalesce(p ->> 'source', ''), coalesce(p ->> 'utm_source', ''), coalesce(p ->> 'utm_medium', ''), coalesce(p ->> 'utm_campaign', ''), coalesce(p ->> 'utm_term', ''), coalesce(p ->> 'utm_content', ''))
  returning id into v_id;
  return jsonb_build_object('application_id', v_id, 'internship_title', v_title);
end $$;
revoke all on function public.submit_internship_application(jsonb) from public, anon, authenticated;
grant execute on function public.submit_internship_application(jsonb) to service_role;

-- Admissions staff read resumes through short-lived signed links created with their own session, and may delete a resume.
-- Uploads are made by the server only (signed upload URLs), so there is no insert policy for anyone.
drop policy if exists "resumes staff read" on storage.objects;
create policy "resumes staff read" on storage.objects for select to authenticated using (bucket_id = 'resumes' and public.can_see_all_leads());
drop policy if exists "resumes staff delete" on storage.objects;
create policy "resumes staff delete" on storage.objects for delete to authenticated using (bucket_id = 'resumes' and public.can_see_all_leads());

-- ---------- 5e. Events ----------
-- The public sees published events (and their speakers and resources); every active admin can read all. Super Admin and Event Manager manage them.
drop policy if exists events_read on public.events;
create policy events_read on public.events for select to anon, authenticated using (status = 'published' or public.is_staff());
drop policy if exists events_write on public.events;
create policy events_write on public.events for all to authenticated using (public.can_manage_events()) with check (public.can_manage_events());
drop policy if exists event_speakers_read on public.event_speakers;
create policy event_speakers_read on public.event_speakers for select to anon, authenticated using (exists (select 1 from public.events e where e.id = event_id));
drop policy if exists event_speakers_write on public.event_speakers;
create policy event_speakers_write on public.event_speakers for all to authenticated using (public.can_manage_events()) with check (public.can_manage_events());
drop policy if exists event_resources_read on public.event_resources;
create policy event_resources_read on public.event_resources for select to anon, authenticated using (exists (select 1 from public.events e where e.id = event_id));
drop policy if exists event_resources_write on public.event_resources;
create policy event_resources_write on public.event_resources for all to authenticated using (public.can_manage_events()) with check (public.can_manage_events());

-- Registrations hold personal details: admins read all, a student reads their own tickets. Nobody inserts directly: submit_event_registration()
-- is the one door (the public form calls it with the service key, the Attend button reaches it through attend_event()).
drop policy if exists event_registrations_read on public.event_registrations;
create policy event_registrations_read on public.event_registrations for select to authenticated
  using (public.can_manage_events() or (user_id = auth.uid() and public.app_role() is not null));
drop policy if exists event_registrations_update on public.event_registrations;
create policy event_registrations_update on public.event_registrations for update to authenticated using (public.can_manage_events()) with check (public.can_manage_events());
drop policy if exists event_registrations_delete on public.event_registrations;
create policy event_registrations_delete on public.event_registrations for delete to authenticated using (public.can_manage_events());
-- One registration per person per event (the email, compared case-insensitively).
-- Cancelled registrations do not hold the email, so a person who cancelled can register again.
drop index if exists public.event_registrations_once;
create unique index if not exists event_registrations_once on public.event_registrations (event_id, lower(email)) where event_id is not null and status <> 'cancelled';
-- Restoring a cancelled registration takes a seat again, so it takes the same lock as a new registration and refuses when the event is full.
create or replace function public.event_registrations_seat_guard() returns trigger language plpgsql security definer set search_path = public as $$
declare cap int; taken int;
begin
  if old.status = 'cancelled' and new.status <> 'cancelled' and new.event_id is not null then
    select capacity into cap from public.events where id = new.event_id for update;
    if cap is not null then
      select count(*) into taken from public.event_registrations where event_id = new.event_id and status <> 'cancelled' and id <> new.id;
      if taken >= cap then raise exception 'full' using errcode = 'P0001'; end if;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists event_registrations_seat_guard on public.event_registrations;
create trigger event_registrations_seat_guard before update of status on public.event_registrations for each row execute function public.event_registrations_seat_guard();
-- A resource link must be a web address (it is rendered as a link on the public page).
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'event_resources_url_http') then
    alter table public.event_resources add constraint event_resources_url_http check (url ~* '^https?://') not valid;
  end if;
end $$;

-- An event with its speakers, resources and FAQs, atomically. p = { is_new, row: {...columns}, speakers, resources, faqs }.
create or replace function public.save_event(p_id uuid, p jsonb) returns uuid language plpgsql as $$
begin
  perform public.upsert_row('events', p_id, p -> 'row', (p ->> 'is_new')::boolean);
  delete from public.event_speakers where event_id = p_id;
  insert into public.event_speakers (event_id, position, name, designation, bio)
  select p_id, (t.ord - 1)::int, t.s ->> 'name', coalesce(t.s ->> 'designation', ''), coalesce(t.s ->> 'bio', '')
  from jsonb_array_elements(coalesce(p -> 'speakers', '[]'::jsonb)) with ordinality as t(s, ord);
  delete from public.event_resources where event_id = p_id;
  insert into public.event_resources (event_id, position, title, url)
  select p_id, (t.ord - 1)::int, t.r ->> 'title', t.r ->> 'url'
  from jsonb_array_elements(coalesce(p -> 'resources', '[]'::jsonb)) with ordinality as t(r, ord);
  delete from public.faqs where event_id = p_id;
  insert into public.faqs (event_id, question, answer, position, is_published)
  select p_id, t.f ->> 'question', coalesce(t.f ->> 'answer', ''), (t.ord - 1)::int, coalesce((t.f ->> 'is_published')::boolean, true)
  from jsonb_array_elements(coalesce(p -> 'faqs', '[]'::jsonb)) with ordinality as t(f, ord);
  -- Touched only when the caller sends it.
  if p ? 'join_url' then
    insert into public.event_secrets (event_id, join_url) values (p_id, coalesce(p ->> 'join_url', ''))
    on conflict (event_id) do update set join_url = excluded.join_url;
  end if;
  return p_id;
end $$;
revoke all on function public.save_event(uuid, jsonb) from public, anon;
grant execute on function public.save_event(uuid, jsonb) to authenticated, service_role;

-- submit_event_registration(): the public registration form. The event row is LOCKED (for update) while seats are counted, so two people
-- can never take the last seat together. Raises 'closed' (not published, not in the Registration open phase, or past its deadline,
-- inclusive, India time) or 'full' (capacity reached, cancelled registrations do not count). A repeat from the same email raises 23505.
create or replace function public.submit_event_registration(p jsonb) returns jsonb language plpgsql as $$
declare
  e public.events%rowtype; v_taken int; v_id uuid;
begin
  select * into e from public.events where slug = nullif(p ->> 'event_slug', '') and status = 'published' for update;
  -- A paid event takes no registration here: a ticket for it comes only from a payment.
  if not found or e.phase <> 'registration_open' or e.is_paid
     or (e.registration_deadline is not null and e.registration_deadline < (now() at time zone 'Asia/Kolkata')::date)
     or (coalesce(e.ends_at, e.starts_at + interval '2 hours') is not null and coalesce(e.ends_at, e.starts_at + interval '2 hours') < now()) then
    raise exception 'closed' using errcode = 'P0001';
  end if;
  if e.capacity is not null then
    select count(*) into v_taken from public.event_registrations where event_id = e.id and status <> 'cancelled';
    if v_taken >= e.capacity then raise exception 'full' using errcode = 'P0001'; end if;
  end if;
  insert into public.event_registrations (event_id, event_title, name, email, phone, organization, source, utm_source, utm_medium, utm_campaign, utm_term, utm_content)
  values (e.id, e.title, p ->> 'name', p ->> 'email', p ->> 'phone', coalesce(p ->> 'organization', ''), coalesce(p ->> 'source', ''),
          coalesce(p ->> 'utm_source', ''), coalesce(p ->> 'utm_medium', ''), coalesce(p ->> 'utm_campaign', ''), coalesce(p ->> 'utm_term', ''), coalesce(p ->> 'utm_content', ''))
  returning id into v_id;
  return jsonb_build_object('registration_id', v_id, 'event_title', e.title, 'starts_at', e.starts_at, 'venue', e.venue);
end $$;
revoke all on function public.submit_event_registration(jsonb) from public, anon, authenticated;
grant execute on function public.submit_event_registration(jsonb) to service_role;

-- ---------- 5f. Mentors, student stories, student projects (Stage 3) ----------
-- The public sees published rows; every active admin can read all. Content staff (and Super Admin) manage them, as the Final PRD assigns
-- these modules to the content role. None of these tables holds anything private (no email, no phone).
drop policy if exists mentors_read on public.mentors;
create policy mentors_read on public.mentors for select to anon, authenticated using (status = 'published' or public.is_staff());
drop policy if exists mentors_write on public.mentors;
create policy mentors_write on public.mentors for all to authenticated using (public.can_edit_content()) with check (public.can_edit_content());
drop policy if exists testimonials_read on public.testimonials;
create policy testimonials_read on public.testimonials for select to anon, authenticated using (status = 'published' or public.is_staff());
drop policy if exists testimonials_write on public.testimonials;
create policy testimonials_write on public.testimonials for all to authenticated using (public.can_edit_content()) with check (public.can_edit_content());
drop policy if exists student_projects_read on public.student_projects;
create policy student_projects_read on public.student_projects for select to anon, authenticated using (status = 'published' or public.is_staff());
drop policy if exists student_projects_write on public.student_projects;
create policy student_projects_write on public.student_projects for all to authenticated using (public.can_edit_content()) with check (public.can_edit_content());
-- A mentor-to-program link is visible only when both ends are (each subquery is itself filtered by that table's read policy).
drop policy if exists program_mentors_read on public.program_mentors;
create policy program_mentors_read on public.program_mentors for select to anon, authenticated
  using (exists (select 1 from public.mentors m where m.id = mentor_id) and exists (select 1 from public.programs p where p.id = program_id));
drop policy if exists program_mentors_write on public.program_mentors;
create policy program_mentors_write on public.program_mentors for all to authenticated using (public.can_edit_content()) with check (public.can_edit_content());

-- Links are web addresses only, and a published story needs something to show. New tables, so these are validated from the start.
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'mentors_linkedin_http') then
    alter table public.mentors add constraint mentors_linkedin_http check (linkedin_url = '' or linkedin_url ~* '^https?://');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'testimonials_video_http') then
    alter table public.testimonials add constraint testimonials_video_http check (video_url = '' or video_url ~* '^https?://');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'testimonials_published_content') then
    alter table public.testimonials add constraint testimonials_published_content check (status <> 'published' or quote <> '' or video_url <> '');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'student_projects_urls_http') then
    alter table public.student_projects add constraint student_projects_urls_http check ((repo_url = '' or repo_url ~* '^https?://') and (live_url = '' or live_url ~* '^https?://'));
  end if;
end $$;

-- A mentor and the programs they teach, atomically. p = { is_new, row: {...columns}, programs: [program uuid, ...] }.
create or replace function public.save_mentor_children(p_id uuid, p jsonb) returns void language plpgsql as $$
begin
  delete from public.program_mentors where mentor_id = p_id;
  insert into public.program_mentors (program_id, mentor_id)
  select distinct (t.v #>> '{}')::uuid, p_id from jsonb_array_elements(coalesce(p -> 'programs', '[]'::jsonb)) as t(v);
end $$;
revoke all on function public.save_mentor_children(uuid, jsonb) from public, anon;
grant execute on function public.save_mentor_children(uuid, jsonb) to authenticated, service_role;

create or replace function public.save_mentor(p_id uuid, p jsonb) returns uuid language plpgsql as $$
begin
  perform public.upsert_row('mentors', p_id, p -> 'row', (p ->> 'is_new')::boolean);
  perform public.save_mentor_children(p_id, p);
  return p_id;
end $$;
revoke all on function public.save_mentor(uuid, jsonb) from public, anon;
grant execute on function public.save_mentor(uuid, jsonb) to authenticated, service_role;

-- Stories and projects have no child rows; these keep one call shape for every admin save. p = { is_new, row: {...columns} }.
create or replace function public.save_testimonial(p_id uuid, p jsonb) returns uuid language plpgsql as $$
begin
  perform public.upsert_row('testimonials', p_id, p -> 'row', (p ->> 'is_new')::boolean);
  return p_id;
end $$;
revoke all on function public.save_testimonial(uuid, jsonb) from public, anon;
grant execute on function public.save_testimonial(uuid, jsonb) to authenticated, service_role;

create or replace function public.save_student_project(p_id uuid, p jsonb) returns uuid language plpgsql as $$
begin
  perform public.upsert_row('student_projects', p_id, p -> 'row', (p ->> 'is_new')::boolean);
  return p_id;
end $$;
revoke all on function public.save_student_project(uuid, jsonb) from public, anon;
grant execute on function public.save_student_project(uuid, jsonb) to authenticated, service_role;

-- ---------- 5g. Site settings, navigation, pages, SEO, form settings, homepage (Stage 4) ----------
-- Everything the public site renders from here is readable by anyone, so none of it may hold a secret. Writers differ by table:
--   site_settings (contact, social, logo, integrations ids) and form_settings (who is emailed): Super Admin only.
--   nav_items, pages, seo_overrides, homepage_*: content staff (Super Admin and Content Manager).
-- homepage_drafts and form_settings have no anon grant and no anon policy at all.
drop policy if exists site_settings_read on public.site_settings;
create policy site_settings_read on public.site_settings for select to anon, authenticated using (true);
drop policy if exists site_settings_write on public.site_settings;
create policy site_settings_write on public.site_settings for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists nav_items_read on public.nav_items;
create policy nav_items_read on public.nav_items for select to anon, authenticated using (is_enabled or public.is_staff());
drop policy if exists nav_items_write on public.nav_items;
create policy nav_items_write on public.nav_items for all to authenticated using (public.can_edit_content()) with check (public.can_edit_content());

drop policy if exists pages_read on public.pages;
create policy pages_read on public.pages for select to anon, authenticated using (true);
drop policy if exists pages_write on public.pages;
create policy pages_write on public.pages for all to authenticated using (public.can_edit_content()) with check (public.can_edit_content());

drop policy if exists seo_overrides_read on public.seo_overrides;
create policy seo_overrides_read on public.seo_overrides for select to anon, authenticated using (true);
drop policy if exists seo_overrides_write on public.seo_overrides;
create policy seo_overrides_write on public.seo_overrides for all to authenticated using (public.can_edit_content()) with check (public.can_edit_content());

drop policy if exists form_settings_all on public.form_settings;
create policy form_settings_all on public.form_settings for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists homepage_sections_read on public.homepage_sections;
create policy homepage_sections_read on public.homepage_sections for select to anon, authenticated using (true);
drop policy if exists homepage_sections_write on public.homepage_sections;
create policy homepage_sections_write on public.homepage_sections for all to authenticated using (public.can_edit_content()) with check (public.can_edit_content());
drop policy if exists homepage_drafts_all on public.homepage_drafts;
create policy homepage_drafts_all on public.homepage_drafts for all to authenticated using (public.can_edit_content()) with check (public.can_edit_content());

-- Fixed key lists and safe links, validated from the start (all of these tables are new and empty).
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'site_settings_key_known') then
    alter table public.site_settings add constraint site_settings_key_known check (key in ('contact', 'social', 'branding', 'integrations') and jsonb_typeof(value) = 'object');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'nav_items_href_safe') then
    alter table public.nav_items add constraint nav_items_href_safe check (label <> '' and href ~ '^(/($|[^/])|https?://)');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'pages_slug_known') then
    alter table public.pages add constraint pages_slug_known check (slug in ('about', 'privacy-policy', 'terms'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'seo_overrides_path_shape') then
    alter table public.seo_overrides add constraint seo_overrides_path_shape check (path ~ '^/[a-z0-9/_-]*$');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'form_settings_key_known') then
    alter table public.form_settings add constraint form_settings_key_known check (form_key in ('lead', 'application', 'internship', 'event'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'homepage_sections_key_known') then
    alter table public.homepage_sections add constraint homepage_sections_key_known
      check (key in ('hero', 'trust', 'about', 'programs', 'certifications', 'why', 'internships', 'projects', 'stories', 'mentors', 'events', 'faqs', 'cta') and jsonb_typeof(content) = 'object');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'homepage_drafts_key_known') then
    alter table public.homepage_drafts add constraint homepage_drafts_key_known
      check (key in ('hero', 'trust', 'about', 'programs', 'certifications', 'why', 'internships', 'projects', 'stories', 'mentors', 'events', 'faqs', 'cta') and jsonb_typeof(content) = 'object');
  end if;
end $$;

-- The whole draft replaced in one call. p = { sections: [{ key, position, is_enabled, content, image_path }] }. Runs as the caller (Row Level Security decides).
create or replace function public.save_homepage_draft(p jsonb) returns void language plpgsql as $$
begin
  delete from public.homepage_drafts where true;
  insert into public.homepage_drafts (key, position, is_enabled, content, image_path)
  select t.s ->> 'key', coalesce((t.s ->> 'position')::int, 0), coalesce((t.s ->> 'is_enabled')::boolean, true), coalesce(t.s -> 'content', '{}'::jsonb), coalesce(t.s ->> 'image_path', '')
  from jsonb_array_elements(coalesce(p -> 'sections', '[]'::jsonb)) as t(s);
end $$;
revoke all on function public.save_homepage_draft(jsonb) from public, anon;
grant execute on function public.save_homepage_draft(jsonb) to authenticated, service_role;

-- Publish: the live homepage becomes a copy of the draft, all or nothing. The draft stays, so the editor still shows what is live.
create or replace function public.publish_homepage() returns void language plpgsql as $$
begin
  if not exists (select 1 from public.homepage_drafts) then raise exception 'there is no draft to publish' using errcode = 'P0002'; end if;
  delete from public.homepage_sections where true;
  insert into public.homepage_sections (key, position, is_enabled, content, image_path)
  select key, position, is_enabled, content, image_path from public.homepage_drafts;
end $$;
revoke all on function public.publish_homepage() from public, anon;
grant execute on function public.publish_homepage() to authenticated, service_role;

-- Throw the draft away; the editor then starts again from what is live.
create or replace function public.discard_homepage_draft() returns void language plpgsql as $$
begin
  delete from public.homepage_drafts where true;
end $$;
revoke all on function public.discard_homepage_draft() from public, anon;
grant execute on function public.discard_homepage_draft() to authenticated, service_role;

-- One menu area (the header, or the footer) replaced in one call. p = { area, items: [{ group_label, label, href, is_enabled }] }; the order of the list is the order shown.
create or replace function public.save_nav_items(p jsonb) returns void language plpgsql as $$
declare a public.nav_area := (p ->> 'area')::public.nav_area;
begin
  delete from public.nav_items where area = a;
  insert into public.nav_items (area, group_label, label, href, position, is_enabled)
  select a, coalesce(t.i ->> 'group_label', ''), t.i ->> 'label', t.i ->> 'href', (t.ord - 1)::int, coalesce((t.i ->> 'is_enabled')::boolean, true)
  from jsonb_array_elements(coalesce(p -> 'items', '[]'::jsonb)) with ordinality as t(i, ord);
end $$;
revoke all on function public.save_nav_items(jsonb) from public, anon;
grant execute on function public.save_nav_items(jsonb) to authenticated, service_role;

-- ---------- 5h. Shared rate limit (hardening) ----------
-- A counter per key and window, kept in the database so every server instance sees the same count (an in-memory limiter resets per instance).
-- Only the service role may call it; nobody can read the table (Row Level Security is on and there is no policy, and the grants are taken back).
revoke all on public.rate_limits from anon, authenticated;
create or replace function public.rate_limit_hit(p_key text, p_max int, p_window_seconds int) returns boolean language plpgsql security definer set search_path = public as $$
declare n int;
begin
  insert into public.rate_limits as r (key, window_start, hits) values (p_key, now(), 1)
  on conflict (key) do update set
    hits = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.hits + 1 end,
    window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning hits into n;
  -- Sweep stale counters now and then so the table stays small.
  if random() < 0.02 then delete from public.rate_limits where window_start < now() - interval '1 day'; end if;
  return n <= p_max;
end $$;
revoke all on function public.rate_limit_hit(text, int, int) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, int, int) to service_role;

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
  if p_table not in ('programs', 'certifications', 'internships', 'events', 'mentors', 'testimonials', 'student_projects') then raise exception 'upsert_row: table not allowed' using errcode = '42501'; end if;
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

-- A program and everything under it, atomically. p = { is_new, row: {...columns}, modules, faqs, certifications, content? }.
-- `content` = { lessons, booklet, links }, what enrolled students see. Touched only when the caller sends it.
create or replace function public.save_program(p_id uuid, p jsonb) returns uuid language plpgsql as $$
begin
  perform public.upsert_row('programs', p_id, p -> 'row', (p ->> 'is_new')::boolean);
  perform public.save_program_children(p_id, p);
  if p ? 'content' then
    insert into public.program_content (program_id, lessons, booklet, links)
    values (p_id, coalesce(p -> 'content' -> 'lessons', '[]'::jsonb), coalesce(p -> 'content' ->> 'booklet', ''), coalesce(p -> 'content' -> 'links', '[]'::jsonb))
    on conflict (program_id) do update set lessons = excluded.lessons, booklet = excluded.booklet, links = excluded.links;
  end if;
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
  delete from public.faqs where program_id is null and certification_id is null and internship_id is null and event_id is null;
  insert into public.faqs (program_id, question, answer, position, is_published)
  select null, t.f ->> 'question', coalesce(t.f ->> 'answer', ''), (t.ord - 1)::int, coalesce((t.f ->> 'is_published')::boolean, true)
  from jsonb_array_elements(coalesce(p_faqs, '[]'::jsonb)) with ordinality as t(f, ord);
end $$;
revoke all on function public.replace_global_faqs(jsonb) from public, anon;
grant execute on function public.replace_global_faqs(jsonb) to authenticated, service_role;

-- ---------- 7b. Students: tags, profile, enrollments, tickets ----------
-- Students never write these tables directly. Each thing they may change has its own SECURITY DEFINER function below, which acts only
-- on auth.uid() and only while that profile is active (app_role() is null for a deactivated account).
drop policy if exists tags_read on public.tags;
create policy tags_read on public.tags for select to anon, authenticated using (true);
drop policy if exists tags_write on public.tags;
create policy tags_write on public.tags for all to authenticated using (public.can_edit_content()) with check (public.can_edit_content());

drop policy if exists enrollments_read on public.enrollments;
create policy enrollments_read on public.enrollments for select to authenticated
  using (public.is_staff() or (user_id = auth.uid() and public.app_role() is not null));
-- An enrolled student keeps seeing the program after it is archived. Separate from programs_read, which also serves anon (no grant on enrollments).
drop policy if exists programs_read_enrolled on public.programs;
create policy programs_read_enrolled on public.programs for select to authenticated
  using (exists (select 1 from public.enrollments e where e.program_id = programs.id and e.user_id = auth.uid() and public.app_role() is not null));
drop policy if exists enrollments_write on public.enrollments;
create policy enrollments_write on public.enrollments for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- Lessons, booklet and links: admins, and students enrolled in that program.
drop policy if exists program_content_read on public.program_content;
create policy program_content_read on public.program_content for select to authenticated
  using (public.is_staff() or exists (select 1 from public.enrollments e where e.program_id = program_content.program_id and e.user_id = auth.uid() and public.app_role() is not null));
drop policy if exists program_content_write on public.program_content;
create policy program_content_write on public.program_content for all to authenticated using (public.can_edit_content()) with check (public.can_edit_content());

-- The join link of an event: admins, and people holding a ticket that is not cancelled.
drop policy if exists event_secrets_read on public.event_secrets;
create policy event_secrets_read on public.event_secrets for select to authenticated
  using (public.is_staff() or exists (select 1 from public.event_registrations r where r.event_id = event_secrets.event_id and r.user_id = auth.uid() and r.status <> 'cancelled' and public.app_role() is not null));
drop policy if exists event_secrets_write on public.event_secrets;
create policy event_secrets_write on public.event_secrets for all to authenticated using (public.can_manage_events()) with check (public.can_manage_events());

do $$ begin
  -- Recreated each time: the list of sources has grown ('test' = checked out while payments are in test mode).
  alter table public.enrollments drop constraint if exists enrollments_one_target;
  alter table public.enrollments add constraint enrollments_one_target check (num_nonnulls(program_id, certification_id) = 1 and amount >= 0 and source in ('free', 'admin', 'razorpay', 'test'));
  if not exists (select 1 from pg_constraint where conname = 'event_secrets_url_http') then
    alter table public.event_secrets add constraint event_secrets_url_http check (join_url = '' or join_url ~* '^https?://');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'mentors_socials_http') then
    alter table public.mentors add constraint mentors_socials_http check ((github_url = '' or github_url ~* '^https?://') and (website_url = '' or website_url ~* '^https?://'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'events_price_positive') then
    alter table public.events add constraint events_price_positive check (price is null or price > 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'certifications_price_positive') then
    alter table public.certifications add constraint certifications_price_positive check (price is null or price > 0);
  end if;
end $$;

-- A student edits their own name, phone, place and interests, and nothing else. Only the keys present in p change.
create or replace function public.update_my_profile(p jsonb) returns void language plpgsql security definer set search_path = public as $$
begin
  if public.app_role() is null then raise exception 'not allowed' using errcode = '42501'; end if;
  update public.profiles set
    full_name = case when p ? 'full_name' then left(coalesce(p ->> 'full_name', ''), 120) else full_name end,
    phone     = case when p ? 'phone'     then left(coalesce(p ->> 'phone', ''), 20)      else phone end,
    city      = case when p ? 'city'      then left(coalesce(p ->> 'city', ''), 80)       else city end,
    state     = case when p ? 'state'     then left(coalesce(p ->> 'state', ''), 80)      else state end,
    country   = case when p ? 'country'   then left(coalesce(p ->> 'country', ''), 80)    else country end,
    interest_ids = case when jsonb_typeof(p -> 'interest_ids') = 'array'
      then array(select t.id from public.tags t where (p -> 'interest_ids') ? t.id::text) else interest_ids end
  where id = auth.uid();
end $$;
revoke all on function public.update_my_profile(jsonb) from public, anon;
grant execute on function public.update_my_profile(jsonb) to authenticated, service_role;

-- Self-enrollment exists only for what the admin published as free. Paid access is granted by an admin (and later by Razorpay).
-- A free program also closes with its registration deadline and, when it has published batches, once none of them is open
-- (the same rule as batchIsOpen() in the app).
-- ponytail: seats_available is read, never counted down, for free programs; lock and count seats here when a free batch needs a hard cap.
create or replace function public.enroll_free(p_program uuid) returns void language plpgsql security definer set search_path = public as $$
declare today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if public.app_role() is null then raise exception 'not allowed' using errcode = '42501'; end if;
  if exists (select 1 from public.enrollments where user_id = auth.uid() and program_id = p_program) then return; end if;
  if not exists (
    select 1 from public.programs p where p.id = p_program and p.status = 'published' and not p.is_paid
      and (p.registration_deadline is null or p.registration_deadline >= today)
      and (not exists (select 1 from public.batches b where b.program_id = p.id and b.is_published)
        or exists (select 1 from public.batches b where b.program_id = p.id and b.is_published and b.registration_open
          and b.status in ('upcoming', 'registration_open', 'filling_fast') and b.seats_available is distinct from 0
          and (b.registration_deadline is null or b.registration_deadline >= today)))
  ) then
    raise exception 'closed' using errcode = 'P0001';
  end if;
  insert into public.enrollments (user_id, program_id, source) values (auth.uid(), p_program, 'free') on conflict do nothing;
end $$;
revoke all on function public.enroll_free(uuid) from public, anon;
grant execute on function public.enroll_free(uuid) to authenticated, service_role;

create or replace function public.enroll_free_certification(p_certification uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  if public.app_role() is null then raise exception 'not allowed' using errcode = '42501'; end if;
  if not exists (select 1 from public.certifications where id = p_certification and status = 'published' and not is_paid) then
    raise exception 'closed' using errcode = 'P0001';
  end if;
  insert into public.enrollments (user_id, certification_id, source) values (auth.uid(), p_certification, 'free') on conflict do nothing;
end $$;
revoke all on function public.enroll_free_certification(uuid) from public, anon;
grant execute on function public.enroll_free_certification(uuid) to authenticated, service_role;

-- Tick or untick one lesson. Only on the caller's own enrollment, and only for a lesson that exists in that program.
create or replace function public.mark_lesson(p_program uuid, p_lesson text, p_done boolean) returns void language plpgsql security definer set search_path = public as $$
begin
  if public.app_role() is null then raise exception 'not allowed' using errcode = '42501'; end if;
  update public.enrollments e set done_lesson_ids =
    case when p_done then array_append(array_remove(e.done_lesson_ids, p_lesson), p_lesson) else array_remove(e.done_lesson_ids, p_lesson) end
  where e.user_id = auth.uid() and e.program_id = p_program
    and exists (select 1 from public.program_content c, jsonb_array_elements(c.lessons) l where c.program_id = p_program and l ->> 'id' = p_lesson);
  if not found then raise exception 'not enrolled' using errcode = '42501'; end if;
end $$;
revoke all on function public.mark_lesson(uuid, text, boolean) from public, anon;
grant execute on function public.mark_lesson(uuid, text, boolean) to authenticated, service_role;

-- The Attend button. A free event only; the phase, deadline and seat checks are the ones in submit_event_registration(), under the same lock.
-- Someone who registered earlier with the same email gets that ticket back (and it becomes visible in their account). This trusts the
-- account's email address, so "Confirm email" must stay on in Supabase Auth.
create or replace function public.attend_event(p_event uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me public.profiles%rowtype; e public.events%rowtype; v_id uuid; v_new boolean := false;
begin
  select * into me from public.profiles where id = auth.uid() and is_active;
  if not found or me.email = '' then raise exception 'not allowed' using errcode = '42501'; end if;
  select * into e from public.events where id = p_event and status = 'published';
  if not found then raise exception 'closed' using errcode = 'P0001'; end if;
  select id into v_id from public.event_registrations where event_id = e.id and lower(email) = lower(me.email) and status <> 'cancelled';
  if v_id is null then
    -- A seat an admin cancelled stays cancelled: pressing Attend again must not hand it back.
    if exists (select 1 from public.event_registrations where event_id = e.id and status = 'cancelled' and (user_id = me.id or lower(email) = lower(me.email))) then raise exception 'closed' using errcode = 'P0001'; end if;
    if e.is_paid then raise exception 'paid' using errcode = 'P0001'; end if;
    v_id := (public.submit_event_registration(jsonb_build_object('event_slug', e.slug, 'name', coalesce(nullif(me.full_name, ''), me.email), 'email', me.email, 'phone', me.phone, 'source', 'account')) ->> 'registration_id')::uuid;
    v_new := true;
  elsif e.is_paid and not exists (select 1 from public.event_registrations where id = v_id and user_id = me.id) then
    -- A matching email is not proof of payment.
    raise exception 'paid' using errcode = 'P0001';
  end if;
  update public.event_registrations set user_id = me.id where id = v_id and user_id is null;
  return (select jsonb_build_object('ticket_code', r.ticket_code, 'is_new', v_new, 'email', r.email, 'name', r.name, 'event_title', e.title, 'starts_at', e.starts_at, 'venue', e.venue)
          from public.event_registrations r where r.id = v_id);
end $$;
revoke all on function public.attend_event(uuid) from public, anon;
grant execute on function public.attend_event(uuid) to authenticated, service_role;

-- An admin hands a ticket to a student, which is how a paid event is booked until Razorpay is connected. An admin may go over the seat limit.
-- A registration already made with that email is linked to the account instead of making a second one.
create or replace function public.grant_event_ticket(p_event uuid, p_user uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  p public.profiles%rowtype; e public.events%rowtype; r public.event_registrations%rowtype; v_new boolean := true;
begin
  if not public.can_manage_events() then raise exception 'not allowed' using errcode = '42501'; end if;
  select * into p from public.profiles where id = p_user and is_active and email <> '';
  if not found then raise exception 'no account' using errcode = 'P0001'; end if;
  select * into e from public.events where id = p_event for update;
  if not found then raise exception 'no event' using errcode = 'P0001'; end if;
  select * into r from public.event_registrations where event_id = e.id and lower(email) = lower(p.email) and status <> 'cancelled';
  if found then
    v_new := r.user_id is distinct from p.id;
    update public.event_registrations set user_id = p.id where id = r.id returning * into r;
  else
    insert into public.event_registrations (event_id, user_id, event_title, name, email, phone, source)
    values (e.id, p.id, e.title, coalesce(nullif(p.full_name, ''), p.email), p.email, p.phone, 'admin') returning * into r;
  end if;
  return jsonb_build_object('ticket_code', r.ticket_code, 'is_new', v_new, 'email', r.email, 'name', r.name, 'event_title', e.title, 'starts_at', e.starts_at, 'venue', e.venue);
end $$;
revoke all on function public.grant_event_ticket(uuid, uuid) from public, anon;
grant execute on function public.grant_event_ticket(uuid, uuid) to authenticated, service_role;

-- ---------- 7c. Cart, coupons, preview lessons ----------
drop policy if exists coupons_admin on public.coupons;
create policy coupons_admin on public.coupons for all to authenticated using (public.is_staff()) with check (public.is_staff());
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'coupons_shape') then
    alter table public.coupons add constraint coupons_shape check (
      code ~ '^[A-Z0-9_-]{3,40}$' and num_nonnulls(percent_off, amount_off) = 1
      and (percent_off is null or percent_off between 1 and 100) and (amount_off is null or amount_off > 0)
      and (max_uses is null or max_uses > 0) and uses >= 0);
  end if;
end $$;

-- Prices a cart. The browser only ever sends {kind, id} and a code; titles, prices and availability are decided here.
-- p_items: [{"kind": "program" | "event" | "certification", "id": uuid}]. Visitors can price a cart; a coupon needs a signed-in account.
-- Each line's status: ok, owned, closed, full, on_request (paid with no price set) or unavailable. Only ok lines count towards the totals.
create or replace function public.cart_quote(p_items jsonb, p_code text default '') returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  today date := (now() at time zone 'Asia/Kolkata')::date;
  me public.profiles%rowtype; it record; p public.programs%rowtype; e public.events%rowtype; c public.certifications%rowtype; cp public.coupons%rowtype;
  lines jsonb := '[]'; v_status text; v_price int; v_list int; v_slug text; v_title text; v_image text;
  subtotal int := 0; discount int := 0; v_code text := upper(btrim(coalesce(p_code, ''))); code_error text;
begin
  select * into me from public.profiles where id = auth.uid() and is_active;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) > 50 then raise exception 'bad cart' using errcode = '22023'; end if;
  for it in
    select distinct x ->> 'kind' as kind, (x ->> 'id')::uuid as id from jsonb_array_elements(p_items) x
    where x ->> 'kind' in ('program', 'event', 'certification') and x ->> 'id' ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    order by 1, 2
  loop
    v_status := 'ok'; v_price := 0; v_list := null; v_slug := ''; v_title := ''; v_image := '';
    if it.kind = 'program' then
      select * into p from public.programs where id = it.id and status = 'published';
      if not found then v_status := 'unavailable';
      else
        v_slug := p.slug; v_title := p.title; v_image := coalesce(nullif(p.image_path, ''), p.banner_path);
        if p.is_paid then
          v_price := coalesce(p.discounted_fee_amount, p.fee_amount);
          if p.discounted_fee_amount is not null and p.fee_amount > p.discounted_fee_amount then v_list := p.fee_amount; end if;
        end if;
        if exists (select 1 from public.enrollments where user_id = me.id and program_id = p.id) then v_status := 'owned';
        elsif (p.registration_deadline is not null and p.registration_deadline < today)
          or (exists (select 1 from public.batches b where b.program_id = p.id and b.is_published)
              and not exists (select 1 from public.batches b where b.program_id = p.id and b.is_published and b.registration_open
                and b.status in ('upcoming', 'registration_open', 'filling_fast') and b.seats_available is distinct from 0
                and (b.registration_deadline is null or b.registration_deadline >= today))) then v_status := 'closed';
        elsif v_price is null then v_status := 'on_request';
        end if;
      end if;
    elsif it.kind = 'certification' then
      select * into c from public.certifications where id = it.id and status = 'published';
      if not found then v_status := 'unavailable';
      else
        v_slug := c.slug; v_title := c.name; v_image := coalesce(nullif(c.banner_path, ''), c.badge_path);
        if c.is_paid then v_price := c.price; end if;
        if exists (select 1 from public.enrollments where user_id = me.id and certification_id = c.id) then v_status := 'owned';
        elsif v_price is null then v_status := 'on_request';
        end if;
      end if;
    else
      select * into e from public.events where id = it.id and status = 'published';
      if not found then v_status := 'unavailable';
      else
        v_slug := e.slug; v_title := e.title; v_image := e.banner_path;
        if e.is_paid then v_price := e.price; end if;
        if exists (select 1 from public.event_registrations r where r.event_id = e.id and r.status <> 'cancelled'
                   and (r.user_id = me.id or (not e.is_paid and r.user_id is not null and lower(r.email) = lower(me.email)))) then v_status := 'owned';
        -- Registered for a free event before they had an account: the seat is already theirs, and checkout links it to the account.
        elsif not e.is_paid and exists (select 1 from public.event_registrations r where r.event_id = e.id and r.status <> 'cancelled' and r.user_id is null and lower(r.email) = lower(me.email)) then null;
        -- A seat an admin cancelled stays cancelled.
        elsif exists (select 1 from public.event_registrations r where r.event_id = e.id and r.status = 'cancelled' and (r.user_id = me.id or lower(r.email) = lower(me.email)))
          or e.phase <> 'registration_open' or (e.registration_deadline is not null and e.registration_deadline < today)
          or (coalesce(e.ends_at, e.starts_at + interval '2 hours') is not null and coalesce(e.ends_at, e.starts_at + interval '2 hours') < now()) then v_status := 'closed';
        elsif e.capacity is not null and (select count(*) from public.event_registrations r where r.event_id = e.id and r.status <> 'cancelled') >= e.capacity then v_status := 'full';
        elsif v_price is null then v_status := 'on_request';
        end if;
      end if;
    end if;
    if v_status = 'ok' then subtotal := subtotal + v_price; end if;
    lines := lines || jsonb_build_object('kind', it.kind, 'id', it.id, 'slug', v_slug, 'title', v_title, 'image', coalesce(v_image, ''), 'price', v_price, 'list', v_list, 'status', v_status);
  end loop;

  if v_code <> '' then
    if me.id is null then code_error := 'login';
    else
      select * into cp from public.coupons k where k.code = v_code and k.is_active and (k.expires_on is null or k.expires_on >= today) and (k.max_uses is null or k.uses < k.max_uses) and not (me.id = any (coalesce(k.used_by, '{}')));
      if not found then code_error := 'invalid';
      elsif cp.percent_off is not null then discount := (subtotal::bigint * cp.percent_off / 100)::int;
      else discount := least(cp.amount_off, subtotal);
      end if;
    end if;
  end if;
  return jsonb_build_object('lines', lines, 'subtotal', subtotal, 'discount', discount, 'total', subtotal - discount,
    'coupon', case when v_code <> '' and code_error is null then v_code end, 'coupon_error', code_error);
end $$;
revoke all on function public.cart_quote(jsonb, text) from public;
grant execute on function public.cart_quote(jsonb, text) to anon, authenticated, service_role;

-- Gives the signed-in person everything buyable in a cart. The total is worked out again here, so a browser cannot claim it is zero.
-- Not callable by itself: cart_checkout_free and cart_checkout_test below decide whether money left to pay is acceptable.
create or replace function public.cart_grant(p_items jsonb, p_code text, p_test boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me public.profiles%rowtype; q jsonb; l jsonb; e public.events%rowtype; r public.event_registrations%rowtype;
  tickets jsonb := '[]'; granted int := 0; v_code text := upper(btrim(coalesce(p_code, '')));
begin
  select * into me from public.profiles where id = auth.uid() and is_active;
  if not found or me.email = '' then raise exception 'not allowed' using errcode = '42501'; end if;
  -- Locks first, in a fixed order, so two checkouts cannot both take the last use of a code or the last seat of an event.
  if v_code <> '' then perform 1 from public.coupons k where k.code = v_code for update; end if;
  perform 1 from public.events ev
    where ev.id::text in (select lower(x ->> 'id') from jsonb_array_elements(case when jsonb_typeof(p_items) = 'array' then p_items else '[]'::jsonb end) x where x ->> 'kind' = 'event')
    order by ev.id for update;
  q := public.cart_quote(p_items, v_code);
  if q ->> 'coupon_error' is not null then raise exception 'coupon' using errcode = 'P0001'; end if;
  if not p_test and (q ->> 'total')::int > 0 then raise exception 'payment' using errcode = 'P0001'; end if;
  for l in select * from jsonb_array_elements(q -> 'lines') loop
    continue when l ->> 'status' <> 'ok';
    if l ->> 'kind' = 'program' then
      insert into public.enrollments (user_id, program_id, source, amount) values (me.id, (l ->> 'id')::uuid, case when (l ->> 'price')::int > 0 and (q ->> 'total')::int > 0 then 'test' else 'free' end, case when (q ->> 'total')::int > 0 then (l ->> 'price')::int else 0 end) on conflict do nothing;
    elsif l ->> 'kind' = 'certification' then
      insert into public.enrollments (user_id, certification_id, source, amount) values (me.id, (l ->> 'id')::uuid, case when (l ->> 'price')::int > 0 and (q ->> 'total')::int > 0 then 'test' else 'free' end, case when (q ->> 'total')::int > 0 then (l ->> 'price')::int else 0 end) on conflict do nothing;
    else
      select * into e from public.events where id = (l ->> 'id')::uuid;
      select * into r from public.event_registrations where event_id = e.id and lower(email) = lower(me.email) and status <> 'cancelled';
      if found then
        update public.event_registrations set user_id = me.id where id = r.id returning * into r;
      else
        insert into public.event_registrations (event_id, user_id, event_title, name, email, phone, source)
        values (e.id, me.id, e.title, coalesce(nullif(me.full_name, ''), me.email), me.email, me.phone, 'cart') returning * into r;
      end if;
      tickets := tickets || jsonb_build_object('ticket_code', r.ticket_code, 'email', r.email, 'name', r.name, 'event_title', e.title, 'starts_at', e.starts_at, 'venue', e.venue);
    end if;
    granted := granted + 1;
  end loop;
  if granted = 0 then raise exception 'empty' using errcode = 'P0001'; end if;
  if (q ->> 'discount')::int > 0 then update public.coupons k set uses = k.uses + 1, used_by = coalesce(k.used_by, '{}') || me.id where k.code = q ->> 'coupon'; end if;
  return jsonb_build_object('granted', granted, 'tickets', tickets);
end $$;
revoke all on function public.cart_grant(jsonb, text, boolean) from public, anon, authenticated, service_role;

-- A cart that comes to nothing: free items, or paid ones a coupon brings to zero. Anything with money left to pay is refused.
create or replace function public.cart_checkout_free(p_items jsonb, p_code text default '') returns jsonb language sql security definer set search_path = public as $$
  select public.cart_grant(p_items, p_code, false)
$$;
revoke all on function public.cart_checkout_free(jsonb, text) from public, anon;
grant execute on function public.cart_checkout_free(jsonb, text) to authenticated, service_role;

-- Stands in for Razorpay until it is wired up: grants the cart without taking money. Only the server's secret key can call it, and the
-- server only does so in test mode (lib/cart/actions.ts). When Razorpay lands, its verified callback takes this function's place.
create or replace function public.cart_checkout_test(p_user uuid, p_items jsonb, p_code text default '') returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform set_config('request.jwt.claim.sub', p_user::text, true);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', p_user, 'role', 'authenticated')::text, true);
  return public.cart_grant(p_items, p_code, true);
end $$;
revoke all on function public.cart_checkout_test(uuid, jsonb, text) from public, anon, authenticated;
grant execute on function public.cart_checkout_test(uuid, jsonb, text) to service_role;

-- The lessons an admin marked "free preview", for the public program page. Every other lesson stays behind the enrollment policy.
create or replace function public.preview_lessons(p_program uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', l ->> 'id', 'title', l ->> 'title', 'video_url', l ->> 'video_url') order by n), '[]'::jsonb)
  from public.program_content c
  join public.programs p on p.id = c.program_id and p.status = 'published',
  jsonb_array_elements(c.lessons) with ordinality as t(l, n)
  where c.program_id = p_program and l -> 'preview' = 'true'::jsonb and coalesce(l ->> 'video_url', '') <> ''
$$;
revoke all on function public.preview_lessons(uuid) from public;
grant execute on function public.preview_lessons(uuid) to anon, authenticated, service_role;

-- Archiving or unpublishing something must not take it away from the people who already have it.
drop policy if exists certifications_read_enrolled on public.certifications;
create policy certifications_read_enrolled on public.certifications for select to authenticated
  using (exists (select 1 from public.enrollments en where en.certification_id = certifications.id and en.user_id = auth.uid() and public.app_role() is not null));
drop policy if exists events_read_ticket on public.events;
create policy events_read_ticket on public.events for select to authenticated
  using (exists (select 1 from public.event_registrations r where r.event_id = events.id and r.user_id = auth.uid() and r.status <> 'cancelled' and public.app_role() is not null));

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
