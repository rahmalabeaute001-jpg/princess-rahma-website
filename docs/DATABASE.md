# Database (Supabase)

## New project: set up everything
1. Create a Supabase project used **only** for Princess Rahma.
2. SQL Editor -> New query -> paste all of `princess-rahma-database-setup.sql` -> Run.
   It creates 21 tables with row-level security, the starter service menu (already translated into Arabic and French), the photo storage area `beauty-media`, the website-alignment update and the Arabic/French support.
3. Create your account on the website (Sign in -> Create an account) and confirm the email.
4. In the SQL Editor run, with your email:
```sql
update public.profiles set role = 'owner'
 where id = (select id from auth.users where lower(email) = lower('YOUR-EMAIL'));
```
No password or key ever goes into SQL or into the website's code.

## Project already set up with the original file?
Run only `princess-rahma-database-update.sql`. It is safe to run more than once and changes no rows. (The original file's starter-service insert was faulty and stopped the whole setup, so a working install is unlikely; the complete file above is the safest route.)

## Shop orders
Customers cannot write to the order tables directly: they call the database function `place_order`, which checks prices, stock and delivery rules. The shop rules (delivery fee, free-delivery amount, which options are open) live in the setting `public_shop` and are edited in the workspace by the owner.

## Roles
`customer` (default) · `staff` (sees appointments assigned to them, reads messages) · `manager` (all appointments, services, products, messages) · `owner` (also salon details and everything else).
```sql
update public.profiles set role = 'manager' where id = (select id from auth.users where lower(email) = lower('EMAIL'));
```

## Everyday tasks
Most things are done in the website's `/admin` workspace. These need SQL:
```sql
-- A promotion (shows as a banner while active and within its dates)
insert into public.promotions (title, description, code, discount_percent, starts_at, ends_at, is_active)
values ('Winter Glow', 'Facials this month', 'GLOW10', 10, now(), now() + interval '30 days', true);

-- A team member (shows in "Our team" when active and bookable)
insert into public.staff_members (display_name, job_title, bio, photo_url, is_active, is_bookable)
values ('Samira K', 'Senior stylist', 'Short biography', null, true, true);
-- To let that person sign in and see her own appointments, set profile_id to her account id
-- (select id from auth.users where email = '...') and give the account the role 'staff'.
```

## Arabic and French text
Services, products, categories, promotions and team members each have a `translations` column, like `{"ar": {"name": "…"}, "fr": {"name": "…"}}`. The normal English columns stay the original and are shown whenever a translation is missing. Services and products are translated in `/admin` (Arabic and French boxes in the form); the owner translates the tagline, address and opening hours under Salon details. Promotions and team members use SQL:
```sql
update public.promotions set translations = '{"ar":{"title":"وهج الشتاء","description":"جلسات الوجه هذا الشهر"},"fr":{"title":"Éclat d’hiver","description":"Soins du visage ce mois-ci"}}'::jsonb
 where title = 'Winter Glow';

update public.staff_members set translations = '{"ar":{"job_title":"مصففة أولى","bio":"…"},"fr":{"job_title":"Coiffeuse senior","bio":"…"}}'::jsonb
 where display_name = 'Samira K';
```
Each customer's profile also stores her `preferred_language` (set when she books or switches language), and the workspace shows it next to her phone number so the salon can reply in her language.

**Sign-in emails:** Supabase sends the confirmation and password-reset emails in English by default. To send them in Arabic or French, edit the templates in Supabase -> Authentication -> Email Templates.

## Before you launch
The six starter services have **placeholder prices and durations**, and the Arabic and French wording was written by an AI assistant: please have a native speaker of each language review the site text (`lib/i18n/dictionaries/`) and the starter menu. Review each in `/admin` -> Services (or hide it) before announcing the site.

## What the public website can read
Active services and products, the current promotion, active bookable team members (name, title, bio, photo only), and three settings: `public_business_profile`, `public_contact`, `public_social_links`. Everything else (profiles, appointments, orders, payments, messages) is private.
