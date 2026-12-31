// Static renders of the lagoon prop and charged pulse, plus the two painted
// secondaries. Keep the sector nodes across aim changes so moving the stick
// never reloads any image.
function createAbilityWheel(root,button,available,equip){
  // Holo Shield and Water Jetpack are standard equipment from the start.
  // Pop Star ownership still comes only from the Canyon intro.
  const painted=id=>()=>(typeof SecondaryGearIcons!=='undefined'?SecondaryGearIcons:globalThis.SecondaryGearIcons)?.get(id)||'';
  const abilities=[
    {id:'pulse',name:'Pulse Cannon',owned:()=>true,icon:'wheel-pulse-cannon.png?v=0.1612.0-dev'},
    {id:'shield',name:'Holo Shield',owned:()=>true,icon:painted('shield')},
    {id:'toy',name:'Pop Star',owned:run=>run.hasPopStar,icon:'wheel-pop-star.png'},
    {id:'jet',name:'Water Jetpack',owned:()=>true,icon:painted('jet')}
  ];
  const source=icon=>{
    const src=typeof icon==='function'?icon():icon;
    return /^(data|blob):/.test(src)?src:src?'./'+src:'';
  };
  const tau=2*Math.PI;
  let hold=null,layout='',sectors,pointer,hint;
  function mount(items){
    const key=items.map(item=>item.id).join(',');
    if(layout===key)return;
    const count=items.length,step=tau/count;
    const xy=(r,a)=>[r*Math.cos(a),r*Math.sin(a)].join(' ');
    const arc=(r,a,b)=>'M'+xy(r,a)+' A'+r+' '+r+' 0 0 1 '+xy(r,b);
    const ticks=Array.from({length:13},(_,i)=>{
      if(i===6)return '';
      const h=i%3?5:10;
      return `<rect x="-1.5" y="-164" width="3" height="${h}" rx="1.5" transform="rotate(${(i-6)*5})"/>`;
    }).join('');
    const faces=items.map(({id},i)=>{
      const a=Math.PI+i*step,lo=a-step/2,hi=a+step/2;
      if(count===1)return `<g data-ability="${id}"><circle r="178" fill="url(#aw-face)"/></g>`;
      const path=arc(178,lo+.019,hi-.019)+' L'+xy(34,hi-.098)+' A34 34 0 0 0 '+xy(34,lo+.098)+'Z';
      return `<g data-ability="${id}">
        <path d="${path}" fill="url(#aw-face)" stroke="#365573" stroke-width="2"/>
        <g class="aw-light">
          <path d="${path}" fill="url(#aw-lit)" stroke="#41faff" stroke-width="2"/>
          <path d="${arc(173,lo+.06,hi-.06)}" fill="none" stroke="#15eff3" stroke-width="5" stroke-linecap="round"/>
        </g>
      </g>`;
    }).join('');
    const labels=items.map(({name,icon},i)=>{
      const a=Math.PI+i*step,r=count===1?0:count===2?99:106;
      const scale=count===1?1.28:count===2?1:Math.min(.74,1.02*Math.sin(step/2));
      return `<g class="aw-entry" transform="translate(${xy(r,a)}) scale(${scale})">
        <image href="${source(icon)}" x="-56" y="-68" width="112" height="112"/>
        <text y="65" font-size="18" font-weight="800">${name}</text>
        <g class="aw-badge" transform="translate(0 ${count<=2?-91:-76})">
          <rect x="-51" y="-12" width="102" height="24" rx="12" fill="url(#aw-gold)"/>
          <path d="M-43 0l4 4 8-9" fill="none" stroke="#091a30" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
          <text x="10" y="4.5" fill="#091a30" font-weight="800" font-size="12.5" letter-spacing=".4">EQUIPPED</text>
        </g>
      </g>`;
    }).join('');
    root.innerHTML=`<svg viewBox="-200 -200 400 400" aria-hidden="true" text-anchor="middle" fill="#f2ffff">
      <defs>
        <linearGradient id="aw-shell" x2="0" y2="1">
          <stop stop-color="#ffae44"/><stop offset=".35" stop-color="#ff7415"/><stop offset="1" stop-color="#ec4805"/>
        </linearGradient>
        <linearGradient id="aw-gold" x2="0" y2="1">
          <stop stop-color="#ffcb63"/><stop offset="1" stop-color="#ff8c22"/>
        </linearGradient>
        <radialGradient id="aw-face" gradientUnits="userSpaceOnUse" r="180" cx="0" cy="0">
          <stop stop-color="#071628"/><stop offset=".65" stop-color="#173959"/><stop offset="1" stop-color="#0b213c"/>
        </radialGradient>
        <radialGradient id="aw-lit" gradientUnits="userSpaceOnUse" r="180" cx="0" cy="0">
          <stop stop-color="#0a2948"/><stop offset=".62" stop-color="#106792"/><stop offset=".9" stop-color="#084776"/><stop offset="1" stop-color="#069baa"/>
        </radialGradient>
      </defs>
      <circle r="199" fill="#ae390e"/>
      <circle cy="-1" r="198" fill="url(#aw-shell)"/>
      <circle r="190" fill="#fff2dc"/>
      <circle r="186" fill="#091a30"/>
      ${faces}
      ${count===1?'':`<circle r="27" fill="#061529" stroke="#436684" stroke-width="2"/>
      <circle class="aw-rest" r="6" fill="#a7faff"/>
      <path class="aw-pointer" d="M-8-12L14 0-8 12-4 0Z" fill="#15eff3" stroke="#15eff3" stroke-width="3" stroke-linejoin="round"/>`}
      ${count===2?`<g fill="#79c4ed" opacity=".65">${ticks}</g>
        <rect x="-86" y="91" width="172" height="56" rx="25" fill="#07192f" stroke="#426888" stroke-width="1.5"/>
        <text class="aw-input" y="114" font-size="17" font-weight="700" fill="#75faff"></text>
        <text y="135" font-size="17" font-weight="600">Release to equip</text>`:''}
      ${labels}
    </svg>${count===2?'':'<div class="aw-hint" aria-hidden="true"></div>'}`;
    const entries=root.querySelectorAll('.aw-entry');
    sectors=Array.from(root.querySelectorAll('[data-ability]'),(face,i)=>({
      face,entry:entries[i]
    }));
    pointer=root.querySelector('.aw-pointer');
    hint=root.querySelector(count===2?'.aw-input':'.aw-hint');
    root.classList.toggle('aw-pair',count===2);
    layout=key;
  }
  function draw(){
    const {items,current,pick,owner}=hold;
    sectors.forEach(({face,entry},i)=>{
      face.classList.toggle('aw-on',i===pick);
      entry.classList.toggle('aw-on',i===pick);
      entry.classList.toggle('aw-equipped',items[i].id===current);
    });
    const chosen=items[pick],name=items.find(item=>item.id===current).name;
    root.classList.toggle('aw-aiming',!!chosen);
    if(chosen)pointer.setAttribute('transform','rotate('+(180+pick*360/items.length)+')');
    const input=owner==='pad'?'Right stick':owner.startsWith('touch:')?'Drag':'Move mouse';
    const instruction=items.length===1?'Release to close':input+'  ·  Release to equip';
    const message=items.length===2?input:instruction;
    if(hint.textContent!==message)hint.textContent=message;
    root.setAttribute('aria-label',name+' equipped'+(chosen?', '+chosen.name+' selected':'')+'. '+instruction);
  }
  function cancel(){
    if(!hold)return;
    hold=null;
    root.hidden=true;
    root.setAttribute('aria-hidden','true');
    root.removeAttribute('aria-label');
  }
  function valid(run){
    if(hold&&(hold.revision!==JoelBindings.revision||run!==hold.run||run.special!==hold.current||
       hold.items.some(item=>!item.owned(run))))cancel();
    return !!hold;
  }
  function begin(owner,point){
    const run=available();
    if(hold||!run)return false;
    const items=abilities.filter(item=>item.owned(run));
    if(!items.length)return false;
    hold={owner,items,run,current:run.special,pick:-1,revision:JoelBindings.revision,
      x:0,y:0,startX:point?.clientX,startY:point?.clientY};
    mount(items);
    draw();
    root.hidden=false;
    root.removeAttribute('aria-hidden');
    return true;
  }
  function aim(x,y,threshold){
    let pick=-1;
    if(Number.isFinite(x+y)&&Math.hypot(x,y)>=threshold&&hold.items.length>1){
      const sector=(Math.atan2(y,x)+Math.PI)*hold.items.length/tau;
      // Leave a narrow neutral seam between adjacent sectors.
      if(Math.abs(sector-Math.round(sector))<.47)pick=Math.round(sector)%hold.items.length;
    }
    if(hold.pick!==pick){hold.pick=pick;draw()}
  }
  function end(owner){
    if(hold?.owner!==owner||!valid(available()))return;
    const {run,items,pick}=hold;
    cancel();
    if(items[pick]&&items[pick].id!==run.special)equip(run,items[pick].id);
  }
  button.innerHTML=`<svg viewBox="-22 -22 44 44" aria-hidden="true">
    <circle r="16" fill="none" stroke="#fff2dc" stroke-width="5" stroke-dasharray="44 6.265" transform="rotate(-79)"/>
    <path d="M3-5L-4 0 3 5" fill="none" stroke="#15eff3" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
  return {
    get open(){return !!hold},
    get owner(){return hold?.owner},
    begin,cancel,end,
    update(){
      const run=available();
      valid(run);
      const hidden=!run||!abilities.some(item=>item.id!==run.special&&item.owned(run));
      if(button.hidden!==hidden)button.hidden=hidden;
    },
    mouse(dx,dy){
      if(!hold?.owner.startsWith('key:')||!Number.isFinite(dx+dy))return;
      const x=hold.x+dx,y=hold.y+dy,scale=Math.max(1,Math.hypot(x,y)/64);
      hold.x=x/scale;hold.y=y/scale;aim(hold.x,hold.y,10);
    },
    stick(x,y){if(hold?.owner==='pad')aim(x,y,.36)},
    touch(id,p){if(hold?.owner==='touch:'+id)aim(p.clientX-hold.startX,p.clientY-hold.startY,19)}
  };
}
if(typeof module!=='undefined')module.exports={createAbilityWheel};
