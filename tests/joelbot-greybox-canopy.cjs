// v0.87: Canopy Court V2 (approved implementation brief v2 + route plan v2). Real movement inputs (heading + KeyW,
// no jumps) for routes A and B in both directions, dry and filled, C and the lagoon plaza; placed starts and
// placeholder defeats are harness. Crest connection and ring grate, reserves (boss, moved Filter Works), the
// shared culvert encounter, burst → fill → crest → waves, current, lagoon branch and rejoin, Pump 2, exit, saves.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={saves,localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=greybox'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));return controls.get(q)};
vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
function ticks(n){while(n-->0)step(1/120)}
function until(f,max=2400){for(let i=0;i<max&&!f();i++)ticks(1);assert(f(),JSON.stringify([player,demo.objective(player),airborne,flight,demo.level]))}
function tap(k){press(k);release(k)}
const p=player,g=greybox,O=g.origin,C=g.canopy,key='joelbot.greybox-v2.splash.v1';
// v0.73: the lift is tucked against the east rim and rises to the low terrace (20).
const LX=C.lift.x-O,LZ=C.lift.z,rim=(r,a)=>[r*Math.cos(a*Math.PI/180),8+r*Math.sin(a*Math.PI/180)];
function head(dx,dz){angle=targetAngle=Math.atan2(-dx,-dz)}
function at(x,y,z){keys.clear();flight='ordinary';Object.assign(p,{x:O+x,y,z,vx:0,vy:0,vz:0});angle=targetAngle=0;airborne=false;ticks(3)}
function goTo(x,z,tol=.5,max=2400){press('KeyW');until(()=>{const dx=O+x-p.x,dz=z-p.z;head(dx,dz);return Math.hypot(dx,dz)<tol},max);keys.clear();ticks(20)}
function hop(x,z){const dx=O+x-p.x,dz=z-p.z;head(dx,dz);press('KeyW');press('Space');ticks(30);release('Space');press('Space');until(()=>Math.hypot(O+x-p.x,z-p.z)<1.2||!airborne&&Math.hypot(O+x-p.x,z-p.z)<1.6,240);keys.clear();until(()=>!airborne,300);ticks(20)}
function spin(){tap('KeyF');ticks(50)}
const log=[],L=C.levels,F=g.pools.wave.waterfall,GM=C.geom,gr=(x,z)=>C.terrainAt(O+x,z),W=g.pools.wave.waves;
const pumped=JSON.stringify({stop:'hub',pumps:1,cable:true,gondola:true,repairs:{mask:63}});
const restored=JSON.stringify({stop:'hub',pumps:1,cable:true,gondola:true,repairs:{mask:63,cleared:true,online:true}});
function load(raw){saves.set(key,raw);g.parkSave.load();reset('greybox')}
const loopAt=(s)=>{const k=((Math.round(s*10))%GM.loop.length+GM.loop.length)%GM.loop.length;return GM.loop[k]};
function walkLoop(s0,s1,step=.25){for(let s=s0;s<=s1+1e-9;s+=step){const q=loopAt(s);goTo(q[0],q[1],.9)}}
function defeat(e){e.dead=true;e.onDefeat()}

