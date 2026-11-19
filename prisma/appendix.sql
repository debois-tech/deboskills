-- =====================================================================================================================
-- Hand-written part of schema.sql: everything Prisma cannot express. Appended after the generated CREATE TABLE statements.
-- Run the whole schema.sql ONCE on a fresh Supabase project. Policies and functions are written to be re-runnable;
-- the CREATE TABLE / CREATE TYPE statements at the top are not.
-- =====================================================================================================================

-- ---------- 1. Link profiles to Supabase Auth ----------
alter table public.profiles
  add constraint profiles_id_fkey foreign key (id) references auth.users (id) on delete cascade;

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
drop trigger if exists leads_updated_at on public.leads;
create trigger leads_updated_at before update on public.leads for each row execute function public.set_updated_at();

-- ---------- 3. Current admin role (SECURITY DEFINER so policies on profiles cannot recurse) ----------
create or replace function public.app_role() returns text
language sql stable security definer set search_path = public as $$
  select role::text from public.profiles where id = auth.uid() and is_active
$$;
revoke all on function public.app_role() from public;
grant execute on function public.app_role() to anon, authenticated, service_role;

-- ---------- 4. Grants (the outer gate; Row Level Security below is the inner one) ----------
grant usage on schema public to anon, authenticated, service_role;
grant select on public.programs, public.program_modules, public.batches, public.faqs to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;

-- ---------- 5. Row Level Security ----------
alter table public.profiles enable row level security;
alter table public.programs enable row level security;
alter table public.program_modules enable row level security;
alter table public.batches enable row level security;
alter table public.faqs enable row level security;
alter table public.leads enable row level security;
alter table public.lead_submissions enable row level security;
alter table public.lead_notes enable row level security;

-- profiles: you can read your own row; Super Admin and Lead Manager can list people (to assign leads); only Super Admin edits.
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.app_role() in ('super_admin', 'lead_manager'));
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (public.app_role() = 'super_admin') with check (public.app_role() = 'super_admin');

-- programs: the public sees published ones; staff see everything.
drop policy if exists programs_read on public.programs;
create policy programs_read on public.programs for select to anon, authenticated
  using (status = 'published' or public.app_role() in ('super_admin', 'program_manager', 'content_manager', 'lead_manager'));
drop policy if exists programs_insert on public.programs;
create policy programs_insert on public.programs for insert to authenticated
  with check (public.app_role() in ('super_admin', 'program_manager'));
drop policy if exists programs_update on public.programs;
create policy programs_update on public.programs for update to authenticated
  using (public.app_role() in ('super_admin', 'program_manager', 'content_manager'))
  with check (public.app_role() in ('super_admin', 'program_manager', 'content_manager'));
drop policy if exists programs_delete on public.programs;
create policy programs_delete on public.programs for delete to authenticated
  using (public.app_role() in ('super_admin', 'program_manager'));

-- modules and batches: visible whenever their program is visible (the subquery is itself filtered by programs_read).
drop policy if exists modules_read on public.program_modules;
create policy modules_read on public.program_modules for select to anon, authenticated
  using (exists (select 1 from public.programs p where p.id = program_id));
drop policy if exists modules_write on public.program_modules;
create policy modules_write on public.program_modules for all to authenticated
  using (public.app_role() in ('super_admin', 'program_manager'))
  with check (public.app_role() in ('super_admin', 'program_manager'));

drop policy if exists batches_read on public.batches;
create policy batches_read on public.batches for select to anon, authenticated
  using (exists (select 1 from public.programs p where p.id = program_id));
drop policy if exists batches_write on public.batches;
create policy batches_write on public.batches for all to authenticated
  using (public.app_role() in ('super_admin', 'program_manager'))
  with check (public.app_role() in ('super_admin', 'program_manager'));

-- faqs: the public sees published FAQs (site-wide, or on a visible program); content staff manage them.
drop policy if exists faqs_read on public.faqs;
create policy faqs_read on public.faqs for select to anon, authenticated
  using (
    (is_published and (program_id is null or exists (select 1 from public.programs p where p.id = program_id)))
    or public.app_role() in ('super_admin', 'program_manager', 'content_manager')
  );
