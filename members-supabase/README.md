# PARAGONSBSS members · Supabase preview

This separate member app leaves the current read-only Vercel directory unchanged. It uses Supabase Auth for email and password, Postgres for member-owned profiles, and a private Storage bucket for photos. Profile cards are private by default and listed here only after the member opts in. The separate live directory has no link to this app yet.

## Hosted preview

[Open the invite-only member preview](https://paragonsbss-members-preview.vercel.app/). A synthetic account verified browser sign-in plus hosted profile save, image upload, private reads and opt-in public reads. The test profile, image, and account were removed. Member invitations and password reset email delivery still need a dedicated SMTP sender before rollout. The public read-only directory is unchanged.

## Reproduce in a separate environment

1. Use a dedicated PARAGONSBSS project. Disable public signup in Supabase Auth and keep email verification on. Set a unique strong password policy and enable rate limits. Configure custom SMTP for real members. Do not use the Firebase project's credentials or copy passwords. Invite only approved members after preview sign-off.
2. Apply the included migration to the dedicated project. Do not apply it to an existing app database. Check that no other storage policies grant broader access.
3. Import the review branch into a separate Vercel project with Root Directory `members-supabase`, build command `npm run build`, and output `dist`. Supply `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (never a secret or service-role key). Allowlist the exact preview origin in Auth and use it for invite and reset redirects. Review redirects before opening outside the team.
4. Test invite, sign-in, password reset, profile edit and photo upload with two synthetic accounts. Confirm anonymous and cross-account isolation against the hosted service, and that unpublishing removes the card. Only then add a link from the live directory. Do not import existing members, images or personal data without their approval.

`npm ci`, `npm test`, and `npm run build` verify the local build. The database test models the Supabase request roles in local Postgres; it is not a hosted end-to-end test. Existing signed photo URLs expire after 60 seconds; previously downloaded copies cannot be recalled.
