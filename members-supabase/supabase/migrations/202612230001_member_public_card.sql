-- Optional contact details intentionally shared on a member's own public card.
-- This migration does not read, backfill, or change member_private_contacts.
begin;

alter table public.member_profiles
  add column public_consent boolean not null default false,
  add column public_x_handle text
    check (public_x_handle ~ '^[A-Za-z0-9_]{1,15}$'),
  add column public_instagram_handle text
    check (public_instagram_handle ~ '^[A-Za-z0-9_.]{1,30}$'),
  add column public_whatsapp_number text
    check (public_whatsapp_number ~ '^[+][1-9][0-9]{6,14}$'),
  add constraint member_public_consent_requires_publication
    check (not public_consent or published),
  add constraint member_public_contacts_require_consent
    check (
      public_consent or (
        public_x_handle is null
        and public_instagram_handle is null
        and public_whatsapp_number is null
      )
    );

-- Read only the current account's confirmation state from Auth. A client
-- cannot assert it through profile data or user-editable JWT metadata.
create schema paragons_internal;
revoke all on schema paragons_internal from public, anon, authenticated;
grant usage on schema paragons_internal to authenticated;

create function paragons_internal.current_member_email_confirmed()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from auth.users as account
    where account.id = (select auth.uid())
      and account.email_confirmed_at is not null
      and nullif(account.email, '') is not null
  )
$function$;

revoke all on function paragons_internal.current_member_email_confirmed()
  from public, anon, authenticated;
grant execute on function paragons_internal.current_member_email_confirmed()
  to authenticated;

-- Preserve the prior operator-approval path for legacy clients and already
-- published cards. Only an email-confirmed owner can use the new consent
-- path. The existing read rules still hide private rows and their photos.
alter policy "Insert own card" on public.member_profiles
  with check (
    (select auth.uid()) = user_id
    and (not public_consent or (select paragons_internal.current_member_email_confirmed()))
    and (
      not published or public_consent
      or coalesce(((select auth.jwt())->'app_metadata'->>'can_publish') = 'true', false)
    )
  );

alter policy "Update own card" on public.member_profiles
  with check (
    (select auth.uid()) = user_id
    and (not public_consent or (select paragons_internal.current_member_email_confirmed()))
    and (
      not published or public_consent
      or coalesce(((select auth.jwt())->'app_metadata'->>'can_publish') = 'true', false)
    )
  );

commit;
