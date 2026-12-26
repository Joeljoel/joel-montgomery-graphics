const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={saves,localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=greybox'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{
  if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));
  return controls.get(q)
};
const menu=fs.readFileSync('joelbot/index.html','utf8').split('<select id="practice">')[1].split('</select>')[0];
sandbox.locations=Array.from(menu.matchAll(/<option value="([^"]*)"/g),m=>m[1]);
vm.runInNewContext(['progress','slide-park','arrival','lands','tutorial-terrain','tutorial-arena','greybox','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
const g=greybox,p=player,t=g.tutorial,a=t.arenaControl,x=()=>p.x-g.origin;
function ticks(n){while(n-->0)step(1/120)}
function tap(k){press(k);release(k)}
function until(fn){
  for(let n=0;n<1400;n++){if(fn())return;step(1/120)}
  assert.fail('Stuck at '+[x(),p.y,p.z,flight,a.mask]+' before '+fn);
}
assert.equal(x(),184);assert.equal(p.z,131);assert(!g.opening);
assert(t.beds.every(b=>b.x-g.origin-b.w/2>=40));
press('KeyW');
until(()=>x()<171.75);tap('Space');ticks(128);assert.equal(p.y,8);
until(()=>x()<158.4);tap('Space');ticks(42);tap('Space');ticks(135);assert.equal(p.y,8);
until(()=>x()<140.4);tap('Space');ticks(50);tap('Space');ticks(33);tap('ShiftLeft');ticks(168);
assert(x()<131&&p.y===8);
until(()=>x()<109.35);angle=targetAngle=0;until(()=>p.z<123);
tap('ControlLeft');ticks(70);assert(p.y<6.3&&flight==='submerged');
ticks(120);until(()=>p.z<109.7);angle=targetAngle=Math.PI/2;
until(()=>x()<59);release('KeyW');ticks(1);
assert(a.entered&&!t.gate.broken);
for(let i=0;i<28&&a.mask!==15;i++){
  press('KeyF');ticks(30);release('KeyF');ticks(34);
}
assert.equal(a.mask,15);assert(!t.gate.broken);
const before=saves.get('joelbot.greybox-v2.splash.v1');
until(()=>!a.guards[4].entering&&Math.hypot(p.x-a.guards[4].x,p.z-a.guards[4].z)<2.5);
health=2;tap('Space');ticks(190);
assert(a.clear&&t.gate.broken&&health===3);
press('KeyW');until(()=>x()<35.4);angle=targetAngle=0;until(()=>p.z<89.4);
angle=targetAngle=Math.PI/2;until(()=>x()<.4);angle=targetAngle=0;
until(()=>g.opening?.playing);assert(Math.abs(p.z-69)<.2);tap('Space');ticks(130);
assert.equal(g.evac.mask,0);assert.equal(g.starters.length,6);assert.equal(g.pumps,0);
g.parkSave.load(before);reset('greybox');
assert(x()===79&&a.mask===15&&!t.gate.broken);
Object.assign(p,{x:g.origin+44,z:109});press('KeyW');ticks(90);release('KeyW');
assert(x()>=42&&!t.gate.broken);
g.clear();reset('greybox');Object.assign(p,{x:g.origin+142,z:134.3});
press('KeyW');until(()=>x()<140.6);tap('Space');ticks(80);assert.equal(p.y,8);
tap('Space');ticks(146);release('KeyW');assert(x()<131&&p.y===8);
assert(g.tokens.find(c=>c.z===134.3&&c.y>11).taken);
g.parkSave.load('entry');reset('greybox');assert(!a.active&&!g.opening&&p.z===74);
console.log('Southeast route, dive, five defeats, ticket handoff, retry, alternate and legacy start passed');
`,sandbox);
