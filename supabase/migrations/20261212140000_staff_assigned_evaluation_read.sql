create or replace function public.staff_can_read_assigned_evaluation(p_participant_id text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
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

revoke all on function public.staff_can_read_assigned_evaluation(text) from public, anon;
grant execute on function public.staff_can_read_assigned_evaluation(text) to authenticated;

drop policy if exists "Staff can read assigned resident evaluations" on public.workspace_records;
create policy "Staff can read assigned resident evaluations"
  on public.workspace_records
  for select
  to authenticated
  using (
    (select public.current_user_role()) = 'staff'
    and collection = 'evaluations'
    and (
      select public.staff_can_read_assigned_evaluation(payload ->> 'participantId')
    )
  );

drop policy if exists "Staff can read evaluation scoring settings" on public.workspace_records;
create policy "Staff can read evaluation scoring settings"
  on public.workspace_records
  for select
  to authenticated
  using (
    (select public.current_user_role()) = 'staff'
    and collection = 'evaluationSettings'
  );