// 0. Crest, landform and reserves.
assert.equal(L.lip,20);assert.equal(F.top,20);assert(F.w>21&&F.path.every(([x,z])=>g.wave.contains(O+x,z)),'fall stays on the green wall');
assert(L.ground-L.lip>=1&&L.ground-L.lip<=2&&L.water>L.lip&&L.water<L.ground,'banks/surface vs lip');
assert(!C.spillway&&!C.tower,'no detached spillway, flume or tower');
assert(GM.loopLen>=380,'longer loop '+GM.loopLen);assert(Math.max(...GM.loopPts.map(q=>q[0]))>=170,'extra length to the east');
{let n=0;
 for(const [i,[x,z]] of F.wall.entries()){
   const [gx,gz]=GM.grate[i], [ix,iz]=F.impact[i];
   assert(g.wave.contains(O+ix,iz),'impact over pool');
   if(!i||i===F.wall.length-1)continue;
   for(const t of [.1,.35,.65]){
     const a=x+(gx-x)*t,b=z+(gz-z)*t;
     assert(GM.channelAt(a,b)===4&&GM.wet(a,b),'apron reaches lip '+[a,b]);n++;
   }
   const a=gx+(gx-x)*.55,b=gz+(gz-z)*.55;
   assert(GM.channelAt(a,b)===1&&gr(a,b)<L.water-.5,'loop at grate '+[a,b]);
 }
 for(const [x,z] of GM.loop)for(const [a,b] of GM.grate)assert(Math.hypot(x-a,z-b)>2.7,'floating ring clearance');
 assert(GM.wet(75,-23)&&C.pier.contains(O+75,-23),'cantilever over water');
 assert(C.grate.bar<1.5*.75,'grate openings smaller than a ring');assert(C.grate.h-L.water>=1.4,'grate stands over the water');
 log.push('crest: lip '+F.top+', apron floor '+L.apron+' wet at the wall across '+n+' samples along curved spill; grate bars '+C.grate.bar+' apart, top '+C.grate.h+'; loop '+GM.loopLen.toFixed(0)+' (east to x '+Math.max(...GM.loopPts.map(q=>q[0]))+')')}
{const ib=(b,x,z)=>b.contains?b.contains(O+x,z):Math.abs(O+x-b.x)<=b.w/2&&Math.abs(z-b.z)<=b.d/2;
  for(let a=0;a<360;a+=10)for(const r of [0,3,6]){const x=C.boss.x-O+r*Math.cos(a*Math.PI/180),z=C.boss.z+r*Math.sin(a*Math.PI/180);
    const hit=g.platforms.filter(b=>b!==C.floor&&!C.rim.includes(b)&&!C.guards.includes(b)&&ib(b,x,z));assert(!hit.length,'boss clearance '+[x,z,hit.map(b=>b.kind)])}
  const R=C.worksReserve;
  assert.equal((R.x1-R.x0)*(R.z1-R.z0),1900);
  assert.equal(g.works.site.dz-24-GM.plateau.z1,6);
  const pad=GM.pads.find(p=>p.id==='plaza');
  for(const [x,z] of pad.chairs)for(const dx of [-1.5,0,1.5])for(const dz of [-1.4,.6])assert(Math.abs(gr(x+dx,z+dz)-L.deck)<.05,'seat support');
  assert(GM.wet(218,-77)&&GM.wet(219,-51)&&GM.wet(206,-44),'expanded lagoon');
  assert(R.z0>GM.plateau.z1,'Works reserve clear of the court');
  for(let x=R.x0;x<=R.x1;x+=2)for(let z=R.z0;z<=R.z1;z+=2){const hit=g.platforms.filter(b=>ib(b,x,z));assert(!hit.length,'works reserve '+[x,z,hit.map(b=>b.kind)])}
  assert.equal(g.works.site.dz,34);log.push('boss clearance and the moved Filter Works reserve x '+R.x0+'..'+R.x1+', z '+R.z0+'..'+R.z1+' are empty')}
// 1. Before Filter Works is restored the hub lift is dead.
load(pumped);assert(!g.works.online);
at(LX,8,LZ);ticks(600);assert(C.lift.h===8&&Math.abs(p.y-8)<.01,'lift dead without power');
// Route walker: real heading + KeyW only. Fails on any jump/fall (airborne), swimming, wading, or dropping off the decks.
function walk(name,pts,state){let air=0,wetT=0,lo=1e9;const watch=()=>{if(airborne)air++;const w=g.waterAt(p);if(flight==='float'||flight==='submerged'||w&&p.y<w.surface-.02){if(!wetT)console.log('WET',name,state,flight,w.kind,(p.x-O).toFixed(1),p.y.toFixed(2),p.z.toFixed(1));wetT++};lo=Math.min(lo,p.y)};
  for(const [x,z] of pts){press('KeyW');until(()=>{const dx=O+x-p.x,dz=z-p.z;head(dx,dz);watch();return Math.hypot(dx,dz)<.7},3000);}
  keys.clear();ticks(10);assert(!air&&!wetT&&lo>=19.95,name+' '+state+': airborne '+air+' wet '+wetT+' lowest '+lo.toFixed(2)+' at '+JSON.stringify([p.x-O,p.y,p.z]));return lo}
