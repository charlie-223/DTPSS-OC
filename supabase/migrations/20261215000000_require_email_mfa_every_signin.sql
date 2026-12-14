create table if not exists public.email_mfa_challenges (
  user_id uuid not null references auth.users (id) on delete cascade,
  session_id uuid not null,
  otp_hash text not null,
  expires_at timestamptz not null,
  attempts integer not null default 0 check (attempts between 0 and 5),
  send_count integer not null default 1 check (send_count between 1 and 5),
  last_sent_at timestamptz not null default now(),
  verified_at timestamptz,
  primary key (user_id, session_id)
);

alter table public.email_mfa_challenges
  add column if not exists send_count integer not null default 1
    check (send_count between 1 and 5);
alter table public.email_mfa_challenges enable row level security;
revoke all on public.email_mfa_challenges from public, anon, authenticated;
grant select, insert, update, delete on public.email_mfa_challenges to service_role;
create index if not exists email_mfa_challenges_user_last_sent_idx
  on public.email_mfa_challenges (user_id, last_sent_at desc);

create or replace function public.current_session_email_mfa_verified()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.email_mfa_challenges as challenge
    join auth.sessions as auth_session
      on auth_session.id = challenge.session_id
     and auth_session.user_id = challenge.user_id
    where challenge.user_id = (select auth.uid())
      and challenge.session_id::text = (select auth.jwt() ->> 'session_id')
      and challenge.verified_at is not null
  )
$$;

revoke all on function public.current_session_email_mfa_verified() from public, anon;
grant execute on function public.current_session_email_mfa_verified() to authenticated;

create or replace function public.request_email_mfa_code(
  p_user_id uuid,
  p_session_id uuid,
  p_otp_hash text,
  p_expires_at timestamptz
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  previous_challenge public.email_mfa_challenges%rowtype;
  recent_sends bigint;
begin
  if p_user_id is null or p_session_id is null or coalesce(p_otp_hash, '') !~ '^[0-9a-f]{64}$' then
    raise exception 'The email security challenge is invalid.';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));
  delete from public.email_mfa_challenges
  where last_sent_at < now() - interval '90 days';

  select * into previous_challenge
  from public.email_mfa_challenges
  where user_id = p_user_id and session_id = p_session_id
  for update;

  if found and previous_challenge.verified_at is not null then
    return false;
  end if;
  if found and previous_challenge.last_sent_at > now() - interval '60 seconds' then
    raise exception 'Please wait before requesting another email code.';
  end if;

  select coalesce(sum(send_count), 0) into recent_sends
  from public.email_mfa_challenges
  where user_id = p_user_id
    and last_sent_at > now() - interval '10 minutes';
  if recent_sends >= 5 then
    raise exception 'Too many email security codes requested.';
  end if;
  if p_expires_at <= now() or p_expires_at > now() + interval '10 minutes' then
    raise exception 'The email code expiry is invalid.';
  end if;

  insert into public.email_mfa_challenges (
    user_id, session_id, otp_hash, expires_at, attempts, send_count, last_sent_at, verified_at
  )
  values (p_user_id, p_session_id, p_otp_hash, p_expires_at, 0, 1, now(), null)
  on conflict (user_id, session_id) do update
    set otp_hash = excluded.otp_hash,
        expires_at = excluded.expires_at,
        attempts = 0,
        send_count = case
          when public.email_mfa_challenges.last_sent_at > now() - interval '10 minutes'
            then public.email_mfa_challenges.send_count + 1
          else 1
        end,
        last_sent_at = now(),
        verified_at = null;

  return true;
end;
$$;

