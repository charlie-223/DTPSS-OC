alter table public.user_profiles
  drop constraint if exists user_profiles_role_check;

alter table public.user_profiles
  add constraint user_profiles_role_check
  check (role in ('pending', 'user', 'guest', 'staff', 'admin'));

create or replace function public.prevent_unverified_guest_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.role = 'guest'
     and not exists (
       select 1
       from auth.users as auth_user
       where auth_user.id = new.id
         and auth_user.email_confirmed_at is not null
     ) then
    raise exception 'A Guest account must verify its email before Guest access is assigned.';
  end if;
  return new;
end;
$$;

drop trigger if exists prevent_unverified_guest_role on public.user_profiles;
create trigger prevent_unverified_guest_role
  before insert or update of role on public.user_profiles
  for each row
  execute function public.prevent_unverified_guest_role();

create or replace function public.handle_new_readyph_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  email_is_confirmed boolean;
  should_assign_guest boolean;
begin
  email_is_confirmed := new.email_confirmed_at is not null;
  if tg_op = 'INSERT' then
    should_assign_guest := email_is_confirmed
      and new.raw_user_meta_data ->> 'account_type' = 'guest';
  else
    should_assign_guest := old.email_confirmed_at is null
      and email_is_confirmed
      and new.raw_user_meta_data ->> 'account_type' = 'guest';
  end if;

  insert into public.user_profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    case when should_assign_guest then 'guest' else 'pending' end
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = case
          when excluded.full_name = '' then public.user_profiles.full_name
          else excluded.full_name
        end,
        role = case
          when public.user_profiles.role = 'pending' and should_assign_guest then 'guest'
          else public.user_profiles.role
        end;
  return new;
end;
$$;

create table if not exists public.guest_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.user_profiles (id) on delete cascade,
  training_program_id text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  full_name text not null,
  email text not null,
  review_note text not null default '',
  reviewed_by uuid references public.user_profiles (id) on delete set null,
  reviewed_at timestamptz,
  attendance_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, training_program_id)
);

create table if not exists public.guest_learning_progress (
  user_id uuid not null references public.user_profiles (id) on delete cascade,
  lesson_id text not null check (lesson_id in ('flood', 'fire', 'earthquake', 'typhoon')),
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create or replace function public.prevent_staff_guest_access_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
if old.collection = 'programs'
   and (select public.current_user_role()) = 'staff'
   and new.payload ->> 'guestAccess' is distinct from old.payload ->> 'guestAccess' then
  raise exception 'Only an Admin can open or close Guest applications.';
end if;
return new;
end;
$$;

drop trigger if exists prevent_staff_guest_access_changes on public.workspace_records;
create trigger prevent_staff_guest_access_changes
before update on public.workspace_records
for each row
execute function public.prevent_staff_guest_access_changes();

revoke all on function public.prevent_unverified_guest_role() from public, anon, authenticated;
revoke all on function public.prevent_staff_guest_access_changes() from public, anon, authenticated;

create table if not exists public.guest_drill_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.user_profiles (id) on delete cascade,
  training_program_id text not null,
  scenario_id text not null,
  selected_option text not null,
  response_time_seconds integer not null check (response_time_seconds between 1 and 3600),
  accuracy_score integer not null check (accuracy_score between 0 and 100),
  response_score integer not null check (response_score between 0 and 100),
  procedural_score integer check (procedural_score between 0 and 100),
  final_score integer not null check (final_score between 0 and 100),
  feedback text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.guest_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.user_profiles (id) on delete cascade,
  training_program_id text,
  category text not null check (category in ('Training material', 'Simulation realism', 'Platform usability', 'Suggestion')),
  rating integer not null check (rating between 1 and 5),
  comment text not null check (length(btrim(comment)) between 1 and 1000),
  created_at timestamptz not null default now()
);

create table if not exists public.guest_certificates (
  verification_code uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.user_profiles (id) on delete cascade,
  training_program_id text not null,
  full_name text not null,
  classification text not null default 'Guest Participant / Non-Resident'
    check (classification = 'Guest Participant / Non-Resident'),
  issued_by uuid not null references public.user_profiles (id),
  issued_at timestamptz not null default now(),
  unique (user_id, training_program_id)
);

alter table public.guest_certificates
  add column if not exists email_last_sent_at timestamptz;

