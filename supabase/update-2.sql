-- FairDorm update 2: reviews UI, roommates, owner sign-up with phone code, demo tools
-- Run this once in Supabase (SQL Editor > New query > paste > Run), after schema.sql.
-- Safe to run again.

-- ---------- Profiles: student check ----------
alter table profiles add column if not exists student_verified boolean not null default false;

-- University email = verified student (KMITL pilot)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, student_verified)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
          coalesce(new.email, '') ilike '%@kmitl.ac.th')
  on conflict (id) do nothing;
  return new;
end $$;

update profiles set student_verified = true
where id in (select id from auth.users where email ilike '%@kmitl.ac.th');

create or replace function public.is_verified_student()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and (student_verified or role in ('tenant', 'admin')));
$$;

-- ---------- App settings (demo tools on/off) ----------
create table if not exists app_settings (
  id int primary key default 1 check (id = 1),
  demo_tools boolean not null default true
);
insert into app_settings (id) values (1) on conflict (id) do nothing;
alter table app_settings enable row level security;
drop policy if exists "read settings" on app_settings;
create policy "read settings" on app_settings for select using (true);
drop policy if exists "admin writes settings" on app_settings;
create policy "admin writes settings" on app_settings for update using (is_admin()) with check (is_admin());

-- ---------- One review per tenant per dorm, one cost report per month ----------
create unique index if not exists reviews_one_per_user on reviews(dorm_id, user_id) where user_id is not null;
create unique index if not exists costs_one_per_month on cost_reports(dorm_id, user_id, month) where user_id is not null;

-- ---------- Dorms: owners cannot publish or verify themselves ----------
-- Trusted functions below set fairdorm.trusted = on to skip this guard.
create or replace function public.guard_dorm()
returns trigger language plpgsql security definer set search_path = public as $$
declare vphone text;
begin
  if is_admin() or coalesce(current_setting('fairdorm.trusted', true), '') = 'on' then return new; end if;
  if tg_op = 'INSERT' then
    select phone into vphone from phone_checks where user_id = auth.uid() and verified_at is not null;
    new.status := 'draft';
    new.is_sample := false;
    new.phone := vphone;
    new.phone_verified := vphone is not null;
    new.response_rate := null;
    new.lease_utilities_ok := null; new.lease_deposit_ok := null; new.lease_return_ok := null; new.lease_checked_at := null;
  else
    new.status := old.status;
    new.is_sample := old.is_sample;
    new.owner_id := old.owner_id;
    new.phone := old.phone;
    new.phone_verified := old.phone_verified;
    new.response_rate := old.response_rate;
    new.lease_utilities_ok := old.lease_utilities_ok; new.lease_deposit_ok := old.lease_deposit_ok;
    new.lease_return_ok := old.lease_return_ok; new.lease_checked_at := old.lease_checked_at;
  end if;
  return new;
end $$;

-- ---------- Owner phone check (6-digit code) ----------
-- A real SMS provider is not connected yet. While demo tools are on, the code is shown on screen.
create table if not exists phone_checks (
  user_id uuid primary key references auth.users(id) on delete cascade,
  phone text not null,
  code text not null,
  expires_at timestamptz not null,
  verified_at timestamptz
);
alter table phone_checks enable row level security; -- no policies: only the functions below touch it

drop trigger if exists dorms_guard on dorms;
create trigger dorms_guard before insert or update on dorms for each row execute function guard_dorm();

create or replace function public.request_phone_code(p text)
returns text language plpgsql security definer set search_path = public as $$
declare c text; demo boolean;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  p := regexp_replace(p, '[^0-9]', '', 'g');
  if p !~ '^0[0-9]{8,9}$' then raise exception 'Use a Thai phone number like 0812345678'; end if;
  c := lpad((floor(random() * 1000000))::int::text, 6, '0');
  insert into phone_checks (user_id, phone, code, expires_at, verified_at)
  values (auth.uid(), p, c, now() + interval '10 minutes', null)
  on conflict (user_id) do update set phone = excluded.phone, code = excluded.code, expires_at = excluded.expires_at, verified_at = null;
  select demo_tools into demo from app_settings where id = 1;
  return case when demo then c else null end;
end $$;

create or replace function public.verify_phone_code(c text)
returns boolean language plpgsql security definer set search_path = public as $$
declare ok boolean;
begin
  update phone_checks set verified_at = now()
  where user_id = auth.uid() and code = trim(c) and expires_at > now() and verified_at is null;
  ok := found;
  if ok then
    perform set_config('fairdorm.trusted', 'on', true);
    update dorms d set phone = pc.phone, phone_verified = true
    from phone_checks pc where pc.user_id = auth.uid() and d.owner_id = auth.uid();
  end if;
  return ok;
end $$;

create or replace function public.my_phone_status()
returns table (phone text, verified boolean) language sql stable security definer set search_path = public as $$
  select phone, verified_at is not null from phone_checks where user_id = auth.uid();
$$;

