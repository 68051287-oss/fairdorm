-- FairDorm update 9: who is this account? (student, dorm owner, or general user)
-- Run once in Supabase (SQL Editor > New query > paste > Run), after update-8.sql. Safe to run again.
--
-- Before: every new account was treated as a student, so parents and dorm owners showed up as
-- "Student not verified". Now each account says what it is. People choose once after their first
-- login; @kmitl.ac.th emails are students automatically, and owners who verified a phone are owners.
-- This only changes the label and where people are sent. Permissions still come from role and
-- student_verified, exactly as before.

alter table profiles add column if not exists account_type text
  check (account_type is null or account_type in ('student', 'owner', 'other'));

-- New accounts: university email = student, everyone else chooses on the welcome page
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare uni boolean := coalesce(new.email, '') ilike '%@kmitl.ac.th';
begin
  insert into public.profiles (id, display_name, student_verified, account_type)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
          uni,
          case when uni then 'student' end)
  on conflict (id) do nothing;
  return new;
end $$;

-- Existing accounts: fill in what we already know
update profiles set account_type = 'owner'
where account_type is null and (role = 'owner'
  or id in (select user_id from phone_checks where verified_at is not null)
  or id in (select user_id from verifications where kind = 'owner'));
update profiles set account_type = 'student'
where account_type is null and (role = 'tenant' or student_verified
  or id in (select id from auth.users where email ilike '%@kmitl.ac.th'));

-- Each person sets their own type (a student can't turn into an owner role this way: role is unchanged)
create or replace function public.set_account_type(kind text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if kind not in ('student', 'owner', 'other') then raise exception 'Unknown account type'; end if;
  update profiles set account_type = kind where id = auth.uid();
end $$;
revoke execute on function set_account_type(text) from public, anon;
grant execute on function set_account_type(text) to authenticated;

-- A verified owner phone makes the account an owner account
create or replace function public.fd_owner_on_phone()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.verified_at is not null then
    update profiles set account_type = 'owner' where id = new.user_id and account_type is distinct from 'owner';
  end if;
  return new;
end $$;
drop trigger if exists phone_verified_owner on phone_checks;
create trigger phone_verified_owner after insert or update of verified_at on phone_checks
  for each row execute function fd_owner_on_phone();
