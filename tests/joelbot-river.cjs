const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=park'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
vm.runInNewContext(['progress','slide-park','arrival','lands','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
const p=player;
function from(x,z,y=0){
  keys.clear();reset('park');
  Object.assign(p,{x,z,y});
}
function hold(key,n){
  if(key)press(key);while(n-->0)step(1/120);if(key)release(key);
}
const d=demo,w=d.wing;
d.installed=d.connected=d.power=true;
from(-121,12,7);hold('KeyA',110);assert(p.x< -125&&p.y===7,JSON.stringify(p));
from(-130,-10,7);hold('KeyW',130);assert(p.z> -10.3&&p.z< -10.15);
from(-143,-10,7);hold('KeyW',130);assert(p.z>=-12.01&&p.z< -11.5,JSON.stringify(p));
from(-122,-8.35,7);hold('KeyA',1710);assert(p.x< -199&&p.y===7,JSON.stringify(p));
hold('KeyD',1710);assert(p.x> -124&&p.y===7);
from(-129,-9,7);hold('KeyF',35);assert(d.sluice);
from(-154,w.drums[1].z,7.48);hold('',255);assert.equal(w.open,1);assert(Math.abs(p.z-w.drums[1].goal)<.01&&p.y===7.48);
from(-136,-2.3,6.1);
let routed=false;
for(let i=0;i<1050;i++){
  step(1/120);if(p.x< -149&&p.z>6)routed=true;
}
assert(routed&&p.x< -175&&flight==='float',JSON.stringify([routed,p]));
for(const t of w.targets){from(t.x,t.z,7);hold('KeyF',40);assert(t.lit)}
assert(w.show>4);hold('',630);assert(w.targets.every(t=>!t.lit));
from(-144,11,7);hold('',235);assert(p.x> -134&&p.y>9);
from(-133,12,9);hold('KeyA',35);hold('',85);assert(p.x< -138&&p.y===7);
from(-209,-37,22.5);hold('',60);assert.equal(p.y,22.5);
for(const b of w.valves.slice(1)){
  from(b.x+(b.key==='catwalk'?1.5:0),b.z+(b.key==='skyValve'?-1.5:0),b.y);hold('KeyF',40);assert(d[b.key]);
}
d.parkSave.save();
const copy=createLands();copy.parkSave.load();assert.equal(copy.wing.pressure(),2);assert.equal(copy.wing.open,1);
from(-209,-37,22.5);hold('',8);assert.equal(flight,'jet');
from(-194,42,7);hold('KeyS',180);assert(flight==='float'&&p.z<46);
for(const [x,y] of [[-176,8.6],[-194,13]]){
  from(x,40.8,y);press('KeyS');press('Space');hold('',36);press('ControlLeft');
  let crossed=false;
  for(let i=0;i<300;i++){step(1/120);if(flight==='submerged'&&p.z>46.5)crossed=true}
  assert.equal(crossed,y===13);
  assert.equal(flight,'rebound');
}
assert.equal(d.tokens.filter(t=>t.id.startsWith('deep-')&&t.taken).length,4);
d.clear();assert(!w.open&&!w.pressure()&&!d.sluice);
console.log('River shore, diverted current, drums, Kids Cove, valves, save and dive depth passed');
`,sandbox);
