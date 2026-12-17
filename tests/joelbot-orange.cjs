// v0.106 Summit Slide (orange): test start, walk-in, steerable leg A (double helix, tunnel under Battery Pond, under then
// over the teal slide, jet climbs, high hub traverse), the mounted spiral bowl (short and high lines), the outlet throat,
// leg B (round Canopy Court, jet climb, plunge) and the lip launch onto the Canyon pad; retry; the summit flights.
// No progress flags change.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={saves,localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=greybox'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));return controls.get(q)};
const dir=process.env.PLAYGROUND||'joelbot';
vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync(dir+'/'+f+'.js','utf8')).join('\n')+`
function ticks(n){while(n-->0)step(1/120)}
const p=player,g=greybox,O=g.origin,P=g.orange,BW=P.bowl,C=BW.course,log=[];
function head(dx,dz){angle=targetAngle=Math.atan2(-dx,-dz)}
function at(x,y,z){keys.clear();flight='ordinary';Object.assign(p,{x:O+x,y,z,vx:0,vy:0,vz:0});airborne=false;ticks(3)}
function walk(pts,max=3000){let air=0;for(const [x,z] of pts){press('KeyW');let i=0;for(;i<max;i++){const dx=O+x-p.x,dz=z-p.z;head(dx,dz);ticks(1);if(airborne)air++;if(Math.hypot(dx,dz)<.6)break}assert(i<max,'stuck before '+[x,z]+' at '+[p.x-O,p.y,p.z])}keys.clear();ticks(10);return air}
function board(){startTest('orange');ticks(30);assert(Math.abs(p.y-40.56)<.05&&!g.sliding,'on the summit deck '+[p.x-O,p.y,p.z]);
  press('KeyW');let i=0;for(;i<600&&!g.sliding;i++){head(O+P.summit.start[0]-p.x,P.summit.start[1]-p.z);ticks(1)}keys.clear();
  assert(g.sliding?.orange&&g.sliding.leg==='a','walking into the start begins the ride')}
// Hold forward or back through the entire ride to test that neither changes speed.
function rideOrange(lean,steer,bowlKeys=[],releaseAfter=null,analog=false){
  board();const h0=health,pumps0=g.pumps,open0=g.canopy.open;
  let t=0,maxOff=0,lowest=1e9,prev={x:p.x,y:p.y,z:p.z},jump=0,entryV=0,laps=0,legs=[],bowlT=0,maxRho=0,under=0,camBad=0,yawStep=0,lastYaw=null,stalled=0;
  while(g.sliding){const r=g.sliding;keys.clear();
    if(lean>0)keys.add('KeyW');if(lean<0)keys.add('KeyS');
    if(r.leg==='a'){if(steer&&t<8)keys.add('KeyD');else if(steer&&t<16)keys.add('KeyA')}
    if(r.leg==='bowl'&&(releaseAfter===null||r.laps<releaseAfter))for(const key of bowlKeys)keys.add(key);
    if(analog){
      padMove.x=r.leg==='bowl'?-1:0;
      padMove.z=r.leg==='bowl'?1:0;
    }
    ticks(1);t+=1/120;const r2=g.sliding;if(!r2)break;
    if(legs.at(-1)!==r2.leg)legs.push(r2.leg);
    jump=Math.max(jump,Math.hypot(p.x-prev.x,p.y-prev.y,p.z-prev.z));prev={x:p.x,y:p.y,z:p.z};
    if(r2.leg==='a'&&r2.s>4){const q=P.path(r2.s/P.length),off=Math.hypot(p.x-q.x,p.z-q.z);maxOff=Math.max(maxOff,off)}
    if(r2.leg==='bowl'||r2.leg==='throat'){
      const local=BW.local(p),ride=BW.rig.ride;
      const track=ride.line||C;
      const station=track.route.path(ride.distance/track.route.length);
      if(r2.leg==='bowl'){
        bowlT+=1/120;
        if(!entryV)entryV=r2.entryV;
        if(ride.distance>=C.highLine.start)maxRho=Math.max(maxRho,Math.hypot(local.x,local.z));
        if(Math.abs(local.y-C.height(local))>.001)under++;
      }else{
        laps=r2.bowlLaps;
        if(ride.distance-track.throat<.15)assert(local.x<0&&Math.abs(local.z)<.16,'enters real side opening');
        assert(Math.hypot(local.x-station.x,local.z-station.z,local.y-station.y)<.015,'follows enclosed outlet');
      }
      const cam=r2.cam,eye=BW.local({x:cam.ex,y:cam.ey,z:cam.ez});
      if(!Number.isFinite(eye.y))camBad++;
      if(ride.distance>5&&ride.distance<track.throat&&eye.y<C.height(eye)+.85)camBad++;
      const yaw=Math.atan2(cam.lx-cam.ex,cam.lz-cam.ez);
      if(lastYaw!==null){
        const delta=yaw-lastYaw;
        yawStep=Math.max(yawStep,Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta))));
      }
      lastYaw=yaw;
    }
    lowest=Math.min(lowest,p.y);assert(t<150,'ride ends')}
  keys.clear();padMove.x=padMove.z=0;
  let air=0;for(let k=0;k<120*8&&(airborne||air<2);k++){ticks(1);if(airborne)air++}ticks(60);
  const landed=g.aboard(p,P.pad)&&!airborne;
  return {t,maxOff,lowest,jump,entryV,laps,legs:legs.join('>'),bowlT,maxRho,under,camBad,yawStep,air:air/120,landed,at:[p.x-O,p.y,p.z],flags:health===h0&&g.pumps===pumps0&&g.canopy.open===open0};
}
const inlet = P.path(1);
const approach = P.path(1 - 1 / P.length);
assert(inlet.z < BW.z && inlet.x > approach.x, 'inlet feeds eastward along the far bank');
// The first eastbound traverse goes under the Wave Pool promenade.
// Include both outer rails and allow for crossbeams below the deck.
let underpass=0;
for(let s=0;s<70;s+=.25){
  const q=P.next.path(s/P.next.length);
  for(const lateral of [-2.2,0,2.2]){
    const x=q.x+lateral*Math.cos(q.face),z=q.z-lateral*Math.sin(q.face);
    if(![g.canopy.terrace,...g.canopy.bridges].some(b=>b.contains(x,z)))continue;
    if(!lateral)underpass++;
    assert(q.y+.26*q.bank*lateral+2.5<18.34,'rider must pass below the promenade beams at '+[x-O,q.y,z]);
  }
}
assert(underpass>=24,'at least six units of the return leg pass beneath the bridge');
// Both directions lean toward the turn. Check the same crossfall the
// renderer uses at the rail stations against the rider's interpolant.
for(const leg of [P,P.next]){
  let left=false,right=false;
  for(let i=0;i<leg.track.length;i++){
    const u=i/(leg.track.length-1),q=leg.track[i];
    assert(Math.abs(q.bank-leg.path(u).bank)<1e-6,'rail and rider bank match');
    if(Math.abs(q.bank)<.4)continue;
    const a=leg.path(Math.max(0,u-3/leg.length)),b=leg.path(Math.min(1,u+3/leg.length));
    const turn=Math.sin(b.face-a.face);
    assert(q.bank*turn<0,'outside rail should be higher at '+[leg.leg,i]);
    if(turn>0)left=true;else right=true;
  }
  assert(left&&right,'visible banking in both directions on leg '+leg.leg);
  assert(!leg.path(0).bank&&!leg.path(1).bank,'level terminal stations');
}
const rimY=side=>BW.world(C.point(0,side*C.rim,C.base)).y;
assert(rimY(1)-rimY(-1)>6,'the near rim opens toward the ticket corridor');
for(const [leg,incoming] of [[P,true],[P.next,false]]){
  const endpoint=leg.path(incoming?1:0);
  const join=BW.world(C.path(incoming?0:1));
  const a=leg.path(incoming?1-.2/leg.length:.2/leg.length);
  const b=BW.world(C.path(incoming ? .2/C.route.length : 1-.2/C.route.length));
  const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z);
  assert(distance(endpoint,join)<1e-6,'exact connection');
  const dot=(endpoint.x-a.x)*(b.x-join.x)+(endpoint.y-a.y)*(b.y-join.y)+(endpoint.z-a.z)*(b.z-join.z);
  assert(dot/(distance(a,endpoint)*distance(b,join))>.999,'aligned outlet and inlet');
}
// Checking only the two endpoints misses a shelf on either side of a
// portal. Follow the actual world-space grade across several tube widths.
const bowlY=s=>BW.world(C.path(s<0?1+s/C.route.length:s/C.route.length)).y;
const into=s=>s<0?P.path(1+s/P.length).y:bowlY(s);
const away=s=>s<0?bowlY(s):P.next.path(s/P.next.length).y;
for(let s=-8;s<6;s+=.5){
  assert(into(s)-into(s+.5)>.10,'inlet eases only inside the bowl at '+s);
  assert(away(s)-away(s+.5)>.021,'outlet keeps descending past the portal at '+s);
}
let valleys=0;
for(let s=1;s<20;s+=.5){
  const grade=away(s)-away(s-.5),next=away(s+.5)-away(s);
  if(grade<0&&next>=0)valleys++;
  assert(!(grade>0&&next<0),'no second dip before the jets');
}
assert(valleys===1&&away(20)>away(10)+.75,'broad low point and climb under the bridge');
// From the bridge, climb without a shelf all the way around Canopy.
// The only reversals after the first valley are the crest and launch kick.
const turns=[];
for(let s=20;s<P.next.length-.5;s+=.5){
  if(s>=40&&s<=76)assert(away(s+4)-away(s)>1,'climb continues around the bridge turn at '+s);
  const here=away(s);
  if(here>away(s-.5)&&here>=away(s+.5))turns.push('crest');
  if(here<away(s-.5)&&here<=away(s+.5))turns.push('kick');
}
assert.deepEqual(turns,['crest','kick'],'one crest followed by the uninterrupted dive');
// No rightward jog on the final dive before the launch turn.
for(let s=P.next.length-85;s<P.next.length-12;s+=.5){
  assert(P.next.path((s+.5)/P.next.length).x<P.next.path(s/P.next.length).x,'continuous westward descent');
}
// Check the entire receiving strip and both steering limits in C's tilted frame.
for(const lateral of [-.9,0,.9]){
  let first,prev;
  for(let d=-7;d<=7;d+=.25){
    const q=C.path((C.highLine.start+d)/C.route.length);
    const local={x:q.x+lateral*Math.cos(q.face),z:q.z-lateral*Math.sin(q.face)};
    local.y=C.height(local);
    const p=BW.world(local);
    if(first===undefined)first=p.y;
    if(prev!==undefined)assert(Math.abs(local.y-prev)<.025,'steep inlet at '+[d,lateral]);
    if(d<=0)assert(Math.abs(first-p.y)<.4,'raised approach above riding band');
    if(!lateral)assert(Math.abs(local.y-q.y)<.01,'ride tracks the inlet floor');
    prev=local.y;
  }
}
// 1. Neutral ride with steering.
const n=rideOrange(0,true);
assert.equal(n.legs,'a>bowl>throat>b','legs in order');
assert(n.maxOff>.8&&n.maxOff<1.5,'steering moves across the trough and stays inside '+n.maxOff.toFixed(2));
assert(n.jump<.6,'no position jumps between legs '+n.jump.toFixed(2));
assert(n.under===0&&n.maxRho<BW.R,'the rider stays on the dish inside the rim '+[n.under,n.maxRho.toFixed(2)]);
assert(n.camBad===0&&n.yawStep<.05,'bowl camera above the dish, no spin '+[n.camBad,n.yawStep.toFixed(3)]);
assert(Math.abs(n.laps-(Math.PI+2.03)/(2*Math.PI))<.01,'neutral enters the first available spiral '+n.laps.toFixed(2));
assert(n.landed&&n.flags,'neutral ride lands on the Canyon pad with flags unchanged '+n.at.map(v=>v.toFixed(1)));
log.push('neutral: '+n.t.toFixed(1)+' s ride, bowl entry '+n.entryV.toFixed(1)+' u/s, '+n.laps.toFixed(2)+' circuits in '+n.bowlT.toFixed(1)+' s, steer offset '+n.maxOff.toFixed(2)+', biggest step '+n.jump.toFixed(2)+', camera yaw step '+n.yawStep.toFixed(3)+', landed '+n.at.map(v=>v.toFixed(1))+' after '+n.air.toFixed(2)+' s');
// 2. Forward and back have no effect. Radial steering can take the long way.
const s=rideOrange(-1,true,['KeyS']),f=rideOrange(1,true,['KeyW']);
assert.deepEqual(s,n,'holding back leaves the full ride identical');
assert.deepEqual(f,n,'holding forward leaves the full ride identical');
const outward=rideOrange(0,false,['KeyA']);
const inward=rideOrange(0,false,['KeyD']);
const releasedRide=rideOrange(0,false,['KeyA'],.03);
for(const ride of [outward,inward,releasedRide]){
  assert(ride.landed&&ride.flags&&ride.bowlT<20&&ride.jump<.6&&ride.under===0,
    'held steering and release land safely '+JSON.stringify(ride));
}
assert(Math.abs(outward.laps-n.laps-1)<.01&&Math.abs(outward.laps-inward.laps-1)<.01,
  'the wider line must add one complete circuit');
assert.deepEqual(rideOrange(0,false,[],null,true),outward,'controller movement axes steer the same wider line');
assert(releasedRide.laps<outward.laps,'releasing the outside line returns inward sooner');
log.push('outward '+outward.laps+', inward '+inward.laps+', release '+releasedRide.laps);
// 3. Retry from Pause.
const r=rideOrange(0,false);assert(r.landed,'retry lands too');log.push('retry from Pause rides and lands again');
// 4. Summit flights from the wheel terrace, no jumps; the original hill stairs still reach the terrace.
at(-20.7,33.9,-94.6);const a1=walk([[-20.7,-101.0],[-21.6,-103.6],[-29.8,-103.6],[-33,-102.25]]);
assert(!a1&&Math.abs(p.y-40.56)<.06,'up both flights to the summit deck without jumping '+[a1,p.y]);
at(-25,25.9,-75.5);const a2=walk([[-25,-90],[-25,-96]]);assert(!a2&&Math.abs(p.y-33.9)<.06,'original stairs still arrive on the terrace '+p.y);
log.push('summit flights walked without jumping; original stairs unchanged');
console.log('Orange slide passed: '+log.join('; '));
`,sandbox);
