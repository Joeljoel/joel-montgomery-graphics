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
// Teleports also leave any pool state behind.
const at0=at;at=(x,y,z)=>{flight='ordinary';at0(x,y,z)};
change('greybox');assert(demo===g);
const original=saves.get('joelbot.splash.v1');
const C=g.round,R=C.r;
const rOf=q=>Math.hypot(q.x-O-C.x,q.z-C.z);
// Camera-relative forward: W walks along (-sin a, -cos a).
function head(dx,dz){angle=targetAngle=Math.atan2(-dx,-dz)}
at(0,8,20);head(1,0);press('KeyW');ticks(60);keys.clear();ticks(30);assert(p.x-O>2&&Math.abs(p.z-20)<.3,'forward mapping '+JSON.stringify(p));
// 1. Round edge: run outward with sprint in 24 directions from the middle ring.
const outcome={berm:0,opening:0,gap:0,pool:0,kids:0,bay:0};let worst=0;
for(let i=0;i<24;i++){
  const a=i*Math.PI/12,dx=Math.cos(a),dz=Math.sin(a);
  at(C.x+dx*14,8,C.z+dz*14);head(dx,dz);press('KeyW');press('ShiftLeft');
  let low=99;for(let k=0;k<720;k++){ticks(1);low=Math.min(low,p.y)}
  keys.clear();ticks(30);
  const r=rOf(p),local={x:p.x-O,z:p.z};
  const opening=Object.values(g.openings).some(f=>f(local.x,local.z))||local.x< -46&&Math.abs(local.z-1)<4.2||local.x>46&&Math.abs(local.z-9)<5.2||local.z>54;
  let kind;
  if(g.waterAt(p)===g.runout||g.waterAt(p)===g.wave)kind='pool';
  else if(g.water.contains(p.x,p.z))kind='gap';
  else if(i===15){
    // Straight northwest now ends at the planted stone between the two counters.
    const [x,z,w,d]=g.shop.shoulders[2];
    const edge=Math.hypot((local.x-x)/w,(local.z-z)/d);
    assert(edge>=1&&edge<1.06&&low>=8&&p.y===8,'shop shoulder '+JSON.stringify([local,edge]));
    kind='berm';
  }
  else if(opening)kind='opening';
  else if(local.z>=g.bay.z0-.2&&local.z<=g.bay.z1+2&&local.x<-44){kind='bay';assert(p.y===8&&low>=8-1e-9&&local.x>=g.bay.x0-.3&&g.inPlaza(p)&&!g.bay.inWall(local.x,local.z),'bay rim, stopped by the bay wall '+JSON.stringify(p))}
  else if(local.x< -11&&local.z< -24&&p.y===8&&r>=R-1)kind='berm';else if(p.y>8.1)kind='kids';
  else{kind='berm';assert(r<=R+.2&&r>R-1.2&&p.y===8&&low>=8-1e-9,'berm '+i+' '+JSON.stringify([p,r,low]));worst=Math.max(worst,r-R)}
  outcome[kind]++;
}
assert(outcome.berm>=8&&outcome.berm+outcome.opening+outcome.gap+outcome.pool+outcome.kids+outcome.bay===24,'berm hits '+JSON.stringify(outcome));
log.push('round edge, 24 sprints: '+JSON.stringify(outcome)+', furthest '+worst.toFixed(2)+' past radius');
// Approach each shop on foot, meet the real counter, and retreat to the guest path.
for(const b of g.shop.neighbours){
  const dx=Math.sin(b.angle),dz=Math.cos(b.angle);
  at(b.x+dx*5,8,b.z+dz*5);head(-dx,-dz);
  press('KeyW');ticks(260);keys.clear();ticks(24);
  assert(p.y===8&&b.v(p.x-O,p.z)<-3.7&&b.v(p.x-O,p.z)>=-5.71&&Math.abs(b.u(p.x-O,p.z))<.1,'shop counter '+JSON.stringify(p));
  press('KeyS');ticks(220);keys.clear();ticks(24);
  assert(p.y===8&&rOf(p)<43,'step away from shop');
}
// Swim Supplies shares the plaza radius. Walk the centreline from the
// promenade, hit the curtain, then back out through the same doorway.
{
  const s=g.shop,[x,z]=s.point(0,8);
  assert(Math.abs(Math.hypot(s.x,s.z-C.z)-45)<.01);
  at(x,8,z);head(s.x-x,s.z-z);
  press('KeyW');ticks(380);keys.clear();ticks(15);
  assert(s.near(p)&&p.y===8&&g.objective(p)[0].includes('Change outfit'));
  assert(s.v(p.x-O,p.z)>=-5.3&&Math.abs(s.u(p.x-O,p.z))<.05);
  press('KeyS');ticks(220);keys.clear();ticks(20);
  assert(!s.near(p)&&p.y===8&&s.v(p.x-O,p.z)>2);
}
// Four closed berm samples plus the new shop recess.
for(const a of [.12,1.9,2.6,3.5,3.69,Math.PI*1.5-g.shop.angle]){ // east test now meets the new recess
  const dx=Math.cos(a),dz=Math.sin(a);at(C.x+dx*(R-3),8,C.z+dz*(R-3));head(dx,dz);
  press('KeyW');tap('Space');ticks(14);tap('Space');ticks(14);tap('ShiftLeft');ticks(8);tap('Space');ticks(10);tap('KeyF');ticks(60);
  keys.clear();until(()=>!airborne,1200);ticks(10);
  if(a===3.5){
    assert(g.shop.v(p.x-O,p.z)>=-.1&&rOf(p)<=R&&p.y===8,'shop jamb stops off-axis chain');
    continue;
  }
  if(a===Math.PI*1.5-g.shop.angle){
    assert(g.shop.inside(p,4.5,0)&&g.shop.v(p.x-O,p.z)>=-5.8&&p.y===8,'shop contains chain '+JSON.stringify(p));
    continue;
  }
  assert((rOf(p)<=R+.2||g.recess.path.contains(p.x,p.z))&&p.y>=8,'berm chain '+a+' '+JSON.stringify(p));
}
log.push('jump/dash chains at the berm stay on the plaza');
// v0.43 bay: the same chains into its thinner west wall and its blended shoulders stay in the bay.
for(const [x,z,dx,dz] of [[-46,6,-1,0],[-46,23,-1,0],[-44,24,-.6,.8],[-47,5.5,-.7,-.7],[-45,16,-1,0]]){
  at(x,8,z);head(dx,dz);
  press('KeyW');tap('Space');ticks(14);tap('Space');ticks(14);tap('ShiftLeft');ticks(8);tap('Space');ticks(10);tap('KeyF');ticks(60);
  keys.clear();until(()=>!airborne||flight==='float',1200);ticks(10);
  const local={x:p.x-O,z:p.z},ok=g.inPlaza(p)||g.waterAt(p)===g.runout||Object.values(g.openings).some(f=>f(local.x,local.z)),onPath=Math.abs(p.x-g.palm.path.x)<g.palm.path.w/2&&Math.abs(p.z-g.palm.path.z)<g.palm.path.d/2;
  assert((ok||onPath)&&(g.waterAt(p)||p.y>=8)&&(onPath||local.x>g.bay.back)&&!g.bay.inWall(local.x,local.z),'bay chain '+[x,z]+' '+JSON.stringify(p));
}

