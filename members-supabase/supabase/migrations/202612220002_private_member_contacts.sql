begin;

-- Keep optional contact details outside the publicly readable member_profiles table.
create table public.member_private_contacts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  x_handle text check (x_handle ~ '^[A-Za-z0-9_]{1,15}$'),
  instagram_handle text check (instagram_handle ~ '^[A-Za-z0-9_.]{1,30}$'),
  whatsapp_number text check (whatsapp_number ~ '^[+][1-9][0-9]{6,14}$')
);

alter table public.member_private_contacts enable row level security;
revoke all on public.member_private_contacts from public, anon, authenticated;
grant select, insert, update, delete on public.member_private_contacts to authenticated;
create policy "Manage own private contact details"
  on public.member_private_contacts
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

commit;
