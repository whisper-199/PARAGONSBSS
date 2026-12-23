import { createClient } from '@supabase/supabase-js';
import { cleanProfile, checkPhoto, getConfig, requirePublicSocialDetails } from './member-model.mjs';
import { createMemberCard } from './member-card.mjs';
import './member-card.css';
const byId = id => document.getElementById(id);
const login = byId('login'), edit = byId('edit'), status = byId('status'), cards = byId('cards');
const passwordForm = byId('password'), signup = byId('signup'), code = byId('verify-code');
const guestForms = byId('guest-forms'), memberForms = byId('member-forms');
const socialFields = ['x_handle','instagram_handle','whatsapp_number'];
const publicSocialFields = socialFields.map(name => 'public_' + name);
const privateCard = {published:false,public_consent:false,...Object.fromEntries(publicSocialFields.map(key=>[key,null]))};
function publicContactValues(form) {
  const details = requirePublicSocialDetails(Object.fromEntries(socialFields.map(name => [name, form.elements['public_'+name].value])));
  return Object.fromEntries(Object.entries(details).map(([name,value])=>['public_'+name,value]));
}
function setVisibility(profile) {
  byId('hide-card').hidden = !profile?.published;
  byId('privacy-controls').hidden = !profile?.published && byId('remove-legacy-contacts').hidden;
  byId('profile-visibility').textContent = profile ? (profile.published ? 'Your card is public.' : 'Your card is private.') : 'No profile saved yet.';
}
let codeType = 'email';
const cfg = getConfig(import.meta.env);
function say(message) { status.textContent = message; }
function verify(result) { if(result.error) throw Error('The request could not be completed.'); return result.data; }
if (!cfg) say('Member sign-in is not configured for this site. The read-only directory is still available.');
else {
  const supabase = createClient(cfg.url,cfg.key), db = () => supabase.from('member_profiles');
  const photos = supabase.storage.from('profile-photos');
  const contactDb = () => supabase.from('member_private_contacts');
  let user = null, hasAvatar = false;
  let busy = false;
  async function run(operation) {
    if(busy) return;
    busy=true;
    try { await operation(); } catch(error) { say(error.message); } finally { busy=false; }
  }
  async function list() {
    const rows=verify(await db().select('user_id,display_name,hobbies,has_avatar,'+publicSocialFields.join(',')).eq('published',true).order('display_name').limit(100));
    cards.replaceChildren();
    if (!rows.length) { const empty=document.createElement('p'); empty.className='empty'; empty.textContent='No members have published a profile yet.'; cards.append(empty); return; }
    const results = await Promise.all(rows.map(async row => {
      const signed = row.has_avatar ? await photos.createSignedUrl(row.user_id+'/avatar',60).catch(()=>null) : null;
      return createMemberCard(row,signed?.data?.signedUrl);
    }));
    cards.replaceChildren(...results);
  }
  async function memberView() {
    edit.reset(); passwordForm.reset(); hasAvatar=false;
    edit.hidden=true; passwordForm.hidden=true; byId('privacy-controls').hidden=true; byId('remove-legacy-contacts').hidden=true;
    guestForms.hidden=!!user; memberForms.hidden=!user; byId('guest-actions').hidden=!!user;
    login.hidden=!!user; signup.hidden=!!user;
    if (user) { code.reset(); code.hidden=true; }
    if (!user) return;
    const row=verify(await db().select('display_name,hobbies,has_avatar,published,'+publicSocialFields.join(',')).eq('user_id',user.id).maybeSingle());
    setVisibility(row);
    if (row) {
      edit.elements.displayName.value=row.display_name; edit.elements.hobbies.value=row.hobbies;
      for (const key of publicSocialFields) edit.elements[key].value=row[key]??'';
      hasAvatar=row.has_avatar;
    }
    edit.hidden=false; passwordForm.hidden=false;
    // Only check whether an old private row exists. Never copy it to the public form.
    const legacy=await contactDb().select('user_id').eq('user_id',user.id).maybeSingle();
    byId('remove-legacy-contacts').hidden=!legacy.data;
    setVisibility(row);
  }
  login.addEventListener('submit',event=>{
    event.preventDefault();
    const {email,password}=login.elements;
    const values={email:email.value.trim(),password:password.value}; password.value='';
    run(async()=>{
      say('Signing in…');
      const answer=await supabase.auth.signInWithPassword(values);
      if (answer.error) { say('Unable to sign in. Check your email and password, or contact the directory owner.'); return; }
      user=answer.data.user; signup.reset(); login.reset(); await memberView(); say('Signed in.');
    });
  });
  function showCode(email,type) {
    codeType=type; code.reset(); code.elements.email.value=email;
    byId('code-title').textContent=type==='recovery'?'Verify password reset':'Verify your email';
    code.hidden=false; (email?code.elements.token:code.elements.email).focus();
  }
  byId('open-signup-code').addEventListener('click',()=>showCode(signup.elements.email.value.trim(),'email'));
  byId('resend-code').addEventListener('click',()=>run(async()=>{
    const input=code.elements.email;
    if(!input.reportValidity()) return;
    const email=input.value.trim();
    const result=codeType==='recovery'
      ? await supabase.auth.resetPasswordForEmail(email)
      : await supabase.auth.resend({type:'signup',email});
    say(result.error?'Could not send a new code. Wait before trying again.':'If a code can be sent to that address, check your email and Spam for the latest message.');
  }));
  signup.addEventListener('submit',event=>{
    event.preventDefault();
    run(async()=>{
      const email=signup.elements.email.value.trim(), password=signup.elements.password.value;
      signup.elements.password.value=''; say('Creating account…');
      const answer=await supabase.auth.signUp({email,password});
      if(answer.error){ say(answer.error.status===429?'Too many attempts. Wait before trying again.':'Unable to create an account right now. Check your details or try again later.'); return; }
      if(answer.data.session){ await supabase.auth.signOut(); say('Email verification is not configured correctly. Contact the directory owner.'); return; }
      showCode(email,'email'); say('Check your email, including Spam, for a verification code. If you already have an account, sign in instead.');
    });
  });
  byId('reset-password').addEventListener('click', () => run(async()=>{
    const email=login.elements.email; if (!email.reportValidity()) return;
    verify(await supabase.auth.resetPasswordForEmail(email.value.trim()));
    showCode(email.value.trim(),'recovery');
    say('If an account exists for that email, check your inbox and Spam for a reset code.');
  }));
  code.addEventListener('submit',event=>{
    event.preventDefault();
    run(async()=>{
      const type=codeType, token=code.elements.token.value.trim(); code.elements.token.value='';
      const answer=await supabase.auth.verifyOtp({email:code.elements.email.value.trim(),token,type});
      if(answer.error||!answer.data.user||!answer.data.session){ say('That code did not work. Check the email address and use the latest code.'); return; }
      user=answer.data.user;
      signup.reset(); login.reset();
      await memberView();
      if(type==='recovery'){ passwordForm.elements.next.focus(); say('Code verified. Choose a new password below.'); }
      else { edit.elements.displayName.focus(); say('Email verified. Fill in your profile and all three public contact links, then save and publish.'); }
    });
  });
  passwordForm.addEventListener('submit',event=>{
    event.preventDefault();
    run(async()=>{const next=passwordForm.elements.next; const password=next.value; next.value='';
      verify(await supabase.auth.updateUser({password})); say('Password updated.');});
  });
  // Enter/Done in a text field must not publish or hide the profile.
  edit.addEventListener('submit',event=>event.preventDefault());
  byId('save-public').addEventListener('click',saveProfile);
  function saveProfile() {
    if (!edit.reportValidity()) return;
    run(async()=>{
      const f=edit.elements, photo=f.photo.files[0]; checkPhoto(photo);
      const profile = {...cleanProfile(user,f.displayName.value,f.hobbies.value,true,hasAvatar), ...publicContactValues(edit), public_consent:true};
      say('Saving…');
      if(photo?.size){
        verify(await photos.upload(user.id+'/avatar',photo,{upsert:true,contentType:photo.type,cacheControl:'60'}));
        profile.has_avatar=true;
      }
      verify(await db().upsert(profile,{onConflict:'user_id'}));
      hasAvatar=profile.has_avatar; f.photo.value=''; setVisibility(profile);
      for (const key of publicSocialFields) f[key].value=profile[key]??'';
      say('Profile saved and visible publicly.');
      try { await list(); } catch { say('Profile saved, but the public list could not refresh.'); }
    });
  }
  byId('hide-card').addEventListener('click',()=>run(async()=>{
    if(!user?.id) return;
    verify(await db().update(privateCard).eq('user_id',user.id));
    setVisibility(privateCard);
    for (const key of publicSocialFields) edit.elements[key].value='';
    say('Card hidden. Public contact links cleared.');
    try { await list(); } catch { say('Card hidden, but the list could not refresh.'); }
  }));
  byId('remove-legacy-contacts').addEventListener('click',()=>run(async()=>{
    if (!user?.id) return;
    verify(await contactDb().delete().eq('user_id',user.id));
    byId('remove-legacy-contacts').hidden=true;
    byId('privacy-controls').hidden=byId('hide-card').hidden;
    say('Previously stored private contacts removed.');
  }));
  byId('out').addEventListener('click',()=>run(async()=>{ verify(await supabase.auth.signOut()); user=null; await memberView(); say('Signed out.'); }));
  run(async()=>{
    const session=verify(await supabase.auth.getSession());
    if(session.session) user=verify(await supabase.auth.getUser()).user;
    await memberView(); say(user?'Signed in.':'Sign in or create an account to manage your profile.'); await list();
  });
}