// 2. Direct routes and lengths (held key only, fountain rim is stepped over).
function timed(from,dx,dz,done){at(from[0],8,from[1]);head(dx,dz);press('KeyW');let n=0;until(()=>{n++;return done()},3000);keys.clear();ticks(20);return n/120}
const across=timed([0,74],0,-1,()=>p.z<C.seam+.2);
// v0.74: west mouth to the south-corridor Filter Works mouth, one straight leg (the old round pool is paved).
const westEast=timed([-56,1],100/Math.hypot(100,24),24/Math.hypot(100,24),()=>p.x-O>43.5);
const walk1=timed([0,20],0,-1,()=>p.z<10);const speed=10/walk1;
log.push('arrival to seam '+across.toFixed(1)+' s, west mouth to east mouth '+westEast.toFixed(1)+' s, perimeter loop ~'+(2*Math.PI*g.npcLoop.r/speed).toFixed(0)+' s at '+speed.toFixed(1)+' u/s');
// 3. Wave pool (v0.74, recessed and flared): walk in from the zero-entry beach, swim to the deep head
// under the terrace, hop out onto the side path or the north paving, walk back out up the beach, and a
// fall from the terrace into the recess swims out safely. No old round pool collider remains.
const w=g.pools.wave;
assert(!g.waterAt({x:O+28,y:7.5,z:22})&&g.aboard({x:O+28,y:8,z:22,vy:0},g.plaza),'old round pool paved');
assert(!g.reserves.some(r=>r.kind==='fountains'));
assert(g.wave.contains(O+22,-6)&&w.w>47&&w.d>=34);
at(13,8,-3);head(1,0);press('KeyW');until(()=>flight==='float',900);ticks(240);keys.clear();
assert(g.waterAt(p)===g.wave,'walked into the wave pool');
const hopOut=(dz)=>{head(0,dz);press('KeyW');until(()=>{if(!airborne&&++swn%45===0)tap('Space');return flight!=='float'&&!airborne&&!g.waterAt(p)&&p.y>=8},1500);keys.clear();ticks(20)};
let swn=0;const swimTo=(x,z)=>{press('KeyW');until(()=>{head(O+x-p.x,z-p.z);if(!airborne&&Math.hypot(O+x-p.x,z-p.z)<3.2&&++swn%40===0)tap("Space");return flight!=='float'&&!airborne&&!g.waterAt(p)},2400);keys.clear();ticks(20)};
head(1,0);press('KeyW');until(()=>p.x-O>58,2400);keys.clear();assert(g.waterAt(p)===g.wave&&w.depth(p.x-O,p.z)===w.deepFloor,'deep head under the terrace');
at(40,7.4,10);until(()=>flight==='float',300);hopOut(1);assert(p.y===8&&g.inPlaza(p),'hop out onto the south paving '+JSON.stringify(p));
at(36,7.4,-4);until(()=>flight==='float',300);head(-1,0);press('KeyW');let hops=0;until(()=>{if(airborne)hops++;return flight!=='float'&&!airborne&&!g.waterAt(p)},2400);keys.clear();ticks(20);assert(hops===0,'walked out without a hop');
assert(rOf({x:p.x,z:p.z})<R&&p.y>=7.9&&health===3,'beach exit '+JSON.stringify(p));
at(51,16,-7);until(()=>!airborne,600);assert(g.waterAt(p)===g.wave&&health===3,'fall into the recess lands in water');
// Walk both banks continuously, around the deep end and out to the fixed gate.
// v0.82: the water reaches the rear wall, so the dry passing route is the plaza round the beach: north paving,
// west of the shore, south paving and on to the Filter Works mouth.
at(36,8,-20.5);
for(const [x,z] of [[22,-20.5],[11,-17],[8,-3],[11,12],[20,19],[30,19.5],[40,24]]){
 head(x+O-p.x,z-p.z);press('KeyW');
 until(()=>{assert(!g.waterAt(p)&&p.y===8&&g.inPlaza(p),'dry circuit '+JSON.stringify(p));return Math.hypot(p.x-O-x,p.z-z)<.4},720);
 keys.clear();ticks(24);
}
log.push('dry route round the beach, north paving to Filter Works');
log.push('wave pool: zero-entry beach in and out, deep head, side-path and paving hop-outs, fall into the recess swims out');
// Runout stays a separate pool west of the arrival.
assert(g.pools.runout.cx<0&&w.cx>0&&g.waterAt({x:O+g.pools.runout.cx,y:6,z:g.pools.runout.cz})===g.runout);
// 4. Kids' corner: stones step up from the paving, the tower steps up, the slide runs back down.
at(-11,8,33.5);head(0,-1);press('KeyW');until(()=>p.y>8.3,300);keys.clear();ticks(30);assert(g.aboard(p,g.kids.stones[0]));
at(-24,8,40);head(0,-1);press('KeyW');until(()=>p.y>9.5,400);keys.clear();ticks(20);assert(g.aboard(p,g.kids.tower),'tower '+JSON.stringify(p));
head(0,-1);press('KeyW');until(()=>p.z<37.6,200);keys.clear();head(1,0);press('KeyW');let onSlide=0;until(()=>{if(g.aboard(p,g.kids.slide))onSlide++;return p.y===8&&!airborne&&p.x-O> -17},600);keys.clear();
assert(Math.abs(p.z-37.5)<1&&onSlide>5,'slide line '+onSlide);log.push('kids: stones and tower step up, tiny slide back to the paving, no gate');
// 5. Reserved footprints sit inside the plaza and clear of routes, pools, kids and each other.
const clear=(r,x,z,w)=>Math.hypot(r.x-x,r.z-z)>r.r+w;
for(const r of g.reserves){
  assert(Math.hypot(r.x-C.x,r.z-C.z)+r.r<R-2,'inside '+r.kind);
  assert(Math.abs(r.x)>7+r.r||r.z>56,'clear of arrival line '+r.kind);
  assert(!(Math.abs(r.z-5)<4+r.r&&Math.abs(r.x)<48),'clear of west-east line '+r.kind);
  for(const o of Object.values(g.pools)){
    const distance=o.r?Math.hypot(r.x-o.cx,r.z-o.cz)-o.r:
      Math.hypot(Math.max(0,Math.abs(r.x-o.cx)-o.w/2),Math.max(0,Math.abs(r.z-o.cz)-o.d/2));
    assert(distance>r.r+2,'pool '+r.kind);
  }
  assert(clear(r,g.kids.pad.cx,g.kids.pad.cz,8),'kids '+r.kind);
  for(const q of g.reserves)if(q!==r)assert(clear(r,q.x,q.z,q.r+2),r.kind+'/'+q.kind);
}
log.push(g.reserves.length+' reserved pockets clear of routes');
// 6. Spawns are supported, and legacy saves reload onto them.
for(const [raw,stop] of [['entry','entry'],['hub','hub'],[JSON.stringify({stop:'palm',pumps:1}),'palm'],[JSON.stringify({stop:'bank',pumps:2}),'bank'],[JSON.stringify({stop:'bank',pumps:1}),'entry']]){
  saves.set('joelbot.greybox-v2.splash.v1',raw);{const c=createGreybox();c.parkSave.load();assert.equal(c.parkSave.stop,stop,'fresh load '+raw)}
  g.parkSave.load();pauseGame();document.querySelector('#recover').onclick();ticks(60);
  assert.equal(g.parkSave.stop,stop);assert(!airborne&&p.vy===0&&p.y>=8,'spawn '+raw+' '+JSON.stringify(p));
  if(stop==='hub')assert(g.inPlaza(p));
}
assert.equal(saves.get('joelbot.splash.v1'),original);
log.push('legacy and current saves reload onto supported spawns');
console.log('Round plaza passed: '+log.join('; '));
`,sandbox);
