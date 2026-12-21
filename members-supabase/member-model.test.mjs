import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanProfile, checkPhoto, getConfig } from './member-model.mjs';
test('profiles default to private and exclude email', () => assert.deepEqual(cleanProfile({id:'u',email:'example@invalid'},'  Example  ',' Books '),{user_id:'u',display_name:'Example',hobbies:'Books',published:false,has_avatar:false}));
test('requires an account and valid field lengths',()=>{assert.throws(()=>cleanProfile(null,'Example',''));assert.throws(()=>cleanProfile({id:'u'},'   ',''));assert.throws(()=>cleanProfile({id:'u'},'Example','x'.repeat(301)));});
test('allows approved image types and rejects oversized or other files',()=>{assert.doesNotThrow(()=>checkPhoto({size:1024,type:'image/webp'}));assert.throws(()=>checkPhoto({size:1,type:'image/svg+xml'}));assert.throws(()=>checkPhoto({size:1048577,type:'image/png'}));});
test('requires a hosted Supabase URL and a browser-safe key',()=>{assert.equal(getConfig({VITE_SUPABASE_URL:'https://demo.supabase.co',VITE_SUPABASE_PUBLISHABLE_KEY:'sb_secret_example'}),null);assert.ok(getConfig({VITE_SUPABASE_URL:'https://demo.supabase.co',VITE_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_example'}));});

