create or replace function public.handle_new_readyph_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email_confirmed_at is null then
    return new;
  end if;

  insert into public.user_profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    'pending'
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = case
          when excluded.full_name = '' then public.user_profiles.full_name
          else excluded.full_name
        end;
  return new;
end;
$$;

delete from public.user_profiles as profile
using auth.users as auth_user
where profile.id = auth_user.id
  and profile.role = 'pending'
  and auth_user.email_confirmed_at is null;
