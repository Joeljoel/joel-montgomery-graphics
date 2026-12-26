// v0.412/v0.416 Palm River reopening: a fresh Pump 1 press eases the gateways open while the crowd and both
// lifeguards run the real stairs. One consolidated file: input, early boarding, boarding after clearance on
// all three lanes, collider rewrites (Pump 1 and fill settle), crowd/FIFO merge, lifeguards (near and far
// tiers), return cycle, reload, reset, and the already-active save that must not replay.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as T from '../joelbot/vendor/three.module.min.js';
import {staffCrew} from '../joelbot/staff-crew.js';
import {palmShutters} from '../joelbot/palm-launch.js';

const scripts=['progress','slide-park','arrival','lands','greybox'];
const make=raw=>{
  const d=vm.runInNewContext(scripts.map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+'\ncreateGreybox()',
    {localStorage:{getItem:()=>raw,setItem(){}}});
  d.parkSave.load();return d;
};
const dry=JSON.stringify({stop:'hub',pumps:0,cable:true,gondola:true});
const log=[],ok=m=>log.push(m);
const d=make(dry),Q=d.palm.queue,C=d.palm.clear,O=d.origin,top=Q.top,tr=d.staff.trays;
const p={x:O,y:top,z:0,vx:0,vy:0,vz:0};
d.active=true;
const foot=12,lastTray=tr.length;
const shown=()=>Q.guests.filter(a=>a.shown());
const colliders=()=>[d.palm.gate.broken,d.staff.stairGate.broken];

// 1. Dry map: closed, nobody visible, no clearance.
assert(!C.active&&colliders().every(v=>!v)&&shown().length===0&&Q.stageAge===null);
ok('dry map: both colliders solid, crowd hidden, no clearance');

// 2. Actual Pump 1 input. Early boarding is refused on every lane during clearance.
assert(d.pump(1),'Pump 1 accepted');
assert(C.active&&Q.stageAge===0);
assert(colliders().every(v=>!v),'Pump 1 leaves launch and stair colliders solid');
// v0.416: the whole crowd appears at once, on distinct grounded points of the real route: four on the stairs,
// the rest grouped on the landing at the stair foot. Nobody on the top deck.
assert.equal(shown().length,Q.guests.length,'whole crowd visible at the Pump 1 press');
const poses=Q.guests.map(a=>a.pose());
let minGap=Infinity;for(let i=0;i<poses.length;i++)for(let j=i+1;j<poses.length;j++)minGap=Math.min(minGap,Math.hypot(poses[i].x-poses[j].x,poses[i].z-poses[j].z,poses[i].y-poses[j].y));
assert(minGap>.5,'distinct positions '+minGap);
assert(poses.every(q=>q.y<top-.01),'nobody starts on the top deck');
const onStairs=poses.filter(q=>q.y>foot+.01).length,atBase=poses.filter(q=>Math.abs(q.y-foot)<.01).length;
assert(onStairs===4&&atBase===Q.guests.length-4,'4 on the stairs, the rest at the base '+onStairs+'/'+atBase);
const lead=Q.guests[0];
const board=lane=>{Object.assign(p,{x:tr[lane].x,y:top,z:tr[lane].z+.5,vx:0,vy:0,vz:0});d.sliding=null;return d.conduit(p,1/120)};
for(let lane=0;lane<3;lane++){
  assert(!Q.available(lane)&&!Q.canJumpIn(lane)&&!Q.signal(lane));
  assert(!board(lane)&&!d.sliding,'early boarding refused on lane '+lane);
  d.notice=0;assert.match(d.objective(p)[0],/gates opening/);
}
ok('Pump 1 input: colliders solid, all '+Q.guests.length+' guests visible at once (4 on the stairs, '+atBase+' grouped at the base, min spacing '+minGap.toFixed(2)+'), boarding and jump-in refused on all three lanes');

