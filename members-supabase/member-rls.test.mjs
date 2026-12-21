import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
test('owner-only writes and private-by-default profile and photo reads',async()=>{
 const db=new PGlite();
 try {
   await db.exec(`
 create role anon; create role authenticated;
 create schema auth;
 create table auth.users (id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 grant usage on schema auth to anon,authenticated;
 create schema storage;
 create table storage.buckets (id text primary key,name text,public boolean,file_size_limit int,allowed_mime_types text[]);
 create table storage.objects (bucket_id text references storage.buckets(id),name text,primary key(bucket_id,name));
 alter table storage.objects enable row level security;
 grant usage on schema storage to anon,authenticated;
 grant select on storage.objects to anon,authenticated;
 grant insert,update,delete on storage.objects to authenticated;
 `);
   await db.exec(await readFile(new URL('./supabase/migrations/202612210001_member_profiles.sql',import.meta.url),'utf8'));
   const a='00000000-0000-0000-0000-000000000001', b='00000000-0000-0000-0000-000000000002';
   const who=async(role,id='')=>db.exec(`reset role; set request.jwt.claim.sub='${id}'; set role ${role};`);
   const count=async(table)=>(await db.query(`select count(*)::int as n from ${table}`)).rows[0].n;
   await db.query('insert into auth.users values ($1),($2)',[a,b]);
   await who('authenticated',a);
   await db.query("insert into public.member_profiles(user_id,display_name,has_avatar) values ($1,'Example',true)",[a]);
   await db.query("insert into storage.objects values ('profile-photos',$1)",[a+'/avatar']);
   await who('anon');
   assert.equal(await count('public.member_profiles'),0);
   assert.equal(await count('storage.objects'),0);
   await who('authenticated',b);
   assert.equal((await db.query("update public.member_profiles set hobbies='Example' where user_id=$1 returning user_id",[a])).rows.length,0);
   await assert.rejects(db.query("insert into storage.objects values ('profile-photos',$1)",[a+'/avatar']));
   await who('authenticated',a);
   await db.query('update public.member_profiles set published=true where user_id=$1',[a]);
   await who('anon');
   assert.equal(await count('public.member_profiles'),1);
   assert.equal(await count('storage.objects'),1);
   await who('authenticated',b);
   assert.equal((await db.query("delete from storage.objects where name=$1 returning name",[a+'/avatar'])).rows.length,0);
   await who('authenticated',a);
   await db.query('update public.member_profiles set published=false where user_id=$1',[a]);
   await who('anon');
   assert.equal(await count('public.member_profiles'),0);
   assert.equal(await count('storage.objects'),0);
 } finally { await db.close(); }
});