-- ---------- Owner replies to a review (cannot edit or delete it) ----------
create or replace function public.owner_reply(review uuid, reply text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from reviews r join dorms d on d.id = r.dorm_id where r.id = review and d.owner_id = auth.uid()) then
    raise exception 'Only the owner of this dorm can reply';
  end if;
  update reviews set owner_reply = nullif(trim(left(reply, 500)), '') where id = review;
end $$;

-- ---------- Roommate finder ----------
create table if not exists roommate_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  university_id text not null default 'kmitl' references universities(id),
  display_name text not null,
  gender text not null check (gender in ('female', 'male', 'other')),
  room_with text not null default 'same' check (room_with in ('same', 'any')),
  faculty text,
  year smallint check (year between 1 and 8),
  budget_max int not null check (budget_max > 0),
  move_in date,
  sleep text check (sleep in ('early', 'late', 'flexible')),
  clean text check (clean in ('very', 'normal', 'relaxed')),
  about text,
  contact text,                       -- LINE ID, shown only to verified students
  status text not null default 'active' check (status in ('active', 'closed')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
alter table roommate_posts enable row level security;

drop policy if exists "verified students read posts" on roommate_posts;
create policy "verified students read posts" on roommate_posts for select using (is_verified_student() or user_id = auth.uid());
drop policy if exists "verified students post" on roommate_posts;
create policy "verified students post" on roommate_posts for insert with check (user_id = auth.uid() and is_verified_student());
drop policy if exists "edit own post" on roommate_posts;
create policy "edit own post" on roommate_posts for update using (user_id = auth.uid() or is_admin()) with check (user_id = auth.uid() or is_admin());
drop policy if exists "delete own post" on roommate_posts;
create policy "delete own post" on roommate_posts for delete using (user_id = auth.uid() or is_admin());

-- Board for any signed-in user: no contact, no user id
create or replace view roommate_board as
  select id, university_id, display_name, gender, room_with, faculty, year, budget_max, move_in, sleep, clean, about, is_sample, created_at
  from roommate_posts where status = 'active';
grant select on roommate_board to authenticated;

-- ---------- Demo tools: switch your own role for the class presentation ----------
-- Turn off in Admin when the demo is over.
create or replace function public.demo_switch(new_role text, dorm uuid default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if not coalesce((select demo_tools from app_settings where id = 1), false) then raise exception 'Demo tools are off'; end if;
  if new_role not in ('student', 'tenant', 'owner', 'admin') then raise exception 'Unknown role'; end if;
  update profiles set role = new_role, student_verified = true where id = auth.uid();
  if new_role = 'tenant' and dorm is not null
     and not exists (select 1 from verifications where user_id = auth.uid() and dorm_id = dorm and kind = 'tenant' and status = 'approved') then
    insert into verifications (user_id, dorm_id, kind, status, note, decided_at)
    values (auth.uid(), dorm, 'tenant', 'approved', 'Approved by demo tools', now());
  end if;
  if new_role = 'owner' and dorm is not null then
    perform set_config('fairdorm.trusted', 'on', true);
    update dorms set owner_id = auth.uid() where id = dorm and is_sample;
  end if;
end $$;

revoke execute on function demo_switch(text, uuid), request_phone_code(text), verify_phone_code(text), owner_reply(uuid, text), my_phone_status() from anon;
grant execute on function demo_switch(text, uuid), request_phone_code(text), verify_phone_code(text), owner_reply(uuid, text), my_phone_status(), is_verified_student(), is_verified_tenant(uuid) to authenticated;

-- ---------- Sample roommate posts ----------
insert into roommate_posts (id, display_name, gender, room_with, faculty, year, budget_max, move_in, sleep, clean, about, contact, is_sample) values
  ('7a1e0000-0000-4000-8000-000000000001', 'Ploy', 'female', 'same', 'School of Engineering', 2, 3500, '2027-06-01', 'early', 'very', 'Quiet, studies at night only before exams. Looking for a room near the front gate.', 'ploy.sample', true),
  ('7a1e0000-0000-4000-8000-000000000002', 'Mint', 'female', 'same', 'School of Science', 1, 3000, '2027-06-01', 'flexible', 'normal', 'First year, cooks sometimes. Fine with a small room if it is close to campus.', 'mint.sample', true),
  ('7a1e0000-0000-4000-8000-000000000003', 'Tee', 'male', 'same', 'School of Information Technology', 3, 4000, '2027-05-15', 'late', 'normal', 'Games and codes late, uses headphones. Wants a room with good internet.', 'tee.sample', true),
  ('7a1e0000-0000-4000-8000-000000000004', 'Bank', 'male', 'any', 'KMITL Business School', 2, 3200, '2027-06-01', 'early', 'relaxed', 'Plays football in the evening, out most weekends.', 'bank.sample', true),
  ('7a1e0000-0000-4000-8000-000000000005', 'Fah', 'other', 'any', 'School of Architecture, Art and Design', 4, 3800, '2027-05-20', 'late', 'very', 'Model-making at home sometimes, keeps shared space tidy.', 'fah.sample', true)
on conflict (id) do nothing;
