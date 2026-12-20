-- PRINCESS RAHMA 0003: Arabic and French text for the website.
-- Run AFTER 0001 and 0002. Safe to run more than once. Changes no existing text and removes nothing.
--
-- Each of these tables gets a "translations" column that holds the Arabic and French versions of its text, like:
--   {"ar": {"name": "…", "short_description": "…"}, "fr": {"name": "…", "short_description": "…"}}
-- The English text in the normal columns stays the original and is shown whenever a translation is missing.
begin;

alter table public.services           add column if not exists translations jsonb not null default '{}'::jsonb;
alter table public.products           add column if not exists translations jsonb not null default '{}'::jsonb;
alter table public.service_categories add column if not exists translations jsonb not null default '{}'::jsonb;
alter table public.product_categories add column if not exists translations jsonb not null default '{}'::jsonb;
alter table public.promotions         add column if not exists translations jsonb not null default '{}'::jsonb;
alter table public.staff_members      add column if not exists translations jsonb not null default '{}'::jsonb;

do $$ declare t text; begin
  foreach t in array array['services','products','service_categories','product_categories','promotions','staff_members'] loop
    execute format('alter table public.%I drop constraint if exists %I', t, t || '_translations_object');
    execute format('alter table public.%I add constraint %I check (jsonb_typeof(translations) = ''object'')', t, t || '_translations_object');
  end loop;
end $$;

-- The public team list now carries the translations too (still no link to anyone's login account).
drop view if exists public.public_staff;
create view public.public_staff as
  select id, display_name, job_title, bio, photo_url, translations
  from public.staff_members
  where is_active and is_bookable;
grant select on public.public_staff to anon, authenticated;

-- Arabic and French for the starter menu. Only filled in where nothing has been written yet,
-- so anything the salon translated itself is never overwritten.
update public.service_categories c set translations = v.t::jsonb
from (values
  ('skincare',               $j${"ar":{"name":"العناية بالبشرة"},"fr":{"name":"Soins de la peau"}}$j$),
  ('haircare-styling',       $j${"ar":{"name":"العناية بالشعر والتصفيف"},"fr":{"name":"Soins capillaires & coiffure"}}$j$),
  ('makeup',                 $j${"ar":{"name":"المكياج"},"fr":{"name":"Maquillage"}}$j$),
  ('nails',                  $j${"ar":{"name":"الأظافر"},"fr":{"name":"Ongles"}}$j$),
  ('arabian-beauty-rituals', $j${"ar":{"name":"طقوس الجمال العربية"},"fr":{"name":"Rituels de beauté orientaux"}}$j$),
  ('bridal-packages',        $j${"ar":{"name":"باقات العروس"},"fr":{"name":"Forfaits mariée"}}$j$)
) as v(slug, t)
where c.slug = v.slug and c.translations = '{}'::jsonb;

update public.services s set translations = v.t::jsonb
from (values
  ('radiance-facial',     $j${"ar":{"name":"جلسة النضارة للوجه","short_description":"جلسة عناية بالوجه تركّز على التنظيف والترطيب."},"fr":{"name":"Soin éclat du visage","short_description":"Un soin du visage axé sur le nettoyage et l’hydratation."}}$j$),
  ('hair-ritual',         $j${"ar":{"name":"طقوس العناية بالشعر","short_description":"عناية مغذية وغسل وتصفيف احترافي."},"fr":{"name":"Rituel capillaire","short_description":"Soin nourrissant, shampoing et coiffage professionnel."}}$j$),
  ('event-makeup',        $j${"ar":{"name":"مكياج المناسبات","short_description":"مكياج للاحتفالات والمناسبات الخاصة."},"fr":{"name":"Maquillage de soirée","short_description":"Maquillage pour les fêtes et les occasions spéciales."}}$j$),
  ('nail-care',           $j${"ar":{"name":"مانيكير وباديكير","short_description":"عناية باليدين والقدمين والأظافر."},"fr":{"name":"Manucure & pédicure","short_description":"Soin des mains, des pieds et des ongles."}}$j$),
  ('arabian-body-ritual', $j${"ar":{"name":"طقوس الجسم العربية","short_description":"تجربة عناية بالجسم مستوحاة من التقاليد."},"fr":{"name":"Rituel corporel oriental","short_description":"Une expérience de soin du corps d’inspiration traditionnelle."}}$j$),
  ('bridal-beauty',       $j${"ar":{"name":"استشارة جمال العروس","short_description":"خططي لتحضيراتك الجمالية ليومك الخاص."},"fr":{"name":"Consultation beauté mariée","short_description":"Planifiez votre préparation beauté pour votre grand jour."}}$j$)
) as v(slug, t)
where s.slug = v.slug and s.translations = '{}'::jsonb;

update public.product_categories c set translations = v.t::jsonb
from (values
  ('skincare',           $j${"ar":{"name":"العناية بالبشرة"},"fr":{"name":"Soins de la peau"}}$j$),
  ('haircare',           $j${"ar":{"name":"العناية بالشعر"},"fr":{"name":"Soins capillaires"}}$j$),
  ('makeup',             $j${"ar":{"name":"المكياج"},"fr":{"name":"Maquillage"}}$j$),
  ('beauty-accessories', $j${"ar":{"name":"إكسسوارات الجمال"},"fr":{"name":"Accessoires beauté"}}$j$)
) as v(slug, t)
where c.slug = v.slug and c.translations = '{}'::jsonb;

commit;
