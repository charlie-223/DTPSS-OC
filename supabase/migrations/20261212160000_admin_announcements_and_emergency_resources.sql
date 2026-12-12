create table if not exists public.workspace_announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(btrim(title)) between 1 and 140),
  message text not null check (length(btrim(message)) between 1 and 3000),
  target_roles text[] not null check (
    cardinality(target_roles) between 1 and 3
    and target_roles <@ array['user', 'staff', 'admin']::text[]
  ),
  published boolean not null default false,
  expires_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists workspace_announcements_published_idx
  on public.workspace_announcements (published, created_at desc);

alter table public.workspace_announcements enable row level security;

drop policy if exists "Workspace members can read targeted announcements" on public.workspace_announcements;
create policy "Workspace members can read targeted announcements"
  on public.workspace_announcements
  for select
  to authenticated
  using (
    (select public.current_user_role()) = 'admin'
    or (
      published
      and ((expires_at is null) or expires_at > now())
      and (select public.current_user_role()) = any(target_roles)
    )
  );

drop policy if exists "Admins can create announcements" on public.workspace_announcements;
create policy "Admins can create announcements"
  on public.workspace_announcements
  for insert
  to authenticated
  with check (
    (select public.current_user_role()) = 'admin'
    and (created_by is null or created_by = (select auth.uid()))
  );

drop policy if exists "Admins can update announcements" on public.workspace_announcements;
create policy "Admins can update announcements"
  on public.workspace_announcements
  for update
  to authenticated
  using ((select public.current_user_role()) = 'admin')
  with check ((select public.current_user_role()) = 'admin');

drop policy if exists "Admins can delete announcements" on public.workspace_announcements;
create policy "Admins can delete announcements"
  on public.workspace_announcements
  for delete
  to authenticated
  using ((select public.current_user_role()) = 'admin');

grant select, insert, update, delete on public.workspace_announcements to authenticated;

alter table public.workspace_notifications
  drop constraint if exists workspace_notifications_entity_type_check;

alter table public.workspace_notifications
  add constraint workspace_notifications_entity_type_check
  check (entity_type in ('program', 'scenario', 'staff-report', 'resident-feedback', 'announcement'));

create or replace function public.notify_workspace_announcement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recipient record;
  event_key text;
begin
  if not new.published or (new.expires_at is not null and new.expires_at <= now()) then
    return new;
  end if;
  if tg_op = 'UPDATE' and new.updated_at is not distinct from old.updated_at then
    return new;
  end if;

  event_key := 'announcement:' || new.id::text || ':' || md5(new.title || new.message || new.updated_at::text);
  for recipient in
    select profile.id
    from public.user_profiles as profile
    where profile.role = any(new.target_roles)
  loop
    perform public.create_workspace_notification(
      recipient.id,
      event_key,
      'announcement',
      new.id::text,
      new.title,
      new.message,
      'dashboard'
    );
  end loop;
  return new;
end;
$$;

drop trigger if exists notify_workspace_announcement on public.workspace_announcements;
create trigger notify_workspace_announcement
  after insert or update on public.workspace_announcements
  for each row
  execute function public.notify_workspace_announcement();

create table if not exists public.community_emergency_resources (
  id uuid primary key default gen_random_uuid(),
  resource_type text not null check (resource_type in ('evacuation_center', 'hotline')),
  title text not null check (length(btrim(title)) between 1 and 140),
  barangay text check (barangay is null or length(barangay) <= 100),
  address text check (address is null or length(address) <= 300),
  phone text check (phone is null or length(phone) <= 50),
  details text check (details is null or length(details) <= 1000),
  source_url text not null check (source_url ~ '^https://'),
  is_verified boolean not null default false,
  verified_at timestamptz,
  verified_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not is_verified or (verified_at is not null and verified_by is not null))
);

create index if not exists community_emergency_resources_verified_idx
  on public.community_emergency_resources (is_verified, resource_type, title);

alter table public.community_emergency_resources enable row level security;

drop policy if exists "Workspace members can read verified emergency resources" on public.community_emergency_resources;
create policy "Workspace members can read verified emergency resources"
  on public.community_emergency_resources
  for select
  to authenticated
  using (
    (select public.current_user_role()) = 'admin'
    or (
      (select public.current_user_role()) in ('user', 'staff')
      and is_verified
    )
  );

drop policy if exists "Admins can add emergency resources" on public.community_emergency_resources;
create policy "Admins can add emergency resources"
  on public.community_emergency_resources
  for insert
  to authenticated
  with check (
    (select public.current_user_role()) = 'admin'
    and (verified_by is null or verified_by = (select auth.uid()))
  );

drop policy if exists "Admins can update emergency resources" on public.community_emergency_resources;
create policy "Admins can update emergency resources"
  on public.community_emergency_resources
  for update
  to authenticated
  using ((select public.current_user_role()) = 'admin')
  with check ((select public.current_user_role()) = 'admin');

drop policy if exists "Admins can delete emergency resources" on public.community_emergency_resources;
create policy "Admins can delete emergency resources"
  on public.community_emergency_resources
  for delete
  to authenticated
  using ((select public.current_user_role()) = 'admin');

grant select, insert, update, delete on public.community_emergency_resources to authenticated;

create or replace function public.set_emergency_resource_verification()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.is_verified then
      if new.source_url !~ '^https://' then
        raise exception 'A verified emergency resource must include an HTTPS source.';
      end if;
      new.verified_at := now();
      new.verified_by := (select auth.uid());
    else
      new.verified_at := null;
      new.verified_by := null;
    end if;
    new.updated_at := now();
    return new;
  end if;

  if new.is_verified then
    if new.source_url !~ '^https://' then
      raise exception 'A verified emergency resource must include an HTTPS source.';
    end if;
    if not old.is_verified or new.source_url is distinct from old.source_url then
      new.verified_at := now();
      new.verified_by := (select auth.uid());
    end if;
  else
    new.verified_at := null;
    new.verified_by := null;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists set_emergency_resource_verification on public.community_emergency_resources;
create trigger set_emergency_resource_verification
  before insert or update on public.community_emergency_resources
  for each row
  execute function public.set_emergency_resource_verification();
