// Sweep inbound moves through the Splash Heights arrival lane.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={saves,localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=greybox'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
sandbox.document.body={classList:{toggle(){},remove(){}}};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{
  if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));
  return controls.get(q)
};
const menu=fs.readFileSync('joelbot/index.html','utf8').split('<select id="practice">')[1].split('</select>')[0];
sandbox.locations=Array.from(menu.matchAll(/<option value="([^"]*)"/g),m=>m[1]);
vm.runInNewContext(['progress','slide-park','arrival','lands','tutorial-terrain','tutorial-arena','greybox','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
function entranceCase(name){
  const g=greybox,p=player,O=g.origin;
  keys.clear();
  g.parkSave.load(JSON.stringify({stop:'entry',pumps:0,tutorial:{mask:31,entered:true}}));
  reset('greybox');
  const check=(v,s)=>{if(!v)throw Error([name,s,p.x-O,p.y,p.z,flight,g.opening?.age].join(' '))};
  check(p.z===86&&g.opening?.armed,'fresh entrance');
  const ticks=n=>{while(n-->0)step(1/120)};
  const reach=z=>{
    for(let i=0;i<500&&p.z>z;i++)ticks(1);
    check(p.z<=z&&g.opening?.armed,'early or blocked');
  };
  if(name==='east'||name==='west'){
    press("KeyW");reach(81);release("KeyW");
    const key=name==='east'?'KeyD':'KeyA';
    press(key);ticks(165);release(key);
    check(Math.abs(p.x-O)>6.75,'outer lane');
  }
  if(name==='sprint'||name==='chain')press('ShiftLeft');
  press('KeyW');
  reach(74);
  if(name==='charge'){
    release('KeyW');ticks(36);press('ControlLeft');press('Space');ticks(1);
    release('ControlLeft');press('KeyW');
  }
  if(name==='left'||name==='right')press(name==='left'?'KeyA':'KeyD');
  if(name==='chain'||name==='double'){
    press('Space');ticks(32);release('Space');press('Space');
  }
  if(['jump','dive','pound','dash','spin'].includes(name)){reach(71.4);press('Space')}
  if(name==='slide'){reach(71);press('ControlLeft')}
  if(name==='spin'){reach(70);press('KeyF')}
  if(name==='dash'||name==='chain'){reach(name==='chain'?69.14:70.4);release('ShiftLeft');press('ShiftLeft')}
  if(name==='dive'||name==='pound'){
    reach(69.58);press('ControlLeft');
    if(name==='dive')release('ControlLeft');
  }
  let mode;
  for(let i=0;i<300&&g.opening?.armed;i++){
    mode=[p.x-O,p.z,p.y,flight,airborne,slide,dashTime,p.vz,chargedLaunch,attack];
    ticks(1);
  }
  check(g.opening?.playing&&p.z<=69&&p.z>68.7,'missed');
  if(name==='slide')check(mode[5]>0,'sliding');
  if(name==='sprint')check(mode[7]<-8,'sprinting');
  if(name==='charge')check(mode[8],'charged');
  if(name==='dash'||name==='chain')check(mode[6]>0,'dashing');
  if(name==='double')check(mode[3]==='double','second jump');
  if(name==='spin')check(mode[9]>0,'spinning');
  if(name==='dive'||name==='pound')check(mode[3]==='dive','diving');
  if(name==='jump')check(mode[4],'jumping');
  if(mode[4]){
    release('Space');press('Space');release('Space');
    check(g.opening.age<1,'buffered skip');
  }
  return mode;
}

for(const name of ["walk", "sprint", "slide", "jump", "double", "charge", "dash", "chain", "dive", "pound", "spin", "east", "west", "left", "right"]){
  const result=entranceCase(name);
  console.log(name,JSON.stringify(result));
  for(let i=0;i<396;i++)step(1/120);
  assert(greybox.opening?.playing&&!airborne&&player.y===8&&player.z>45&&player.z<48);
  assert(Math.abs(player.x-greybox.origin)<.5&&health===3);
  press('Space');release('Space');
  for(let i=0;i<90;i++)step(1/120);
  assert(!greybox.opening&&greybox.parkSave.stop==='hub'&&health===3);
  assert.equal(greybox.starters.filter(e=>!e.dead).length,6);
}
const g=greybox,p=player,L=g.entryLane;
assert(crossesEntry(L,L.x-9,76,L.x+9,54));
assert(!crossesEntry(L,L.x-10,71,L.x-10,57));
assert(!crossesEntry(L,L.x+11,72,L.x+11,60));
assert(!crossesEntry(L,L.x,54,L.x,74));
assert(!crossesEntry(L,L.x,78,L.x,70));
assert(!crossesEntry(L,L.x,59,L.x,54));
g.parkSave.load();reset('greybox');assert(!g.opening);
localStorage.setItem('joelbot.greybox-v2.splash.v1',JSON.stringify({stop:'entry',pumps:0,tutorial:{mask:31}}));
g.parkSave.load();reset('greybox');
function travel(x,z,key){
  Object.assign(p,{x:g.origin+x,y:8,z,vx:0,vy:0,vz:0});keys.clear();press(key);
  for(let i=0;i<210;i++)step(1/120);
  release(key);assert(!g.opening?.playing);
}
travel(0,60,'KeyS');assert(p.z>69);
travel(-9,71,'KeyW');assert(p.z<69);
reset('greybox');setScout(true);scout.z=59;setScout(false);
assert(!g.opening&&!JSON.parse(saves.get('joelbot.greybox-v2.splash.v1')).openingComplete);
g.parkSave.load('entry');reset('greybox');assert(!g.opening);
console.log('Entrance crossings, grounded return, skip, protection, reload and exclusions passed');

`,sandbox);
