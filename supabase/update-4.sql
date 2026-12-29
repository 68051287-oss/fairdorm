-- FairDorm update 4: real dorms near KMITL from public listings
-- Run once in Supabase (SQL Editor > New query > paste > Run), after update-3.sql. Safe to run again.
--
-- Only what the public listing shows: name, area, advertised rent and distance from KMITL.
-- No reviews, costs, phone numbers or badges: nothing here is verified until the owner joins.

alter table dorms add column if not exists source_note text;  -- where the public info came from
alter table dorms add column if not exists source_url text;

-- The dorm guard would turn these into drafts; this script is trusted
select set_config('fairdorm.trusted', 'on', false);

insert into dorms (id, university_id, name, address, distance_m, walk_min, rent_min, rent_max, rooms_available,
                   phone_verified, is_sample, status, source_note, source_url, travel)
values
  ('0b9f5c1e-2a41-4a7e-9a11-100000000001', 'kmitl', 'Horpak 54 (female only)', 'Soi Lat Krabang 54, Lat Krabang', 890, 11, 2200, 3000, 0,
   false, false, 'published', 'RentHub listing, updated 10 Aug 2026', 'https://www.renthub.in.th/en/apartment/king-mongkut-institute-of-technology-ladkrabang/2', '[]'),
  ('0b9f5c1e-2a41-4a7e-9a11-100000000002', 'kmitl', 'MYPLACE-4', 'Lat Krabang', 880, 11, 3500, 3800, 0,
   false, false, 'published', 'RentHub listing, updated 9 Aug 2026', 'https://www.renthub.in.th/en/apartment/king-mongkut-institute-of-technology-ladkrabang/2', '[]'),
  ('0b9f5c1e-2a41-4a7e-9a11-100000000003', 'kmitl', 'Pornthep', 'Lat Krabang', 940, 12, 3300, 3500, 0,
   false, false, 'published', 'RentHub listing, updated 29 Jul 2026', 'https://www.renthub.in.th/en/apartment/king-mongkut-institute-of-technology-ladkrabang/2', '[]'),
  ('0b9f5c1e-2a41-4a7e-9a11-100000000004', 'kmitl', 'The P.P. One Student Dormitory', 'Lat Krabang', 1200, 15, 5500, 12000, 0,
   false, false, 'published', 'RentHub listing, updated 22 Jul 2026', 'https://www.renthub.in.th/en/the-p-p-one-student-dormitory', '[]'),
  ('0b9f5c1e-2a41-4a7e-9a11-100000000005', 'kmitl', 'SCM.Place Ladkrabang', 'Lat Krabang', 840, 11, 3800, 4500, 0,
   false, false, 'published', 'RentHub listing, updated 28 Jun 2026', 'https://www.renthub.in.th/en/scm-place-ladkrabang', '[]'),
  ('0b9f5c1e-2a41-4a7e-9a11-100000000006', 'kmitl', 'Studio home', 'Lat Krabang', 920, 12, 3600, 5600, 0,
   false, false, 'published', 'RentHub listing, updated 6 Jun 2026', 'https://www.renthub.in.th/en/apartment/king-mongkut-institute-of-technology-ladkrabang/2', '[]'),
  ('0b9f5c1e-2a41-4a7e-9a11-100000000007', 'kmitl', 'U: Dee Apartment', 'Lat Krabang', 960, 12, 4500, 4500, 0,
   false, false, 'published', 'RentHub listing, updated 31 May 2026', 'https://www.renthub.in.th/en/apartment/king-mongkut-institute-of-technology-ladkrabang/2', '[]'),
  ('0b9f5c1e-2a41-4a7e-9a11-100000000008', 'kmitl', 'AP House KMITL', 'Lat Krabang', 860, 11, 5000, 5300, 0,
   false, false, 'published', 'RentHub listing, updated 4 Apr 2026', 'https://www.renthub.in.th/en/ap-house-kmit-l', '[]')
on conflict (id) do nothing;

select set_config('fairdorm.trusted', '', false);
