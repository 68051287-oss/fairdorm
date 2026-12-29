-- FairDorm update 7: report rude words, sexual or nude images, harassment and spam
-- Run once in Supabase (SQL Editor > New query > paste > Run), after update-6.sql. Safe to run again.
--
-- What it does
--   * Anyone signed in can report a review, an owner reply, a dorm photo, a roommate post or a chat message.
--   * Content is hidden at once when: a chat message is reported (only the other person can report it),
--     or a dorm photo is reported as sexual or nude. Anything else is hidden after 3 different people report it.
--   * An admin then removes it for good or puts it back. A removed item counts as a strike for its author.
--   * Posts with common Thai and English swear words are blocked before they are saved.

-- ---------- Places to mark content as hidden ----------
alter table reviews add column if not exists owner_reply_hidden boolean not null default false;
alter table roommate_messages add column if not exists hidden boolean not null default false;
alter table dorms add column if not exists hidden_photos text[] not null default '{}';
alter table profiles add column if not exists strikes int not null default 0;

alter table roommate_posts drop constraint if exists roommate_posts_status_check;
alter table roommate_posts add constraint roommate_posts_status_check check (status in ('active', 'closed', 'hidden'));

-- A hidden owner reply never reaches the public page
create or replace view public_reviews as
  select id, dorm_id, stayed_from, stayed_to, rating_clean, rating_safety, rating_noise, rating_repairs,
         body, deposit_returned, deposit_days,
         case when owner_reply_hidden then null else owner_reply end as owner_reply,
         created_at
  from reviews where status in ('published', 'reported');
grant select on public_reviews to anon, authenticated;