create or replace function public.reserve_guest_certificate_email(p_verification_code uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select public.current_user_role()) is distinct from 'guest' or auth.uid() is null then
    raise exception 'Only the Guest certificate owner can email a certificate copy.';
  end if;
  update public.guest_certificates
  set email_last_sent_at = now()
  where verification_code = p_verification_code
    and user_id = (select auth.uid())
    and (email_last_sent_at is null or email_last_sent_at < now() - interval '1 minute');
  if not found then
    raise exception 'Certificate not found or an email copy was sent too recently. Wait one minute and try again.';
  end if;
end;
$$;

drop policy if exists "Guests can read public training programs and materials" on public.workspace_records;
create policy "Guests can read public training programs and materials"
  on public.workspace_records
  for select
  to authenticated
  using (
    (select public.current_user_role()) = 'guest'
    and (
      (
        collection = 'programs'
        and payload ->> 'guestAccess' = 'true'
        and (
          (
            payload ->> 'status' = 'Scheduled'
            and coalesce(payload ->> 'date', '') >= current_date::text
          )
          or exists (
            select 1
            from public.guest_applications as application
            where application.user_id = (select auth.uid())
              and application.training_program_id = workspace_records.record_id
          )
        )
      )
      or (
        collection = 'materials'
        and payload ->> 'published' = 'true'
        and coalesce(payload ->> 'audience', '') in (
          'All residents',
          'Guest participants',
          'Public',
          'Other'
        )
      )
    )
  );

drop policy if exists "Guests can read published public training material uploads" on storage.objects;
create policy "Guests can read published public training material uploads"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'training-materials'
    and (select public.current_user_role()) = 'guest'
    and exists (
      select 1
      from public.workspace_records as material
      where material.collection = 'materials'
        and material.payload ->> 'storagePath' = name
        and material.payload ->> 'published' = 'true'
        and coalesce(material.payload ->> 'audience', '') in (
          'All residents',
          'Guest participants',
          'Public',
          'Other'
        )
    )
  );

alter table public.workspace_announcements
  drop constraint if exists workspace_announcements_target_roles_check;
alter table public.workspace_announcements
  add constraint workspace_announcements_target_roles_check
  check (
    cardinality(target_roles) between 1 and 4
    and target_roles <@ array['user', 'guest', 'staff', 'admin']::text[]
  );

drop policy if exists "Guests can read verified public emergency resources" on public.community_emergency_resources;
create policy "Guests can read verified public emergency resources"
  on public.community_emergency_resources
  for select
  to authenticated
  using (
    (select public.current_user_role()) = 'guest'
    and is_verified
  );

alter table public.workspace_notifications
  drop constraint if exists workspace_notifications_entity_type_check;
alter table public.workspace_notifications
  add constraint workspace_notifications_entity_type_check
  check (entity_type in ('program', 'scenario', 'staff-report', 'resident-feedback', 'announcement', 'guest-application'));

drop policy if exists "Users can read own workspace notifications" on public.workspace_notifications;
create policy "Users can read own workspace notifications"
  on public.workspace_notifications
  for select
  to authenticated
  using (
    user_id = (select auth.uid())
    and (select public.current_user_role()) in ('admin', 'staff', 'user', 'guest')
  );

drop policy if exists "Users can update read status of own workspace notifications" on public.workspace_notifications;
create policy "Users can update read status of own workspace notifications"
  on public.workspace_notifications
  for update
  to authenticated
  using (
    user_id = (select auth.uid())
    and (select public.current_user_role()) in ('admin', 'staff', 'user', 'guest')
  )
  with check (
    user_id = (select auth.uid())
    and (select public.current_user_role()) in ('admin', 'staff', 'user', 'guest')
  );

create index if not exists guest_applications_program_status_idx
  on public.guest_applications (training_program_id, status, created_at desc);
create index if not exists guest_drill_results_program_created_idx
  on public.guest_drill_results (training_program_id, created_at desc);
create index if not exists guest_feedback_program_created_idx
  on public.guest_feedback (training_program_id, created_at desc);

create or replace function public.sync_guest_attendance_verification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  activity_record jsonb;
  participant_record_id text;
  application_id uuid;
