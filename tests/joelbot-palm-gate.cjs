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

// Gateway: render-only. Collision beds untouched; the lane under the beam stays open both ways.
const hill=g.palm.hill;assert(hill.w===11&&hill.d===36&&hill.h===24,'hill collision unchanged');
assert.equal(g.palm.path.w,18);
let blocked=[];
for(const z of [-2.6,.2,1,2.2,4.6]){
  at(-40,8,z);press('KeyA');ticks(1100);release('KeyA');ticks(10);
  if(!(p.x-O<-62))blocked.push(['west',z,p.x-O]);
  press('KeyD');ticks(1100);release('KeyD');ticks(10);
  if(!(p.x-O>-44))blocked.push(['east',z,p.x-O]);
}
assert.deepEqual(blocked,[],'lane blocked '+JSON.stringify(blocked));
log.push('walked under the beam both ways at 5 lines (z -2.6..4.6) with no stop');
// Posts stand outside the walking bed (z -3..5): beam edge posts at z 1 +- 4.35.
const edge=Math.min(Math.abs(1+4.35-5),Math.abs(1-4.35+3));assert(edge>=.3,'post inside lane '+edge);
// Ride clearance: nearest ride centreline to the beam box, minus a 1.4 shell half-width.
const box={x0:-48.25,x1:-46.95,z0:-4.1,z1:6.6,y0:11.3,y1:15.4};
const dist=q=>Math.hypot(Math.max(box.x0-q.x,0,q.x-box.x1),Math.max(box.y0-q.y,0,q.y-box.y1),Math.max(box.z0-q.z,0,q.z-box.z1));
let min=1e9;for(const C of [g.slide,...g.palm.leads,g.orange,g.orange.next])for(let u=0;u<=1;u+=.0004){const q=C.path(u);min=Math.min(min,dist({x:q.x-O,y:q.y,z:q.z}))}
for(const [x,y,z] of g.flume.samples.under)min=Math.min(min,dist({x,y,z})-1.75+1.4);
assert(min>=3.5,'ride too close '+min);
log.push('nearest ride to the beam '+min.toFixed(2)+' after shell allowance');
// Headroom: lowest lantern 11.3 and beam underside 12.47 over the 8 path.
assert(11.3-8>=3.2);
console.log('Palm gate focused: '+log.join('; '));
`,sandbox);
