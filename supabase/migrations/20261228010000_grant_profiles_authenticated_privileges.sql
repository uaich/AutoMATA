-- Grant explicit table privileges on public.profiles so authenticated users
-- (strictly scoped by auth.uid() = id RLS policies) and service_role can read
-- and upsert onboarding profile fields through the Supabase Data API.
grant usage on schema public to authenticated, service_role;
grant select, insert, update on table public.profiles to authenticated;
grant all on table public.profiles to service_role;
