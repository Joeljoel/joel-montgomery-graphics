// Input prompt presentation only. The game passes in its live bindings; nothing here
// reads input, triggers an action or decides what is interactable.
(function(){
 'use strict';
 // Standard gamepad index -> the physical control names in controls-diagram.js.
 const SLOTS={0:'bottom',1:'right',2:'left',3:'top',4:'l1',5:'r1',6:'l2',7:'r2',8:'share',9:'pause',10:'l3',11:'r3',12:'dup',13:'ddown',14:'dleft',15:'dright',17:'touch'};
 const CODES={Space:'Space',ControlLeft:'Ctrl',ControlRight:'Ctrl',ShiftLeft:'Shift',ShiftRight:'Shift',Escape:'Esc'};
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
 const codeName=c=>globalThis.JoelBindings?.keyName(c)||CODES[c]||String(c).replace(/^(?:Key|Digit)/,'').replace(/^Arrow/,'');
 const svg=(name,body)=>`<svg class="prompt-face" viewBox="0 0 32 32" role="img" aria-label="${esc(name)}">${body}</svg>`;
 const ring='<circle cx="16" cy="16" r="14.5" fill="#1b2830" stroke="#fff" stroke-width="1.5"/>';
 const SHAPES={
  left:'<rect x="10" y="10" width="12" height="12" fill="none" stroke="#f3a6d0" stroke-width="2.6"/>',
  top:'<path d="M16 8.5 L23 21 H9Z" fill="none" stroke="#6fe0c2" stroke-width="2.6" stroke-linejoin="round"/>',
  right:'<circle cx="16" cy="16" r="6.6" fill="none" stroke="#ff8a80" stroke-width="2.6"/>',
  bottom:'<path d="M10.5 10.5 L21.5 21.5 M21.5 10.5 L10.5 21.5" stroke="#9fc4ff" stroke-width="2.8" stroke-linecap="round"/>'};
 const SPOTS={top:[16,7.5],right:[24.5,16],bottom:[16,24.5],left:[7.5,16]};
 const MOUSE=['Left','Middle','Right','Back','Forward'];
 const mouse=button=>svg((MOUSE[button]||'Extra')+' mouse button',
  '<rect x="7" y="2" width="18" height="28" rx="9" fill="#1b2830" stroke="#fff" stroke-width="1.8"/>'+
  (button===2?'<path d="M16 2.9 A8.1 8.1 0 0 1 24.1 11 V14 H16Z" fill="#ffd05a"/>':button===0?'<path d="M16 2.9 A8.1 8.1 0 0 0 7.9 11 V14 H16Z" fill="#ffd05a"/>':'')+
  '<path d="M7 14 H25 M16 2 V14" stroke="#fff" stroke-width="1.4"/>'+
  (button===1?'<rect x="13" y="5" width="6" height="8" rx="3" fill="#ffd05a"/>':button>2?`<rect x="4.500" y="${button===4?11:18}" width="5" height="6" rx="2" fill="#ffd05a"/>`:''));
 // source: {pad:index} | {key:code} | {mouse:button} | {touch:label}
 function glyph(source,type,names){
  if(!source)return '';
  if(source.unset)return '<span class="prompt-pill">Not set</span>';
  if(source.mouse!==undefined)return mouse(source.mouse);
  if(source.key)return `<kbd class="prompt-key">${esc(codeName(source.key))}</kbd>`;
  if(source.touch)return `<span class="prompt-touch">${esc(source.touch)}</span>`;
  const slot=SLOTS[source.pad],name=names?.[slot]||'Button '+source.pad;
  if(!SPOTS[slot])return `<span class="prompt-pill">${esc(name)}</span>`;
  if(type==='dualsense')return svg(name,ring+SHAPES[slot]);
  if(type==='xbox'||type==='deck')return svg(name,ring+`<text x="16" y="21.6" text-anchor="middle" font-size="16" font-weight="800" fill="#fff">${esc(name)}</text>`);
  // Unknown family: show the button's position instead of guessing its letter.
  return svg(name,Object.entries(SPOTS).map(([k,[x,y]])=>`<circle cx="${x}" cy="${y}" r="5.6" fill="${k===slot?'#ffd05a':'#1b2830'}" stroke="#fff" stroke-width="1.3"/>`).join(''));
 }
 const upper=s=>s.charAt(0).toUpperCase()+s.slice(1);
 // Several objectives name the action before the player can reach the object. These are the
 // reaches used by the interactions themselves; null means the hint is already range-checked.
 function reachOf(label){
  if(/ lift$/.test(label))return null;
  if(/^(?:Pick up|Reel in|Set it down|Upgrades|Talk to|Change outfit|Board)/.test(label)&&!/battery/.test(label))return null;
  if(/^(?:Plug|Connect)/.test(label))return 1.85;
  if(/^(?:Pick up|Take).*battery/.test(label))return 1.96;
  if(/^(?:Insert|Install|Seat|Set).*battery/.test(label))return 2.6;
  if(/^Take the loose cable/.test(label))return null;
  if(/cable/.test(label))return 2.75;
  return 2.35;
 }
 // Returns {action,label,rest,ready}: rest is what the text hint should still say.
 function offer(text,anchor,p){
  let m,action='use',label,far,rest='';
  if(m=/^(Filter Works · \d \/ 6) · E to (take cable.*)$/.exec(text)){label=upper(m[2]);rest=m[1];far=rest+' · '+label}
  else if(m=/^E · Press or Spin\/Pulse (.+)$/.exec(text))label='Press '+m[1];
  else if(m=/^E (?:\/ Spin \/ Pulse )?· (.+)$/.exec(text))label=m[1];
  else if(m=/^Spin · (.+)$/.exec(text)){action='spin';label=m[1]}
  else if(m=/^Spin to (break the oil tank)$/.exec(text)){action='spin';label=upper(m[1])}
  else if(text==='Start the power station'){action='spin';label=text}
  else return null;
  // Live detail such as spare cable length stays in the text hint, so the chip holds still.
  if(m&&!rest){const cut=label.indexOf(' · ');if(cut>0){rest=label.slice(cut+3);far=label;label=label.slice(0,cut)}}
  const reach=reachOf(label);
  const ready=!anchor||reach===null||Math.hypot(p.x-anchor.x,p.z-anchor.z)<reach&&!(Math.abs(p.y-(anchor.y??p.y))>=2);
  return {action,label,ready,anchor,rest:ready?rest:far||label};
 }
 // One chip. It appears at once and lingers briefly so an edge of range cannot flicker.
 function chip(node,linger=140){
  let key='',lostAt=null;
  return {
   show(html,label,now){
    lostAt=null;
    const next=html+'|'+label;
    if(next!==key){
     key=next;
     // Keep descriptions where a choice or conversation needs context.
     // Ordinary mechanical actions are always icon-only: new interactions cannot opt into text.
     const descriptive=/^(?:Grab a burger$|Grab an ice cream$|Grab a drink$|Discard (?:burger|ice cream|drink)$|Talk to |Upgrades$|Change outfit$|Shop|Buy |Browse )/i.test(label);
     node.classList.toggle('icon-only',!descriptive);
     node.setAttribute('aria-label',label);
     node.innerHTML=html+(descriptive?'<span></span>':'');
     if(descriptive)node.lastElementChild.textContent=label;
    }
    if(node.hidden)node.hidden=false;
   },
   hide(now,instant=false){
    if(node.hidden)return;
    if(lostAt===null)lostAt=now;
    if(instant||now-lostAt>=linger){node.hidden=true;lostAt=null}
   }
  };
 }
 globalThis.JoelPrompts={glyph,offer,chip,codeName};
})();
