-- Mirror auth.users into public.profiles so registered accounts are visible
-- in Supabase Table Editor as well as Authentication -> Users.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  account_type text not null default 'guest',
  email_confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create or replace function public.handle_auth_user_sync()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, account_type, email_confirmed_at, created_at, updated_at)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'account_type', 'guest'),
    new.email_confirmed_at,
    coalesce(new.created_at, now()),
    now()
  )
  on conflict (id) do update
  set
    email = excluded.email,
    account_type = excluded.account_type,
    email_confirmed_at = excluded.email_confirmed_at,
    updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_sync on auth.users;
create trigger on_auth_user_sync
  after insert or update of email, email_confirmed_at, raw_user_meta_data
  on auth.users
  for each row
  execute function public.handle_auth_user_sync();

-- Backfill any existing auth.users rows into public.profiles.
insert into public.profiles (id, email, account_type, email_confirmed_at, created_at, updated_at)
select
  u.id,
  coalesce(u.email, ''),
  coalesce(u.raw_user_meta_data->>'account_type', 'guest'),
  u.email_confirmed_at,
  coalesce(u.created_at, now()),
  now()
from auth.users u
on conflict (id) do update
set
  email = excluded.email,
  account_type = excluded.account_type,
  email_confirmed_at = excluded.email_confirmed_at,
  updated_at = now();
