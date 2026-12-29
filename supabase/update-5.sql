-- FairDorm update 5: several files per upload, and remove a file you added by mistake
-- Run once in Supabase (SQL Editor > New query > paste > Run), after update-4.sql. Safe to run again.

alter table verifications add column if not exists proof_paths text[] not null default '{}';
alter table dorms add column if not exists photo_urls text[] not null default '{}';

-- Keep a photo added before this update
update dorms set photo_urls = array[photo_url] where photo_url is not null and cardinality(photo_urls) = 0;

-- You can delete files in your own folder (a wrong photo or document)
drop policy if exists "fairdorm delete own upload" on storage.objects;
create policy "fairdorm delete own upload" on storage.objects for delete to authenticated
  using (bucket_id in ('proofs', 'dorm-photos') and (storage.foldername(name))[1] = auth.uid()::text);
