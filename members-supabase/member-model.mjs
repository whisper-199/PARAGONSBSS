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

