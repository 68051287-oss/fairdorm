-- FairDorm: clear test data before a demo
-- Supabase > SQL Editor > New query > paste the whole file > Run.
-- Run update-8.sql first (this file uses columns that update-7 and update-8 add).
--
-- DELETES (cannot be undone):
--   * reviews and real-cost bills that people wrote while testing
--   * roommate posts people made (the sample students stay), every connect request and chat message
--   * reports, "can't reach owner" reports and verification requests people sent, phone codes
--   * dorms people registered through "For dorm owners" while testing
-- KEEPS:
--   * every account (people can still log in), and admin stays admin
--   * the sample dorms, reviews, bills, roommate students, admin queue items and "can't reach" reports
--   * the 8 real dorms from RentHub
--   * universities, faculties, electricity and water rates, the Demo tools switch
-- RESETS:
--   * everyone except admins goes back to "student", with no strikes
--   * "verified student" stays only for @kmitl.ac.th emails (others can use Demo tools again)
--   * sample dorms: no owner, no uploaded photos; sample reviews are shown again

begin;

-- 1. Reports, chats, requests, test roommate posts
delete from content_reports;
delete from roommate_messages;
delete from roommate_requests;
delete from roommate_posts where not is_sample;
update roommate_posts set status = 'active' where is_sample;

-- 2. Reviews and bills written by people (sample ones have no author)
delete from reviews where user_id is not null;
delete from cost_reports where user_id is not null;
update reviews set status = 'published', owner_reply_hidden = false where user_id is null;

-- 3. Owner, tenant and phone checks, "can't reach owner" reports
delete from reach_reports where user_id is not null;
update reach_reports set resolved = false, created_at = now() where user_id is null;   -- sample reports count again
delete from verifications where user_id is not null;
update verifications set status = 'pending', decided_by = null, decided_at = null where user_id is null;  -- sample queue is back
delete from phone_checks;

-- 4. Dorms registered while testing (not sample, not one of the 8 real dorms)
delete from dorms where not is_sample and source_note is null;

-- 5. Put the sample dorms back the way they were (owners taken over with Demo tools, test photos)
select set_config('fairdorm.trusted', 'on', true);
update dorms set owner_id = null, photo_url = null, photo_urls = '{}', hidden_photos = '{}' where is_sample;
update dorms set hidden_photos = '{}' where not is_sample;

-- 6. Roles back to student (admins stay admins)
update profiles p set
  role = case when p.role = 'admin' then 'admin' else 'student' end,
  strikes = 0,
  student_verified = p.role = 'admin' or coalesce((select u.email ilike '%@kmitl.ac.th' from auth.users u where u.id = p.id), false);

commit;

-- What's left (check these numbers after Run)
select 'dorms' as what, count(*) from dorms
union all select 'reviews', count(*) from reviews
union all select 'roommate posts', count(*) from roommate_posts
union all select 'chats', count(*) from roommate_requests
union all select 'accounts', count(*) from profiles
union all select 'admins', count(*) from profiles where role = 'admin';