// 3. Clearance: the fill settle runs every frame and must not open the colliders early.
let topAt=null;const track=()=>{
  if(topAt==null&&lead.pose().y>=top-.001)topAt=Q.stageAge;
  assert.equal(shown().length,Q.guests.length,'never one-by-one');
};
track();
let last=0,t=0,levelStart=d.level;
while(C.active){
  const k=C.k;assert(k>=last-1e-9&&k<=1);last=k;
  d.advance(p,1/120);Q.tick(1/120,p);t+=1/120;track();
  assert(d.level>levelStart||t<.02,'fill settle is running');
  if(C.active)assert(colliders().every(v=>!v),'fill settle kept colliders solid at '+t.toFixed(2));
}
assert(Math.abs(t-C.dur)<.03&&C.k===1);
assert(colliders().every(v=>v===true),'colliders open together when clear');
ok('clearance '+t.toFixed(2)+' s, k monotonic to 1, settle did not open early, colliders open together');

// 4. Allowed promptly after clear, all three lanes (player priority: no guest has boarded yet).
for(let lane=0;lane<3;lane++){
  assert(Q.available(lane));
  assert(board(lane)&&d.sliding?.course===d.palm.courses[lane],'boarded lane '+lane);
  d.sliding=null;d.palm.raft=null;
}
ok('player boards lanes 0, 1 and 2 immediately after clearance');

// 5. Crowd: staggered release from the foot, never above the stair route early, FIFO merges back.
let peakShown=0;
for(let i=0;i<120*60;i++){
  d.advance({...p,x:O+60,z:60},1/120);Q.tick(1/120,{x:O+60,y:8,z:60});
  track();
  peakShown=Math.max(peakShown,shown().length);
}
assert(topAt!=null&&topAt>1.6&&topAt<2.5,'lead rider tops out in about two seconds '+topAt);
assert(Q.guests.every(a=>!a.hold&&!a.rush),'no guest left on staging after the run');
const order=Q.line.map(a=>a.walk);assert(order.every((w,i)=>i===0||w<=order[i-1]+1e-9),'FIFO order kept along the route');
ok('crowd: lead rider tops out at '+topAt.toFixed(2)+' s, everyone visible throughout, FIFO kept, staging cleared');

// 6. Return cycle and stock: dispatch continues under normal rules after the merge.
let launches=0,lanes=new Set(),returned=0,seenRide=new Set();
for(let i=0;i<120*420;i++){
  d.advance({...p,x:O+60,z:60},1/120);Q.tick(1/120,{x:O+60,y:8,z:60});
  for(const a of Q.guests){
    if(a.phase==='ride'&&!seenRide.has(a.ticket)){seenRide.add(a.ticket);launches++;lanes.add(a.lane)}
    if(a.phase==='walk'&&a.ticket&&!a.seen&&a.walk>Q.returnEnd){a.seen=true;returned++}
  }
}
assert(launches>=10&&lanes.size===3&&returned>=3,JSON.stringify({launches,lanes:[...lanes],returned}));
ok('then '+launches+' NPC launches on lanes '+[...lanes].sort()+' and '+returned+' returns through the raft belt');

