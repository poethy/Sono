-- Restoring a sticker clears its reports so three new ones can hide it again.
create policy "moderators clear reports" on public.reports for delete to authenticated
  using ((select public.is_admin()));