create or replace function public.verify_email_mfa_code(
  p_user_id uuid,
  p_session_id uuid,
  p_otp_hash text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  challenge public.email_mfa_challenges%rowtype;
begin
  if p_user_id is null or p_session_id is null or coalesce(p_otp_hash, '') !~ '^[0-9a-f]{64}$' then
    return false;
  end if;
  select * into challenge
  from public.email_mfa_challenges
  where user_id = p_user_id and session_id = p_session_id
  for update;

  if not found or challenge.verified_at is not null
     or challenge.expires_at <= now() or challenge.attempts >= 5 then
    return false;
  end if;

  if challenge.otp_hash <> p_otp_hash then
    update public.email_mfa_challenges
    set attempts = attempts + 1
    where user_id = p_user_id and session_id = p_session_id;
    return false;
  end if;

  update public.email_mfa_challenges
  set verified_at = now()
  where user_id = p_user_id and session_id = p_session_id;

  return true;
end;
$$;

revoke all on function public.request_email_mfa_code(uuid, uuid, text, timestamptz) from public, anon, authenticated;
revoke all on function public.verify_email_mfa_code(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.request_email_mfa_code(uuid, uuid, text, timestamptz) to service_role;
grant execute on function public.verify_email_mfa_code(uuid, uuid, text) to service_role;

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select profile.role
  from public.user_profiles as profile
  where profile.id = (select auth.uid())
    and (select public.current_session_email_mfa_verified())
$$;

create or replace function public.current_user_owns_participant(p_participant_id text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select public.current_session_email_mfa_verified())
    and exists (
      select 1
      from public.workspace_records as participant
      where participant.collection = 'participants'
        and participant.record_id = p_participant_id
        and participant.payload ->> 'userId' = (select auth.uid())::text
    )
$$;

create or replace function public.staff_has_assigned_program(p_program_id text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select public.current_session_email_mfa_verified())
    and exists (
      select 1
      from public.workspace_records as program
      where program.collection = 'programs'
        and program.record_id = p_program_id
        and program.payload ->> 'instructorId' = (select auth.uid())::text
    )
$$;

create or replace function public.staff_can_read_assigned_participant(p_program_id text, p_zone text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select public.current_session_email_mfa_verified())
    and exists (
      select 1
      from public.workspace_records as program
      where program.collection = 'programs'
        and program.record_id = p_program_id
        and program.payload ->> 'instructorId' = (select auth.uid())::text
        and (
          coalesce(program.payload ->> 'zone', '') = ''
          or p_zone = program.payload ->> 'zone'
        )
    )
$$;

create or replace function public.staff_has_assigned_scenario(p_scenario_id text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select public.current_session_email_mfa_verified())
    and exists (
      select 1
      from public.workspace_records as program
      where program.collection = 'programs'
        and program.payload ->> 'scenarioId' = p_scenario_id
        and program.payload ->> 'instructorId' = (select auth.uid())::text
    )
$$;

create or replace function public.staff_can_read_assigned_evaluation(p_participant_id text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select public.current_session_email_mfa_verified())
    and exists (
      select 1
      from public.workspace_records as participant
      where participant.collection = 'participants'
        and participant.record_id = p_participant_id
        and (
          select public.staff_can_read_assigned_participant(
            participant.payload ->> 'programId',
            participant.payload ->> 'zone'
          )
        )
    )
$$;

create or replace function public.resident_attended_sessions()
returns table (participant_id text, program_id text)
language sql
stable
security definer
set search_path = ''
as $$
  select distinct
    attendance.payload ->> 'participantId',
    attendance.payload ->> 'programId'
  from public.workspace_records as attendance
  join public.workspace_records as enrollment
    on enrollment.collection = 'participants'
    and enrollment.record_id = attendance.payload ->> 'participantId'
  where (select public.current_user_role()) = 'user'
    and (select public.current_session_email_mfa_verified())
    and attendance.collection = 'staffActivities'
    and attendance.payload ->> 'operationType' = 'Attendance check-in'
    and attendance.payload ->> 'status' = 'Present'
    and enrollment.payload ->> 'userId' = (select auth.uid())::text
    and enrollment.payload ->> 'programId' = attendance.payload ->> 'programId'
    and enrollment.payload ->> 'status' = 'Confirmed'
$$;

do $$
declare
  target record;
  policy_name constant text := 'Require verified email sign-in';
begin
  for target in
    select namespace.nspname, relation.relname
    from pg_class as relation
    join pg_namespace as namespace on namespace.oid = relation.relnamespace
    where namespace.nspname = 'public'
      and relation.relkind in ('r', 'p')
      and relation.relrowsecurity
      and relation.relname <> 'email_mfa_challenges'
  loop
    execute format('drop policy if exists %I on %I.%I', policy_name, target.nspname, target.relname);
    execute format(
      'create policy %I on %I.%I as restrictive for all to authenticated using ((select public.current_session_email_mfa_verified())) with check ((select public.current_session_email_mfa_verified()))',
      policy_name, target.nspname, target.relname
    );
  end loop;
end;
$$;
