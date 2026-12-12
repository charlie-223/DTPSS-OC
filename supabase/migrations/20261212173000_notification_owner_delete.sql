drop policy if exists "Users can delete own workspace notifications"
  on public.workspace_notifications;

create policy "Users can delete own workspace notifications"
  on public.workspace_notifications
  for delete
  to authenticated
  using (
    user_id = (select auth.uid())
    and (select public.current_user_role()) in ('admin', 'staff', 'user')
  );

grant delete on public.workspace_notifications to authenticated;
