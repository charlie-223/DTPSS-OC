alter table public.workspace_notifications
  drop constraint if exists workspace_notifications_entity_type_check;

alter table public.workspace_notifications
  add constraint workspace_notifications_entity_type_check
  check (entity_type in ('program', 'scenario', 'staff-report', 'resident-feedback', 'account-registration'));

create or replace function public.notify_admin_of_pending_registration()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.role <> 'pending' then
    return new;
  end if;

  insert into public.workspace_notifications (
    user_id, event_key, entity_type, entity_id, title, message, target_page
  )
  select
    admin.id,
    'account-registration:' || new.id::text,
    'account-registration',
    new.id::text,
    'New registration awaiting review',
    'A new account has confirmed its email and is waiting for an Admin to assign its role.',
    'users'
  from public.user_profiles as admin
  where admin.role = 'admin'
  on conflict (user_id, event_key) do nothing;

  return new;
end;
$$;

revoke all on function public.notify_admin_of_pending_registration() from public, anon, authenticated;

drop trigger if exists notify_admin_of_pending_registration on public.user_profiles;
create trigger notify_admin_of_pending_registration
  after insert on public.user_profiles
  for each row
  execute function public.notify_admin_of_pending_registration();

insert into public.workspace_notifications (
  user_id, event_key, entity_type, entity_id, title, message, target_page
)
select
  admin.id,
  'account-registration:' || pending.id::text,
  'account-registration',
  pending.id::text,
  'New registration awaiting review',
  'A new account has confirmed its email and is waiting for an Admin to assign its role.',
  'users'
from public.user_profiles as admin
cross join public.user_profiles as pending
where admin.role = 'admin'
  and pending.role = 'pending'
on conflict (user_id, event_key) do nothing;
