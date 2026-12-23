-- Require all three expressly public links on a new or updated published card.
-- Existing rows are not modified; members may always withdraw their own card.
begin;

alter policy "Insert own card" on public.member_profiles
  with check (
    (select auth.uid()) = user_id
    and (
      not published
      or (
        public_consent
        and (select paragons_internal.current_member_email_confirmed())
        and public_x_handle is not null
        and public_instagram_handle is not null
        and public_whatsapp_number is not null
      )
    )
  );

alter policy "Update own card" on public.member_profiles
  with check (
    (select auth.uid()) = user_id
    and (
      not published
      or (
        public_consent
        and (select paragons_internal.current_member_email_confirmed())
        and public_x_handle is not null
        and public_instagram_handle is not null
        and public_whatsapp_number is not null
      )
    )
  );
commit;
