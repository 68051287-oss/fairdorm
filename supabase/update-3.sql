-- FairDorm update 3: document and photo uploads, lease check, review reports, hard-to-reach flags
-- Run once in Supabase (SQL Editor > New query > paste > Run), after update-2.sql. Safe to run again.

-- ---------- New columns ----------
alter table verifications add column if not exists proof_path text;      -- file in the private "proofs" bucket
alter table dorms add column if not exists photo_url text;               -- public photo URL

-- ---------- Reported reviews stay visible until an admin decides ----------
create or replace view public_reviews as
  select id, dorm_id, stayed_from, stayed_to, rating_clean, rating_safety, rating_noise, rating_repairs,
         body, deposit_returned, deposit_days, owner_reply, created_at
  from reviews where status in ('published', 'reported');
grant select on public_reviews to anon, authenticated;

create or replace function public.report_review(review uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  update reviews set status = 'reported' where id = review and status = 'published';
end $$;
revoke execute on function report_review(uuid) from anon;
grant execute on function report_review(uuid) to authenticated;

-- ---------- Hard-to-reach flags are public (counts only, no names) ----------
grant select on dorm_reach_flags to anon, authenticated;

-- ---------- Storage: proof documents (private) and dorm photos (public) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('proofs', 'proofs', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf'])
on conflict (id) do nothing;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dorm-photos', 'dorm-photos', true, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Each user uploads only into a folder named with their own user id
drop policy if exists "fairdorm upload own proof" on storage.objects;
create policy "fairdorm upload own proof" on storage.objects for insert to authenticated
  with check (bucket_id = 'proofs' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "fairdorm read own proof or admin" on storage.objects;
create policy "fairdorm read own proof or admin" on storage.objects for select to authenticated
  using (bucket_id = 'proofs' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
drop policy if exists "fairdorm admin deletes proof" on storage.objects;
create policy "fairdorm admin deletes proof" on storage.objects for delete to authenticated
  using (bucket_id = 'proofs' and public.is_admin());

drop policy if exists "fairdorm upload own photo" on storage.objects;
create policy "fairdorm upload own photo" on storage.objects for insert to authenticated
  with check (bucket_id = 'dorm-photos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "fairdorm read photos" on storage.objects;
create policy "fairdorm read photos" on storage.objects for select using (bucket_id = 'dorm-photos');
