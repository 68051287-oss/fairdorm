-- FairDorm database (Supabase / PostgreSQL)
-- Run this whole file once in Supabase: SQL Editor > New query > paste > Run.
-- Then run seed.sql to add the sample dorms.


-- ---------- Universities and faculties ----------
create table if not exists universities (
  id text primary key,                      -- e.g. 'kmitl'
  name text not null,
  short_name text not null,
  utility_provider text not null default 'MEA',  -- MEA (Bangkok area) or PEA
  lat double precision,
  lng double precision,
  active boolean not null default false
);

create table if not exists faculties (
  id serial primary key,
  university_id text not null references universities(id) on delete cascade,
  name text not null
);

-- ---------- People ----------
-- One row per signed-in user. Created automatically on first sign-in.
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'student'
    check (role in ('student', 'tenant', 'owner', 'admin', 'university')),
  university_id text references universities(id),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

-- ---------- Dorms ----------
create table if not exists dorms (
  id uuid primary key default gen_random_uuid(),
  university_id text not null references universities(id),
  owner_id uuid references auth.users(id),
  name text not null,
  address text,
  lat double precision,
  lng double precision,
  distance_m int,
  walk_min int,
  rent_min int not null,
  rent_max int,
  room_for_two boolean not null default false,
  -- what the owner advertises
  advertised_elec_rate numeric(6,2),
  advertised_water_rate numeric(6,2),
  advertised_other_fees int not null default 0,
  -- vacancy (must be confirmed every 7 days)
  rooms_available int not null default 0,
  vacancy_confirmed_at timestamptz,
  -- owner contact
  phone_verified boolean not null default false,
  phone text,
  response_rate int,                         -- percent
  -- the building's own utility bill, uploaded by the owner
  utility_cost_per_unit numeric(6,2),
  utility_bill_month date,
  -- lease checklist (2025 OCPB notification)
  units_total int,
  licensed_dormitory boolean not null default false,
  lease_utilities_ok boolean,
  lease_deposit_ok boolean,
  lease_return_ok boolean,
  lease_checked_at date,
  travel jsonb not null default '[]'::jsonb, -- [{ "place": "School of Engineering", "time": "8 min walk" }]
  is_sample boolean not null default false,
  status text not null default 'published' check (status in ('draft', 'published', 'hidden')),
  created_at timestamptz not null default now()
);
create index if not exists dorms_university_idx on dorms(university_id);

