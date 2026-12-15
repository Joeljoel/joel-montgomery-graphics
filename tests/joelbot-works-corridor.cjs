// Fixed plaza gate to relocated hall. Placed starts, controller movement, legacy and fresh saves.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={saves,localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=greybox'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));return controls.get(q)};
vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
function ticks(n){while(n-->0)step(1/120)}
function until(f,max=2400){for(let i=0;i<max&&!f();i++)ticks(1);assert(f(),JSON.stringify([player,airborne,flight]))}
function tap(k){press(k);release(k)}
const p=player,g=greybox,O=g.origin,C=g.corridor,log=[];
function head(dx,dz){angle=targetAngle=Math.atan2(-dx,-dz)}
function at(x,y,z){keys.clear();flight='ordinary';Object.assign(p,{x:O+x,y,z,vx:0,vy:0,vz:0});angle=targetAngle=0;airborne=false;ticks(3)}
function goTo(x,z,tol=.45,max=2400){press('KeyW');until(()=>{const dx=O+x-p.x,dz=z-p.z;head(dx,dz);return Math.hypot(dx,dz)<tol},max);keys.clear();ticks(20)}
function chain(dx,dz){head(dx,dz);press('KeyW');tap('Space');ticks(14);tap('Space');ticks(14);tap('ShiftLeft');ticks(8);tap('Space');ticks(10);tap('KeyF');ticks(60);keys.clear();until(()=>!airborne,900);ticks(10)}
const w=g.works,h=w.hall;
assert.deepEqual([C.entrance.x-O,C.entrance.z,w.shutter.x-O,w.shutter.z,h.x-O,h.z],[44.5,25,47,25,72,43]);
const inside=()=>p.x-O>47.5&&p.z>=20&&p.z<=30||p.x-O>=53.5&&p.x-O<=65&&p.z>=30&&p.z<=49||p.x-O>=65&&p.z>=10; // v0.87 L corridor
g.pumps=0;reset('greybox');assert(!g.turbineOn&&!w.shutter.broken);
at(40,8,25);head(1,0);press('KeyW');ticks(360);keys.clear();ticks(5);
assert(p.x-O<46.4&&!inside(),'shutter holds '+JSON.stringify(p));
for(const z of [20.5,21,23,25,27,29,29.5])for(const dz of [-.5,0,.5]){
 at(z>27?40:43.5,8,z);chain(1,dz);assert(!inside()&&p.y<9,'bypass '+[z,dz]+' '+JSON.stringify(p));
}
log.push('shut gate holds against walking and 21 chains');
g.pumps=1;reset('greybox');assert(g.turbineOn&&w.shutter.broken);
at(40,8,18.5);assert(g.aboard(p,g.plaza));assert.equal(g.objective(p)[1],w.entrance);
at(57,8,25);assert.equal(g.objective(p)[1],w.units[1].bank);
for(const z of [21,25,29]){
 at(40,8,z);head(1,0);press('KeyW');until(()=>p.x-O>=59);keys.clear();ticks(20);goTo(59,h.z);head(1,0);press('KeyW');until(()=>p.x>=h.x);keys.clear();ticks(20);
 assert(g.aboard(p,h)&&g.parkSave.stop==='works'&&health===3&&Math.abs(p.z-h.z)<.6);
}
const reload=()=>{const c=createGreybox();c.parkSave.load();const q={};c.reset(q,true);return [c,q]};
{
 const [c,q]=reload();assert.equal(c.parkSave.stop,'works');assert.equal(q.x,h.x);assert.equal(q.z,h.z);
}
log.push('three approaches round the L corridor and checkpoint reload');
at(72,8,h.z);goTo(59,h.z);goTo(59,25);goTo(42,25);assert(g.inPlaza(p)&&p.y===8&&g.parkSave.stop==='hub');
for(const [stop,mask,x,z] of [['works',23,72,43],['coolant',63,147,24]]){
 saves.set('joelbot.greybox-v2.splash.v1',JSON.stringify({stop,pumps:1,repairs:{mask}}));
 const [c,q]=reload();assert.equal(c.parkSave.stop,stop);assert.equal(c.works.snapshot().mask,mask);
 assert.equal(q.x-O,x);assert.equal(q.z,z);
}
startTest('works');assert(g.aboard(p,h));
log.push('return, old stops, partial repairs and skip:works');
console.log('Works corridor passed: '+log.join('; '));
`,sandbox);
