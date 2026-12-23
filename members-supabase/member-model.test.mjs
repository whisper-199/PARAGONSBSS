import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanProfile, checkPhoto, getConfig } from './member-model.mjs';
test('profiles default to private and exclude email', () => assert.deepEqual(cleanProfile({id:'u',email:'example@invalid'},'  Example  ',' Books '),{user_id:'u',display_name:'Example',hobbies:'Books',published:false,has_avatar:false}));
test('requires an account and valid field lengths',()=>{assert.throws(()=>cleanProfile(null,'Example',''));assert.throws(()=>cleanProfile({id:'u'},'   ',''));assert.throws(()=>cleanProfile({id:'u'},'Example','x'.repeat(301)));});
test('allows approved image types and rejects oversized or other files',()=>{assert.doesNotThrow(()=>checkPhoto({size:1024,type:'image/webp'}));assert.throws(()=>checkPhoto({size:1,type:'image/svg+xml'}));assert.throws(()=>checkPhoto({size:1048577,type:'image/png'}));});
test('requires a hosted Supabase URL and a browser-safe key',()=>{assert.equal(getConfig({VITE_SUPABASE_URL:'https://demo.supabase.co',VITE_SUPABASE_PUBLISHABLE_KEY:'sb_secret_example'}),null);assert.ok(getConfig({VITE_SUPABASE_URL:'https://demo.supabase.co',VITE_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_example'}));});


import { cleanSocialDetails, signupSocialDraft } from './member-model.mjs';

test('private social handles are optional and phone punctuation is normalized',()=>{
  assert.deepEqual(cleanSocialDetails({}),{x_handle:null,instagram_handle:null,whatsapp_number:null});
  assert.deepEqual(cleanSocialDetails({x_handle:' @Class_2023 ',instagram_handle:' @class.2023 ',whatsapp_number:'+256 (700) 123-456'}),{x_handle:'Class_2023',instagram_handle:'class.2023',whatsapp_number:'+256700123456'});
});
test('social details reject URL input, unexpected characters and noninternational phone numbers',()=>{
  for (const bad of [
    {x_handle:'https://x.com/class'}, {x_handle:'a'.repeat(16)}, {instagram_handle:'class/2023'},
    {instagram_handle:'@class<a'}, {instagram_handle:'a'.repeat(31)},
    {whatsapp_number:'0700123456'}, {whatsapp_number:'+000000000'}, {whatsapp_number:'+1x8001234567'},
  ]) assert.throws(()=>cleanSocialDetails(bad));
});
test('signup social draft only prefills a verified matching account, not reset or another email',()=>{
  const draft={email:'Member@Example.test',details:{x_handle:'test'}};
  assert.deepEqual(signupSocialDraft(draft,{email:'member@example.test'},'email'),{x_handle:'test'});
  assert.equal(signupSocialDraft(draft,{email:'other@example.test'},'email'),null);
  assert.equal(signupSocialDraft(draft,{email:'member@example.test'},'recovery'),null);
  assert.equal(signupSocialDraft(null,{email:'member@example.test'},'email'),null);
});


test('publish requires all three intentional public contacts', async()=>{
  const {requirePublicSocialDetails}=await import('./member-model.mjs');
  const full={x_handle:'@public_x',instagram_handle:'@public.ig',whatsapp_number:'+1 202 555 0123'};
  assert.deepEqual(requirePublicSocialDetails(full), {x_handle:'public_x',instagram_handle:'public.ig',whatsapp_number:'+12025550123'});
  for(const key of Object.keys(full)) assert.throws(()=>requirePublicSocialDetails({...full,[key]:'   '}),/all three/);
});
