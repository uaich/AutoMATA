-- Add first-time signup onboarding fields to public.profiles.
-- Existing RLS policies ("Users can view own profile", "Users can insert own profile",
-- "Users can update own profile") allow authenticated users to read and upsert their
-- own row (auth.uid() = id), and public.handle_auth_user_sync() only updates email,
-- account_type, email_confirmed_at, and updated_at so onboarding columns are preserved
-- across subsequent auth.users updates.
alter table public.profiles
  add column if not exists full_name text,
  add column if not exists hopes_and_why text,
  add column if not exists aspiration text,
  add column if not exists aspiration_why text,
  add column if not exists onboarding_completed_at timestamptz;
