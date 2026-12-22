begin;
-- Email confirmation proves email ownership, not class membership.
-- Only trusted operators can set can_publish in app_metadata.
alter policy "Insert own card" on public.member_profiles
  with check ((select auth.uid()) = user_id and (
    not published or coalesce(((select auth.jwt())->'app_metadata'->>'can_publish') = 'true', false)
  ));
alter policy "Update own card" on public.member_profiles
  with check ((select auth.uid()) = user_id and (
    not published or coalesce(((select auth.jwt())->'app_metadata'->>'can_publish') = 'true', false)
  ));
commit;
