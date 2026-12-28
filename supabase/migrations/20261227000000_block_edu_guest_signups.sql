-- Reject .edu email/password guest signups at the Supabase Auth layer,
-- directing university users to sign in via their university instead.
create or replace function public.block_edu_guest_signup(event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  user_email text := lower(trim(coalesce(event->'user'->>'email', '')));
  auth_provider text := lower(coalesce(event->'user'->'app_metadata'->>'provider', 'email'));
begin
  if auth_provider = 'email' and user_email like '%@%.edu' then
    return jsonb_build_object(
      'error',
      jsonb_build_object(
        'http_code', 403,
        'message', 'University (.edu) emails cannot be used for guest accounts. Please sign in using your university instead.'
      )
    );
  end if;

  return '{}'::jsonb;
end;
$$;

grant usage on schema public to supabase_auth_admin;
grant execute on function public.block_edu_guest_signup(jsonb) to supabase_auth_admin;
revoke execute on function public.block_edu_guest_signup(jsonb) from authenticated, anon, public;
