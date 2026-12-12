insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'training-materials',
  'training-materials',
  false,
  31457280,
  array['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'video/mp4', 'video/webm']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Admins can upload training materials" on storage.objects;
create policy "Admins can upload training materials"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'training-materials'
    and (select public.current_user_role()) = 'admin'
  );

drop policy if exists "Workspace members can read published training materials" on storage.objects;
create policy "Workspace members can read published training materials"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'training-materials'
    and (
      (select public.current_user_role()) = 'admin'
      or (
        (select public.current_user_role()) = 'staff'
        and exists (
          select 1
          from public.workspace_records as material
          where material.collection = 'materials'
            and material.payload ->> 'storagePath' = name
            and material.payload ->> 'published' = 'true'
        )
      )
      or (
        (select public.current_user_role()) = 'user'
        and exists (
          select 1
          from public.workspace_records as material
          where material.collection = 'materials'
            and material.payload ->> 'storagePath' = name
            and material.payload ->> 'published' = 'true'
            and coalesce((
              select household.payload -> 'completedLessons'
              from public.workspace_records as household
              where household.collection = 'residentHouseholds'
                and household.record_id = (select auth.uid())::text
              limit 1
            ), '[]'::jsonb) @> coalesce(material.payload -> 'prerequisiteLessons', '[]'::jsonb)
        )
      )
    )
  );

drop policy if exists "Admins can delete training materials" on storage.objects;
create policy "Admins can delete training materials"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'training-materials'
    and (select public.current_user_role()) = 'admin'
  );
