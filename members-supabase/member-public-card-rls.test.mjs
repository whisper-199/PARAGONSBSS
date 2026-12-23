import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('only an email-confirmed owner may explicitly publish new public contact details', async()=>{
  const db = new PGlite();
  const a = '00000000-0000-0000-0000-000000000001';
  const b = '00000000-0000-0000-0000-000000000002';
  const c = '00000000-0000-0000-0000-000000000003';
  const d = '00000000-0000-0000-0000-000000000004';
  const SQL = (statement, args) => db.query(statement, args);
  const who = (role, id = '', approved = false) => db.exec(`
    reset role;
    set request.jwt.claim.sub = '${id}';
    set request.jwt.claims = '${JSON.stringify({
      app_metadata: { can_publish: approved },
      user_metadata: { can_publish: true, email_confirmed_at: 'forged' },
    })}';
    set role ${role};
  `);
  const apply = async (name) => db.exec(await readFile(new URL('./supabase/migrations/' + name, import.meta.url), 'utf8'));
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create schema auth;
      create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz);
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
      $$;
      create function auth.jwt() returns jsonb language sql stable as $$
        select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb
      $$;
      grant usage on schema auth to anon, authenticated;
      create schema storage;
      create table storage.buckets (id text primary key, name text, public boolean, file_size_limit int, allowed_mime_types text[]);
      create table storage.objects (bucket_id text references storage.buckets(id), name text, primary key(bucket_id, name));
      alter table storage.objects enable row level security;
      grant usage on schema storage to anon, authenticated;
      grant select on storage.objects to anon, authenticated;
      grant insert, update, delete on storage.objects to authenticated;
    `);
    await apply('202612210001_member_profiles.sql');
    await apply('202612220001_review_publication.sql');
    await apply('202612220002_private_member_contacts.sql');
    await SQL(`
      insert into auth.users values
        ($1, 'legacy@example.test', now()), ($2, 'private@example.test', now()),
        ($3, 'unconfirmed@example.test', null), ($4, 'new@example.test', now())
    `, [a,b,c,d]);
    await SQL("insert into public.member_profiles(user_id,display_name,published) values ($1,'Legacy',true),($2,'Private',false)",[a,b]);
    await SQL("insert into public.member_private_contacts values ($1,'legacy_private','legacy.private','+256700000001'),($2,'only_private','only.private','+256700000002')",[a,b]);
    await apply('202612230001_member_public_card.sql');

    await who('anon');
    assert.deepEqual((await SQL(`
      select display_name, public_consent, public_x_handle, public_instagram_handle, public_whatsapp_number
      from public.member_profiles
    `)).rows, [{
      display_name: 'Legacy', public_consent: false, public_x_handle: null,
      public_instagram_handle: null, public_whatsapp_number: null,
    }]);
    await assert.rejects(SQL('select * from public.member_private_contacts'));
    await assert.rejects(SQL("insert into public.member_profiles(user_id,display_name) values ($1,'Unauthorized')",[d]));
    await assert.rejects(SQL("select paragons_internal.current_member_email_confirmed()"));

    await who('authenticated', c);
    await assert.rejects(SQL(`
      insert into public.member_profiles(user_id,display_name,published,public_consent)
      values ($1,'Unconfirmed',true,true)
    `,[c]));
    await assert.rejects(SQL("select * from auth.users"));
    // The old admin-issued capability can keep working, but it is not
    // consent for publishing any of the new contact fields.
    await who('authenticated', a, true);
    await SQL("update public.member_profiles set hobbies='Books' where user_id=$1",[a]);
    await assert.rejects(SQL("update public.member_profiles set public_x_handle='not_consented' where user_id=$1",[a]));

    await who('authenticated', b);
    assert.equal((await SQL("select x_handle from public.member_private_contacts where user_id=$1",[b])).rows[0].x_handle,'only_private');
    await assert.rejects(SQL("update public.member_profiles set published=true where user_id=$1",[b]));
    await assert.rejects(SQL("update public.member_profiles set public_consent=true where user_id=$1",[b]));
    await assert.rejects(SQL("update public.member_profiles set published=true,public_consent=true,public_x_handle='@invalid' where user_id=$1",[b]));
    await assert.rejects(SQL("update public.member_profiles set published=true,public_consent=true,public_instagram_handle='bad/handle' where user_id=$1",[b]));
    await assert.rejects(SQL("update public.member_profiles set published=true,public_consent=true,public_whatsapp_number='0700000001' where user_id=$1",[b]));
    assert.equal((await SQL("update public.member_profiles set public_consent=true where user_id=$1 returning user_id",[a])).rows.length,0);
    await assert.rejects(SQL("insert into public.member_profiles(user_id,display_name,published,public_consent) values ($1,'Not mine',true,true) on conflict (user_id) do update set display_name=excluded.display_name",[a]));
    await SQL("insert into storage.objects values ('profile-photos',$1)",[b+'/avatar']);
    await SQL(`
      update public.member_profiles set published=true,public_consent=true,has_avatar=true,
        public_x_handle='consented_x',public_instagram_handle='consented.ig',public_whatsapp_number='+256700000009'
      where user_id=$1
    `,[b]);

    await who('authenticated', d);
    await SQL(`
      insert into public.member_profiles(user_id,display_name,published,public_consent,public_x_handle)
      values ($1,'New member',true,true,'new_member')
    `,[d]);
    assert.equal((await SQL("select user_id from public.member_private_contacts")).rows.length,0);

    await who('anon');
    assert.deepEqual((await SQL(`
      select display_name, public_x_handle,public_instagram_handle,public_whatsapp_number
      from public.member_profiles order by display_name
    `)).rows,[
      {display_name:'Legacy',public_x_handle:null,public_instagram_handle:null,public_whatsapp_number:null},
      {display_name:'New member',public_x_handle:'new_member',public_instagram_handle:null,public_whatsapp_number:null},
      {display_name:'Private',public_x_handle:'consented_x',public_instagram_handle:'consented.ig',public_whatsapp_number:'+256700000009'},
    ]);
    assert.equal((await SQL("select name from storage.objects")).rows[0].name,b+'/avatar');

    await who('authenticated', b);
    await assert.rejects(SQL("update public.member_profiles set published=false where user_id=$1",[b]));
    await SQL(`
      update public.member_profiles set published=false,public_consent=false,
        public_x_handle=null,public_instagram_handle=null,public_whatsapp_number=null
      where user_id=$1
    `,[b]);
    assert.equal((await SQL("select x_handle from public.member_private_contacts where user_id=$1",[b])).rows[0].x_handle,'only_private');
    await who('anon');
    assert.equal((await SQL("select user_id from public.member_profiles where user_id=$1",[b])).rows.length,0);
    assert.equal((await SQL("select name from storage.objects where name=$1",[b+'/avatar'])).rows.length,0);
    // New policy enforces all three links, preserves old rows and allows withdrawal.
    await db.exec('reset role;');
    await apply('202612230002_required_public_contacts.sql');
    await who('anon');
    assert.equal((await SQL("select display_name from public.member_profiles where user_id=$1",[d])).rows[0].display_name,'New member');
    await who('authenticated', d);
    await assert.rejects(SQL("update public.member_profiles set display_name='Still incomplete' where user_id=$1",[d]));
    await who('authenticated', a, true);
    await assert.rejects(SQL("update public.member_profiles set hobbies='new hobbies' where user_id=$1",[a]));
    await who('authenticated', b);
    await assert.rejects(SQL("update public.member_profiles set published=true,public_consent=true,public_x_handle='required_x',public_instagram_handle='required.ig' where user_id=$1",[b]));
    await SQL("update public.member_profiles set published=true,public_consent=true,public_x_handle='required_x',public_instagram_handle='required.ig',public_whatsapp_number='+12025550123' where user_id=$1",[b]);
    await who('anon');
    assert.equal((await SQL("select public_whatsapp_number from public.member_profiles where user_id=$1",[b])).rows[0].public_whatsapp_number,'+12025550123');
    await who('authenticated',b);
    await SQL("update public.member_profiles set published=false,public_consent=false,public_x_handle=null,public_instagram_handle=null,public_whatsapp_number=null where user_id=$1",[b]);
    await who('anon');
    assert.equal((await SQL("select user_id from public.member_profiles where user_id=$1",[b])).rows.length,0);

  } finally {
    await db.close();
  }
});
