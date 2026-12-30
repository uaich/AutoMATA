-- Create user-authored courses table and public thumbnail storage bucket.
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references auth.users(id) on delete cascade,
  creator_name text not null,
  title text not null check (char_length(trim(title)) between 1 and 120),
  description text not null check (char_length(trim(description)) between 1 and 2000),
  difficulty text not null check (difficulty in ('beginner', 'intermediate', 'advanced')),
  thumbnail_path text,
  thumbnail_url text,
  acknowledged_terms boolean not null default false check (acknowledged_terms = true),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists courses_created_at_idx
  on public.courses (created_at desc);

create index if not exists courses_creator_id_idx
  on public.courses (creator_id);

alter table public.courses enable row level security;

-- Explicit least-privilege table grants for Supabase Data API roles.
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on table public.courses to authenticated;
grant all on table public.courses to service_role;

drop policy if exists "Authenticated users can view courses" on public.courses;
create policy "Authenticated users can view courses"
  on public.courses
  for select
  to authenticated
  using (true);

drop policy if exists "Users can create own courses" on public.courses;
create policy "Users can create own courses"
  on public.courses
  for insert
  to authenticated
  with check (auth.uid() = creator_id);

drop policy if exists "Creators can update own courses" on public.courses;
create policy "Creators can update own courses"
  on public.courses
  for update
  to authenticated
  using (auth.uid() = creator_id)
  with check (auth.uid() = creator_id);

drop policy if exists "Creators can delete own courses" on public.courses;
create policy "Creators can delete own courses"
  on public.courses
  for delete
  to authenticated
  using (auth.uid() = creator_id);

-- Public read-only bucket for uploaded course thumbnails (5 MB max; PNG/JPEG/WebP).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'course-thumbnails',
  'course-thumbnails',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view course thumbnails" on storage.objects;
create policy "Public can view course thumbnails"
  on storage.objects
  for select
  to public
  using (bucket_id = 'course-thumbnails');

drop policy if exists "Users can upload own course thumbnails" on storage.objects;
create policy "Users can upload own course thumbnails"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'course-thumbnails'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update own course thumbnails" on storage.objects;
create policy "Users can update own course thumbnails"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'course-thumbnails'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'course-thumbnails'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete own course thumbnails" on storage.objects;
create policy "Users can delete own course thumbnails"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'course-thumbnails'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