begin
  for activity_record in
    select item.value
    from jsonb_array_elements(
      case tg_op
        when 'INSERT' then jsonb_build_array(new.payload)
        when 'DELETE' then jsonb_build_array(old.payload)
        else jsonb_build_array(old.payload, new.payload)
      end
    ) as item(value)
  loop
    if activity_record ->> 'operationType' <> 'Attendance check-in' then
      continue;
    end if;
    participant_record_id := activity_record ->> 'participantId';
    if participant_record_id !~ '^guest-[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' then
      continue;
    end if;
    application_id := substring(participant_record_id from 7)::uuid;
    update public.guest_applications as application
    set attendance_verified_at = case
      when exists (
        select 1
        from public.workspace_records as attendance
        where attendance.collection = 'staffActivities'
          and attendance.payload ->> 'operationType' = 'Attendance check-in'
          and attendance.payload ->> 'status' = 'Present'
          and attendance.payload ->> 'programId' = activity_record ->> 'programId'
          and attendance.payload ->> 'participantId' = participant_record_id
      ) then coalesce(application.attendance_verified_at, now())
      else null
    end,
    updated_at = now()
    where application.id = application_id
      and application.training_program_id = activity_record ->> 'programId';
  end loop;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists sync_guest_attendance_verification on public.workspace_records;
create trigger sync_guest_attendance_verification
  after insert or update or delete on public.workspace_records
  for each row
  execute function public.sync_guest_attendance_verification();
revoke all on function public.sync_guest_attendance_verification() from public, anon, authenticated;

alter table public.guest_applications enable row level security;
alter table public.guest_learning_progress enable row level security;
alter table public.guest_drill_results enable row level security;
alter table public.guest_feedback enable row level security;
alter table public.guest_certificates enable row level security;

drop policy if exists "Guests and authorized staff can read guest applications" on public.guest_applications;
create policy "Guests and authorized staff can read guest applications"
  on public.guest_applications
  for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or (select public.current_user_role()) = 'admin'
    or (
      (select public.current_user_role()) = 'staff'
      and (select public.staff_has_assigned_program(training_program_id))
    )
  );

drop policy if exists "Guests can read their own learning progress" on public.guest_learning_progress;
create policy "Guests can read their own learning progress"
  on public.guest_learning_progress
  for select
  to authenticated
  using (
    (
      (
        user_id = (select auth.uid())
        and (select public.current_user_role()) = 'guest'
      )
      or (select public.current_user_role()) = 'admin'
      or (
        (select public.current_user_role()) = 'staff'
        and exists (
          select 1
          from public.guest_applications as application
          where application.user_id = guest_learning_progress.user_id
            and application.status = 'approved'
            and (select public.staff_has_assigned_program(application.training_program_id))
        )
      )
    )
  );

drop policy if exists "Guests and authorized staff can read guest drill results" on public.guest_drill_results;
create policy "Guests and authorized staff can read guest drill results"
  on public.guest_drill_results
  for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or (select public.current_user_role()) = 'admin'
    or (
      (select public.current_user_role()) = 'staff'
      and (select public.staff_has_assigned_program(training_program_id))
    )
  );

drop policy if exists "Guests and authorized staff can read guest feedback" on public.guest_feedback;
create policy "Guests and authorized staff can read guest feedback"
  on public.guest_feedback
  for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or (select public.current_user_role()) = 'admin'
    or (
      (select public.current_user_role()) = 'staff'
      and training_program_id is not null
      and (select public.staff_has_assigned_program(training_program_id))
    )
  );

drop policy if exists "Guests and authorized staff can read guest certificates" on public.guest_certificates;
create policy "Guests and authorized staff can read guest certificates"
  on public.guest_certificates
  for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or (select public.current_user_role()) = 'admin'
    or (
      (select public.current_user_role()) = 'staff'
      and (select public.staff_has_assigned_program(training_program_id))
    )
  );

revoke all on public.guest_applications from anon, authenticated;
revoke all on public.guest_learning_progress from anon, authenticated;
revoke all on public.guest_drill_results from anon, authenticated;
revoke all on public.guest_feedback from anon, authenticated;
revoke all on public.guest_certificates from anon, authenticated;
grant select on public.guest_applications, public.guest_learning_progress,
  public.guest_drill_results, public.guest_feedback, public.guest_certificates to authenticated;

