-- PRINCESS RAHMA 0002: makes the database and the website fit each other.
-- Run in the Supabase SQL Editor AFTER 0001_princess_rahma_initial.sql. Safe to run more than once.
-- It only adds a public team list and data limits; it removes nothing and changes no existing rows.
begin;

-- 1. Public team list. Visitors can see only the name, title, biography and photo of active, bookable
--    team members. The link to their login account (profile_id) is never exposed.
drop view if exists public.public_staff;
create view public.public_staff as
  select id, display_name, job_title, bio, photo_url
  from public.staff_members
  where is_active and is_bookable;
grant select on public.public_staff to anon, authenticated;

-- 2. Fix: team members could never see or update the appointments assigned to them. The appointment rules
--    look up the team member's record, but only managers were allowed to read that table, so the lookup was
--    always empty for staff. Each team member may now read their own record (and only their own).
drop policy if exists "staff read own staff record" on public.staff_members;
create policy "staff read own staff record" on public.staff_members for select to authenticated
  using (profile_id = (select auth.uid()));

-- 3. Limits that match what the website forms already allow, so the database enforces them too.
--    "not valid" means: enforced for every new or changed row, without re-checking old rows.
alter table public.profiles drop constraint if exists profiles_phone_format;
alter table public.profiles add constraint profiles_phone_format
  check (phone is null or phone ~ '^[+0-9 ()-]{6,20}$') not valid;

alter table public.appointments drop constraint if exists appointments_note_length;
alter table public.appointments add constraint appointments_note_length
  check (customer_note is null or length(customer_note) <= 1000) not valid;

alter table public.contact_messages drop constraint if exists contact_messages_limits;
alter table public.contact_messages add constraint contact_messages_limits
  check (length(sender_name) between 1 and 120
     and length(coalesce(sender_email, '')) <= 254
     and length(coalesce(sender_phone, '')) <= 30
     and length(coalesce(subject, '')) <= 200
     and (nullif(trim(coalesce(sender_email, '')), '') is not null or nullif(trim(coalesce(sender_phone, '')), '') is not null)) not valid;

-- 4. Faster inbox for the salon team.
create index if not exists contact_messages_status_created_idx on public.contact_messages (status, created_at desc);

commit;