const R=C.routes,rev=a=>a.slice().reverse();
// 2. Powered: lift, terrace, the flat and the broad graded apron up to the entry deck (2) at 21.6. No tower, no ramp.
load(restored);assert(g.works.online);
at(LX-3,8,LZ-6);goTo(LX,LZ,.4);until(()=>C.lift.h===20,900);
walk('terrace entry',[rim(49,60),rim(49,50),rim(48.5,35),...C.approach],'dry');
assert(g.aboard(p,C.deck)&&Math.abs(p.y-L.deck)<.01&&g.parkSave.stop==='canopy','entry deck checkpoint '+JSON.stringify(p));
log.push('lift, terrace, flat, broad apron (20→'+L.deck+') onto the entry deck (checkpoint)');
// 3. Dry: Pump 2 refused, hub pool flat, no swim water on the bed, three guards, locked exit door.
assert(!C.open&&!W.on()&&C.fill===0,'hub flat before the clear');
for(let k=0;k<GM.loop.length;k+=7){const q=GM.loop[k];assert(g.waterAt({x:O+q[0],y:L.bed+.3,z:q[1]})!==C.river,'no hidden swim water on the dry bed')}
assert(C.guards.length===3&&C.guards.every(e=>!e.cleared&&!e.dead),'three guards');
walk('to the exit',[[46,-44]],'dry');press('KeyW');for(let i=0;i<120*4;i++){head(-1,(-44-p.z)*.5);ticks(1)}keys.clear();assert(p.x-O>34.45&&p.x-O<34.7&&Math.abs(p.y-L.deck)<.01&&!C.exit.door.broken,'locked door '+JSON.stringify(p));
// v0.95 landing (Joel's 16:00 same-camera top-down trace): fan stairs at the catwalk mouth -> flat plaza (south pocket to the
// hedge and bank, broad north landing) -> trail A / bridge entrance / locked gate, ordinary walking both ways, no jumps.
{const LD=C.landing2;assert(Math.abs(gr(44,-38)-L.deck)<.001&&Math.abs(gr(41,-44)-L.deck)<.001,'landing flat at the deck height '+[gr(44,-38),gr(41,-44)]);
 assert(C.exit.floor.h===L.deck&&C.exit.door.h-C.exit.door.thickness===L.deck&&Math.abs(gr(39.5,-44)-L.deck)<.001,'sill, passage floor, door and landing agree on '+L.deck);
 // Riser anchors against the traced strokes: wall ends z -22.6..-26.6 beside the wall foot, hedge ends x 44.1..48.1 on z -20.
 const ends=[0,1,2,3,4].map(i=>{const r=LD.riser(i);return [r[0][1],r.at(-1)[0]]}),wall=[-22.63,-23.51,-24.38,-25.67,-26.6],hedge=[44.1,45.18,46.32,46.98,48.05];
 ends.forEach(([wz,hx],i)=>assert(Math.abs(wz-wall[i])<.35&&Math.abs(hx-hedge[i])<.35,'riser '+i+' ends '+[wz,hx]));
 for(let i=0;i<5;i++){const r=LD.riser(i),a=r[1],b=r[3],y=r.at(-3),q=r.at(-1);
   assert(Math.abs(b[1]-a[1])<Math.abs(b[0]-a[0])*.35,'riser '+i+' leaves the wall nearly level');assert(Math.abs(q[0]-y[0])<Math.abs(q[1]-y[1]),'riser '+i+' sweeps down to the hedge')}
 assert(LD.riser(0)[0][1]>-23&&Math.abs(ends[0][1]-44.1)<.3,'bottom tread at the catwalk mouth, ending at the hedge/catwalk corner');
 let rise=0,prev=gr(41.2,-20.8);for(let t=0;t<=1;t+=.02){const x=41.2+t,z=-20.8-8*t,h=gr(x,z);assert(h>=prev-1e-9,'monotone stairs');rise=Math.max(rise,h-prev);prev=h}assert(rise<.14,'gentle stairs '+rise);
 for(const [x,z] of [[41,-50],[44,-55],[48,-58],[53,-50],[55,-31],[42,-64],[46,-67],[51,-66],[55.3,-31],[55.3,-29.8],[55.3,-32.2],[50,-21.5],[53,-24],[55,-27.5],[49.5,-26]])assert(Math.abs(gr(x,z)-L.deck)<.001,'plaza flat at '+[x,z,gr(x,z)]);
 assert(LD.inPlaza(50,-21.5)&&LD.inPlaza(54,-25)&&LD.inPlaza(49,-27),'south pocket between the treads and the bridge approach is plaza');
 assert(Math.min(...LD.outline.map(q=>q[1]))<-70&&LD.inPlaza(44,-56)&&!LD.inPlaza(60,-40),'rear extends north past the door (z -44)');
 {let w=0;for(let x=39;x<56;x+=.25)if(LD.inPlaza(x,-64))w+=.25;assert(w>=12,'broad landing well north of the sign (z -64): '+w)}
 assert(Math.max(...LD.outline.filter(q=>q[1]>-36).map(q=>q[0]))<56,'south contour stays on the bank short of the bridge');
 for(const [x,z] of LD.outline)assert(!GM.channelAt(x,z)&&!GM.wet(x,z),'no paving over water '+[x,z]);
 for(let z=-33.2;z<=-28.8;z+=.4){let prev=gr(54,z);for(let x=54;x<=57;x+=.25){const h=gr(x,z);assert(Math.abs(h-prev)<.06&&h>21.38&&h<=L.deck+1e-4,'continuous terrain join to the bridge entrance '+[x,z,h]);prev=h}}
 assert(LD.join.z1-LD.join.z0>=2*C.spans.west.half+.2,'join spans the full bridge width');
 assert(Math.abs(C.spans.west.pts[0][2]-21.4)<.01,'timber bridge foot unchanged '+C.spans.west.pts[0][2]);
 at(41.5,20,-20.3);
 walk('catwalk up the fan stairs, plaza rear past the door, into trail A',[[41.8,-23],[42.5,-27.5],[44,-31],[44,-40],[43,-50],[44,-62],[49,-69],[50.4,-75]],'dry');
 walk('trail A back through the plaza to the threshold',[[49,-69],[44,-62],[43,-48],[41,-44]],'dry');assert(Math.abs(p.y-L.deck)<.01,'at the threshold');
 walk('plaza through the south pocket to the timber bridge approach',[[48,-30],[51,-23],[54,-26],[55.5,-31]],'dry');
 walk('bridge approach back down the fan stairs',[[50,-23],[46.5,-21.6],[43.6,-20.6],[41.5,-20.3],[41.5,-17]],'dry');assert(Math.abs(p.y-20)<.01,'back on the catwalk '+p.y);
 walk('up the stairs beside the wall and back',[[40,-21],[40.2,-28],[40.2,-21],[41.5,-18]],'dry');
 // v0.96 wall cutback (Joel's blue line): wedge open and floored, wall solid behind the curve, portal untouched.
 {const W=g.eastWall;assert(W.h<23&&!g.platforms.some(b=>b.kind==='wall'&&b.cut&&b!==W),'upper bowl-side wall removed');
  for(const [x,z] of [[35.6,-23],[36.4,-26],[37.6,-29.5],[38.95,-32.2]]){assert(!W.contains(O+x,z),'wedge open '+[x,z]);assert(GM.onPlateau(x,z),'wedge floored '+[x,z])}
  for(const [x,z] of [[34.6,-23],[35.6,-27],[37,-31],[38.5,-34.5],[36,-44.1+3]])assert(W.contains(O+x,z),'wall solid behind the cut '+[x,z]);
  assert(!W.contains(O+38.8,-44)&&W.contains(O+36,-46)&&W.contains(O+36,-42),'portal slot unchanged');
  for(const [x,z] of [[36.2,-23.5],[36.5,-25.2],[37,-27.5],[38,-30.5]]){const s=LD.stairS(x,z),h=gr(x,z);assert(Math.abs(h-(s<4.5?Math.min(L.deck,20+1.5*Math.max(0,(s+.1)/4.6)):L.deck))<.06,'wedge floor matches the treads/plaza '+[x,z,h])}
  at(36,20,-21.2);walk('brush the new left edge up the stairs',[[35.6,-22.4],[35.7,-24.2],[36.3,-25.9],[37.2,-28],[38.3,-30.4],[39.3,-32.6],[39.8,-35.5],[40.5,-38]],'dry');
  walk('and back down along it',[[39.3,-32.6],[38.3,-30.4],[37.2,-28],[36.3,-25.9],[35.7,-24.2],[35.6,-22.4],[36.5,-20.5]],'dry');assert(Math.abs(p.y-20)<.01,'back on the catwalk');
  at(35.4,20,-22.4);press('KeyW');for(let i=0;i<360;i++){head(-.6,1);ticks(1)}keys.clear();ticks(30);assert(p.y>19.9&&!(p.x-O<35&&p.z>-21.9),'no slip past the rail end '+JSON.stringify([p.x-O,p.y,p.z]))}
 log.push('catwalk <-> fan stairs <-> plaza (south pocket, rear north of the door) <-> trail A / bridge entrance / threshold by walking, no jumps; landing, sill and door at '+L.deck)}
