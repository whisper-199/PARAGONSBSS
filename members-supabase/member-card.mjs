let nextPanel = 0;

const X = /^[A-Za-z0-9_]{1,15}$/;
const INSTAGRAM = /^(?!.*\.\.)[A-Za-z0-9_][A-Za-z0-9_.]{0,29}$/;
const WHATSAPP = /^\+[1-9][0-9]{6,14}$/;
const value = input => typeof input === 'string' ? input.trim() : '';

export function publicSocialLinks(row = {}) {
  const x = value(row?.public_x_handle).replace(/^@/, '');
  const instagram = value(row?.public_instagram_handle).replace(/^@/, '');
  const number = value(row?.public_whatsapp_number);
  const links = [];
  if (X.test(x)) {
    links.push({platform:'X / Twitter', text:'@'+x, href:'https://x.com/'+encodeURIComponent(x)});
  }
  if (INSTAGRAM.test(instagram) && !instagram.endsWith('.')) {
    links.push({platform:'Instagram', text:'@'+instagram, href:'https://www.instagram.com/'+encodeURIComponent(instagram)+'/'});
  }
  if (WHATSAPP.test(number)) {
    links.push({platform:'WhatsApp', text:number, href:'https://wa.me/'+number.slice(1)});
  }
  return links;
}

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function safeImageUrl(input) {
  if (typeof input !== 'string' || !input) return null;
  try {
    const url = new URL(input);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

export function createMemberCard(row, imageUrl) {
  const displayName = value(row?.display_name) || 'Member';
  const hobbies = value(row?.hobbies);
  const links = publicSocialLinks(row);
  const id = 'member-card-details-'+(++nextPanel);

  const card = node('article','profile-card member-card');
  card.setAttribute('aria-label',displayName+'’s member card');

  const header = node('div','member-card-rail');
  const eyebrow = node('span','member-card-kicker','PARAGONSBSS');
  const toggle = node('button','member-card-toggle','Show details');
  toggle.type = 'button';
  toggle.setAttribute('aria-controls',id);
  toggle.setAttribute('aria-expanded','false');
  toggle.setAttribute('aria-label','Show details for '+displayName);
  header.append(eyebrow,toggle);

  const front = node('div','member-card-face member-card-front');
  const initials = displayName.split(/\s+/u).slice(0,2).map(part=>Array.from(part)[0]).join('').toUpperCase();
  const avatar = node('span','member-card-avatar',initials);
  avatar.setAttribute('aria-hidden','true');
  const src = safeImageUrl(imageUrl);
  if (src) {
    const img = node('img','member-card-photo');
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.width = 72;
    img.height = 72;
    img.referrerPolicy = 'no-referrer';
    img.addEventListener('error',()=>img.remove(),{once:true});
    img.src = src;
    avatar.append(img);
  }
  front.append(avatar,node('h3','member-card-name',displayName));

  const back = node('div','member-card-face member-card-back');
  back.id = id;
  back.hidden = true;
  back.append(node('h3','member-card-name',displayName),node('h4','member-card-section','Hobbies'),
    node('p','member-card-hobbies',hobbies || 'No hobbies listed.'));
  back.append(node('h4','member-card-section','Social & contact'));
  if (links.length) {
    const list = node('ul','member-card-links');
    for (const {platform,text,href} of links) {
      const item = node('li'), anchor = node('a','member-card-social');
      anchor.href = href;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      anchor.referrerPolicy = 'no-referrer';
      const arrow = node('span','member-card-arrow','↗');
      arrow.setAttribute('aria-hidden','true');
      anchor.append(node('strong','member-card-platform',platform),node('span','member-card-handle',text),arrow);
      item.append(anchor);
      list.append(item);
    }
    back.append(list);
  } else {
    back.append(node('p','member-card-hobbies','No public contact details.'));
  }

  toggle.addEventListener('click',()=>{
    const opening = back.hidden;
    back.hidden = !opening;
    front.hidden = opening;
    toggle.textContent = opening ? 'Show front' : 'Show details';
    toggle.setAttribute('aria-expanded',String(opening));
    toggle.setAttribute('aria-label',(opening ? 'Show front of ' : 'Show details for ')+displayName);
  });
  card.append(header,front,back);
  return card;
}
