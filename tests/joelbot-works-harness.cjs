// Shared game.js + greybox sandbox for the Filter Works chase/finale tests (v0.415).
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const SCRIPTS=['progress','slide-park','arrival','lands','greybox','chase','works-chase','game'];
const KEY='joelbot.greybox-v2.splash.v1';
const tripped=JSON.stringify({stop:'coolant',pumps:2,cable:true,gondola:true,repairs:{mask:63,cleared:false,online:false},canopy:{open:true}});
function world(raw){
  const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
  const store=new Map();
  const sandbox={store,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},assert,console,
    document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},
    URLSearchParams,location:{search:'?map=park'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null,RAW:raw,KEY};
  const controls=new Map(),fallback=sandbox.document.querySelector;
  sandbox.document.querySelector=q=>{if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));return controls.get(q)};
  vm.runInNewContext(SCRIPTS.map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
globalThis.H={
  ticks(n){while(n-->0)step(1/120)},
  tap(k){press(k);release(k)},press(k){press(k)},release(k){release(k)},
  get p(){return player},get g(){return greybox},get health(){return health},set health(v){health=v;updateHud()},
  get airborne(){return airborne},get keys(){return keys},
  boot(){pauseGame();selector.value='greybox';selector.onchange({target:selector});localStorage.setItem(KEY,RAW);greybox.parkSave.load();reset('greybox');this.ticks(30)},
  reload(){greybox.parkSave.load();reset('greybox');this.ticks(10)},
  at(x,y,z,face=0){keys.clear();const w=greybox.works;Object.assign(player,{x:greybox.origin+w.site.dx+x,y,z:w.site.dz+z,vx:0,vy:0,vz:0});angle=targetAngle=face;airborne=false;flight='ordinary';this.ticks(3)},
  room(){const w=greybox.works;return {x:player.x-greybox.origin-w.site.dx,y:player.y,z:player.z-w.site.dz}},
  head(tx,tz){const w=greybox.works;angle=targetAngle=Math.atan2(-(greybox.origin+w.site.dx+tx-player.x),-(w.site.dz+tz-player.z))},
  run(tx,tz,n,opt={}){press('KeyW');if(opt.sprint)press('ShiftLeft');const out=[];
    let hold=0;for(let i=0;i<n;i++){this.head(tx,tz);if(opt.jump&&i%opt.jump===0&&!airborne){press('Space');hold=24}if(hold&&!--hold)release('Space');if(opt.dash&&i%90===30)this.tap('ShiftLeft');step(1/120);if(opt.each)opt.each(i);if(opt.until&&opt.until())break}
    release('KeyW');release('ShiftLeft');keys.clear();return this.room()},
  get M(){return greybox.works.chase},get B(){return greybox.works.breach},get W(){return greybox.works},
  save(){return JSON.parse(localStorage.getItem(KEY)||'{}')}
};`,sandbox);
  sandbox.H.boot();return sandbox.H;
}
module.exports={world,tripped,KEY};
