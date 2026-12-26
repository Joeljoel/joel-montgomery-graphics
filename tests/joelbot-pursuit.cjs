// Pursuit ranges, physical separation and staged plaza warnings.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={saves,localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=greybox'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));return controls.get(q)};
const dir=process.env.PLAYGROUND||'joelbot';
vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync(dir+'/'+f+'.js','utf8')).join('\n')+`
reset('arena');
const e=enemies.find(a=>a.home===arena&&a.hunts&&!a.kind);
function range(d){
  Object.assign(e,{x:0,y:.2,z:-175});
  Object.assign(player,{x:0,y:.2,z:e.z+d});
  updateEnemies(1/120);
  return e.hunting;
}
assert(!range(12.1));assert(range(11.9));assert(e.alert>.3);
assert(range(15.9));assert(!range(16.1));
const shutter={x:0,z:-172,w:4,d:.18,h:3,thickness:3};
platforms.push(shutter);assert(!range(6));
shutter.broken=true;assert(range(6));
player.y=2;airborne=false;updateEnemies(1/120);assert(!e.hunting);
platforms.pop();
const g=greybox;
g.parkSave.load('{"stop":"hub","pumps":0,"plazaDefeats":0}');
reset('greybox');
Object.assign(player,{x:g.origin+3,y:8,z:53});
updateEnemies(1/120);
const [first,next]=g.starters;
assert(!first.hunting&&first.wakeAt>waterClock);
waterClock=first.wakeAt+.01;
g.opening={playing:true};updateEnemies(1/120);assert(!first.hunting);
g.opening=null;updateEnemies(1/120);
assert(first.hunting&&first.alert>.74&&first.safeUntil>waterClock);
assert(!next.hunting);
waterClock=next.wakeAt+.01;updateEnemies(1/120);assert(next.hunting);
for(let i=0;i<120;i++)updateEnemies(1/120);
player.z=54;updateEnemies(1/120);assert(!first.hunting&&first.returning);
console.log('Pursuit, release, thin shutter, floor, opening protection, warning stagger and home leash passed');
`,sandbox);
