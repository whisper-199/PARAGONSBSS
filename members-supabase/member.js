import { createClient } from '@supabase/supabase-js';
import { cleanProfile, checkPhoto, getConfig, cleanSocialDetails, signupSocialDraft } from './member-model.mjs';
const byId = id => document.getElementById(id);
const login = byId('login'), edit = byId('edit'), status = byId('status'), cards = byId('cards');
const passwordForm = byId('password'), signup = byId('signup'), code = byId('verify-code');
const contacts = byId('contacts'), guestForms = byId('guest-forms'), memberForms = byId('member-forms');
const socialFields = ['x_handle','instagram_handle','whatsapp_number'];
const contactValues = form => cleanSocialDetails(Object.fromEntries(socialFields.map(name => [name, form.elements[name].value])));
let codeType = 'email';
const cfg = getConfig(import.meta.env);
function say(message) { status.textContent = message; }
function verify(result) { if(result.error) throw Error('The request could not be completed.'); return result.data; }
if (!cfg) say('Member sign-in is not configured for this site. The read-only directory is still available.');
else {
  const supabase = createClient(cfg.url,cfg.key), db = () => supabase.from('member_profiles');
  const photos = supabase.storage.from('profile-photos');
  const contactDb = () => supabase.from('member_private_contacts');
  // Keep optional signup data only in this module's memory, never in auth or browser storage.
  let pendingContacts = null;
  let user = null, hasAvatar = false;
  let busy = false;
  async function run(operation) {
    if(busy) return;
    busy=true;
    try { await operation(); } catch(error) { say(error.message); } finally { busy=false; }
  }
  async function list() {
    const rows=verify(await db().select('user_id,display_name,hobbies,has_avatar').eq('published',true).order('display_name').limit(100));
    cards.replaceChildren();
    if (!rows.length) { const empty=document.createElement('p'); empty.className='empty'; empty.textContent='No members have published a profile yet.'; cards.append(empty); return; }
    for (const row of rows) {
      const card=document.createElement('article'), title=document.createElement('h3'), line=document.createElement('p');
      card.className='profile-card'; title.textContent=row.display_name; line.textContent=row.hobbies; card.append(title,line); cards.append(card);
      if (row.has_avatar) {
        const signed=await photos.createSignedUrl(row.user_id+'/avatar',60);
        if(signed.data?.signedUrl) { const image=document.createElement('img'); image.alt=''; image.src=signed.data.signedUrl; image.width=72; image.height=72; image.loading='lazy'; image.decoding='async'; card.prepend(image); }
      }
    }
  }
  async function memberView(contactDraft=null) {
    edit.reset(); passwordForm.reset(); contacts.reset(); hasAvatar=false;
    edit.hidden=true; passwordForm.hidden=true; contacts.hidden=true;
    guestForms.hidden=!!user; memberForms.hidden=!user; byId('guest-actions').hidden=!!user;
    login.hidden=!!user; signup.hidden=!!user;
    if (user) { code.reset(); code.hidden=true; }
    const canPublish=user?.app_metadata?.can_publish===true;
    byId('publish-option').hidden=!canPublish; byId('private-notice').hidden=canPublish;
    if (!user) return;
    const row=verify(await db().select('display_name,hobbies,has_avatar,published').eq('user_id',user.id).maybeSingle());
    if (row) {
      edit.elements.displayName.value=row.display_name; edit.elements.hobbies.value=row.hobbies;
      edit.elements.publish.checked=row.published; hasAvatar=row.has_avatar;
    }
    edit.hidden=false; passwordForm.hidden=false;
    const contactResult=await contactDb().select('x_handle,instagram_handle,whatsapp_number').eq('user_id',user.id).maybeSingle();
    if (contactResult.error) {
      if (contactDraft) say('Your account is ready. Social details could not load yet. You can add them later.');
      return;
    }
    const details=contactDraft ?? contactResult.data;
    for (const name of socialFields) contacts.elements[name].value=details?.[name]??'';
    contacts.hidden=false;
  }
  login.addEventListener('submit',event=>{
    event.preventDefault();
    const {email,password}=login.elements;
    const values={email:email.value.trim(),password:password.value}; password.value='';
    run(async()=>{
      say('Signing in…');
      const answer=await supabase.auth.signInWithPassword(values);
      if (answer.error) { say('Unable to sign in. Check your email and password, or contact the directory owner.'); return; }
      user=answer.data.user; pendingContacts=null; signup.reset(); login.reset(); await memberView(); say('Signed in.');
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
      const details=contactValues(signup);
      pendingContacts=null;
      signup.elements.password.value=''; say('Creating account…');
      const answer=await supabase.auth.signUp({email,password});
      if(answer.error){ say(answer.error.status===429?'Too many attempts. Wait before trying again.':'Unable to create an account right now. Check your details or try again later.'); return; }
      if(answer.data.session){ await supabase.auth.signOut(); say('Email verification is not configured correctly. Contact the directory owner.'); return; }
      pendingContacts={email,details};
      for (const name of socialFields) signup.elements[name].value='';
      signup.querySelector('details').open=false;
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
      const draft=signupSocialDraft(pendingContacts,user,type);
      pendingContacts=null; signup.reset(); login.reset();
      await memberView(draft);
      const awaitingSave=draft && Object.values(draft).some(Boolean);
      if(type==='recovery'){ passwordForm.elements.next.focus(); say('Code verified. Choose a new password below.'); }
      else {
        say(awaitingSave
          ? (contacts.hidden ? 'Email verified. Social details could not load yet. You can add them later.' : 'Email verified. Review your optional social details and tap Save social details to keep them.')
          : 'Email verified. You’re signed in.');
      }
    });
  });
  passwordForm.addEventListener('submit',event=>{
    event.preventDefault();
    run(async()=>{const next=passwordForm.elements.next; const password=next.value; next.value='';
      verify(await supabase.auth.updateUser({password})); say('Password updated.');});
  });
  edit.addEventListener('submit',event=>{
    event.preventDefault();
    run(async()=>{
      const f=edit.elements, photo=f.photo.files[0]; checkPhoto(photo);
      const profile=cleanProfile(user,f.displayName.value,f.hobbies.value,user.app_metadata?.can_publish===true && f.publish.checked,hasAvatar);
      say('Saving…');
      if(photo?.size){
        if (!profile.published) verify(await db().update({published:false}).eq('user_id',user.id));
        verify(await photos.upload(user.id+'/avatar',photo,{upsert:true,contentType:photo.type,cacheControl:'60'}));
        profile.has_avatar=true;
      }
      verify(await db().upsert(profile,{onConflict:'user_id'}));
      hasAvatar=profile.has_avatar; f.photo.value='';
      say(profile.published?'Profile saved and visible publicly.':'Profile saved privately.');
      try { await list(); } catch { say('Profile saved, but the public list could not refresh.'); }
    });
  });
  contacts.addEventListener('submit',event=>{
    event.preventDefault();
    run(async()=>{
      if (!user?.id) { say('Sign in to save your social details.'); return; }
      const details=contactValues(contacts);
      say('Saving private social details…');
      if (Object.values(details).some(Boolean)) verify(await contactDb().upsert({user_id:user.id,...details},{onConflict:'user_id'}));
      else verify(await contactDb().delete().eq('user_id',user.id));
      for (const name of socialFields) contacts.elements[name].value=details[name]??'';
      say('Social details saved privately. They won’t appear on your public card.');
    });
  });
  byId('out').addEventListener('click',()=>run(async()=>{ verify(await supabase.auth.signOut()); user=null; pendingContacts=null; await memberView(); say('Signed out.'); }));
  run(async()=>{
    const session=verify(await supabase.auth.getSession());
    if(session.session) user=verify(await supabase.auth.getUser()).user;
    await memberView(); say(user?'Signed in.':'Sign in or create an account to manage your profile.'); await list();
  });
}