create or replace function public.guest_available_scenarios()
returns table (scenario_id text, payload jsonb)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select public.current_user_role()) is distinct from 'guest' then
    raise exception 'An active Guest account is required to view approved simulations.';
  end if;

  return query
  select scenario.record_id,
         scenario.payload - 'correctDecision' - 'decisionConsequences' - 'decisionFeedback'
  from public.guest_applications as application
  join public.workspace_records as program
    on program.collection = 'programs'
   and program.record_id = application.training_program_id
  join public.workspace_records as scenario
    on scenario.collection = 'scenarios'
   and scenario.record_id = program.payload ->> 'scenarioId'
  where application.user_id = (select auth.uid())
    and application.status = 'approved'
    and program.payload ->> 'guestAccess' = 'true'
    and scenario.payload ->> 'guestAccess' = 'true'
    and program.payload ->> 'status' in ('Scheduled', 'Completed')
  order by scenario.payload ->> 'title';
end;
$$;

revoke all on function public.guest_available_scenarios() from public, anon;
grant execute on function public.guest_available_scenarios() to authenticated;

create or replace function public.apply_for_guest_program(p_program_id text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  actor_role text := (select public.current_user_role());
  actor_profile public.user_profiles%rowtype;
  program_payload jsonb;
  application_id uuid;
begin
  if actor_role is distinct from 'guest' or actor_id is null then
    raise exception 'Only a verified Guest account can apply to a Guest program.';
  end if;
  if coalesce(p_program_id, '') = '' then
    raise exception 'Choose a valid Guest program.';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_program_id, 0));
  select payload into program_payload
  from public.workspace_records
  where collection = 'programs' and record_id = p_program_id;
  if program_payload is null
     or program_payload ->> 'guestAccess' <> 'true'
     or program_payload ->> 'status' <> 'Scheduled'
     or coalesce(program_payload ->> 'date', '') < current_date::text then
    raise exception 'This program is not open for Guest applications.';
  end if;

  select * into actor_profile
  from public.user_profiles
  where id = actor_id;
  if not found or btrim(actor_profile.full_name) = '' or actor_profile.email = '' then
    raise exception 'Your Guest profile needs a name and verified email before applying.';
  end if;
  if exists (
    select 1 from public.guest_applications
    where user_id = actor_id and training_program_id = p_program_id
  ) then
    raise exception 'You have already applied to this program.';
  end if;
  if coalesce(program_payload ->> 'capacity', '') ~ '^[0-9]+$'
     and (
       select count(*)
       from public.workspace_records as participant
       where participant.collection = 'participants'
         and participant.payload ->> 'programId' = p_program_id
         and participant.payload ->> 'status' <> 'Cancelled'
     ) >= (program_payload ->> 'capacity')::integer then
    raise exception 'This program has reached its participant capacity.';
  end if;

  insert into public.guest_applications (
    user_id, training_program_id, full_name, email
  ) values (
    actor_id, p_program_id, actor_profile.full_name, actor_profile.email
  )
  returning id into application_id;
  return application_id;
end;
$$;

create or replace function public.complete_guest_lesson(p_lesson_id text)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  completion_time timestamptz;
begin
  if (select public.current_user_role()) is distinct from 'guest' or actor_id is null then
    raise exception 'Only a verified Guest account can save Guest lesson progress.';
  end if;
  if p_lesson_id not in ('flood', 'fire', 'earthquake', 'typhoon') then
    raise exception 'Choose one of the public Guest safety lessons.';
  end if;
  insert into public.guest_learning_progress (user_id, lesson_id)
  values (actor_id, p_lesson_id)
  on conflict (user_id, lesson_id) do update
    set completed_at = excluded.completed_at
  returning completed_at into completion_time;
  return completion_time;
end;
$$;

