import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemberCard, publicSocialLinks } from './member-card.mjs';

test('social buttons only use the deliberately public fields and fixed platform URLs',()=>{
  const input={
    public_x_handle:' @class_2023 ',public_instagram_handle:' class.2023 ',public_whatsapp_number:' +256700123456 ',
    x_handle:'private_x',instagram_handle:'private_ig',whatsapp_number:'+256700000000',email:'owner@example.com'
  };
  assert.deepEqual(publicSocialLinks(input),[
    {platform:'X / Twitter',text:'@class_2023',href:'https://x.com/class_2023'},
    {platform:'Instagram',text:'@class.2023',href:'https://www.instagram.com/class.2023/'},
    {platform:'WhatsApp',text:'+256700123456',href:'https://wa.me/256700123456'}
  ]);
  const {x_handle,instagram_handle,whatsapp_number,email}=input;
  assert.deepEqual(publicSocialLinks({x_handle,instagram_handle,whatsapp_number,email}),[]);
});

test('unsafe values and invalid country-code numbers produce no links',()=>{
  for(const unsafe of ['//evil.test','../../','..','<script>','a?b','a#b','https://x.com/a','a/b','abc def']) {
    assert.deepEqual(publicSocialLinks({public_x_handle:unsafe,public_instagram_handle:unsafe,public_whatsapp_number:unsafe}),[]);
  }
  for(const invalid of ['+00000000','01234567','+123','+1234567890123456','+256 (701) 123-456']) {
    assert.deepEqual(publicSocialLinks({public_whatsapp_number:invalid}),[]);
  }
});

test('the accessible flip keeps front and back separate and does not use HTML injection',()=>{
  const original = globalThis.document;
  globalThis.document = {createElement:tagName=>({
    tagName, children:[], attributes:{}, events:{}, hidden:false,
    append(...children){this.children.push(...children)},
    setAttribute(name,val){this.attributes[name]=val},
    addEventListener(type,listener){this.events[type]=listener},
    set innerHTML(code){assert.fail('Attempted HTML injection: '+code)}
  })};
  try {
    const fakeName='<img src=x onerror=alert(1)>', fakeHobbies='<b>Music</b>';
    const row={display_name:fakeName,hobbies:fakeHobbies,public_x_handle:'class_2023',email:'private@example.com',whatsapp_number:'+256700000000'};
    const card=createMemberCard(row,'javascript:alert(1)');
    const [rail,front,back]=card.children;
    const flip=rail.children[1];
    assert.equal(card.tagName,'article');
    assert.equal(front.children[1].textContent,fakeName);
    assert.deepEqual(front.children[0].children,[]);
    assert.equal(front.hidden,false);
    assert.equal(back.hidden,true);
    assert.equal(flip.type,'button');
    assert.equal(flip.attributes['aria-controls'],back.id);
    assert.equal(flip.attributes['aria-expanded'],'false');
    assert.equal(back.children[2].textContent,fakeHobbies);
    const link=back.children[4].children[0].children[0];
    assert.equal(link.href,'https://x.com/class_2023');
    assert.equal(link.rel,'noopener noreferrer');
    flip.events.click();
    assert.equal(front.hidden,true);
    assert.equal(back.hidden,false);
    assert.equal(flip.attributes['aria-expanded'],'true');
    assert.equal(flip.textContent,'Show front');
    flip.events.click();
    assert.equal(front.hidden,false);
    assert.equal(back.hidden,true);
    const other=createMemberCard(row,'https://media.example.com/avatar.png');
    assert.notEqual(other.children[2].id,back.id);
    assert.equal(other.children[1].children[0].children[0].src,'https://media.example.com/avatar.png');
    assert.doesNotMatch(JSON.stringify(card),/private@example\.com|256700000000/);
  } finally {
    if(original === undefined) delete globalThis.document;
    else globalThis.document = original;
  }
});
