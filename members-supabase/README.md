# PARAGONSBSS members · Supabase preview

This separate member app leaves the current read-only Vercel directory unchanged. It uses Supabase Auth for email and password, Postgres for member-owned profiles, and a private Storage bucket for photos. Profile cards are private by default and listed here only after the member opts in. The separate live directory links to this member hub.

## Hosted preview

[Open the member preview](https://paragonsbss-members-preview.vercel.app/). A synthetic account verified browser sign-in plus hosted profile save, image upload, private reads and opt-in public reads. The test profile, image, and account were removed. The public read-only directory is unchanged.

## Authentication email · preview status

- Public signup is on, email confirmation is required and anonymous sign-in is off. Anyone with an email address can register. A verified member can publish their own profile with **Save & publish**. A verified email does not prove class membership. Profiles do not publish on signup, and existing private rows are never published automatically. Keep the Supabase Site URL set to `https://paragonsbss-members-preview.vercel.app/` and allow only the exact redirects the app uses.
- Custom SMTP is enabled on the dedicated Supabase preview project. Provider: Brevo; relay: `smtp-relay.brevo.com`; port: `587` (STARTTLS); sender display name: `PARAGONSBSS`. Configure the verified sender address, SMTP login and dedicated SMTP key in the Supabase dashboard only. Do not put these in GitHub, frontend variables or Vercel build settings.
- Owner-only delivery test (2026-12-22): the invite reached Gmail Spam and the reset reached Inbox. Brevo rewrote both action links. This verifies delivery, not link completion or production readiness. The temporary account was deleted. No classmates were invited.
- Public signup and recovery send one-time codes rather than authentication links. Keep the supplied templates in sync with the dashboard. On 2026-12-22 both messages reached the controlled Gmail Inbox. The live browser accepted the signup code, saved a private profile, accepted the recovery code, changed the password and accepted a new sign-in. The synthetic account and profile were then removed. Other providers may route the messages to Spam. The old manual invite template is not part of this rollout.

SMTP settings take effect server-side when saved in Supabase; a frontend rebuild is not needed for these changes.

## Reproduce in a separate environment

1. Use a dedicated PARAGONSBSS project. Keep email verification on and signup off until configuration and frontend are ready. Keep anonymous sign-in off. Install both code templates in Supabase Auth, keep Auth rate limits enabled, and configure custom SMTP. Do not use the Firebase project's credentials or copy passwords.
2. Apply the included migrations in order to the dedicated project. Do not apply it to an existing app database. Check that no other storage policies grant broader access.
3. Import the review branch into a separate Vercel project with Root Directory `members-supabase`, build command `npm run build`, and output `dist`. Supply `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (never a secret or service-role key). Allowlist the exact preview origin in Auth and use it as the Site URL. Review redirects before opening outside the team.
4. Turn public signup on, then test signup, confirmation, sign-in, password reset, profile edit and photo upload with synthetic accounts. Ensure unconfirmed accounts cannot publish; verify a confirmed member can publish their own card, but not someone else’s. Confirm anonymous and cross-account isolation against the hosted service, and that unpublishing removes the card. Only then add a link from the live directory. Do not import existing members, images or personal data without their approval.

`npm ci`, `npm test`, and `npm run build` verify the local build. The database test models the Supabase request roles in local Postgres; it is not a hosted end-to-end test. Existing signed photo URLs expire after 60 seconds; previously downloaded copies cannot be recalled.

## Member hub: responsive layout and private social details

Members can enter optional X / Twitter, Instagram and WhatsApp details while signing up. The same-page signup form holds those values only in memory, prefills the owner's Social details form after email verification and never sends them with the signup request. To keep them, the new member must use **Save social details**. Members can also enter, edit or clear the same fields after signing in from any device. Phone numbers use international format, such as `+256700123456`.

Apply `supabase/migrations/202612220002_private_member_contacts.sql` before deploying this frontend. Social details are in a separate RLS-protected table: anonymous requests have no grant, other members are denied by policy, and the public card query never selects those fields. An explicitly published member's social details stay private. Tests cover cross-owner reads, inserts, updates, upserts and deletes; direct invalid data; private details on published cards; and matching a signup draft only to the correct confirmed account.

The public Directory and Gallery links point to the separate, read-only PARAGONSBSS site. No social values or login credentials belong in GitHub or Vercel build settings.


## Public member cards

Apply `202612230001_member_public_card.sql` before deploying this frontend. **Save & publish** lists the card immediately and does not require manual approval. The front shows the member’s display name and avatar. The flip side shows hobbies and optional X, Instagram and WhatsApp links that the member deliberately enters in the public form. The account email and separate private social details are never copied to the card.

**Save privately** and **Hide public card** take the member out of the public list and clear the public contact links, without deleting their profile or private contact details. The existing static directory is separate and unchanged. Use synthetic profiles for deployment verification. Email verification is not a claim of school affiliation.

### Required public contact details

Apply `202612230002_required_public_contacts.sql` before releasing this form. A verified member must enter their own X handle, Instagram handle and international WhatsApp number to publish. There is only one profile save action: **Save & publish**. New and updated public cards require all three values at database level. Existing records are not altered or retroactively published. Unpublish remains available in account privacy, and previously stored private contacts can be deleted but are never copied into public fields.
