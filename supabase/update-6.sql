-- FairDorm update 6: roommate requests (both must accept), chat, rooms to share
-- Run once in Supabase (SQL Editor > New query > paste > Run), after update-5.sql. Safe to run again.

-- ---------- Posts: "looking" or "I have a room to share" ----------
alter table roommate_posts add column if not exists kind text not null default 'looking';
alter table roommate_posts drop constraint if exists roommate_posts_kind_check;
alter table roommate_posts add constraint roommate_posts_kind_check check (kind in ('looking', 'has_room'));
alter table roommate_posts add column if not exists dorm_id uuid references dorms(id) on delete set null;
alter table roommate_posts add column if not exists room_rent int check (room_rent is null or room_rent > 0);

-- LINE IDs are private now: only the poster (and admins) read the raw table.
-- Others see a contact only after both sides accept (my_roommate_connections below).
drop policy if exists "verified students read posts" on roommate_posts;
drop policy if exists "read own post" on roommate_posts;
create policy "read own post" on roommate_posts for select using (user_id = auth.uid() or is_admin());

-- Posting a room needs an approved stay at that dorm
drop policy if exists "verified students post" on roommate_posts;
create policy "verified students post" on roommate_posts for insert with check (
  user_id = auth.uid() and is_verified_student()
  and (kind = 'looking' or (dorm_id is not null and is_verified_tenant(dorm_id)))
);

create or replace view roommate_board as
  select p.id, p.university_id, p.display_name, p.gender, p.room_with, p.faculty, p.year, p.budget_max, p.move_in,
         p.sleep, p.clean, p.about, p.is_sample, p.created_at,
         p.kind, p.dorm_id, p.room_rent, d.name as dorm_name, (p.user_id = auth.uid()) as mine
  from roommate_posts p left join dorms d on d.id = p.dorm_id
  where p.status = 'active';
grant select on roommate_board to authenticated;

-- ---------- Requests: one side asks, the other accepts ----------
create table if not exists roommate_requests (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references roommate_posts(id) on delete cascade,
  from_user uuid not null references auth.users(id) on delete cascade,
  to_user uuid references auth.users(id) on delete cascade,          -- null for a sample post
  from_post uuid references roommate_posts(id) on delete set null,   -- the asker's own post, if any
  message text,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  unique (post_id, from_user)
);
alter table roommate_requests enable row level security;
drop policy if exists "people in a request read it" on roommate_requests;
create policy "people in a request read it" on roommate_requests for select using (from_user = auth.uid() or to_user = auth.uid() or is_admin());
-- no insert/update policies: only the functions below change requests

create table if not exists roommate_messages (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references roommate_requests(id) on delete cascade,
  sender uuid references auth.users(id) on delete set null,          -- null = the sample student
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
alter table roommate_messages enable row level security;

create or replace function public.in_accepted_request(r uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from roommate_requests
                 where id = r and status = 'accepted' and (from_user = auth.uid() or to_user = auth.uid()));
$$;

drop policy if exists "people in a chat read it" on roommate_messages;
create policy "people in a chat read it" on roommate_messages for select using (in_accepted_request(request_id));
drop policy if exists "people in a chat write" on roommate_messages;
create policy "people in a chat write" on roommate_messages for insert with check (sender = auth.uid() and in_accepted_request(request_id));

create or replace function public.send_roommate_request(post uuid, msg text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare p roommate_posts; mine uuid; rid uuid; demo boolean;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if not is_verified_student() then raise exception 'Only verified students can ask'; end if;
  select * into p from roommate_posts where id = post and status = 'active';
  if not found then raise exception 'This post is closed'; end if;
  if p.user_id = auth.uid() then raise exception 'This is your own post'; end if;
  select id into mine from roommate_posts where user_id = auth.uid() and status = 'active' order by created_at desc limit 1;
  insert into roommate_requests (post_id, from_user, to_user, from_post, message)
  values (post, auth.uid(), p.user_id, mine, nullif(trim(left(coalesce(msg, ''), 300)), ''))
  on conflict (post_id, from_user) do nothing
  returning id into rid;
  -- Demo: a sample student "accepts" right away and says hello, so the chat can be shown
  select demo_tools into demo from app_settings where id = 1;
  if rid is not null and p.user_id is null and coalesce(demo, false) then
    update roommate_requests set status = 'accepted' where id = rid;
    insert into roommate_messages (request_id, sender, body)
    values (rid, null, 'Hi! Thanks for asking. I''m still looking. When are you free to see the room? (sample student)');
  end if;
  return rid;
end $$;

create or replace function public.respond_roommate_request(req uuid, accept boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  update roommate_requests set status = case when accept then 'accepted' else 'declined' end
  where id = req and to_user = auth.uid() and status = 'pending';
  if not found then raise exception 'Not your request to answer'; end if;
end $$;

-- Everything about my requests, in and out. The other person's LINE ID only once accepted.
create or replace function public.my_roommate_connections()
returns table (id uuid, post_id uuid, direction text, status text, other_name text, other_gender text,
               other_faculty text, other_year smallint, other_kind text, message text, other_contact text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.id, r.post_id,
         case when r.from_user = auth.uid() then 'out' else 'in' end,
         r.status,
         coalesce(o.display_name, pr.display_name, 'Student'),
         o.gender, o.faculty, o.year, o.kind, r.message,
         case when r.status = 'accepted' then o.contact end,
         r.created_at
  from roommate_requests r
  left join roommate_posts o on o.id = case when r.from_user = auth.uid() then r.post_id else r.from_post end
  left join profiles pr on pr.id = case when r.from_user = auth.uid() then r.to_user else r.from_user end
  where r.from_user = auth.uid() or r.to_user = auth.uid()
  order by r.created_at desc;
$$;

revoke execute on function send_roommate_request(uuid, text), respond_roommate_request(uuid, boolean), my_roommate_connections() from anon;
grant execute on function send_roommate_request(uuid, text), respond_roommate_request(uuid, boolean), my_roommate_connections(), in_accepted_request(uuid) to authenticated;

-- One sample room to share, so the board shows both kinds
insert into roommate_posts (id, display_name, gender, room_with, faculty, year, budget_max, move_in, sleep, clean, about, contact, is_sample, kind, dorm_id, room_rent)
values ('7a1e0000-0000-4000-8000-000000000006', 'Nan', 'female', 'same', 'School of Engineering', 3, 2400, '2027-06-01', 'early', 'very',
        'I rent a two-person room and my roommate graduated. Quiet floor, 6 minutes to the front gate.', 'nan.sample', true,
        'has_room', '0b9f5c1e-2a41-4a7e-9a11-000000000001', 4800)
on conflict (id) do nothing;