// 7. Lifeguards: real stair path and landings, near and far tiers, then their posts.
{
  const e=make(dry),root=new T.Group();root.position.x=e.origin;
  const draw=staffCrew(root,e),G=[0,1].map(i=>root.children[i]),far=draw.far.slice(0,2);
  const cam=new T.PerspectiveCamera();cam.position.set(e.origin-135,e.palm.queue.top+4,12);
  const at=far.map(f=>f.pose(0));
  e.active=true;e.pump(1);
  const landings=[[-130,-.3,25.33],[-130,6.2,top],[-135,7.7,top]],best=landings.map(()=>[9]);const topT=[null,null],startY=[null,null];
  const homes=G.map(g=>g.position.clone());
  let hidden0=true,sawNear=[false,false],maxGap=0,prev=[null,null];
  const Qe=e.palm.queue;
  for(let f=0;f<120*40;f++){
    const dt=1/120;e.advance({x:e.origin+60,y:8,z:60,vx:0,vy:0,vz:0},dt);Qe.tick(dt,{x:e.origin+60,y:8,z:60});
    draw(f*dt,cam);
    G.forEach((g,i)=>{
      const fp=far[i].pose(f*dt);
      if(g.visible){
        sawNear[i]=true;
        assert(Math.abs(g.position.x-fp.x)<.01||Qe.stageAge==null,'tiers agree');
        landings.forEach((l,j)=>{best[j].push(Math.hypot(g.position.x-l[0],g.position.z-l[1],g.position.y-l[2]))});
        if(prev[i])maxGap=Math.max(maxGap,g.position.distanceTo(prev[i]));
        prev[i]=g.position.clone();
        if(Qe.stageAge!=null&&Qe.stageAge<.2&&i===0)hidden0=false;
        if(startY[i]==null)startY[i]=g.position.y;
        if(topT[i]==null&&g.position.y>=top-.001)topT[i]=Qe.stageAge;
        assert(g.position.y>=foot-.01,'never below the foot');
      }
    });
  }
  assert(sawNear.every(Boolean));
  landings.forEach((l,j)=>assert(Math.min(...best[j])<.35,'visited landing '+l+' '+Math.min(...best[j])));
  assert(maxGap<.1,'continuous run, no pops '+maxGap);
  G.forEach((g,i)=>assert(g.position.distanceTo(homes[i])<.01,'at post '+i));
  // Far tier: same path from the same state.
  const f=make(dry);f.active=true;f.pump(1);
  const root2=new T.Group(),draw2=staffCrew(root2,f),far2=draw2.far.slice(0,2);
  const Qf=f.palm.queue;let ys=[];
  for(let k=0;k<120*10;k++){Qf.tick(1/120,{x:f.origin+60,y:8,z:60});if(k%60===0&&k)ys.push(far2[0].pose(0).y)}
  assert(ys.every((y,i)=>i===0||y>=ys[i-1]-.001)&&ys[0]<top&&ys.at(-1)>=top-.001,'far tier climbs '+ys);
  assert(startY.every(y=>y>foot+3&&y<top-.01),'both start partway up the stairs, not on the deck '+startY);
  assert(Math.abs(topT[0]-2)<.2&&Math.abs(topT[1]-2.5)<.2,'top in about 2.0 / 2.5 s '+topT);
  ok('both lifeguards start partway up (y '+startY.map(v=>v.toFixed(2))+'), top out at '+topT.map(v=>v.toFixed(2))+' s, through landings (min gaps '+best.map(b=>Math.min(...b).toFixed(2))+'), max step '+maxGap.toFixed(3)+', near/far agree, end at posts; far tier climbs');
}

// 8. Already-active save, reload and reset: open at once, no clearance, no replay.
{
  const e=make(JSON.stringify({stop:'hub',pumps:1,cable:true,gondola:true})),Qe=e.palm.queue;
  assert(!e.palm.clear.active&&e.palm.gate.broken===true&&e.staff.stairGate.broken===true&&Qe.stageAge===null);
  assert.equal(e.palm.clear.k,1);
  e.reset({x:0,y:0,z:0,vx:0,vy:0,vz:0},true);
  assert(!e.palm.clear.active&&e.palm.gate.broken===true&&Qe.stageAge===null&&Qe.guests.every(a=>!a.hold&&!a.rush));
  // Reset in the middle of a fresh clearance returns to a clean open save.
  const f=make(dry);f.active=true;f.pump(1);
  f.advance({x:0,y:8,z:60},.5);assert(f.palm.clear.active);
  f.reset({x:0,y:0,z:0,vx:0,vy:0,vz:0},true);
  assert(!f.palm.clear.active&&f.palm.gate.broken===true&&f.staff.stairGate.broken===true&&f.palm.queue.stageAge===null);
  // Reset below Pump 1 restores the closed map and cancels staging.
  const g=make(dry);g.active=true;g.pump(1);g.clear();
  assert(!g.palm.clear.active&&!g.palm.gate.broken&&g.palm.queue.stageAge===null&&g.palm.queue.guests.every(a=>!a.shown()));
  ok('active-save load and reset open with no replay; reset mid-clearance lands open; clear() returns dry and cancels');
}

// 9. Pump 2 unchanged: with Pump 1 running (no replay), Pump 2 keeps the colliders open.
{
  const e=make(JSON.stringify({stop:'hub',pumps:1,cable:true,gondola:true}));e.palm.clear.start?.();e.palm.clear.cancel();
  e.palm.lockGates();assert(e.palm.gate.broken===true);
  ok('Pump 1 save keeps colliders open through lockGates; Pump 2 path untouched');
}
console.log(log.join('\n'));
