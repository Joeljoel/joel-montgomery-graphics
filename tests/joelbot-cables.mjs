// v0.372 cable pass: one ground endpoint for every lead (staff nook, raft reel, Filter Works pumps,
// Splash Heights bank, Playground slide park). Rest on the floor, dry drops stay put with their
// route, wet or off-floor drops pull back to the last dry floor Joelbot stood on, plug-in is a
// short lift-and-insert whose pins seat in real openings, and power/save wait for the seat.
// The simulation runs as the game does (classic scripts in a vm); demo.js's supplyView draws it.
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const T=await import('../joelbot/vendor/three.module.min.js');
const {supplyView}=await import('../joelbot/demo.js');
const log=[];
function game(search){
  const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
  const saves=new Map(),pads=[];
  const sandbox={saves,pads,box:{},assert,console,navigator:{getGamepads:()=>pads},isSecureContext:true,
    localStorage:{getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)},
    document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},
    URLSearchParams,location:{search},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
  const controls=new Map(),fallback=sandbox.document.querySelector;
  sandbox.document.querySelector=q=>{if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));return controls.get(q)};
  vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
  function ticks(n){while(n-->0)step(1/120)}
  function tap(k){press(k);release(k)}
  function at(x,y,z,face=0){keys.clear();flight='ordinary';Object.assign(player,{x,y,z,vx:0,vy:0,vz:0,face});angle=targetAngle=0;airborne=false;ticks(3)}
  function until(f,max=600){for(let i=0;i<max&&!f();i++)ticks(1);assert(f(),'timed out: '+f)}
  box.api={ticks,tap,at,until,press,release,reset:id=>reset(id),get demo(){return demo},player,
    pad:(on)=>{const b=Array.from({length:17},(_,i)=>({pressed:on&&i===PAD.triangle,value:+(on&&i===PAD.triangle)}));pads[0]={index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:b};pollGamepads(1/60)},
    slidePark:()=>createSlidePark()};`,sandbox);
  return Object.assign(sandbox.box.api,{saves});
}
const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const close=(a,b,tol,msg)=>assert(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<tol,msg+' '+JSON.stringify([a,b]));
// The shared view, with the same wrappers greybox-view.js gives the raft and nook cables.
function view(s,player){
  const scene=new T.Scene(),draw=supplyView(scene,scene,s,scene,player);
  return ()=>{draw();scene.updateMatrixWorld(true);return draw.parts};
}
const V=(x,y,z)=>new T.Vector3(x,y,z);
// Pins seat in the openings, body on the mating face, rope ends at the plug's tail.
function seatedDrawn(s,draw,label){
  const {plug}=draw(),D=s.ports.dims,m=s.ports.mate;
  assert(plug.visible,label+' plug drawn');
  [-1,1].forEach((side,i)=>close(plug.localToWorld(V(side*D.pins,0,-D.body/2-D.pin)),m.seats[i],.002,label+' pin '+i+' in its opening'));
  close(plug.localToWorld(V(0,0,-D.body/2)),m.face,.002,label+' plug face on the socket plate');
  close(s.rope.at(-1),m.tail,.05,label+' rope ends at the plug tail');
}
function restChecks(s,label,floor){
  const end=s.plugAt(),src=s.ports.source;
  assert(end&&end.rest&&end.y===floor,label+' rests on its floor');
  assert(s.cableDry(end),label+' rests dry');
  for(const b of [s.bank,s.outlet])assert(near(end,b)>1.05,label+' plug clear of the terminal boxes');
  assert(s.canTake({x:end.x,y:floor,z:end.z}),label+' resting plug can be taken where it lies');
  const rope=s.restRope;
  close(rope[1],src.face,.6,label+' rest route leaves through the exit face');
  assert(rope.slice(8).every(n=>Math.abs(n.y-floor-.075)<.01),label+' rest route lies on the floor');
}

// 1. Greybox: raft reel, staff nook, six Filter Works pumps, gondola cell.
{
  const G=game('?map=greybox'),g=G.demo,p=G.player,S=g.staff,sv=g.service,O=g.origin;
  G.reset('greybox');G.ticks(5);
  const raftView=view(Object.create(g,{bank:{value:g.reel},carrying:{get:()=>g.carrying==='plug'&&!g.plugFrom?'plug':null},transfer:{get:()=>g.transfer}}),p);
  const nookView=view(Object.create(sv,{carrying:{get:()=>g.carrying==='plug'&&g.plugFrom==='staff'?'plug':null},transfer:{get:()=>g.transfer}}),p);
  // Faces: the raft reel and each pump reel face their outlet; the nook keeps its +z wall faces.
  for(const [s,label] of [[g,'raft'],...g.works.units.map(u=>[u,'pump '+u.id])]){
    const {source,mate}=s.ports,b=s===g?g.reel:s.bank;
    assert(source.nx*(s.outlet.x-b.x)+source.nz*(s.outlet.z-b.z)>0,label+' exit faces the outlet');
    assert(mate.nx*(b.x-s.outlet.x)+mate.nz*(b.z-s.outlet.z)>0,label+' socket faces the reel');
  }
  assert(sv.ports.source.yaw===0&&sv.ports.mate.yaw===0,'nook terminals face out of the back wall');
  restChecks(g,'raft',12);restChecks(sv,'staff',8);
  assert.equal(g.works.units.filter(u=>!u.connected).map(u=>u.id).join(','),'2,4,5','fresh loose leads');
  for(const u of g.works.units)if(!u.connected)restChecks(u,'pump '+u.id,8);
  {const end=sv.plugAt();assert(Math.hypot(end.x-(S.reel.x-1.9),end.z-(S.reel.z+1.2))<1e-9,'staff rest is the v0.252 floor pose, now real')}
  {const {plug,tip}=nookView(),end=sv.plugAt();close(plug.position,{x:end.x,y:8.24,z:end.z},.001,'nook plug drawn where it rests');
   close(tip,sv.restRope.at(-1),.2,'nook rest rope ends at the plug')}
  assert(g.cell.plugAt()===null&&!g.cell.canTake({x:g.cell.bank.x,y:22,z:g.cell.bank.z}),'gondola cell has no lead');
  log.push('rest: raft, nook, three open pumps on dry floor clear of the boxes, exits facing their outlets');

  // Staff nook by E: take at rest, set down on dry floor (stays, route kept), pick up there, plug in.
  G.at(S.reel.x-1.9,8,S.reel.z+1.6,Math.PI);G.tap('KeyE');G.ticks(4);assert(g.carrying==='plug'&&g.plugFrom==='staff');
  G.at(S.reel.x-6.5,8,S.reel.z+1.2);G.ticks(30);
  const route=sv.rope.map(n=>({...n}));G.tap('KeyE');G.ticks(4);
  let end=sv.plugAt();
  assert(!g.carrying&&end&&!end.rest&&near(end,p)<.6&&end.y===8,'set down at Joelbot on dry floor');
  assert(sv.rope.length===41&&near(sv.rope[10],route[10])<.3,'laid route kept');
  {const {plug,tip}=nookView();close(plug.position,{x:end.x,y:8.24,z:end.z},.001,'drawn where it lies');close(tip,sv.rope.at(-1),.12,'rope reaches the lying plug')}
  G.ticks(400);{const [text,target]=g.objective(p);assert(/E · Pick up the short cable/.test(text)&&target===end,'cue points at the lying plug: '+text)}
  G.at(S.reel.x-2,8,S.reel.z+3);G.ticks(300);{const [text,target]=g.objective(p);assert(/Pick up the dropped short cable|E · Pick up the short cable/.test(text)&&target===end,'cue from across the nook: '+text)}
  G.at(end.x+.5,8,end.z+.4);G.tap('KeyE');G.ticks(4);assert(g.carrying==='plug'&&near(sv.rope[10],route[10])<.3,'picked up where it lay, same route');
  // Plug-in: lift, push, seat. No power or save until the pins are home.
  G.at(S.socket.x+.9,8,S.socket.z+1.6);G.ticks(300);
  const saved=()=>JSON.parse(G.saves.get('joelbot.greybox-v2.splash.v1')||'{}').staffCable===true;
  G.tap('KeyE');G.ticks(2);assert(g.transfer?.kind==='insert'&&!sv.connected&&!saved(),'insert started, unpowered, unsaved');
  G.tap('KeyE');G.ticks(1);assert(g.transfer?.kind==='insert'&&g.carrying==='plug','re-entry: second E ignored');
  G.until(()=>g.transfer.approach===0);
  assert(near(p,sv.ports.mate.stand)<.01,'squared up in front of the socket');assert(Math.abs(Math.cos(p.face-sv.ports.mate.yaw)+1)<1e-6,'facing the socket');
  G.until(()=>g.transfer.u>.5);{const {plug}=nookView(),m=sv.ports.mate;
    assert(near(plug.position,m.ready)<near(p,m.ready)&&!sv.connected,'lifted and lined up before the push')}
  G.until(()=>sv.connected);assert(saved()&&!g.carrying&&!g.transfer&&g.plugFrom===null,'seated: powered and saved');
  seatedDrawn(sv,nookView,'nook');
  log.push('nook: rest pickup, dry set-down keeps route and cue, pickup in place, lift-and-insert seats pins then powers and saves');

  // Cancellation: moved off the socket mid plug-in keeps the plug in hand, unpowered; reset cancels too.
  G.saves.delete('joelbot.greybox-v2.splash.v1');g.parkSave.load();G.reset('greybox');G.ticks(5);
  G.at(S.reel.x-1.9,8,S.reel.z+1.6);G.tap('KeyE');G.ticks(4);G.at(S.socket.x+.9,8,S.socket.z+1.6);G.tap('KeyE');G.ticks(30);
  assert(g.transfer?.kind==='insert');Object.assign(p,{x:S.socket.x+5,z:S.socket.z+4});G.ticks(2);
  assert(!g.transfer&&g.carrying==='plug'&&!sv.connected,'pulled away: plug-in cancelled, still held');
  G.at(S.socket.x+.9,8,S.socket.z+1.6);G.tap('KeyE');G.ticks(30);assert(g.transfer?.kind==='insert','re-entry starts again');
  G.reset('greybox');G.ticks(3);assert(!g.transfer&&!g.carrying&&!sv.connected&&sv.plugAt().rest,'reset mid plug-in: back to rest');
  // Controller (Triangle) and touch both send KeyE through the same path.
  G.pad(false);G.ticks(2);G.at(S.reel.x-1.9,8,S.reel.z+1.6);G.pad(true);G.ticks(2);G.pad(false);G.ticks(2);assert(g.carrying==='plug','Triangle takes the lead');
  G.at(S.socket.x+.9,8,S.socket.z+1.6);G.pad(true);G.ticks(2);G.pad(false);G.until(()=>sv.connected);assert(sv.connected,'Triangle plugs in');
  log.push('cancel by displacement and reset, re-entry, controller Triangle take and plug-in');

  // Raft cable: dry set-down, wet fall (rescue unchanged, plug back on the bank), E over the crossing.
  G.saves.delete('joelbot.greybox-v2.splash.v1');g.parkSave.load();G.reset('greybox');G.ticks(5);
  const C=g.hillside.chute;
  G.at(g.reel.x,12,g.reel.z+1.2,Math.PI);G.tap('KeyE');G.ticks(5);assert(g.carrying==='plug'&&!g.plugFrom);
  const edge={x:O-119,z:C.z1+.5};G.at(edge.x,12,edge.z);G.ticks(10);
  G.at(O-119,11.3,C.z1-1.6);assert(g.washing,'zap in the water');
  end=g.plugAt();assert(end&&!end.rest&&near(end,edge)<.7&&g.cableDry(end)&&end.y===12,'wet: pulled back only to the bank edge');
  assert(g.rope.length===41&&g.rope.every(n=>g.cableDry(n)||near(n,edge)<1.2),'route kept up to the bank');
  G.until(()=>!g.washing,900);assert(near(p,{x:g.reel.x,z:g.reel.z-1.45})<.2&&!g.carrying,'rescue to the reel unchanged');
  {const {plug}=raftView();close(plug.position,{x:end.x,y:12.24,z:end.z},.001,'raft plug drawn on the bank')}
  G.at(end.x,12,end.z+.6);G.tap('KeyE');G.ticks(4);assert(g.carrying==='plug','picked up on the bank');
  // E while over the crossing (a raft deck) is a wet drop too.
  const raft=C.rafts.find(r=>!r.broken&&Math.abs(r.x-(O+(C.flat.x0+C.flat.x1)/2))<6)||C.rafts[0];
  G.at(edge.x,12,edge.z);G.ticks(10);Object.assign(p,{x:raft.x,z:C.z1-2,y:12});G.tap('KeyE');
  end=g.plugAt();assert(end&&g.cableDry(end)&&near(end,edge)<.9,'E over the water sets it down on the bank');
  log.push('raft: wet fall and wet E both pull the plug back to the bank Joelbot last stood on; rescue unchanged');
  // Seated raft cable and the six pumps, drawn.
  g.connected=true;g.restoreCable();seatedDrawn(g,raftView,'raft');
  for(const u of g.works.units){u.connected=true;u.restoreCable();seatedDrawn(u,view(u,p),'pump '+u.id)}
  log.push('seated pins in both openings for the raft and all six pumps');
}

// 2. Filter Works: air drop pulls back to the hall floor, pickup there, seat, count and save on seat.
{
  const G=game('?map=greybox'),g=G.demo,p=G.player,w=g.works;
  g.pumps=1;G.reset('greybox');G.ticks(5);assert(g.turbineOn);
  const u=w.units[1];
  G.at(u.bank.x,8,u.bank.z-1.6,Math.PI);G.tap('KeyE');G.ticks(4);assert(w.held===u);
  const floorSpot={x:u.bank.x+1.2,z:u.bank.z-5};G.at(floorSpot.x,8,floorSpot.z);G.ticks(10);
  // Up on the outlet terminal's lid: off the hall floor, still inside the lead's reach.
  G.at(u.outlet.x,9.18,u.outlet.z);assert(Math.abs(p.y-9.18)<.01&&w.held===u,'standing on the terminal lid');
  G.tap('KeyE');G.ticks(3);
  let end=u.plugAt();assert(!w.held&&end&&!end.rest&&end.y===8&&near(end,floorSpot)<.7,'air drop: back to the floor spot '+JSON.stringify([end,floorSpot]));
  G.ticks(400);{const [text,target]=g.objective(p);assert(/cable 2/.test(text)&&target===end,'works cue for the dropped lead: '+text)}
  G.at(end.x,8,end.z+.5);G.tap('KeyE');G.ticks(4);assert(w.held===u,'picked up off the floor');
  G.at(u.outlet.x+.4,8,u.outlet.z+1.6);const before=w.units.filter(a=>a.connected).length;
  G.tap('KeyE');G.ticks(4);assert(g.transfer?.kind==='insert'&&!u.connected&&w.units.filter(a=>a.connected).length===before,'not counted before the seat');
  G.until(()=>u.connected);assert(JSON.parse(G.saves.get('joelbot.greybox-v2.splash.v1')).repairs.mask&2,'saved on the seat');
  seatedDrawn(u,view(u,p),'pump 2');
  // A dropped pump lead is not saved: a reload puts the next open pump's plug back at rest.
  const v=w.units[3];G.at(v.bank.x,8,v.bank.z-1.6);G.tap('KeyE');G.ticks(4);G.at(v.bank.x+1,8,v.bank.z-6);G.tap('KeyE');G.ticks(4);
  assert(!v.plugAt().rest);g.parkSave.load();G.reset('greybox');G.ticks(3);assert(v.plugAt().rest&&!v.connected,'reload: dropped lead back at rest');
  log.push('Filter Works: off-floor drop pulls back to the hall floor, pickup there, counted and saved only when seated, reload rests');
}

// 3. Splash Heights bank and the Playground slide park (the attachSupply originals).
{
  const G=game('?map=park'),d=G.demo,p=G.player;
  G.reset('park');G.ticks(5);
  d.installed=true;restChecks(d,'Splash Heights',0);
  const {source,mate}=d.ports;
  assert(source.nx*(d.outlet.x-d.bank.x)+source.nz*(d.outlet.z-d.bank.z)>0&&mate.nx*(d.bank.x-d.outlet.x)+mate.nz*(d.bank.z-d.outlet.z)>0,'bank and outlet face each other');
  const draw=view(d,p);draw();
  d.connected=true;d.restoreCable();seatedDrawn(d,draw,'Splash Heights');
  const s=G.slidePark();s.installed=true;restChecks(s,'slide park',0);
  s.connected=true;s.restoreCable();seatedDrawn(s,view(s,p),'slide park');
  log.push('Splash Heights bank and slide park: rest, facing terminals, seated pins');
}

// 4. Save format unchanged: the same keys, no loose or seating state written.
{
  const G=game('?map=greybox'),g=G.demo,S=g.staff;
  G.reset('greybox');G.ticks(5);g.parkSave.save();
  const keys=Object.keys(JSON.parse(G.saves.get('joelbot.greybox-v2.splash.v1')));
  G.at(S.reel.x-1.9,8,S.reel.z+1.6);G.tap('KeyE');G.ticks(4);G.at(S.reel.x-6,8,S.reel.z+1);G.tap('KeyE');G.ticks(4);g.parkSave.save();
  const after=JSON.parse(G.saves.get('joelbot.greybox-v2.splash.v1'));
  assert.deepEqual(Object.keys(after),keys,'same save keys');assert(after.staffCable===false,'a loose lead is not saved as plugged');
  log.push('save keys unchanged; loose leads never saved');
}
console.log('Cables passed: '+log.join('; '));
