-- Sweet Smart Calendar — announcement attachment migration
-- Run ONCE in the Supabase Dashboard: SQL Editor → New query → paste → Run.
-- It is idempotent: safe to run again.
--
-- Lets the super admin attach a file (e.g. a .txt "Master Prompt") to a
-- broadcast announcement. Students click the file name in the announcement
-- popup / Announcements page and it downloads directly.
-- Files live in the public "announcements" storage bucket (max 5 MB);
-- only the super admin can upload / delete. Anyone with the link can
-- download, same visibility as the announcement itself for logged-in users.

alter table public.admin_notifications
  add column if not exists attachment_name text,
  add column if not exists attachment_path text,
  add column if not exists attachment_mime text,
  add column if not exists attachment_size bigint;

insert into storage.buckets (id, name, public, file_size_limit)
values ('announcements', 'announcements', true, 5242880)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit;

-- NOTE: storage.objects already has RLS enabled in every Supabase project;
-- do NOT run `alter table storage.objects enable row level security` here:
-- the dashboard role does not own that table (42501) and the whole
-- migration would roll back. CREATE POLICY below works as-is.

drop policy if exists "announcements public read" on storage.objects;
create policy "announcements public read"
  on storage.objects for select
  using (bucket_id = 'announcements');

drop policy if exists "announcements super admin upload" on storage.objects;
create policy "announcements super admin upload"
  on storage.objects for insert
  with check (bucket_id = 'announcements' and public.is_super_admin());

drop policy if exists "announcements super admin update" on storage.objects;
create policy "announcements super admin update"
  on storage.objects for update
  using (bucket_id = 'announcements' and public.is_super_admin())
  with check (bucket_id = 'announcements' and public.is_super_admin());

drop policy if exists "announcements super admin delete" on storage.objects;
create policy "announcements super admin delete"
  on storage.objects for delete
  using (bucket_id = 'announcements' and public.is_super_admin());
