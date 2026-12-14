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

pauseGame();selector.value='greybox';selector.onchange({target:selector});
const H=g.hillside,C=H.chute;
for(const lane of C.lanes){
 reset('greybox');
 const r=C.rafts.find(q=>q.lane===lane);
 until(()=>Math.abs(r.x-O+121)<.02,4200);
 let low=Infinity,high=-Infinity;
 for(let i=0;i<240;i++){
   const x=r.x;ticks(1);
   assert(Math.abs(r.x-x-lane.v/120)<1e-8);
   low=Math.min(low,r.h);high=Math.max(high,r.h);
 }
 assert(low<11.83&&high>12.17&&low>11.82&&high<12.18);
 // Script a short fall. Compare against the same unloaded boat on the same clock.
 const bare=createGreybox().hillside.chute;
 const twin=bare.rafts[C.rafts.indexOf(r)];
 function offset(){bare.clock=C.clock;bare.place();return r.h-twin.h}
 Object.assign(p,{x:r.x,z:r.z,y:13,vx:0,vy:-1,vz:0});airborne=true;
 until(()=>!airborne,75);
 const x=p.x-r.x;
 let dip=0,rebound=0;
 for(let i=0;i<240;i++){
   ticks(1);
   assert(!airborne&&g.aboard(p,r)&&p.y===r.h&&p.vy===0,'unstable support '+i);
   assert(Math.abs(p.x-r.x-x)<1e-7,'drift');
   const h=offset();dip=Math.min(dip,h);
   if(i>120)assert(Math.abs(h+.15)<.002);
 }
 assert(dip<-.19&&dip>-.22);
 const loaded=offset();
 tap('Space');ticks(2);assert(airborne&&!r.loaded);
 for(let i=0;i<47;i++){ticks(1);rebound=Math.max(rebound,offset())}
 assert(rebound>.02&&rebound<.045);
 console.log(lane.z,{low,high,dip,loaded,rebound});
}
assert.equal(C.dividers.length,2);
for(const b of C.dividers){
 assert(b.h>C.top+.175&&b.h<C.top+.4);
 for(const lane of C.lanes)assert(Math.abs(lane.z-b.z)>1.4+b.d/2);
}
for(const held of [false,true]){
 reset('greybox');
 const r=C.rafts[0];
 until(()=>Math.abs(r.x-O+120)<.02,4200);
 Object.assign(p,{x:r.x+.5,y:15,z:r.z,vx:0,vy:0,vz:0});airborne=true;
 press('ControlLeft');if(!held)release('ControlLeft');
 until(()=>r.heaveSpeed< -5,90);
 assert(drops.length>=32&&drops.slice(-32).every(d=>Math.abs(Math.hypot(d.x-r.x,d.z-r.z)-r.radius)<.08));
 assert(held?!airborne:flight==='rebound');
 let deepest=0;
 for(let i=0;i<42;i++){
   ticks(1);deepest=Math.min(deepest,r.heave);
   assert(!g.washing);
   if(held)assert(g.aboard(p,r)&&p.y===r.h);
 }
 release('ControlLeft');
 console.log('Pound',held?'held':'released',deepest);
 assert(deepest<-.30&&deepest>-.47);
}
reset('greybox');ticks(240);
// Sample a full loop in every lane, ignoring the hidden return from the outlet.
const crests=new Set();
for(let i=0;i<3800;i++){
 const prev=C.rafts.map(r=>({x:r.x,h:r.h,tilt:r.tilt}));
 C.clock+=1/120;C.place(1/120);
 C.rafts.forEach((r,j)=>{
   const x=r.x-O,old=prev[j];
   if(r.x>=old.x){
     assert(Math.abs(r.tilt-old.tilt)<.009,'pitch snap');
     assert(Math.abs(r.h-old.h)<.012,'height snap');
   }
   if(x<C.feed.x1+r.radius){
     assert(r.broken);
     // Conservative envelope of the raised rim and grab handles.
     const nose=x+1.4*Math.cos(r.tilt);
     const peak=r.h+1.4*Math.sin(r.tilt)+.2;
     assert(peak<C.coverAt(nose)-.17,'roller cover clips raft');
   }
   if(x>C.feed.x0+1&&x<C.feed.x1-1.5){
     assert(Math.abs(r.tilt-C.tilt)<1e-8);
     const normalGap=(r.h-C.ramp(x)+.42)*Math.cos(r.tilt)-r.thickness-.42;
     assert(Math.abs(normalGap)<1e-8,'hull misses rollers');
   }
   if(x>C.feed.x1-1.5&&x<C.feed.x1+r.radius){
     assert(r.tilt<=old.tilt+1e-8);
     if(r.tilt>C.tilt*.4&&r.tilt<C.tilt*.6)crests.add(r);
   }
   if(!r.broken)assert.equal(r.tilt,0);
   if(x+1.06>=C.outlet.x0)assert(r.h+.19<C.outlet.clear);
   if(x>=C.outlet.x0)assert(r.h===C.top&&r.h+.2<C.outlet.clear);
 });
}
assert.equal(crests.size,C.rafts.length);
console.log(crests.size,'rafts eased over the crest');
`,sandbox);
