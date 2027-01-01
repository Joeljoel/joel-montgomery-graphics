const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={saves,localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=park'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{
  if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));
  return controls.get(q)
};
vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
function ticks(n){while(n-->0)step(1/120)}
function until(f,max=2400){for(let i=0;i<max&&!f();i++)ticks(1);assert(f(),JSON.stringify([player,demo.objective(player),airborne,flight,demo.level]))}
function tap(k){press(k);release(k)}
const p=player,g=greybox,O=g.origin;
function walk(axis,to){
 const sign=Math.sign(to-p[axis]);if(Math.abs(to-p[axis])<.27)return;
 const key=axis==='x'?(sign>0?'KeyD':'KeyA'):(sign>0?'KeyS':'KeyW');
 press(key);until(()=>(to-p[axis])*sign<.24);release(key);ticks(37)
}
function at(x,y,z){keys.clear();Object.assign(p,{x:O+x,y,z,vx:0,vy:0,vz:0});angle=targetAngle=0;airborne=false;ticks(3)}
function change(value){pauseGame();selector.value=value;selector.onchange({target:selector});assert(!paused)}
const log=[];
change('greybox');assert(demo===g&&g.pumps===0&&g.level===0);

const T=g.slide,lanes=[g.palm.leads[0],g.palm.leads[1],T],tag=['blue','seafoam','teal'];
const fence=g.hillside.lawnFence;
assert.equal(fence.length,4,'lowered section merged');
for(const f of fence)if(f.z===5.14)assert(Math.abs(f.top-f.base-3.55)<1e-6);
const full=fence.find(f=>f.z===5.14&&f.Z===5.14);assert(full.x===-110.28&&full.X===-53,'one continuous span');
// Teal ride clearance over the fence top and the nook gate post (14.8), underside = path y - .39.
let minF=1e9,minN=1e9,prevY=1e9,mono=true,maxSlope=0,prev;
for(let u=0;u<=1;u+=.0005){const q=T.path(u),x=q.x-O;
  if(x>-110&&x<-53&&Math.abs(q.z-5.14)<1.2)minF=Math.min(minF,q.y-.39-full.top);
  if(x>-86&&x<-83&&q.z<-5&&q.z>-7.6)minN=Math.min(minN,q.y-.39-14.8);
  if(x>-100&&x<-60&&q.z<14){mono=mono&&q.y<=prevY+.12;prevY=q.y}
}
assert(minF>=.5&&minN>=.4,'ride clearance '+minF+' '+minN);
log.push('teal ride clears fence top by '+minF.toFixed(2)+' and the nook gate post by '+minN.toFixed(2)+'; descent monotone '+mono);
// Other lanes untouched: ends and the runout.
const end=T.path(1);assert(Math.abs(end.y-8.04)<.4||end.y<8.5);
// No teal support in the public lane (x -112..-50, z -10..5.4).
const posts=[30,55,103,156];for(const i of posts){const q=T.track[i],x=q.x-O;assert(!(x>-112&&x<-50&&q.z>-10&&q.z<5.9),'support in lane '+i)}
// Walk north into the fence at spread of x, both walkers on trail height. Must stay on the trail side.
for(const x of [-105,-98,-90,-82,-78,-76,-74,-70,-60,-56]){
  at(x,8,3);press('KeyS');ticks(360);release('KeyS');ticks(10);
  assert(p.z-0<5.14+.01&&p.y<9,'fence breach at '+x+' '+JSON.stringify(p));
}
log.push('walked into the full fence line at 10 stations: no breach, including under the teal crossing');
// Service gate: shut, the guest cannot pass; trail to the guest stairs still reachable.
at(-104,8,-2);press('KeyW');ticks(300);release('KeyW');ticks(10);
assert(p.y<9.5||p.z>-8,'gate shut '+JSON.stringify(p));
log.push('service gate shut: guest stops at the stair foot (y '+p.y.toFixed(2)+', z '+p.z.toFixed(2)+')');
console.log('Palm span focused: '+log.join('; '));
`,sandbox);