walk('exit back',[[46,-44],R.A[0]],'dry');
log.push('dry: hub flat, no swim volume on the bed, three guards, exit door locked (landing and sill at the deck height 21.5)');
// 4. Routes A and B both ways, dry, from the real entry deck. C and the plaza branch.
const routes=state=>{at(R.A[0][0],L.deck,R.A[0][1]);walk('bank return',rev(C.approach),state);walk('bank entry',C.approach,state);walk('A',R.A,state);walk('A back',rev(R.A),state);walk('B',R.B,state);walk('B back',rev(R.B),state);
  walk('B→C',R.B.slice(0,9),state);walk('C',R.C,state);walk('C back',rev(R.C),state);
  walk('C to the plaza',R.C.slice(0,8),state);walk('plaza',R.plaza,state);walk('plaza back',rev(R.plaza),state)};
routes('dry');assert(Math.hypot(p.x-O-R.plaza[0][0],p.z-R.plaza[0][1])<1);
log.push('dry: A and B both ways entry ↔ north junction, C pavilion ↔ junction both ways, plaza link both ways; no jumps, no water, never below 19.95');
// 5. Shared culvert approach: from the junction down the source shelf into the culvert basin; all three guards there.
at(R.A[0][0],L.deck,R.A[0][1]);walk('B to junction',R.B,'dry');goTo(...C.culvertApproach,.7);goTo(116,-119,.7);assert(Math.abs(p.y-L.bed)<.05,'in the culvert basin '+p.y);
assert(C.guards.every(e=>Math.hypot(e.home.x-O-118,e.home.z+119)<7),'all guards at the shared culvert approach');
C.guards.forEach(defeat);ticks(1);assert(C.open&&C.fill===0&&!W.on(),'clear starts');goTo(...C.culvertApproach,.7);goTo(...C.junction,.8);
let tFull=0;while(C.fill<1&&tFull<20){ticks(12);tFull+=.1;if(C.fill>0&&C.fill<1)assert(!W.on(),'no waves before the crest is wet')}
assert(C.fill===1&&W.on()&&C.debris.every(b=>b.broken),'full: fall and waves on');
log.push('shared clear: jam bursts, river fills over ~'+tFull.toFixed(1)+' s, waves/fall only once full');
// 6. Filled: the same routes on foot.
routes('filled');
assert(C.exit.door.broken&&g.dock===undefined&&!g.platforms.some(b=>b.kind==='gapDock'||b.kind==='returnGate'&&b.x===O+33.2),'gate open on clear, no Pump 2, no side dock or second shutter');
at(42,L.deck,-44);head(-1,0);press('KeyW');ticks(240);keys.clear();
assert(p.x<C.exit.door.x-.3&&!g.aboard(p,g.bank)&&p.z>g.bankEdge&&p.y<=L.deck,'through the open gate above the water, no far bank '+JSON.stringify(p));
ticks(120);assert(g.waterAt(p)===g.water&&flight==='float'&&p.y<8,'early visitor lands in gap water');
head(-1,0);press('KeyW');ticks(120);keys.clear();ticks(120);assert(g.waterAt(p)&&p.y<8,'swimming clear of the shortcut '+JSON.stringify(p));at(42,L.deck,-44);
log.push('filled: A, B, C, plaza both ways again, still dry-shod');
// 7. Water behaviour: current, grate, lagoon fork and rejoin, safe walk-out.
const float=(x,z)=>{at(x,L.water-.58,z);flight='float';ticks(2)};
{const q=GM.loop[40];float(q[0],q[1]);const x0=p.x,z0=p.z;ticks(120*4);const v=Math.hypot(p.x-x0,p.z-z0)/4;assert(v>.6&&v<1.1,'loop current '+v);log.push('float: loop current '+v.toFixed(2)+' u/s')}
{float(73.5,-10);head(-1,0);press('KeyW');let into=0;const gx=z=>{const P=C.grate.pts;for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1];if((z-a[1])*(z-b[1])<=0)return a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1])}return 60};for(let i=0;i<120*6;i++){ticks(1);if(p.x-O<gx(p.z)-.05)into++}keys.clear();assert(!into,'grate stops a swimmer '+JSON.stringify(p));log.push('grate holds a swimmer pushing at the fall for 6 s')}
{let lag=0;for(const k of [128,129,130,131,132]){const q=GM.loop[k];float(q[0],q[1]);for(let i=0;i<120*25;i++){ticks(1);if(GM.channelAt(p.x-O,p.z)===5)lag++}}assert(!lag,'main current does not pull floaters into the lagoon');log.push('floating past the inlet stays on the loop')}
// Steer through both bridges with the normal controller, without leaving the water.
{const a=GM.inlet[0];float(a[0],a[1]);
 for(const [x,z] of [GM.inlet[12],GM.inlet[22],[207,-65],[207,-55],GM.outlet[0],GM.outlet[12],GM.outlet[24]]){
   press('KeyW');until(()=>{const dx=O+x-p.x,dz=z-p.z;head(dx,dz);
     assert(g.waterAt(p)&&p.y<L.water,'dry detour '+JSON.stringify(p));return Math.hypot(dx,dz)<1},1600);
 }
 keys.clear();assert.equal(GM.channelAt(p.x-O,p.z),1);log.push('inlet to lagoon to main loop by keys')}
{const q=GM.outlet[4];float(q[0],q[1]);let back=false;for(let i=0;i<120*40&&!back;i++){ticks(1);back=GM.channelAt(p.x-O,p.z)===1}assert(back,'outlet rejoins the loop '+JSON.stringify(p));log.push('outlet drifts back into the loop')}
{at(GM.lagoon.x,L.lagoonBed+.05,GM.lagoon.z);const P=GM.pads.find(q=>q.id==='plaza');goTo((P.x0+P.x1)/2,(P.z0+P.z1)/2,.8);assert(Math.abs(p.y-L.deck)<.02&&!(g.waterAt(p)&&p.y<g.waterAt(p).surface),'walk out of the lagoon to the plaza');log.push('lagoon: wade from the middle straight out onto the plaza')}
// 8. Pump 2 on the island pavilion; back by B and the apron to the hub lift.
{const V=g.valves[1];at(V.x-O,V.y,V.z+1.4);head(0,-1);spin();assert.equal(g.pumps,2);assert(C.exit.door.broken,'gate stays open with Pump 2')}
at(42,L.deck,-44);walk('court side of the shortcut',[[42,-44]],'filled');
at(103,C.pavilion.h,-72);
walk('pavilion to entry',rev(R.B.slice(0,9)),'filled');
walk('apron to lift',[...rev(C.approach),rim(48.5,35),rim(49,50),rim(49,60)],'filled');
assert(C.lift.h===20&&p.y===20,'lift recalled');goTo(LX,LZ,.4);until(()=>C.lift.h===8,900);goTo(LX-3,LZ-6);
assert(g.inPlaza(p)&&p.y===8&&g.parkSave.stop==='hub','back in the plaza');
until(()=>g.level===7.9,120*20);log.push('Pump 2 at the pavilion; B, apron, terrace, lift back to the plaza; hub gap '+g.level);
// 9. Reloads, checkpoints and old saves (schema unchanged: canopy.open).
{
  const c=createGreybox();c.parkSave.load();assert(c.pumps===2&&c.canopy.open&&c.canopy.fill===1&&c.canopy.guards.every(e=>e.cleared)&&c.pools.wave.waves.on());
  saves.set(key,JSON.stringify({stop:'canopy',pumps:1,cable:true,gondola:true,repairs:{mask:63,cleared:true,online:true}}));
  const d=createGreybox();d.parkSave.load();assert.equal(d.parkSave.stop,'canopy');
  const q={};d.reset(q,true);assert(Math.abs(q.y-L.deck)<.01&&d.aboard({...q,vy:0},d.canopy.deck),'canopy spawn on the entry deck '+JSON.stringify(q));
  assert(!d.canopy.open&&!d.pools.wave.waves.on()&&d.canopy.debris.every(b=>!b.broken),'fresh canopy save: dry, flat hub, jam in place');
  saves.set(key,JSON.stringify({stop:'canopy',pumps:1,cable:true,gondola:true,repairs:{mask:63}}));
  const e=createGreybox();e.parkSave.load();assert.equal(e.parkSave.stop,'hub','canopy save without power falls back to the plaza');
  saves.set(key,JSON.stringify({stop:'hub',pumps:2,cable:true,gondola:true,repairs:{mask:63,cleared:true,online:true}}));
  const f=createGreybox();f.parkSave.load();assert(f.canopy.open&&f.canopy.fill===1&&f.pools.wave.waves.on(),'old Pump 2 saves have Canopy done');
  saves.set(key,JSON.stringify({stop:'canopy',pumps:1,cable:true,gondola:true,repairs:{mask:63,cleared:true,online:true},canopy:{open:true}}));
  const h=createGreybox();h.parkSave.load();assert(h.canopy.open&&h.canopy.fill===1&&h.pumps===1&&h.canopy.river.surface===h.canopy.levels.water&&!h.canopy.exit.door.broken===false,'v0.86 cleared save: full, exit open, pump not yet');
  const q2={};h.reset(q2,true);assert(Math.abs(q2.y-L.deck)<.01&&!(h.waterAt(q2)&&q2.y<h.waterAt(q2).surface),'cleared save respawns dry on the deck')}
