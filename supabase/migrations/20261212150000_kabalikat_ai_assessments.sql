create table if not exists public.ai_assessments (
  id uuid primary key default gen_random_uuid(),
  resident_id uuid not null references auth.users (id) on delete cascade,
  participant_id text,
  scenario_id text not null,
  hazard text not null,
  accuracy_score integer not null check (accuracy_score between 0 and 100),
  response_score integer not null check (response_score between 0 and 100),
  response_time_seconds integer not null check (response_time_seconds between 0 and 300),
  procedural_score integer check (procedural_score between 0 and 100),
  final_score integer not null check (final_score between 0 and 100),
  readiness_class text not null check (readiness_class in ('Need Improvement', 'Competent', 'Disaster-Ready')),
  knowledge_gaps jsonb not null default '[]'::jsonb check (jsonb_typeof(knowledge_gaps) = 'array'),
  feedback text not null,
  feedback_source text not null default 'rubric' check (feedback_source in ('gemini', 'rubric')),
  created_at timestamptz not null default now()
);

create index if not exists ai_assessments_resident_created_idx
  on public.ai_assessments (resident_id, created_at desc);

create index if not exists ai_assessments_participant_created_idx
  on public.ai_assessments (participant_id, created_at desc)
  where participant_id is not null;

alter table public.ai_assessments enable row level security;

drop policy if exists "Residents can read own AI assessments" on public.ai_assessments;
create policy "Residents can read own AI assessments"
  on public.ai_assessments
  for select
  to authenticated
  using (
    (select public.current_user_role()) = 'user'
    and resident_id = (select auth.uid())
  );

drop policy if exists "Staff can read assigned AI assessments" on public.ai_assessments;
create policy "Staff can read assigned AI assessments"
  on public.ai_assessments
  for select
  to authenticated
  using (
    (select public.current_user_role()) = 'staff'
    and participant_id is not null
    and exists (
      select 1
      from public.workspace_records as participant
      where participant.collection = 'participants'
        and participant.record_id = ai_assessments.participant_id
        and (
          select public.staff_can_read_assigned_participant(
            participant.payload ->> 'programId',
            participant.payload ->> 'zone'
          )
        )
    )
  );

drop policy if exists "Admins can read AI assessments" on public.ai_assessments;
create policy "Admins can read AI assessments"
  on public.ai_assessments
  for select
  to authenticated
  using ((select public.current_user_role()) = 'admin');

revoke all on public.ai_assessments from public, anon, authenticated;
grant select on public.ai_assessments to authenticated;
grant select, insert, update, delete on public.ai_assessments to service_role;

create table if not exists public.kabalikat_ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  action text not null check (action in ('assess', 'chat', 'report-summary')),
  created_at timestamptz not null default now()
);

create index if not exists kabalikat_ai_usage_user_created_idx
  on public.kabalikat_ai_usage (user_id, created_at desc);

alter table public.kabalikat_ai_usage enable row level security;
revoke all on public.kabalikat_ai_usage from public, anon, authenticated;
grant select, insert, delete on public.kabalikat_ai_usage to service_role;

create or replace function public.consume_kabalikat_ai_request(p_user_id uuid, p_action text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  minute_limit integer;
  daily_limit integer;
  minute_count integer;
  daily_count integer;
begin
  if p_user_id is null or p_action is null or p_action not in ('assess', 'chat', 'report-summary') then
    raise exception 'A valid KABALIKAT AI user and action are required.';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));
  delete from public.kabalikat_ai_usage
  where user_id = p_user_id
    and created_at < now() - interval '24 hours';

  select count(*) into minute_count
  from public.kabalikat_ai_usage
  where user_id = p_user_id
    and action = p_action
    and created_at >= now() - interval '1 minute';
  select count(*) into daily_count
  from public.kabalikat_ai_usage
  where user_id = p_user_id
    and action = p_action
    and created_at >= now() - interval '24 hours';

  minute_limit := case p_action
    when 'chat' then 8
    when 'assess' then 12
    else 3
  end;
  daily_limit := case p_action
    when 'chat' then 80
    when 'assess' then 100
    else 20
  end;

  if minute_count >= minute_limit or daily_count >= daily_limit then
    return false;
  end if;

  insert into public.kabalikat_ai_usage (user_id, action)
  values (p_user_id, p_action);
  return true;
end;
$$;

revoke all on function public.consume_kabalikat_ai_request(uuid, text) from public, anon, authenticated;
grant execute on function public.consume_kabalikat_ai_request(uuid, text) to service_role;
