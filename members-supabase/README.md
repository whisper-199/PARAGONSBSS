# PARAGONSBSS members · Supabase preview

This separate member app leaves the current read-only Vercel directory unchanged. It uses Supabase Auth for email and password, Postgres for member-owned profiles, and a private Storage bucket for photos. Profile cards are private by default and listed here only after the member opts in. The separate live directory has no link to this app yet.

## Hosted preview

[Open the member preview](https://paragonsbss-members-preview.vercel.app/). A synthetic account verified browser sign-in plus hosted profile save, image upload, private reads and opt-in public reads. The test profile, image, and account were removed. The public read-only directory is unchanged.

## Authentication email · preview status

- Public signup is on, email confirmation is required and anonymous sign-in is off. Anyone with an email address can register. Profiles are private by default; only an operator can allow a member to publish by setting trusted Auth `app_metadata.can_publish` to boolean `true`. The member must still opt in. Never grant approval based on user-editable metadata. Keep the Supabase Site URL set to `https://paragonsbss-members-preview.vercel.app/` and allow only the exact redirects the app uses.
- Custom SMTP is enabled on the dedicated Supabase preview project. Provider: Brevo; relay: `smtp-relay.brevo.com`; port: `587` (STARTTLS); sender display name: `PARAGONSBSS`. Configure the verified sender address, SMTP login and dedicated SMTP key in the Supabase dashboard only. Do not put these in GitHub, frontend variables or Vercel build settings.
- Owner-only delivery test (2026-12-22): the invite reached Gmail Spam and the reset reached Inbox. Brevo rewrote both action links. This verifies delivery, not link completion or production readiness. The temporary account was deleted. No classmates were invited.
- Public signup and recovery send one-time codes rather than authentication links. Keep the supplied templates in sync with the dashboard. On 2026-12-22 both messages reached the controlled Gmail Inbox. The live browser accepted the signup code, saved a private profile, accepted the recovery code, changed the password and accepted a new sign-in. The synthetic account and profile were then removed. Other providers may route the messages to Spam. The old manual invite template is not part of this rollout.

SMTP settings take effect server-side when saved in Supabase; a frontend rebuild is not needed for these changes.

## Reproduce in a separate environment

1. Use a dedicated PARAGONSBSS project. Keep email verification on and signup off until configuration and frontend are ready. Keep anonymous sign-in off. Install both code templates in Supabase Auth, keep Auth rate limits enabled, and configure custom SMTP. Do not use the Firebase project's credentials or copy passwords.
2. Apply the included migrations in order to the dedicated project. Do not apply it to an existing app database. Check that no other storage policies grant broader access.
3. Import the review branch into a separate Vercel project with Root Directory `members-supabase`, build command `npm run build`, and output `dist`. Supply `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (never a secret or service-role key). Allowlist the exact preview origin in Auth and use it as the Site URL. Review redirects before opening outside the team.
4. Turn public signup on, then test signup, confirmation, sign-in, password reset, profile edit and photo upload with synthetic accounts. Ensure unapproved accounts cannot publish. Confirm anonymous and cross-account isolation against the hosted service, and that unpublishing removes the card. Only then add a link from the live directory. Do not import existing members, images or personal data without their approval.

`npm ci`, `npm test`, and `npm run build` verify the local build. The database test models the Supabase request roles in local Postgres; it is not a hosted end-to-end test. Existing signed photo URLs expire after 60 seconds; previously downloaded copies cannot be recalled.
