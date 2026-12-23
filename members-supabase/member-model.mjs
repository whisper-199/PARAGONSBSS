export const TYPES = ['image/jpeg','image/png','image/webp'];
export function cleanProfile(user, name, hobbies, published, hasAvatar) {
  if (!user?.id) throw Error('Sign in first.');
  name = name.trim(); hobbies = hobbies.trim();
  if (!name || name.length > 80 || hobbies.length > 300) throw Error('Check the display name and hobbies length.');
  return {user_id:user.id,display_name:name,hobbies,published:published===true,has_avatar:hasAvatar===true};
}
export function checkPhoto(photo) {
  if (photo?.size && (photo.size > 1048576 || !TYPES.includes(photo.type))) throw Error('Choose a JPEG, PNG or WebP image under 1 MB.');
}
export function getConfig(env) {
  const url = env.VITE_SUPABASE_URL ?? '', key = env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '';
  if (!/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url) || !/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key)) return null;
  return {url,key};
}


function cleanHandle(raw, expression, message) {
  const handle = String(raw ?? '').trim().replace(/^@/, '');
  if (!handle) return null;
  if (!expression.test(handle)) throw Error(message);
  return handle;
}

export function cleanSocialDetails(values) {
  const x_handle = cleanHandle(values.x_handle, /^[A-Za-z0-9_]{1,15}$/, 'Enter an X / Twitter handle, not a link (up to 15 letters, numbers or underscores).');
  const instagram_handle = cleanHandle(values.instagram_handle, /^[A-Za-z0-9_.]{1,30}$/, 'Enter an Instagram handle, not a link (up to 30 letters, numbers, periods or underscores).');
  const whatsapp_number = String(values.whatsapp_number ?? '').trim().replace(/[\s().-]/g, '') || null;
  if (whatsapp_number && !/^\+[1-9][0-9]{6,14}$/.test(whatsapp_number)) throw Error('Enter a WhatsApp number beginning with + and the country code, or leave it blank.');
  return {x_handle, instagram_handle, whatsapp_number};
}

export function signupSocialDraft(draft, user, type) {
  return type==='email' && draft?.email && user?.email && draft.email.toLowerCase()===user.email.toLowerCase() ? draft.details : null;
}


export function requirePublicSocialDetails(values) {
  const result = cleanSocialDetails(values);
  if (!result.x_handle || !result.instagram_handle || !result.whatsapp_number)
    throw Error('Enter all three public contact links: X, Instagram and WhatsApp.');
  return result;
}