drop policy if exists faqs_write on public.faqs;
create policy faqs_write on public.faqs for all to authenticated
  using (public.app_role() in ('super_admin', 'program_manager', 'content_manager'))
  with check (public.app_role() in ('super_admin', 'program_manager', 'content_manager'));

-- leads, submissions, notes: no public access at all. The website inserts through submit_lead() with the service-role key.
drop policy if exists leads_read on public.leads;
create policy leads_read on public.leads for select to authenticated
  using (public.app_role() in ('super_admin', 'lead_manager'));
drop policy if exists leads_update on public.leads;
create policy leads_update on public.leads for update to authenticated
  using (public.app_role() in ('super_admin', 'lead_manager'))
  with check (public.app_role() in ('super_admin', 'lead_manager'));

drop policy if exists submissions_read on public.lead_submissions;
create policy submissions_read on public.lead_submissions for select to authenticated
  using (public.app_role() in ('super_admin', 'lead_manager'));

drop policy if exists notes_read on public.lead_notes;
create policy notes_read on public.lead_notes for select to authenticated
  using (public.app_role() in ('super_admin', 'lead_manager'));
drop policy if exists notes_insert on public.lead_notes;
create policy notes_insert on public.lead_notes for insert to authenticated
  with check (public.app_role() in ('super_admin', 'lead_manager') and author_id = auth.uid());

-- ---------- 6. submit_lead(): the one door for public enquiries ----------
-- Atomic and race-free: one lead per phone_normalised; a repeat enquiry adds a lead_submissions row and refreshes the lead.
-- source and utm_* on the lead are first-touch and are never overwritten. A repeat from a lead marked not_interested or lost reopens it as new.
create or replace function public.submit_lead(
  p_name text, p_phone text, p_phone_normalised text, p_email text, p_program_slug text, p_enquiry_type public.enquiry_type,
  p_organization text, p_message text, p_source text,
  p_utm_source text, p_utm_medium text, p_utm_campaign text, p_utm_term text, p_utm_content text
) returns jsonb
language plpgsql as $$
declare
  v_program uuid;
  v_title text;
  v_lead uuid;
  v_new boolean;
begin
  select id, title into v_program, v_title from public.programs where slug = nullif(p_program_slug, '') and status = 'published' limit 1;

  insert into public.leads (name, phone, phone_normalised, email, program_id, enquiry_type, source,
                            utm_source, utm_medium, utm_campaign, utm_term, utm_content, consent, consented_at)
  values (p_name, p_phone, p_phone_normalised, p_email, v_program, p_enquiry_type, p_source,
          p_utm_source, p_utm_medium, p_utm_campaign, p_utm_term, p_utm_content, true, now())
  on conflict (phone_normalised) do update set
    name = excluded.name,
    phone = excluded.phone,
    email = excluded.email,
    program_id = coalesce(excluded.program_id, public.leads.program_id),
    enquiry_type = excluded.enquiry_type,
    status = case when public.leads.status in ('not_interested', 'lost') then 'new'::public.lead_status else public.leads.status end,
    consent = true,
    consented_at = now(),
    last_submitted_at = now()
  returning id, (xmax = 0) into v_lead, v_new;

  insert into public.lead_submissions (lead_id, enquiry_type, program_id, organization, message, source,
                                       utm_source, utm_medium, utm_campaign, utm_term, utm_content)
  values (v_lead, p_enquiry_type, v_program, p_organization, p_message, p_source,
          p_utm_source, p_utm_medium, p_utm_campaign, p_utm_term, p_utm_content);

  return jsonb_build_object('lead_id', v_lead, 'is_new', v_new, 'program_title', coalesce(v_title, ''));
