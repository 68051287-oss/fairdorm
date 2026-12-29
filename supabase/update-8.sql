-- FairDorm update 8: end a roommate chat
-- Run once in Supabase (SQL Editor > New query > paste > Run), after update-7.sql. Safe to run again.
--
-- Ending a chat closes every request between the two students (so duplicate chats go too),
-- hides each other's LINE ID and stops new messages. Either side can ask to connect again later.

alter table roommate_requests drop constraint if exists roommate_requests_status_check;
alter table roommate_requests add constraint roommate_requests_status_check
  check (status in ('pending', 'accepted', 'declined', 'closed'));
alter table roommate_requests add column if not exists closed_by uuid references auth.users(id) on delete set null;
alter table roommate_requests add column if not exists closed_at timestamptz;

create or replace function public.close_roommate_chat(req uuid)
returns void language plpgsql security definer set search_path = public as $$
declare r roommate_requests; other uuid;
begin
  select * into r from roommate_requests where id = req and (from_user = auth.uid() or to_user = auth.uid());
  if not found then raise exception 'Not your chat'; end if;
  other := case when r.from_user = auth.uid() then r.to_user else r.from_user end;
  update roommate_requests set status = 'closed', closed_by = auth.uid(), closed_at = now()
  where status in ('pending', 'accepted')
    and (id = req
         or (other is not null and ((from_user = auth.uid() and to_user = other) or (from_user = other and to_user = auth.uid()))));
end $$;

-- Asking again after a chat was ended opens a new request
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
  on conflict (post_id, from_user) do update
    set status = 'pending', message = excluded.message, from_post = excluded.from_post,
        created_at = now(), closed_by = null, closed_at = null
    where roommate_requests.status = 'closed'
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

-- Same as before, plus the other student's id so the site can show one row per person
drop function if exists my_roommate_connections();
create function public.my_roommate_connections()
returns table (id uuid, post_id uuid, direction text, status text, other_name text, other_gender text,
               other_faculty text, other_year smallint, other_kind text, message text, other_contact text,
               created_at timestamptz, other_user uuid)
language sql stable security definer set search_path = public as $$
  select r.id, r.post_id,
         case when r.from_user = auth.uid() then 'out' else 'in' end,
         r.status,
         coalesce(o.display_name, pr.display_name, 'Student'),
         o.gender, o.faculty, o.year, o.kind, r.message,
         case when r.status = 'accepted' then o.contact end,
         r.created_at,
         case when r.from_user = auth.uid() then r.to_user else r.from_user end
  from roommate_requests r
  left join roommate_posts o on o.id = case when r.from_user = auth.uid() then r.post_id else r.from_post end
  left join profiles pr on pr.id = case when r.from_user = auth.uid() then r.to_user else r.from_user end
  where r.from_user = auth.uid() or r.to_user = auth.uid()
  order by r.created_at desc;
$$;

revoke execute on function close_roommate_chat(uuid), my_roommate_connections(), send_roommate_request(uuid, text) from public, anon;
grant execute on function close_roommate_chat(uuid), my_roommate_connections(), send_roommate_request(uuid, text) to authenticated;
