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
  const toggle = node('button','member-card-toggle','Flip to details');
  toggle.type = 'button';
  toggle.setAttribute('aria-controls',id);
  toggle.setAttribute('aria-expanded','false');
  toggle.setAttribute('aria-label','Flip to details for '+displayName);
  header.append(eyebrow,toggle);

  const stage = node('div','member-card-stage');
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
  front.append(avatar,node('h3','member-card-name',displayName),node('p','member-card-flip-hint','Tap the card for hobbies and social links.'));

  const back = node('div','member-card-face member-card-back');
  back.id = id;
  back.hidden = true;
  back.setAttribute('aria-hidden','true');
  back.setAttribute('inert','');
  const socialButtons = [];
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
      anchor.setAttribute('tabindex','-1');
      socialButtons.push(anchor);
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

  let showingBack = false;
  let stopTurn;
  function setVisible(face,visible) {
    face.hidden = !visible;
    if (visible) {
      face.removeAttribute('aria-hidden');
      face.removeAttribute('inert');
    } else {
      face.setAttribute('aria-hidden','true');
      face.setAttribute('inert','');
    }
  }
  function turn() {
    stopTurn?.();
    const outgoing = showingBack ? back : front;
    const incoming = showingBack ? front : back;
    showingBack = !showingBack;
    if (outgoing.contains(document.activeElement)) toggle.focus({preventScroll:true});
    setVisible(outgoing,false);
    setVisible(incoming,true);
    for (const anchor of socialButtons) {
      if (showingBack) anchor.removeAttribute('tabindex');
      else anchor.setAttribute('tabindex','-1');
    }
    toggle.textContent = showingBack ? 'Flip to front' : 'Flip to details';
    toggle.setAttribute('aria-expanded',String(showingBack));
    toggle.setAttribute('aria-label',(showingBack ? 'Flip to front of ' : 'Flip to details for ')+displayName);

    // Functionality needs only hidden and the click event. Enhance with two
    // half-turns when transitions are supported and the visitor allows motion.
    if (!globalThis.matchMedia?.('(prefers-reduced-motion: no-preference)').matches ||
        !globalThis.CSS?.supports?.('transform','rotateY(90deg)') ||
        typeof incoming.animate !== 'function' || typeof outgoing.animate !== 'function') return;
    const direction = showingBack ? 1 : -1;
    let exit,entry,timer;
    const finish = () => {
      if (stopTurn !== finish) return;
      stopTurn = undefined;
      clearTimeout(timer);
      outgoing.hidden = true;
      outgoing.classList.remove('member-card-turning-away');
      stage.removeAttribute('data-turning');
      exit?.cancel();
      entry?.cancel();
    };
    stopTurn = finish;
    try {
      outgoing.classList.add('member-card-turning-away');
      stage.setAttribute('data-turning','true');
      outgoing.hidden = false; // Visual only: already inert and aria-hidden.
      exit = outgoing.animate([{transform:'rotateY(0deg)'},{transform:`rotateY(${-90*direction}deg)`}],
        {duration:130,easing:'ease-in',fill:'both'});
      entry = incoming.animate([{transform:`rotateY(${90*direction}deg)`},{transform:'rotateY(0deg)'}],
        {duration:140,delay:130,easing:'ease-out',fill:'both'});
      timer = setTimeout(finish,360); // A suspended or cancelled animation must not strand a face.
      Promise.all([exit.finished,entry.finished]).then(finish,finish);
    } catch {
      finish();
    }
  }
  toggle.addEventListener('click',turn);
  card.addEventListener('click',event=>{
    if (event.defaultPrevented || (event.button != null && event.button !== 0) ||
        event.target?.closest?.('a,button,input,textarea,select,summary,[contenteditable],[role="button"],[role="link"]')) return;
    const selection = globalThis.getSelection?.();
    if (selection && !selection.isCollapsed && card.contains(selection.anchorNode)) return;
    turn();
  });
  stage.append(front,back);
  card.append(header,stage);
  return card;
}