end $$;
revoke all on function public.submit_lead(text, text, text, text, text, public.enquiry_type, text, text, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.submit_lead(text, text, text, text, text, public.enquiry_type, text, text, text, text, text, text, text, text) to service_role;

-- ---------- 7. replace_program_children(): save a program's modules, batches and FAQs in ONE transaction ----------
-- Runs as the calling admin, so Row Level Security still decides who may change what. If anything fails, nothing changes.
create or replace function public.replace_program_children(p_program uuid, p_modules jsonb, p_batches jsonb, p_faqs jsonb)
returns void language plpgsql as $$
begin
  delete from public.program_modules where program_id = p_program;
  insert into public.program_modules (program_id, position, title, topics, tools, deliverable)
  select p_program, (t.ord - 1)::int, t.m ->> 'title',
         coalesce(array(select jsonb_array_elements_text(t.m -> 'topics')), '{}'),
         coalesce(array(select jsonb_array_elements_text(t.m -> 'tools')), '{}'),
         coalesce(t.m ->> 'deliverable', '')
  from jsonb_array_elements(coalesce(p_modules, '[]'::jsonb)) with ordinality as t(m, ord);

  delete from public.batches where program_id = p_program;
  insert into public.batches (program_id, start_date, mode, fee_text, status)
  select p_program, nullif(t.b ->> 'start_date', '')::date, nullif(t.b ->> 'mode', '')::public.delivery_mode,
         coalesce(t.b ->> 'fee_text', ''), coalesce(nullif(t.b ->> 'status', ''), 'upcoming')::public.batch_status
  from jsonb_array_elements(coalesce(p_batches, '[]'::jsonb)) as t(b);

  delete from public.faqs where program_id = p_program;
  insert into public.faqs (program_id, question, answer, position, is_published)
  select p_program, t.f ->> 'question', coalesce(t.f ->> 'answer', ''), (t.ord - 1)::int, coalesce((t.f ->> 'is_published')::boolean, true)
  from jsonb_array_elements(coalesce(p_faqs, '[]'::jsonb)) with ordinality as t(f, ord);
end $$;
revoke all on function public.replace_program_children(uuid, jsonb, jsonb, jsonb) from public, anon;
grant execute on function public.replace_program_children(uuid, jsonb, jsonb, jsonb) to authenticated, service_role;

-- ---------- 7b. replace_global_faqs(): the same, for site-wide FAQs (program_id is null) ----------
create or replace function public.replace_global_faqs(p_faqs jsonb) returns void language plpgsql as $$
begin
  delete from public.faqs where program_id is null;
  insert into public.faqs (program_id, question, answer, position, is_published)
  select null, t.f ->> 'question', coalesce(t.f ->> 'answer', ''), (t.ord - 1)::int, coalesce((t.f ->> 'is_published')::boolean, true)
  from jsonb_array_elements(coalesce(p_faqs, '[]'::jsonb)) with ordinality as t(f, ord);
end $$;
revoke all on function public.replace_global_faqs(jsonb) from public, anon;
grant execute on function public.replace_global_faqs(jsonb) to authenticated, service_role;

-- ---------- 8. Storage: public bucket for program images, written only by program staff ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('program-images', 'program-images', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp'];

drop policy if exists "program images are public" on storage.objects;
create policy "program images are public" on storage.objects for select using (bucket_id = 'program-images');
drop policy if exists "program staff upload images" on storage.objects;
create policy "program staff upload images" on storage.objects for insert to authenticated
  with check (bucket_id = 'program-images' and public.app_role() in ('super_admin', 'program_manager'));
drop policy if exists "program staff replace images" on storage.objects;
create policy "program staff replace images" on storage.objects for update to authenticated
  using (bucket_id = 'program-images' and public.app_role() in ('super_admin', 'program_manager'));
drop policy if exists "program staff delete images" on storage.objects;
create policy "program staff delete images" on storage.objects for delete to authenticated
  using (bucket_id = 'program-images' and public.app_role() in ('super_admin', 'program_manager'));

-- ---------- 9. First Super Admin (run by hand after creating the user under Authentication > Users) ----------
-- update public.profiles set role = 'super_admin', is_active = true, full_name = 'Your Name'
-- where id = (select id from auth.users where email = 'you@example.com');