-- Real monthly costs reported by verified tenants
create table if not exists cost_reports (
  id uuid primary key default gen_random_uuid(),
  dorm_id uuid not null references dorms(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  month date not null,
  rent int not null,
  elec_rate numeric(6,2),
  water_rate numeric(6,2),
  other_fees int not null default 0,
  total int not null,
  created_at timestamptz not null default now()
);

-- Reviews: only verified tenants can write them, owners can reply but not delete
create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  dorm_id uuid not null references dorms(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  stayed_from int not null,
  stayed_to int,
  rating_clean smallint not null check (rating_clean between 1 and 5),
  rating_safety smallint not null check (rating_safety between 1 and 5),
  rating_noise smallint not null check (rating_noise between 1 and 5),
  rating_repairs smallint not null check (rating_repairs between 1 and 5),
  body text not null,
  deposit_returned boolean,
  deposit_days int,
  owner_reply text,
  status text not null default 'published' check (status in ('published', 'reported', 'hidden')),
  created_at timestamptz not null default now()
);

-- Utility tariffs the admin keeps up to date (used for "estimate only")
create table if not exists utility_tariffs (
  id serial primary key,
  provider text not null,                  -- MEA, PEA, MWA (water), PWA (water)
  kind text not null default 'electricity' check (kind in ('electricity', 'water')),
  avg_rate_per_unit numeric(6,2) not null,
  effective_from date not null,
  note text,
  updated_at timestamptz not null default now()
);

-- Proof of stay (tenant) or ownership (owner), checked by an admin
create table if not exists verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  dorm_id uuid references dorms(id) on delete cascade,
  kind text not null check (kind in ('tenant', 'owner')),
  status text not null default 'pending' check (status in ('pending', 'needs_proof', 'approved', 'rejected')),
  checks jsonb not null default '{}'::jsonb, -- { "name": true, "dorm": true, "dates": null }
  note text,
  decided_by uuid references auth.users(id),
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

-- "Can't reach the owner" reports
create table if not exists reach_reports (
  id uuid primary key default gen_random_uuid(),
  dorm_id uuid not null references dorms(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  note text,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- Public views (no personal data) ----------
-- Reviews without user_id, so reviewers stay anonymous to everyone, owners included.
create or replace view public_reviews as
  select id, dorm_id, stayed_from, stayed_to, rating_clean, rating_safety, rating_noise, rating_repairs,
         body, deposit_returned, deposit_days, owner_reply, created_at
  from reviews where status = 'published';

-- Median real costs per dorm
create or replace view dorm_cost_summary as
  select dorm_id,
         count(*)::int as reports,
         percentile_cont(0.5) within group (order by rent)::int as rent,
         percentile_cont(0.5) within group (order by elec_rate)::numeric(6,2) as elec_rate,
         percentile_cont(0.5) within group (order by water_rate)::numeric(6,2) as water_rate,
         percentile_cont(0.5) within group (order by other_fees)::int as other_fees,
         percentile_cont(0.5) within group (order by total)::int as total
  from cost_reports group by dorm_id;

-- Open "can't reach" reports in the last 30 days, per dorm
create or replace view dorm_reach_flags as
  select dorm_id, count(*)::int as reports_30d
  from reach_reports where not resolved and created_at > now() - interval '30 days'
  group by dorm_id;

grant select on public_reviews, dorm_cost_summary to anon, authenticated;
grant select on dorm_reach_flags to authenticated;

-- ---------- Row level security ----------
alter table universities enable row level security;
alter table faculties enable row level security;
alter table profiles enable row level security;
alter table dorms enable row level security;
alter table cost_reports enable row level security;
alter table reviews enable row level security;
alter table utility_tariffs enable row level security;
alter table verifications enable row level security;
alter table reach_reports enable row level security;

-- helper: is this user an approved tenant of this dorm?
create or replace function public.is_verified_tenant(d uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from verifications
                 where user_id = auth.uid() and dorm_id = d and kind = 'tenant' and status = 'approved');
$$;

-- Everyone can read universities, faculties, published dorms and tariffs
drop policy if exists "read universities" on universities;
create policy "read universities" on universities for select using (true);
drop policy if exists "read faculties" on faculties;
create policy "read faculties" on faculties for select using (true);
drop policy if exists "read published dorms" on dorms;
create policy "read published dorms" on dorms for select using (status = 'published' or owner_id = auth.uid() or is_admin());
drop policy if exists "read tariffs" on utility_tariffs;
create policy "read tariffs" on utility_tariffs for select using (true);

-- Admin can change universities, dorms and tariffs; owners can edit their own dorm
drop policy if exists "admin writes universities" on universities;
create policy "admin writes universities" on universities for all using (is_admin()) with check (is_admin());
drop policy if exists "admin writes tariffs" on utility_tariffs;
create policy "admin writes tariffs" on utility_tariffs for all using (is_admin()) with check (is_admin());
drop policy if exists "owner or admin updates dorm" on dorms;
create policy "owner or admin updates dorm" on dorms for update using (owner_id = auth.uid() or is_admin()) with check (owner_id = auth.uid() or is_admin());
drop policy if exists "owner or admin adds dorm" on dorms;
create policy "owner or admin adds dorm" on dorms for insert with check (owner_id = auth.uid() or is_admin());

-- Profiles: you see your own; admins see all; only admins change roles
drop policy if exists "read own profile" on profiles;
create policy "read own profile" on profiles for select using (id = auth.uid() or is_admin());
drop policy if exists "admin updates profiles" on profiles;
create policy "admin updates profiles" on profiles for update using (is_admin()) with check (is_admin());

-- Reviews and cost reports: only verified tenants of that dorm can add them.
-- The raw tables are readable only by the writer and admins (public reads use the views).
drop policy if exists "tenant adds review" on reviews;
create policy "tenant adds review" on reviews for insert with check (user_id = auth.uid() and is_verified_tenant(dorm_id));
drop policy if exists "read own review" on reviews;
create policy "read own review" on reviews for select using (user_id = auth.uid() or is_admin());
drop policy if exists "admin moderates review" on reviews;
create policy "admin moderates review" on reviews for update using (is_admin()) with check (is_admin());

drop policy if exists "tenant adds costs" on cost_reports;
create policy "tenant adds costs" on cost_reports for insert with check (user_id = auth.uid() and is_verified_tenant(dorm_id));
drop policy if exists "read own costs" on cost_reports;
create policy "read own costs" on cost_reports for select using (user_id = auth.uid() or is_admin());

-- Verifications: you ask for your own; admins decide
drop policy if exists "ask verification" on verifications;
create policy "ask verification" on verifications for insert with check (user_id = auth.uid() and status = 'pending');
drop policy if exists "read own verification" on verifications;
create policy "read own verification" on verifications for select using (user_id = auth.uid() or is_admin());
drop policy if exists "admin decides verification" on verifications;
create policy "admin decides verification" on verifications for update using (is_admin()) with check (is_admin());

-- Can't-reach reports: any signed-in user can file one; admins read and resolve
drop policy if exists "file reach report" on reach_reports;
create policy "file reach report" on reach_reports for insert with check (user_id = auth.uid());
drop policy if exists "admin reads reach reports" on reach_reports;
create policy "admin reads reach reports" on reach_reports for select using (is_admin());
drop policy if exists "admin resolves reach reports" on reach_reports;
create policy "admin resolves reach reports" on reach_reports for update using (is_admin()) with check (is_admin());
