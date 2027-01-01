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
const original=saves.get('joelbot.splash.v1');
// Scripted powered stop. ascent.cjs covers the approach, socket, ride and pump.
g.connected=g.cell.installed=true;g.restoreCable();assert(g.pump(1));
const w=g.runout,slidePath=g.slide;
const PO=g.pools.runout;
// v0.44: shortened lengthwise only. West end -49, lip -46, z 9.5..18.5 and the three mouths are as v0.43;
// the hub-facing end moved from -19 to -24.5 (30 -> 24.5 long).
assert(w.w===24.5&&w.d===9&&PO.cx-PO.w/2===-49&&PO.cx+PO.w/2===-24.5&&PO.cz-PO.d/2===9.5&&PO.cz+PO.d/2===18.5&&PO.lip===-46&&slidePath.short&&slidePath.widthScale<1);
assert(Math.abs(w.x-O-PO.cx)<1e-9&&w.contains(O-24.6,14)&&!w.contains(O-24.4,14)&&!w.contains(O-22,14),'measured bounds');
for(const x of [-24.2,-22,-20,-19.2])assert(g.plaza.contains(O+x,14)&&!g.waterAt({x:O+x,y:8,z:14})&&g.inPlaza({x:O+x,z:14}),'trimmed end is dry paving '+x);
// One floor profile: deepest and flat at the lip, then rising monotonically to the paving.
{
  assert.equal(w.floorAt(O+PO.lip),4);assert.equal(w.floorAt(O+PO.lip-3),4);
  let last=4,steepest=0;for(let x=PO.lip;x<=PO.rim;x+=.05){const t=w.floorAt(O+x);assert(t>=last-1e-9&&t-last<.05*.7,'continuous, monotone '+x);steepest=Math.max(steepest,(t-last)/.05);last=t}
  assert.equal(w.floorAt(O+PO.rim),8);
  // Side profile (Joel's sketch, bottom panel): deep flat basin for the first third, a distinct steeper
  // ramp, a near-level waist-deep shelf for most of the last third, then a short eased rise to the rim.
  const F=PO.profile,u=x=>w.floorAt(O+PO.lip+x),floatY=w.surface-.58,len=PO.w;
  for(let x=-3;x<=F.basin;x+=.25)assert.equal(u(x),4,'deep basin');
  assert((F.basin+3)/len>.3,'basin is the first third');
  assert(steepest>.45&&steepest<.65,'distinct ramp '+steepest);
  for(let x=F.ramp;x<=F.shelf-.25;x+=.25){assert(Math.abs(u(x)-floatY)<.2,'waist-deep shelf '+x);assert(u(x+.25)-u(x)<.01,'shelf near level '+x)}
  assert((F.rim-F.ramp)/len>.28&&F.shelf-F.ramp>=5,'shelf about the last third');
  assert(F.rim-F.shelf<=2.5&&u(F.rim-.05)-u(F.rim-.1)<.01&&u(F.shelf+.05)-u(F.shelf)<.01,'eased rise into the rim');
  const floor=g.platforms.find(b=>b.kind==='runoutFloor');
  for(let x=-49;x<=-24.5;x+=.5)assert.equal(floor.topAt(O+x,14),w.floorAt(O+x),'collision follows the shared floor');
  const end=slidePath.track.at(-1);assert(Math.abs(end.x-O-PO.lip)<.2&&Math.abs(end.y-w.surface-.05)<.001,'slide exit meets the lip');
}
const hub=(x,z)=>g.plaza.contains(x,z)||g.bayPaving.contains(x,z);
for(const sign of [-1,1]){
  const z=PO.cz+sign*(PO.d/2-.1);
  for(const x of [PO.cx-PO.w/2+.5,PO.cx,PO.cx+PO.w/2-.5]){
    assert(w.contains(O+x,z)&&!hub(O+x,z));
    assert(!w.contains(O+x,z+sign*.2)&&hub(O+x,z+sign*.2),'paved edge both sides at '+x);
    assert(g.inPlaza({x:O+x,z:z+sign*.2}));
  }
}
assert(w.contains(O+PO.rim-.1,PO.cz)&&!w.contains(O+PO.rim+.2,PO.cz)&&g.plaza.contains(O+PO.rim+.2,PO.cz),'east edge meets the plaza');
{
  // West end: the pool butts the bay's back wall. v0.43 bay: the rim bends outward west beyond the old
  // circle (r 48) with dry aprons either side of the unchanged pool, blended into the circle.
  const x=PO.cx-PO.w/2,B=g.bay,dry=(X,Z)=>hub(O+X,Z)&&!g.berm.contains(O+X,Z)&&!g.waterAt({x:O+X,y:8,z:Z})&&g.inPlaza({x:O+X,z:Z});
  assert(w.contains(O+x+.1,PO.cz)&&!w.contains(O+x-.2,PO.cz)&&!g.inPlaza({x:O+x-.2,z:PO.cz})&&g.berm.contains(O+x-.2,PO.cz),'back wall');
  for(const z of [PO.cz-PO.d/2+.1,PO.cz,PO.cz+PO.d/2-.1])assert(g.berm.contains(O+x-B.depth+.1,z)&&g.berm.contains(O+x-.1,z)&&!g.berm.contains(O+x-B.depth-.3,z),'back wall solid, v0.42 depth, tunnel open behind '+z);
  assert(PO.cz-PO.d/2-B.z0>=5&&B.z1-(PO.cz+PO.d/2)>=7,'generous aprons both sides');
  for(const X of [B.x0+.4,-49,-46,-42])for(const Z of [B.z0+1.2,7,9.2,18.8,22,B.z1-1])if(X>B.x0+B.corner||Z>B.z0+B.corner&&Z<B.z1-B.corner)assert(dry(X,Z),'dry apron '+[X,Z]);
  for(const [X,Z] of [[B.x0+.4,6],[B.x0+.4,9.2],[B.x0+.4,18.8],[B.x0+.4,24]])assert(Math.hypot(X,Z-8)>51,'bay bends outward beyond the old circle '+[X,Z]);
  assert(g.berm.contains(O+B.x0-.4,22)&&g.berm.contains(O+B.x0-.4,7)&&!g.berm.contains(O+B.back-.4,22),'bay wall, thinned at the back for the flume corridor');
  // Shoulders: the bay's south edge blends into the circle (paved fillet just outside both shapes).
  {let fillet=0;for(let X=-47;X<=-42;X+=.25)for(let Z=B.z1;Z<B.z1+3;Z+=.25)if(dry(X,Z)&&Math.hypot(X,Z-8)>48)fillet++;assert(fillet>4,'blended south shoulder '+fillet)}
  // The ring is untouched away from the bay; the west opening still opens onto the Palm path.
  // At 135° the timber doors now close the opening. Keep checking both intact flanks.
  const mouthX=O-50/Math.SQRT2,mouthZ=8+50/Math.SQRT2;
  assert(!g.berm.contains(mouthX,mouthZ)&&g.canyon.path.contains(mouthX,mouthZ),'Canyon ramp replaces the berm inside the gateway');
  // 205 degrees runs into Swim Supplies since the shop alignment pass.
  // Check the real floor and backstop on that radius as well as both flanks.
  const shopRay=r=>[O+r*Math.cos(205*Math.PI/180),8+r*Math.sin(205*Math.PI/180)];
  for(const [r,h] of [[50,8],[51.1,17]])assert(g.platforms.some(b=>b.kind==='swimSupplies'&&b.h===h&&b.contains(...shopRay(r))),'shop closes west rim at '+r);
  // 215 degrees now passes through the Snack Bar. Check the floor
  // inside the old berm and the new solid backstop on the same ray.
  for(const [r,h] of [[50,8],[51,12.55]])assert(g.platforms.some(b=>b.kind==='swimSupplies'&&b.h===h&&b.contains(O+r*Math.cos(215*Math.PI/180),8+r*Math.sin(215*Math.PI/180))),'snack bar closes west rim at '+r);
  for(const a of [100,120,127,145,197,32,60])assert( /* v0.72: 20° is the Filter Works mouth; v0.80: 340° and 355° are the wave-pool recess */g.berm.contains(O+50*Math.cos(a*Math.PI/180),8+50*Math.sin(a*Math.PI/180)),'ring intact '+a);
  for(const a of [340,355]){
    const t=a*Math.PI/180;
    assert(!g.berm.contains(O+50*Math.cos(t),8+50*Math.sin(t)));
    let closed=false;
    for(let r=51;r<70;r+=.2)closed||=g.recess.walls.some(b=>b.contains(O+r*Math.cos(t),8+r*Math.sin(t)));
    assert(closed,'outer wall around wave pool '+a);
  }
  assert(!g.berm.contains(O-50,1)&&!g.berm.contains(O-46,1),'west opening clear');
  assert(!g.plaza.contains(O-44,30)||Math.hypot(-44,22)<48);
  assert.equal(g.palm.courses.length,3);
  assert.equal(slidePath.track.at(-1).z,PO.cz);
  for(const lane of g.palm.courses){
    const {start,end}=lane.cover,exit=lane.path(end);
    assert(end-start>.65&&Math.abs(exit.x-O+60)<.1&&Math.abs(exit.y-10.4)<.05);
    assert(Math.abs(exit.z-lane.track.at(-1).z)<.03&&Math.sin(exit.face)>.99);
    for(let k=0;k<=200;k++){
      const u=k/200,cam=lane.camAt(u),eye=u-cam.back/lane.length;
      if(eye>=start&&eye<=end)assert(cam.up<1.8&&cam.back<3.1,'inside chase camera');
    }
  }
  for(const [i,lane] of g.palm.leads.entries()){
    const end=lane.track.at(-1),half=2.195*lane.widthScale;
    assert(lane.ready()&&lane!==slidePath&&lane.length>100);
    assert(Math.abs(end.z-B.lanes[i*2])<1e-6&&Math.abs(end.x-O-PO.lip)<.01&&Math.abs(end.y-w.surface-.05)<.01);
    assert(Math.abs(end.z-PO.cz)+half<PO.d/2);
    for(let k=1;k<=600;k++){
      const q=lane.path(k/600),prev=lane.path((k-1)/600);
      assert(q.y<=prev.y+.0001&&Math.abs(Math.sin(q.face-prev.face))<.1);
      for(const other of [slidePath,...g.palm.leads,g.orange,g.orange.next]){
        if(other===lane)continue;
        const clearance=other.orange?4:half+2.195*other.widthScale;
        for(const pt of other.track)assert((pt.x-q.x)**2+(pt.z-q.z)**2+(pt.y-q.y)**2>clearance**2);
      }
    }
  }
  assert(!g.platforms.some(b=>b.kind==='slidepad'&&Math.abs(b.x-O-x)<10),'no ride pad at the bay');
}
for(const lane of g.palm.leads){
  g.parkSave.mark('overlook');reset('greybox');
  at(lane.tray.x-O,lane.tray.h,6);
  press('KeyS');until(()=>g.sliding);keys.clear();assert.equal(g.sliding.course,lane);
  until(()=>!g.sliding);
  assert(skim&&flight==='skim'&&w.contains(p.x,p.z)&&g.palm.raft.mounted);
  assert(Math.abs(p.z-lane.track.at(-1).z)<.01&&p.vx>14.9);
  press('KeyW');until(()=>g.aboard(p,g.plaza)&&!g.waterAt(p));keys.clear();
  assert(g.palm.raft.mounted&&g.pumps===1);
  tap('Space');ticks(5);assert(!g.palm.raft.mounted);
}
log.push('both outer courses to pool, walk and dismount');
// A walk waits for the loader, but a jump into the empty tray goes
// straight down without consuming a replacement or spawning a pool raft.
for(const [i,t] of g.staff.trays.entries()){
  reset('greybox');
  g.palm.dispatch={reset(){},lanes:g.staff.trays.map(()=>({stock:false}))};
  at(t.x-O,t.h,6.4);press('KeyS');ticks(95);keys.clear();
  assert(!g.sliding&&p.z<t.z-1.4);
  for(const z of [6.4,9.5]){
    reset('greybox');at(t.x-O,t.h,z);
    press('KeyS');press('Space');until(()=>g.sliding,140);keys.clear();
    assert.equal(g.sliding.course,g.palm.courses[i]);assert(!g.palm.raft);
    g.palm.dispatch.lanes[i].stock=true;
    while(g.sliding){
      const before=p.z,early=g.sliding.s<5;ticks(1);
      if(early)assert(p.z>=before-.001,'no backwards pull on entry');
    }
    assert(!g.palm.raft&&flight==='skim'&&w.contains(p.x,p.z));
    ticks(280);assert(!g.palm.raft&&g.palm.dispatch.lanes[i].stock);
    g.palm.dispatch.lanes[i].stock=false;
  }
  delete g.palm.dispatch;
}
log.push('empty bays: waiting on foot, jumping from deck and lip, bare skim on all three');
function ridePalm(input){
  g.parkSave.mark('overlook');reset('greybox');
  at(g.palm.pad.x-O,g.palm.pad.h,g.palm.pad.z-5);press('KeyS');until(()=>g.sliding);keys.clear();
  if(input)press(input);
  let left=false,right=false;
  while(g.sliding){
    const u=slidePath.ride,q=slidePath.path(u);
    if(g.sliding.s>3)assert(Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)<1e-6,'fixed centreline');
    left||=q.bank<-.1;right||=q.bank>.1;
    const last=p.face;ticks(1);
    assert(Math.abs(Math.sin(last-p.face))<.13,'abrupt yaw');
  }
  keys.clear();
  assert(g.palm.raft?.mounted&&g.palm.raft.seat===1,'seat survived splashdown');
  assert(left&&right&&!g.transit&&flight==='skim'&&g.waterAt(p)===w);
  assert(Math.abs(p.vx-slidePath.speed)<.01&&Math.abs(p.vz)<.01);
  assert(Math.abs(p.y-w.surface-.05)<.001);
  assert(Math.abs(Math.sin(angle)+1)<.001,'camera faces down the pool');
}
for(const input of ['KeyA','KeyD',null]){
  ridePalm(input);
  const start=p.x;
  let steps=0;
  while(flight==='skim'&&steps++<300){
    const {vx,x,y}=p;ticks(1);
    assert(p.x>x&&p.vx<=vx+.0001&&p.vx>2.5&&p.vx>vx-.12,'continuous forward motion');
    assert(Math.abs(p.y-y)<.01&&p.y<=y+.0001&&w.contains(p.x,p.z),'smooth immersion');
  }
  assert((flight==='float'||flight==='ordinary')&&Math.abs(p.y-(w.surface-.58))<.02,'settled after the skim '+[flight,p.y]);
  assert(p.x-start>16&&p.x-start<19&&p.x<w.x+w.w/2-2.5&&p.x-O<PO.lip+20);
  log.push([(steps/120).toFixed(2),(p.x-start).toFixed(2)]);
  const z=p.z;press('KeyD');ticks(42);keys.clear();assert(p.z>z+.4,'steering after the skim');
}
for(const key of ['KeyS','KeyA','KeyD']){
  ridePalm(null);press(key);const start=p.x;
  while(skim>0){ticks(1);assert(p.vx>0&&w.contains(p.x,p.z))}
  assert(p.x>start+16&&Math.abs(p.z-w.z)<4,'held direction stays inside lane');
  if(key!=='KeyS')assert(Math.abs(p.z-w.z)>1,'carve on the water');
  keys.clear();
}
ridePalm(null);ticks(40);tap('Space');ticks(8);assert(airborne&&!skim,'jump out of skim');
ridePalm(null);ticks(50);pauseGame();document.querySelector('#recover').onclick();
assert(!skim&&!g.sliding&&flight==='ordinary'&&g.parkSave.stop==='overlook');
change('park');assert(demo===lands&&!skim);change('');assert(!demo.active&&!skim);
// No camera or elapsed-time eviction. Keep the actual hull at the
// resolved dismount position until the player leaves the local area.
ridePalm(null);
{
  const r=g.palm.raft;
  until(()=>flight==='float');press('KeyS');ticks(106);release('KeyS');
  const x=p.x,z=p.z;
  assert(g.palm.raft===r&&r.mounted&&p.x<O-30,'seated reverse');
  tap('ControlLeft');ticks(18);
  assert(!r.mounted&&r.afloat&&r.x===x&&r.z===z&&flight==='submerged');
  g.palm.updateRaft(p,900,false);
  assert(g.palm.raft===r&&r.x===x&&r.z===z);
  g.palm.updateRaft({x:x+35,z},.01,false);assert(g.palm.raft===r);
  g.palm.updateRaft({x:x+38,z},.01,false);assert(!g.palm.raft);
}
// v0.44 skim against the shorter floor: the skim never meets the floor, and it is slow by the time
// the water is shallow (floor at or above 7, the top of the ramp) and slower again on the shelf.
{
  ridePalm(null);let clear=9,atShallow=null,atShelf=null;
  while(flight==='skim'){
    const top=w.floorAt(p.x),sp=Math.hypot(p.vx,p.vz);clear=Math.min(clear,p.y-top);
    if(atShallow===null&&top>=7)atShallow=sp;if(atShelf===null&&p.x-O>=PO.lip+PO.profile.ramp)atShelf=sp;ticks(1);
  }
  assert(clear>=-1e-6,'skim touches the floor '+clear);assert(atShallow<8.5&&atShelf<7.5,'fast over the shallows '+[atShallow,atShelf]);
  log.push(['skim clearance',+clear.toFixed(3),'speed at ramp top',+atShallow.toFixed(2),'at shelf',+atShelf.toFixed(2)]);
}
// Real inputs: skim, swim, wade and walk out by held forward only. No jump, dash or placed y.
ridePalm(null);
{
  const tops=[],events=[];let swimStart=null,wadeAt=null,maxDy=0,last=p.y,lastFlight=flight,minClear=9;
  while(skim>0)ticks(1);
  until(()=>flight==='float',20);lastFlight=flight;last=p.y;
  swimStart=p.x-O;press('KeyW');
  for(let i=0;i<120*40&&!(g.aboard(p,g.plaza)&&!g.waterAt(p));i++){
    ticks(1);
    const top=w.floorAt(p.x);minClear=Math.min(minClear,p.y-top);
    maxDy=Math.max(maxDy,Math.abs(p.y-last));last=p.y;
    if(flight!==lastFlight){events.push([lastFlight,flight,+(p.x-O).toFixed(2)]);lastFlight=flight}
    if(flight==='ordinary'&&wadeAt===null)wadeAt=p.x-O;
    assert(!(i>10&&p.vy<-.01&&flight==='ordinary'&&p.y>top+.2),'no drop into the wade');
  }
  keys.clear();
  assert(g.aboard(p,g.plaza)&&!g.waterAt(p)&&flight==='ordinary'&&!airborne,'walked out onto the paving '+JSON.stringify([p,flight]));
  assert.deepEqual(events.map(e=>e[1]),['ordinary'],JSON.stringify(events));
  assert(wadeAt-swimStart>=0&&wadeAt-swimStart<1.5,'stands on the shelf just after the skim settles '+[swimStart,wadeAt]);
  assert(Math.abs(w.floorAt(O+wadeAt)-(w.surface-.58))<.12,'wade starts at float depth');
  assert(maxDy<.045,'no step walking out '+maxDy);assert(minClear>-.02,'never below the shared floor '+minClear);
  const r=g.palm.raft;
  assert(r.mounted&&r.seat<.05,'standing in raft');
  const x=p.x,z=p.z;tap('Space');ticks(13);
  assert(airborne&&!r.mounted&&!r.afloat&&r.x===x&&r.z===z);
  ticks(144);assert(r.x===x&&r.z===z&&g.palm.raft===r);
  reset('greybox');assert(!g.palm.raft);
  log.push(['swim then wade', +(wadeAt-swimStart).toFixed(1),+wadeAt.toFixed(1),'max y step',+maxDy.toFixed(3)]);
}
// Wade back down the shelf: held back returns to swimming once, with no flicker.
{
  at(PO.rim-3,w.floorAt(O+PO.rim-3),14);angle=targetAngle=-Math.PI/2;
  press('KeyS');const seen=[];let lf=flight;
  for(let i=0;i<120*12&&p.x-O>PO.lip+3;i++){ticks(1);if(flight!==lf){seen.push([lf,flight]);lf=flight}}
  keys.clear();assert.deepEqual(seen.map(e=>e[1]),['float'],JSON.stringify(seen));
}
// v0.44 reverse: from the reclaimed paving, walk west down the eased rise and shelf (no step), into
// one swim over the ramp to the deep basin, then back east: wade up the shelf and out onto the paving.
{
  stand(-21,8,14);angle=targetAngle=0;press('KeyA');const seen=[];let lf=flight,last=p.y,maxDy=0,minClear=9;
  for(let i=0;i<120*12&&p.x-O>PO.lip+2;i++){ticks(1);maxDy=Math.max(maxDy,Math.abs(p.y-last));last=p.y;minClear=Math.min(minClear,p.y-w.floorAt(p.x));if(flight!==lf){seen.push([lf,flight,+(p.x-O).toFixed(2)]);lf=flight}}
  keys.clear();
  assert.deepEqual(seen.map(e=>e[1]),['float'],JSON.stringify(seen));
  assert(seen[0][2]<PO.lip+PO.profile.shelf&&seen[0][2]>PO.lip+PO.profile.ramp-1,'re-enters the swim on the shelf '+seen[0][2]);
  assert(p.x-O<=PO.lip+2&&flight==='float'&&maxDy<.045&&minClear>-.02,'down to the deep basin '+[p.x-O,flight,maxDy,minClear]);
  press('KeyD');const back=[];lf=flight;last=p.y;maxDy=0;
  for(let i=0;i<120*14&&!(g.aboard(p,g.plaza)&&!g.waterAt(p));i++){ticks(1);if(flight!==lf){back.push([lf,flight,+(p.x-O).toFixed(2)]);lf=flight}if(flight==='ordinary'){maxDy=Math.max(maxDy,Math.abs(p.y-last))}last=p.y}
  keys.clear();
  assert(g.aboard(p,g.plaza)&&!g.waterAt(p)&&p.y===8,'back out onto the paving '+JSON.stringify(p));
  assert.deepEqual(back.map(e=>e[1]),['ordinary'],JSON.stringify(back));assert(maxDy<.045,'no step '+maxDy);
  log.push(['reverse: swim from',seen[0][2],'wade from',back[0][2]]);
}
// From the waist-deep shelf, one ordinary jump hops onto the side paving (the side lip is 0.6-0.8 high).
for(const [z,key] of [[PO.cz-2,'KeyW'],[PO.cz+2,'KeyS']]){
  stand(PO.lip+PO.profile.shelf-1,w.floorAt(O+PO.lip+PO.profile.shelf-1),z);ticks(5);assert(flight==='ordinary'&&!g.aboard(p,g.plaza));
  angle=targetAngle=0;press(key);until(()=>Math.abs(p.z-z)>1.6,300);tap('Space');until(()=>!airborne&&p.y===8,300);keys.clear();
  assert(g.inPlaza(p)&&!g.waterAt(p),'shelf hop-out '+JSON.stringify(p));
}
log.push('shelf: one jump onto either side');
// A dive into the shallows cannot sink below the shelf.
{
  at(PO.lip+10,7.9,14);ticks(2);until(()=>flight==='float'||flight==='ordinary',600);
  if(flight==='float'){tap('ControlLeft');let low=99;for(let i=0;i<360;i++){ticks(1);low=Math.min(low,p.y-w.floorAt(p.x))}assert(low>-.02,'dive stays above shelf '+low)}
}
function stand(x,y,z){flight='ordinary';skim=0;plunge=null;at(x,y,z)}
// On foot: along both aprons out to the bay's west edge (beside the back wall), no snag, step or fall.
for(const z of [g.bay.z0+2.5,7,PO.cz-PO.d/2-.6,PO.cz+PO.d/2+.6,22,g.bay.z1-2.5]){
  stand(-40,8,z);angle=targetAngle=0;press('KeyA');let lastX=p.x,stuck=0,minY=9,maxY=0;
  for(let i=0;i<120*8;i++){ticks(1);minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);stuck=Math.abs(p.x-lastX)<1e-4?stuck+1:0;lastX=p.x;if(stuck>30)break}
  keys.clear();
  // The south inside line meets the solid raft housing before the bay wall.
  const rack=g.palm.queue.belt;
  const wallX=Math.abs(z-rack.z)<1.31?rack.hood:Math.abs(z-PO.cz)<PO.d/2+.2?PO.cx-PO.w/2:g.bay.x0;assert(p.x-O<wallX+.5&&p.x-O>wallX-.3&&p.x-O<-48.5,'reaches the bay wall '+[z,p.x-O]);
  assert(minY===8&&maxY===8&&!airborne&&g.inPlaza(p),'level paving all the way '+[minY,maxY]);
  assert(Math.abs(p.z-z)<.05);
  press('KeyD');ticks(120*3);keys.clear();assert(p.x-O>-40&&p.y===8,'and back out '+[z,p.x-O,p.y]);
}
// Grounded transport is independent of visual drum rotation and shutter age.
{
  const rack=g.palm.queue.belt;
  assert(g.slide.ready());
  stand(-41,8,rack.z);angle=targetAngle=0;ticks(2);
  const x=p.x;assert.equal(p.y,rack.height);ticks(120);
  assert(Math.abs(p.x-x+3.3)<1e-6,'one second of roller travel');
  ticks(240);assert(p.x-O>rack.hood+.35&&p.x-O<rack.hood+.5);
  press('KeyD');ticks(120);keys.clear();assert(p.x-O>rack.hood+1,'walk back against rollers');
}
// Hop out of the deep end onto the bay strip, and swim from the lip to the east end with held forward.
{
  at(PO.cx-PO.w/2+4,7.9,PO.cz-3);angle=targetAngle=0;until(()=>flight==='float',300);
  press('KeyW');until(()=>g.inPlaza(p)&&!g.waterAt(p)||(flight==='float'&&!airborne&&tap('Space')),600);keys.clear();
  ticks(30);assert(g.inPlaza(p)&&!g.waterAt(p)&&p.y===8,'hop out onto the strip '+JSON.stringify(p));
}
// v0.43: the outlet mouths never start a ride. Swim hard into each outer lane at the back wall (held
// west, jumps, dashes), and jump at each mouth from the apron beside it.
{
  const B=g.bay,x=PO.cx-PO.w/2,noRide=()=>assert(!g.sliding&&!g.transit&&flight!=='skim'&&!skim,'an outlet started something '+flight);
  for(const lane of [B.lanes[0],B.lanes[2]]){
    at(x+5,7.9,lane);until(()=>flight==='float',300);angle=targetAngle=0;
    press('KeyA');for(let i=0;i<120*4;i++){ticks(1);noRide();if(i%90===30)tap('Space');if(i%120===60)tap('ShiftLeft')}
    keys.clear();ticks(60);noRide();
    assert(!B.inWall(p.x-O,p.z)&&(g.waterAt(p)?p.x-O>x-.2:p.y===8&&g.inPlaza(p)),'held at the wall or hopped onto an apron '+[p.x-O,p.z]);
  }
  for(const [z,key] of [[B.lanes[0]-2.6,'KeyS'],[B.lanes[2]+2.6,'KeyW']]){
    stand(x-1.5,8,z);angle=targetAngle=0;press(key);
    for(let i=0;i<120*3;i++){ticks(1);noRide();if(i%60===10)tap('Space')}
    keys.clear();until(()=>!airborne,600);ticks(30);noRide();assert(!B.inWall(p.x-O,p.z),'kept out of the back wall');
  }
  log.push('outer lanes: swim, jump and dash into both mouths, no ride');
}
// The tunnel notch behind the back wall is unreachable from either apron corner (walk, jump, dash).
{
  const B=g.bay,x=PO.cx-PO.w/2,behind=()=>p.x-O<x-B.depth&&Math.abs(p.z-PO.cz)<PO.d/2+.3;
  for(const [z,keys2] of [[PO.cz-PO.d/2-.3,['KeyA','KeyS']],[PO.cz+PO.d/2+.3,['KeyA','KeyW']]]){
    for(const k of [[keys2[0]],keys2]){
      stand(B.x0+.4,8,z);angle=targetAngle=0;for(const q of k)press(q);
      for(let i=0;i<120*3;i++){ticks(1);assert(!behind(),'into the tunnel notch '+JSON.stringify(p));if(i%70===20)tap('Space');if(i%100===50)tap('ShiftLeft')}
      keys.clear();until(()=>!airborne,600);assert(!behind());
    }
  }
  log.push('tunnel notch sealed from both apron corners');
}
// The Palm path mouth flows into the north apron on the level, and both aprons re-enter the pool.
{
  stand(-50,8,1);angle=targetAngle=0;press('KeyS');let minY=9;
  until(()=>{minY=Math.min(minY,p.y);return p.z>7},600);keys.clear();ticks(20);
  assert(minY===8&&p.y===8&&g.inPlaza(p)&&g.bayPaving.contains(p.x,p.z),'path to apron on the level');
  for(const [z,key] of [[6,'KeyS'],[23,'KeyW']]){
    stand(-40,8,z);angle=targetAngle=0;press(key);until(()=>flight==='float',600);keys.clear();
    assert(g.waterAt(p)===w,'re-entered from the apron');
  }
  // Re-ride after all of the above: the teal slide still works.
  ridePalm(null);assert(flight==='skim');
  log.push('path to apron, re-entry from both aprons, teal re-ride');
}
console.log('Fixed line, both bends, forward skim [seconds, distance], swim, jump and recovery',log);
`,sandbox)