// Charged jumps from both existing piles could clear the old north rim.
for(const x of [66,140]){
  load(restored);at(x,26,-128);ticks(66);
  assert(p.y>24,'standing on the pile');
  press('ControlLeft');ticks(3);press('Space');ticks(5);release('Space');release('ControlLeft');
  press('KeyW');ticks(74);tap('ShiftLeft');ticks(18);press('Space');
  assert(p.y>28.4,'exercise the previous escape height');
  for(let i=0;i<220;i++){ticks(1);assert(GM.onPlateau(p.x-O,p.z),'escaped north at '+x)}
  keys.clear();assert(!airborne&&p.y>21&&p.z< -132,'supported inside the rim');
}
log.push('north piles hold charged jump, dash and double');
log.push('reloads: deck spawn at '+L.deck+' dry and filled; v0.86 canopy.open and old Pump 2 saves load full with waves on; unpowered canopy saves fall back');
// The optional ridge rejoins route C at both ends. A raised start must
// still stay inside the outer bluff when the player chains jumps.
load(restored);
{
  const upper=C.ridge.walk.pts;
  at(144,gr(144,-123),-123);
  walk('entry to ridge stair',upper.slice(0,3),'dry');
  assert(p.y>27.6,'reach the upper timber level');
  walk('ridge to east bank',[...upper.slice(3),[180.2,-114.5],[176,-122],[150,-124]],'dry');
  assert(p.y<23,'return through the dry lower arch');
  for(const [x,z,dx] of [[160,-127.85,.3],[166,-126.85,0],[175,-126,-.4]]){
    at(x,C.ridge.walk.topAt(O+x,z),z);head(dx,-1);
    press('KeyW');tap('Space');ticks(24);tap('Space');ticks(14);
    tap('ShiftLeft');ticks(8);tap('Space');ticks(10);tap('KeyF');
    for(let i=0;i<140;i++){
      head(dx,-1);ticks(1);
      assert(GM.onPlateau(p.x-O,p.z),'escaped above the ridge at '+x);
    }
    keys.clear();
  }
  log.push('ridge and dry arch reconnect to route C; ridge chains stay inside the cliff');
}
// 10. No early way in from the plaza lift.
load(pumped);for(const [dx,dz] of [[0,-1],[1,-1],[-1,-1],[.44,.9]]){at(LX,8,LZ);head(dx,dz);press('KeyW');tap('Space');ticks(14);tap('Space');ticks(14);tap('ShiftLeft');ticks(8);tap('Space');ticks(10);tap('KeyF');ticks(60);keys.clear();until(()=>!airborne,600);assert(p.y<9,'reached the terrace early '+JSON.stringify(p))}
log.push('no early way onto the terrace from the lift');
console.log('Canopy Court v0.91 passed: '+log.join('; '));
`,sandbox);
