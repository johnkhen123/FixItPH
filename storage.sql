-- FixItPH — Supabase Storage bucket for report & resolution photos.
--
-- Run this once in the Supabase SQL editor (Project → SQL → New query), then reload
-- the app. It is idempotent: running it again only re-applies the same settings.
--
-- The app uploads to this bucket through src/utils/storage.js:
--   reports/<timestamp>-<random>.<ext>   → reports.image_url      (Before photo)
--   proofs/<timestamp>-<random>.<ext>    → resolution.proof_url   (After photo)
-- Public URLs are returned by Storage itself, so both columns keep plain https links.
--
-- Until this bucket exists the app falls back to the original `fixitph-media`
-- bucket, then to a small inline data URL, so residents can still submit reports.

-- 1) Create (or update) the public photo bucket: 5 MB per file, images only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'fixitph-photos',
  'fixitph-photos',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 2) Storage policies. RLS is already on for storage.objects on Supabase; this keeps
--    the script safe to re-run on projects where it is not.
alter table storage.objects enable row level security;

-- Public read: community cards show Before/After photos without signing in.
drop policy if exists "fixitph photos are publicly readable" on storage.objects;
create policy "fixitph photos are publicly readable"
  on storage.objects
  for select
  using (bucket_id = 'fixitph-photos');

-- Uploads are allowed only inside the two folders the app uses.
drop policy if exists "fixitph photos can be uploaded" on storage.objects;
create policy "fixitph photos can be uploaded"
  on storage.objects
  for insert
  to anon, authenticated
  with check (
    bucket_id = 'fixitph-photos'
    and (storage.foldername(name))[1] in ('reports', 'proofs')
  );

-- No update or delete policy on purpose: an uploaded photo is evidence and must not
-- be replaced or removed from the browser. Use the Supabase dashboard (service role)
-- if a photo ever has to be taken down.

-- 3) Verify: the bucket should show public = true and the two policies below.
-- select id, public, file_size_limit, allowed_mime_types from storage.buckets where id = 'fixitph-photos';
-- select policyname, cmd, qual, with_check from pg_policies
--   where schemaname = 'storage' and tablename = 'objects' and policyname like 'fixitph photos%';
