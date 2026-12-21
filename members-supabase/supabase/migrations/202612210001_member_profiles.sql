-- Apply only to a dedicated PARAGONSBSS Supabase project.
begin;
create table public.member_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 80),
  hobbies text not null default '' check (char_length(hobbies) <= 300),
  has_avatar boolean not null default false,
  published boolean not null default false
);
alter table public.member_profiles enable row level security;
revoke all on public.member_profiles from anon, authenticated;
grant select on public.member_profiles to anon, authenticated;
grant insert, update, delete on public.member_profiles to authenticated;
create policy "Visible profile cards" on public.member_profiles for select to anon, authenticated
  using (published or (select auth.uid()) = user_id);
create policy "Insert own card" on public.member_profiles for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Update own card" on public.member_profiles for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Delete own card" on public.member_profiles for delete to authenticated
  using ((select auth.uid()) = user_id);
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
  values ('profile-photos','profile-photos',false,1048576,array['image/jpeg','image/png','image/webp']);
create policy "Read own or published avatar" on storage.objects for select to anon, authenticated
  using (bucket_id = 'profile-photos' and (
   name = ((select auth.uid())::text || '/avatar') or
   exists (select 1 from public.member_profiles p where p.published and p.has_avatar
    and name = p.user_id::text || '/avatar')));
create policy "Insert own avatar" on storage.objects for insert to authenticated
  with check (bucket_id = 'profile-photos' and name = ((select auth.uid())::text || '/avatar'));
create policy "Update own avatar" on storage.objects for update to authenticated
  using (bucket_id = 'profile-photos' and name = ((select auth.uid())::text || '/avatar'))
  with check (bucket_id = 'profile-photos' and name = ((select auth.uid())::text || '/avatar'));
create policy "Delete own avatar" on storage.objects for delete to authenticated
  using (bucket_id = 'profile-photos' and name = ((select auth.uid())::text || '/avatar'));
commit;