create or replace function public.review_guest_application(
  p_application_id uuid,
  p_status text,
  p_review_note text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  actor_role text := (select public.current_user_role());
  application public.guest_applications%rowtype;
  program_payload jsonb;
  participant_id text;
begin
  if actor_role is null or actor_role not in ('admin', 'staff') or actor_id is null then
    raise exception 'Only an Admin or assigned instructor can review Guest applications.';
  end if;
  if p_status not in ('approved', 'rejected')
     or length(coalesce(p_review_note, '')) > 1000 then
    raise exception 'Choose Approved or Rejected and keep the note under 1,000 characters.';
  end if;

  select * into application
  from public.guest_applications
  where id = p_application_id
  for update;
  if not found then
    raise exception 'The Guest application could not be found.';
  end if;
  if actor_role = 'staff'
     and not (select public.staff_has_assigned_program(application.training_program_id)) then
    raise exception 'Staff can review Guest applications only for assigned programs.';
  end if;
  if application.status <> 'pending' then
    raise exception 'Only a pending Guest application can be reviewed.';
  end if;

  update public.guest_applications
  set status = p_status,
      review_note = btrim(coalesce(p_review_note, '')),
      reviewed_by = actor_id,
      reviewed_at = now(),
      updated_at = now()
  where id = p_application_id;

  perform public.create_workspace_notification(
    application.user_id,
    'guest-application:' || application.id::text || ':' || p_status,
    'guest-application',
    application.id::text,
    'Guest application ' || p_status,
    coalesce(nullif(btrim(p_review_note), ''), 'Your application status was updated by the program organizer.'),
    'guest-programs'
  );

  if p_status = 'approved' then
    perform pg_advisory_xact_lock(hashtextextended(application.training_program_id, 0));
    select payload into program_payload
    from public.workspace_records
    where collection = 'programs'
      and record_id = application.training_program_id
      and payload ->> 'guestAccess' = 'true';
    if program_payload is null
       or program_payload ->> 'status' <> 'Scheduled'
       or coalesce(program_payload ->> 'date', '') < current_date::text then
      raise exception 'The training program is no longer open for Guest participation.';
    end if;
    if coalesce(program_payload ->> 'capacity', '') ~ '^[0-9]+$'
       and (
         select count(*)
         from public.workspace_records as participant
         where participant.collection = 'participants'
           and participant.payload ->> 'programId' = application.training_program_id
           and participant.payload ->> 'status' <> 'Cancelled'
       ) >= (program_payload ->> 'capacity')::integer then
      raise exception 'This program has reached its participant capacity.';
    end if;
    participant_id := 'guest-' || application.id::text;
    insert into public.workspace_records (collection, record_id, payload, updated_at)
    values (
      'participants',
      participant_id,
      jsonb_build_object(
        'id', participant_id,
        'name', application.full_name,
        'email', application.email,
        'participantType', 'Guest / Non-Resident',
        'affiliation', 'Guest / Non-Resident',
        'programId', application.training_program_id,
        'registeredAt', current_date::text,
        'status', 'Confirmed',
        'userId', application.user_id::text,
        'zone', coalesce(program_payload ->> 'zone', ''),
        'specialNeeds', jsonb_build_array()
      ),
      now()
    )
    on conflict (collection, record_id) do nothing;
  end if;
end;
$$;

create or replace function public.submit_guest_drill(
  p_program_id text,
  p_scenario_id text,
  p_selected_option text,
  p_response_time_seconds integer,
  p_procedure_sequence jsonb default '[]'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  program_payload jsonb;
  scenario_payload jsonb;
  options text[];
  correct_index integer;
  step_lines text[];
  correct_steps integer := 0;
  step_index integer;
  position_index integer := 0;
  decision_window integer;
  accuracy integer;
  response integer;
  procedure_score integer;
  final integer;
  result_id uuid;
  result_feedback text;
begin
  if (select public.current_user_role()) is distinct from 'guest' or actor_id is null then
    raise exception 'Only an approved Guest participant can submit this simulation.';
  end if;
  if p_response_time_seconds is null or p_response_time_seconds < 1 or p_response_time_seconds > 3600
     or coalesce(jsonb_typeof(p_procedure_sequence), '') <> 'array' then
    raise exception 'The simulation response is invalid.';
  end if;
  if jsonb_array_length(p_procedure_sequence) > 40 then
    raise exception 'The simulation response contains too many procedure steps.';
  end if;
  if not exists (
    select 1 from public.guest_applications
    where user_id = actor_id
      and training_program_id = p_program_id
      and status = 'approved'
  ) then
    raise exception 'An approved Guest application is required before starting this simulation.';
  end if;

  select payload into program_payload
  from public.workspace_records
  where collection = 'programs' and record_id = p_program_id;
  select payload into scenario_payload
  from public.workspace_records
  where collection = 'scenarios' and record_id = p_scenario_id;
  if program_payload is null
     or program_payload ->> 'status' not in ('Scheduled', 'Completed')
     or program_payload ->> 'guestAccess' <> 'true'
     or program_payload ->> 'scenarioId' <> p_scenario_id
     or scenario_payload is null
     or scenario_payload ->> 'guestAccess' <> 'true' then
    raise exception 'This simulation is not approved for your Guest program.';
  end if;

  options := array(
    select btrim(option_text)
    from unnest(regexp_split_to_array(coalesce(scenario_payload ->> 'decisionOptions', ''), E'\\r?\\n')) as option_text
    where btrim(option_text) <> ''
  );
  if coalesce(p_selected_option, '') = '' or not (p_selected_option = any(options)) then
    raise exception 'Choose one of the available scenario decisions.';
  end if;
  correct_index := array_position(options, btrim(coalesce(scenario_payload ->> 'correctDecision', '')));
  if correct_index is null then
    raise exception 'The scenario owner has not configured a valid scoring decision.';
  end if;
  accuracy := case when p_selected_option = options[correct_index] then 100 else 0 end;

  decision_window := greatest(5, least(300, coalesce(nullif(scenario_payload ->> 'decisionWindowSeconds', '')::integer, 30)));
  response := greatest(0, least(100, round(100.0 * decision_window / p_response_time_seconds)::integer));
  step_lines := array(
    select btrim(regexp_replace(step_text, E'^\\s*[0-9]+[.)]\\s*', ''))
    from unnest(regexp_split_to_array(coalesce(scenario_payload ->> 'proceduralSteps', ''), E'\\r?\\n')) as step_text
    where btrim(step_text) <> ''
  );
  if cardinality(step_lines) = 0 then
    procedure_score := null;
    final := round(accuracy * 0.7 + response * 0.3)::integer;
  else
    if exists (
      select 1
      from jsonb_array_elements_text(p_procedure_sequence) as sequence_item(value)
      where sequence_item.value !~ '^[0-9]+$'
    ) then
      raise exception 'The recorded procedure sequence is invalid.';
    end if;
    for step_index in
      select sequence_item.value::integer
      from jsonb_array_elements_text(p_procedure_sequence) as sequence_item(value)
    loop
      if step_index < 0 or step_index >= cardinality(step_lines) then
        raise exception 'The recorded procedure contains an invalid step.';
      end if;
      if (p_procedure_sequence ->> position_index)::integer = position_index then
        correct_steps := correct_steps + 1;
      end if;
      position_index := position_index + 1;
    end loop;
    procedure_score := round(100.0 * correct_steps / cardinality(step_lines))::integer;
    final := round(accuracy * 0.6 + response * 0.2 + procedure_score * 0.2)::integer;
  end if;
  result_feedback := case
    when accuracy = 100 then 'Your decision matched the organizer-configured safe response. Follow official instructions in real emergencies.'
    else 'Review the public safety guidance and the organizer briefing before another practice attempt.'
  end;
  insert into public.guest_drill_results (
    user_id, training_program_id, scenario_id, selected_option,
    response_time_seconds, accuracy_score, response_score,
    procedural_score, final_score, feedback
  ) values (
    actor_id, p_program_id, p_scenario_id, p_selected_option,
    p_response_time_seconds, accuracy, response,
    procedure_score, final, result_feedback
  )
  returning id into result_id;
  return result_id;
end;
$$;

create or replace function public.submit_guest_feedback(
  p_program_id text,
  p_category text,
  p_rating integer,
  p_comment text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  feedback_id uuid;
begin
  if (select public.current_user_role()) is distinct from 'guest' or actor_id is null then
    raise exception 'Only a verified Guest account can submit Guest feedback.';
  end if;
  if p_category not in ('Training material', 'Simulation realism', 'Platform usability', 'Suggestion')
     or p_rating not between 1 and 5
     or length(btrim(coalesce(p_comment, ''))) not between 1 and 1000 then
    raise exception 'Choose a valid category, rating, and comment under 1,000 characters.';
  end if;
  if p_program_id is not null and not exists (
    select 1 from public.guest_applications
    where user_id = actor_id and training_program_id = p_program_id
      and status = 'approved'
  ) then
    raise exception 'Program feedback is available only for your approved Guest programs.';
  end if;
  insert into public.guest_feedback (user_id, training_program_id, category, rating, comment)
  values (actor_id, p_program_id, p_category, p_rating, btrim(p_comment))
  returning id into feedback_id;
  return feedback_id;
end;
$$;

create or replace function public.issue_guest_certificate(p_application_id uuid)
returns table (verification_code uuid)
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  actor_role text := (select public.current_user_role());
  application public.guest_applications%rowtype;
  program_payload jsonb;
  participant_id text;
  issued_code uuid;
begin
  if actor_role is null or actor_role not in ('admin', 'staff') or actor_id is null then
    raise exception 'Only an Admin or assigned instructor can issue Guest certificates.';
  end if;
  select * into application
  from public.guest_applications
  where id = p_application_id and status = 'approved';
  if not found then
    raise exception 'An approved Guest application is required.';
  end if;
  if actor_role = 'staff'
     and not (select public.staff_has_assigned_program(application.training_program_id)) then
    raise exception 'Staff can issue certificates only for assigned programs.';
  end if;
  select payload into program_payload
  from public.workspace_records
  where collection = 'programs'
    and record_id = application.training_program_id;
  if program_payload ->> 'status' <> 'Completed' then
    raise exception 'The Guest program must be marked completed before issuing a certificate.';
  end if;
  participant_id := 'guest-' || application.id::text;
  if not exists (
    select 1
    from public.workspace_records as attendance
    where attendance.collection = 'staffActivities'
      and attendance.payload ->> 'operationType' = 'Attendance check-in'
      and attendance.payload ->> 'status' = 'Present'
      and attendance.payload ->> 'programId' = application.training_program_id
      and attendance.payload ->> 'participantId' = participant_id
  ) then
    raise exception 'Staff must verify this Guest participant as present before issuing a certificate.';
  end if;
  insert into public.guest_certificates as stored_certificate (
    user_id, training_program_id, full_name, issued_by
  ) values (
    application.user_id, application.training_program_id, application.full_name, actor_id
  )
  on conflict (user_id, training_program_id) do update
    set full_name = excluded.full_name
  returning stored_certificate.verification_code into issued_code;
  return query select issued_code;
end;
$$;

create or replace function public.verify_guest_certificate(p_verification_code uuid)
returns table (
  is_valid boolean,
  full_name text,
  classification text,
  program_title text,
  issued_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select true,
         certificate.full_name,
         certificate.classification,
         coalesce(program.payload ->> 'title', 'Guest training program'),
         certificate.issued_at
  from public.guest_certificates as certificate
  left join public.workspace_records as program
    on program.collection = 'programs'
   and program.record_id = certificate.training_program_id
  where certificate.verification_code = p_verification_code
$$;

create or replace function public.record_workspace_activity()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
begin
  if actor_id is null
     or coalesce((select public.current_user_role()), '') not in ('user', 'guest', 'staff', 'admin') then
    raise exception 'An active One Cainta account is required to record workspace activity.';
  end if;

  update public.user_profiles
  set last_seen_at = now()
  where id = actor_id;

  if not found then
    raise exception 'The One Cainta account profile could not be found.';
  end if;
end;
$$;

revoke all on function public.apply_for_guest_program(text) from public, anon;
revoke all on function public.complete_guest_lesson(text) from public, anon;
revoke all on function public.review_guest_application(uuid, text, text) from public, anon;
revoke all on function public.submit_guest_drill(text, text, text, integer, jsonb) from public, anon;
revoke all on function public.submit_guest_feedback(text, text, integer, text) from public, anon;
revoke all on function public.issue_guest_certificate(uuid) from public, anon;
revoke all on function public.verify_guest_certificate(uuid) from public;
revoke all on function public.reserve_guest_certificate_email(uuid) from public, anon;
grant execute on function public.apply_for_guest_program(text) to authenticated;
grant execute on function public.complete_guest_lesson(text) to authenticated;
grant execute on function public.review_guest_application(uuid, text, text) to authenticated;
grant execute on function public.submit_guest_drill(text, text, text, integer, jsonb) to authenticated;
grant execute on function public.submit_guest_feedback(text, text, integer, text) to authenticated;
grant execute on function public.issue_guest_certificate(uuid) to authenticated;
grant execute on function public.verify_guest_certificate(uuid) to anon, authenticated;
grant execute on function public.reserve_guest_certificate_email(uuid) to authenticated;

revoke all on function public.handle_new_readyph_user() from public, anon, authenticated;
revoke all on function public.record_workspace_activity() from public, anon;
grant execute on function public.record_workspace_activity() to authenticated;