-- ---------- Reports ----------
create table if not exists content_reports (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('review', 'reply', 'dorm_photo', 'roommate_post', 'message')),
  target_id uuid not null,              -- review, dorm, post or message id
  photo text,                           -- the photo URL, for kind = 'dorm_photo'
  reason text not null check (reason in ('rude', 'sexual', 'harassment', 'personal_info', 'spam', 'other')),
  note text check (note is null or char_length(note) <= 300),
  reporter uuid not null references auth.users(id) on delete cascade,
  status text not null default 'open' check (status in ('open', 'removed', 'kept')),
  decided_by uuid references auth.users(id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
-- One open report per person per item
create unique index if not exists content_reports_once
  on content_reports (kind, target_id, coalesce(photo, ''), reporter) where status = 'open';
alter table content_reports enable row level security;
drop policy if exists "read own reports" on content_reports;
create policy "read own reports" on content_reports for select using (reporter = auth.uid() or is_admin());
-- no insert/update policies: only the functions below write reports

-- Who wrote it (for strikes and for the admin queue)
create or replace function public.fd_author(k text, target uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select case k
    when 'review' then (select user_id from reviews where id = target)
    when 'reply' then (select d.owner_id from reviews r join dorms d on d.id = r.dorm_id where r.id = target)
    when 'roommate_post' then (select user_id from roommate_posts where id = target)
    when 'message' then (select sender from roommate_messages where id = target)
    when 'dorm_photo' then (select owner_id from dorms where id = target)
  end;
$$;

-- Hide or show one item
create or replace function public.fd_set_hidden(k text, target uuid, pic text, hide boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if k = 'review' then
    update reviews set status = case when hide then 'hidden' else 'published' end where id = target;
  elsif k = 'reply' then
    update reviews set owner_reply_hidden = hide where id = target;
  elsif k = 'roommate_post' then
    update roommate_posts set status = case when hide then 'hidden' else 'active' end where id = target and status in ('active', 'hidden');
  elsif k = 'message' then
    update roommate_messages set hidden = hide where id = target;
  elsif k = 'dorm_photo' then
    perform set_config('fairdorm.trusted', 'on', true);
    update dorms set hidden_photos = case when hide then array_append(array_remove(hidden_photos, pic), pic)
                                          else array_remove(hidden_photos, pic) end
    where id = target;
  end if;
end $$;
revoke execute on function fd_set_hidden(text, uuid, text, boolean) from public, anon, authenticated;
revoke execute on function fd_author(text, uuid) from public, anon, authenticated;

-- Report something. Returns 'hidden' when it was taken down right away, otherwise 'sent'.
create or replace function public.report_content(k text, target uuid, why text, note text default null, photo text default null)
returns text language plpgsql security definer set search_path = public as $$
declare ok boolean; n int; hide boolean;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if k not in ('review', 'reply', 'dorm_photo', 'roommate_post', 'message')
     or why not in ('rude', 'sexual', 'harassment', 'personal_info', 'spam', 'other') then
    raise exception 'Unknown report';
  end if;
  if k <> 'dorm_photo' then photo := null; end if;

  -- You can only report what you can see
  ok := case k
    when 'review' then exists (select 1 from reviews where id = target and status in ('published', 'reported'))
    when 'reply' then exists (select 1 from reviews where id = target and owner_reply is not null and status in ('published', 'reported'))
    when 'roommate_post' then exists (select 1 from roommate_posts where id = target and status = 'active')
    when 'message' then exists (select 1 from roommate_messages m where m.id = target
                                and m.sender is distinct from auth.uid() and in_accepted_request(m.request_id))
    when 'dorm_photo' then exists (select 1 from dorms where id = target and status = 'published'
                                   and (photo = any(coalesce(photo_urls, '{}')) or photo = photo_url))
  end;
  if not coalesce(ok, false) then raise exception 'Nothing to report here'; end if;

  insert into content_reports (kind, target_id, photo, reason, note, reporter)
  values (k, target, photo, why, nullif(trim(left(coalesce(note, ''), 300)), ''), auth.uid())
  on conflict do nothing;

  select count(distinct reporter) into n from content_reports
  where kind = k and target_id = target and coalesce(content_reports.photo, '') = coalesce(report_content.photo, '') and status = 'open';

  if k = 'review' then update reviews set status = 'reported' where id = target and status = 'published'; end if;

  hide := k = 'message' or (k = 'dorm_photo' and why = 'sexual') or n >= 3;
  if hide then perform fd_set_hidden(k, target, photo, true); end if;
  return case when hide then 'hidden' else 'sent' end;
end $$;

-- Admin: remove for good (strike for the author) or put it back
create or replace function public.decide_report(k text, target uuid, pic text, remove boolean)
returns void language plpgsql security definer set search_path = public as $$
declare author uuid;
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  if remove then
    perform fd_set_hidden(k, target, pic, true);
    if k = 'dorm_photo' then
      perform set_config('fairdorm.trusted', 'on', true);
      update dorms set photo_urls = array_remove(coalesce(photo_urls, '{}'), pic),
                       photo_url = case when photo_url = pic then (array_remove(coalesce(photo_urls, '{}'), pic))[1] else photo_url end,
                       hidden_photos = array_remove(hidden_photos, pic)
      where id = target;
    end if;
    author := fd_author(k, target);
    if author is not null and exists (select 1 from content_reports where kind = k and target_id = target and status = 'open') then
      update profiles set strikes = strikes + 1 where id = author;
    end if;
  else
    perform fd_set_hidden(k, target, pic, false);
  end if;
  update content_reports set status = case when remove then 'removed' else 'kept' end, decided_by = auth.uid(), decided_at = now()
  where kind = k and target_id = target and coalesce(photo, '') = coalesce(pic, '') and status = 'open';
end $$;

-- Admin queue: one row per reported item
create or replace function public.admin_report_queue()
returns table (kind text, target_id uuid, photo text, reports bigint, reasons text[], notes text[], last_at timestamptz,
               hidden boolean, preview text, dorm_id uuid, dorm_name text, author_email text, author_strikes int)
language sql stable security definer set search_path = public as $$
  with g as (
    select c.kind, c.target_id, c.photo, count(distinct c.reporter) as reports,
           array_agg(distinct c.reason) as reasons, array_remove(array_agg(c.note), null) as notes, max(c.created_at) as last_at
    from content_reports c where c.status = 'open'
    group by c.kind, c.target_id, c.photo
  )
  select g.kind, g.target_id, g.photo, g.reports, g.reasons, g.notes, g.last_at,
         coalesce(case g.kind
           when 'review' then r.status = 'hidden'
           when 'reply' then r.owner_reply_hidden
           when 'roommate_post' then p.status = 'hidden'
           when 'message' then m.hidden
           when 'dorm_photo' then g.photo = any(d.hidden_photos)
         end, false),
         case g.kind
           when 'review' then r.body
           when 'reply' then r.owner_reply
           when 'roommate_post' then p.display_name || ': ' || coalesce(p.about, '')
           when 'message' then m.body
         end,
         dn.id, dn.name, u.email, coalesce(pr.strikes, 0)
  from g
  left join reviews r on g.kind in ('review', 'reply') and r.id = g.target_id
  left join roommate_posts p on g.kind = 'roommate_post' and p.id = g.target_id
  left join roommate_messages m on g.kind = 'message' and m.id = g.target_id
  left join dorms d on g.kind = 'dorm_photo' and d.id = g.target_id
  left join dorms dn on dn.id = coalesce(d.id, r.dorm_id, p.dorm_id)
  left join auth.users u on u.id = fd_author(g.kind, g.target_id)
  left join profiles pr on pr.id = u.id
  where is_admin()
  order by 8 desc, g.reports desc, g.last_at desc;
$$;

revoke execute on function report_content(text, uuid, text, text, text), decide_report(text, uuid, text, boolean), admin_report_queue() from public, anon;
grant execute on function report_content(text, uuid, text, text, text), decide_report(text, uuid, text, boolean), admin_report_queue() to authenticated;

-- The old "Report review" button now goes through report_content
drop function if exists report_review(uuid);

-- ---------- Block common swear words (Thai and English) ----------
-- The website checks the same list first and shows a friendly message. This is the backstop.
create or replace function public.fd_is_rude(t text)
returns boolean language plpgsql immutable as $$
declare latin text; joined text; thai text;
begin
  if t is null or t = '' then return false; end if;
  -- English: f*ck, fuuuck, sh1t ... (letters only, repeats squeezed, word starts kept)
  latin := regexp_replace(regexp_replace(translate(lower(t), '@$01!', 'asoii'), '[^a-z]+', ' ', 'g'), '([a-z])\1+', '\1', 'g');
  -- The strongest words, even when spelled out with dots or spaces (f.u.c.k)
  joined := replace(latin, ' ', '');
  -- Thai: drop spaces and symbols people put in to dodge the filter, squeeze repeats
  thai := regexp_replace(regexp_replace(t, '[^ก-๛]', '', 'g'), '(.)\1+', '\1', 'g');
  -- Normal words that contain a swear word
  thai := regexp_replace(thai, 'หีบ|สัสดี|เชี่ยว', '', 'g');
  return joined ~ '(fuck|cunt|bitch|whore)'
      or latin ~ '(fuck|\mshit(?!ake)|bitch|cunt|ashole|\mpusy|\msluts?\M|whore|\mnig+a)'
      or thai ~ '(ควย|เหี้ย|เชี่ย|สัส|หี|เย็ด|แตด|ระยำ|ส้นตีน|อีดอก|ดอกทอง|ชาติหมา|ไอ้สัตว์|อีสัตว์|ไอ้ควาย)';
end $$;

-- Trigger: checks the named text columns that are new or changed
create or replace function public.fd_block_rude()
returns trigger language plpgsql as $$
declare i int; txt text := ''; nv jsonb := to_jsonb(new); ov jsonb;
begin
  if tg_op = 'UPDATE' then ov := to_jsonb(old); end if;
  for i in 0 .. tg_nargs - 1 loop
    if ov is null or (nv ->> tg_argv[i]) is distinct from (ov ->> tg_argv[i]) then
      txt := txt || ' ' || coalesce(nv ->> tg_argv[i], '');
    end if;
  end loop;
  if fd_is_rude(txt) then
    raise exception 'FD_RUDE: please remove swear words before posting' using errcode = 'P0001';
  end if;
  return new;
end $$;

drop trigger if exists reviews_no_rude on reviews;
create trigger reviews_no_rude before insert or update of body, owner_reply on reviews
  for each row execute function fd_block_rude('body', 'owner_reply');
drop trigger if exists posts_no_rude on roommate_posts;
create trigger posts_no_rude before insert or update of display_name, about, faculty on roommate_posts
  for each row execute function fd_block_rude('display_name', 'about', 'faculty');
drop trigger if exists messages_no_rude on roommate_messages;
create trigger messages_no_rude before insert or update of body on roommate_messages
  for each row execute function fd_block_rude('body');
drop trigger if exists requests_no_rude on roommate_requests;
create trigger requests_no_rude before insert or update of message on roommate_requests
  for each row execute function fd_block_rude('message');
