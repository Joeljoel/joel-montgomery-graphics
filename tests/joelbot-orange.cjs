// v0.106 Summit Slide (orange): test start, walk-in, steerable leg A (double helix, tunnel under Battery Pond, under then
// over the teal slide, jet climbs, high hub traverse), the free-sliding bowl (slow and fast entries), the outlet throat,
// leg B (round Canopy Court, jet climb, plunge) and the lip launch onto the Canyon pad; retry; the summit flights.
// No progress flags change.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={saves,localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=greybox'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));return controls.get(q)};
const dir=process.env.PLAYGROUND||'playground';
vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync(dir+'/'+f+'.js','utf8')).join('\n')+`
function ticks(n){while(n-->0)step(1/120)}
const p=player,g=greybox,O=g.origin,P=g.orange,BW=P.bowl,log=[];
function head(dx,dz){angle=targetAngle=Math.atan2(-dx,-dz)}
function at(x,y,z){keys.clear();flight='ordinary';Object.assign(p,{x:O+x,y,z,vx:0,vy:0,vz:0});airborne=false;ticks(3)}
function walk(pts,max=3000){let air=0;for(const [x,z] of pts){press('KeyW');let i=0;for(;i<max;i++){const dx=O+x-p.x,dz=z-p.z;head(dx,dz);ticks(1);if(airborne)air++;if(Math.hypot(dx,dz)<.6)break}assert(i<max,'stuck before '+[x,z]+' at '+[p.x-O,p.y,p.z])}keys.clear();ticks(10);return air}
function board(){startTest('orange');ticks(30);assert(Math.abs(p.y-40.56)<.05&&!g.sliding,'on the summit deck '+[p.x-O,p.y,p.z]);
  press('KeyW');let i=0;for(;i<600&&!g.sliding;i++){head(O+P.summit.start[0]-p.x,P.summit.start[1]-p.z);ticks(1)}keys.clear();
  assert(g.sliding?.orange&&g.sliding.leg==='a','walking into the start begins the ride')}
// One full ride. lean: held W (+1), S (-1) or none through leg A; steer: D then A early in leg A.
function rideOrange(lean,steer){
  board();const h0=health,pumps0=g.pumps,open0=g.canopy.open;
  let t=0,maxOff=0,lowest=1e9,prev={x:p.x,y:p.y,z:p.z},jump=0,entryV=0,laps=0,legs=[],bowlT=0,maxRho=0,under=0,camBad=0,yawStep=0,lastYaw=null,stalled=0;
  while(g.sliding){const r=g.sliding;keys.clear();
    if(r.leg==='a'){if(lean>0)keys.add('KeyW');if(lean<0)keys.add('KeyS');if(steer&&t<8)keys.add('KeyD');else if(steer&&t<16)keys.add('KeyA')}
    ticks(1);t+=1/120;const r2=g.sliding;if(!r2)break;
    if(legs.at(-1)!==r2.leg)legs.push(r2.leg);
    jump=Math.max(jump,Math.hypot(p.x-prev.x,p.y-prev.y,p.z-prev.z));prev={x:p.x,y:p.y,z:p.z};
    if(r2.leg==='a'&&r2.s>4){const q=P.path(r2.s/P.length),off=Math.hypot(p.x-q.x,p.z-q.z);maxOff=Math.max(maxOff,off)}
    if(r2.leg==='bowl'){bowlT+=1/120;if(!entryV)entryV=r2.entryV;const rho=Math.hypot(p.x-BW.x,p.z-BW.z);maxRho=Math.max(maxRho,rho);if(p.y<BW.surface(rho)-.01)under++;
      const c=r2.cam;if(c){const cr=Math.hypot(c.ex-BW.x,c.ez-BW.z);if(!(c.ey>BW.surface(Math.min(cr,BW.R))+.9)||!Number.isFinite(c.ex))camBad++;
        const yaw=Math.atan2(c.lx-c.ex,c.lz-c.ez);if(lastYaw!==null){let d=yaw-lastYaw;d=Math.atan2(Math.sin(d),Math.cos(d));yawStep=Math.max(yawStep,Math.abs(d))}lastYaw=yaw}}
    if(r2.leg==='throat')laps=r2.bowlLaps;
    lowest=Math.min(lowest,p.y);assert(t<150,'ride ends')}
  keys.clear();
  let air=0;for(let k=0;k<120*8&&(airborne||air<2);k++){ticks(1);if(airborne)air++}ticks(60);
  const landed=g.aboard(p,P.pad)&&!airborne;
  return {t,maxOff,lowest,jump,entryV,laps,legs:legs.join('>'),bowlT,maxRho,under,camBad,yawStep,air:air/120,landed,at:[p.x-O,p.y,p.z],flags:health===h0&&g.pumps===pumps0&&g.canopy.open===open0};
}
// 1. Neutral ride with steering.
const n=rideOrange(0,true);
assert.equal(n.legs,'a>bowl>throat>b','legs in order');
assert(n.maxOff>.8&&n.maxOff<1.5,'steering moves across the trough and stays inside '+n.maxOff.toFixed(2));
assert(n.jump<.6,'no position jumps between legs '+n.jump.toFixed(2));
assert(n.under===0&&n.maxRho<BW.R,'the rider stays on the dish inside the rim '+[n.under,n.maxRho.toFixed(2)]);
assert(n.camBad===0&&n.yawStep<.05,'bowl camera above the dish, no spin '+[n.camBad,n.yawStep.toFixed(3)]);
assert(n.laps>1.1&&n.laps<2.1,'neutral entry: between one and two circuits '+n.laps.toFixed(2));
assert(n.landed&&n.flags,'neutral ride lands on the Canyon pad with flags unchanged '+n.at.map(v=>v.toFixed(1)));
log.push('neutral: '+n.t.toFixed(1)+' s ride, bowl entry '+n.entryV.toFixed(1)+' u/s, '+n.laps.toFixed(2)+' circuits in '+n.bowlT.toFixed(1)+' s, steer offset '+n.maxOff.toFixed(2)+', biggest step '+n.jump.toFixed(2)+', camera yaw step '+n.yawStep.toFixed(3)+', landed '+n.at.map(v=>v.toFixed(1))+' after '+n.air.toFixed(2)+' s');
// 2. Slow entry (S held through leg A): drains after about one circuit. Fast entry (W held): about two.
const s=rideOrange(-1,false),f=rideOrange(1,false);
assert(s.landed&&f.landed&&s.flags&&f.flags,'slow and fast rides land too');
assert(s.laps>.7&&s.laps<1.4,'slow entry drains after about one circuit '+s.laps.toFixed(2)+' at '+s.entryV.toFixed(1));
assert(f.laps>1.7&&f.laps<2.6,'fast entry carries about two circuits '+f.laps.toFixed(2)+' at '+f.entryV.toFixed(1));
assert(s.under+f.under===0&&s.camBad+f.camBad===0&&Math.max(s.yawStep,f.yawStep)<.05&&Math.max(s.jump,f.jump)<.6,'slow/fast stay on the dish, camera steady, no jumps');
log.push('slow (S): entry '+s.entryV.toFixed(1)+', '+s.laps.toFixed(2)+' circuits, '+s.t.toFixed(1)+' s; fast (W): entry '+f.entryV.toFixed(1)+', '+f.laps.toFixed(2)+' circuits, '+f.t.toFixed(1)+' s');
// 3. Retry from Pause.
const r=rideOrange(0,false);assert(r.landed,'retry lands too');log.push('retry from Pause rides and lands again');
// 4. Summit flights from the wheel terrace, no jumps; the original hill stairs still reach the terrace.
at(-20.7,33.9,-94.6);const a1=walk([[-20.7,-101.0],[-21.6,-103.6],[-29.8,-103.6],[-33,-102.25]]);
assert(!a1&&Math.abs(p.y-40.56)<.06,'up both flights to the summit deck without jumping '+[a1,p.y]);
at(-25,25.9,-75.5);const a2=walk([[-25,-90],[-25,-96]]);assert(!a2&&Math.abs(p.y-33.9)<.06,'original stairs still arrive on the terrace '+p.y);
log.push('summit flights walked without jumping; original stairs unchanged');
console.log('Orange slide passed: '+log.join('; '));
`,sandbox);
