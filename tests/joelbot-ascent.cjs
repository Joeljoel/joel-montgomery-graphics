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
const at0=at;at=(x,y,z)=>{flight='ordinary';at0(x,y,z)};
function head(dx,dz){angle=targetAngle=Math.atan2(-dx,-dz)}
// Walk by held W, steering toward a local point.
// Hold W toward a local point until a condition holds.
function steer(x,z,done,max=1800){press('KeyW');until(()=>{head(O+x-p.x,z-p.z);return done()},max);keys.clear();ticks(20)}
// Every strong chain the controller has: jump, double jump, dash, jump again, spin, held forward.
function chain(keysDown){
  for(const k of keysDown)press(k);
  tap('Space');ticks(14);tap('Space');ticks(14);tap('ShiftLeft');ticks(8);tap('Space');ticks(10);tap('KeyF');ticks(60);
  keys.clear();until(()=>!airborne,1200);ticks(20);
}
function goTo(x,z,tol=.5,max=2400){press('KeyW');until(()=>{const dx=O+x-p.x,dz=z-p.z;head(dx,dz);return Math.hypot(dx,dz)<tol},max);keys.clear();ticks(20)}
change('greybox');assert(demo===g);
const original=saves.get('joelbot.splash.v1');
const H=g.hillside,lift=H.lift,e=H.sentry,C=H.chute,key='joelbot.greybox-v2.splash.v1';
assert(enemies.includes(e),'meadow patrol registered with the game');
assert(!H.battery&&!H.socket&&g.installed&&!g.connected,'no lower battery route: the reel is the only power');
// 1. The ceiling under the slide stops even a double jump short of the tube.
at(-77,8,1);let top=0;tap('Space');for(let i=0;i<14;i++){ticks(1);top=Math.max(top,p.y)}tap('Space');for(let i=0;i<160;i++){ticks(1);top=Math.max(top,p.y)}
assert(top+1.12<=H.underSlide.base+.01&&p.y===8,'under-slide ceiling '+top);
// 2. Route by keys: west mouth, under the flume and the slide, up the switchback slope.
at(-44,8,1);let n=0,low=99;head(-1,0);press('KeyW');
until(()=>{n++;low=Math.min(low,p.y);return p.x-O< -103.6},3000);keys.clear();ticks(20);
// v0.46: the staff gate is closed, so the slope is blocked until the service nook's switch is used.
{
  const S=g.staff;assert(!S.open&&!S.gate.broken);
  head(0,-1);press('KeyW');ticks(240);keys.clear();ticks(20);assert(p.z>-6.1,'gate blocks the slope '+p.z);
  assert.match(g.objective(p)[0],/Staff Only/);
  // The walked nook puzzle (take the short cable, plug in, use the switch) is in tests/staff.cjs.
  // Opening by state here keeps this flow's later timing unchanged: its scripted reed-pool hops
  // are timed against the pond guards, and the extra walk shifts that timing into a guard hit.
  S.open=true;S.gate.broken=true;
}
goTo(-104,-24);assert(g.aboard(p,H.near)&&low>=8,'meadow '+JSON.stringify(p));ticks(5);
assert.equal(g.parkSave.stop,'meadow');assert.match(g.objective(p)[0],/Service chute · Take the cable/);
log.push('trail by keys: mouth to slope foot '+(n/120).toFixed(1)+' s, ceiling under the slide holds a double jump ('+(H.underSlide.base-top-1.12).toFixed(2)+' spare)');
// A slip off the switchback's inner side lands in the gully at trail height, not a reset.
at(-104,12,-17.5);ticks(5);assert(Math.abs(p.y-12)<.05,'slope top '+p.y);steer(-92,-17.5,()=>p.vy===0&&p.y===8&&!airborne,600);
assert(g.aboard(p,H.gully)&&p.x-O> -100,'slip lands in the gully');goTo(-98.5,-4);steer(-90,1,()=>g.aboard(p,H.trail),900);
log.push('a slip off the slope lands in the gully and walks back to the trail');
// 3. Forgiving patrol on the meadow wing: a hit costs one heart and leaves you there.
goTo(-104,0);goTo(-104,-24);assert(!e.dead&&e.y===12);
let span=[1e9,-1e9];for(let i=0;i<600;i++){ticks(1);span=[Math.min(span[0],e.x),Math.max(span[1],e.x)]}
assert(span[1]-span[0]>2&&g.aboard({x:e.x,y:12,z:e.z,vy:0},H.meadow),'patrols the meadow');
const lane={x:e.home.x+e.dx,z:e.home.z+e.lane-e.range*.39};
at(lane.x-O,12,lane.z);const before=health;until(()=>health<before,2400);assert.equal(health,before-1);
at(-106,12,-24);ticks(120);assert(health===before-1&&g.aboard(p,H.near)&&p.y===12,'hit stays on the meadow '+JSON.stringify(p));
until(()=>Math.hypot(p.x-e.x,p.z-e.z)>3,600);at(e.x-O+1.2,12,e.z);tap('KeyF');ticks(30);
if(!e.dead){at(e.x-O+1.1,12,e.z);tap('KeyF');ticks(30)}
assert(e.dead,'spin defeats the patrol');ticks(240);assert(e.dead,'stays down while you are on the meadow');
at(-104,8,5);ticks(5);at(-110,12,-24);ticks(5);assert(!e.dead,'back after leaving the meadow');
log.push('patrol walks the meadow wing, a hit leaves you on it, a spin clears it, it returns after you leave');
health=maxHealth;
// 4. Wrong order: without the cable the lift stays down and the outlet does nothing.
at(-108,12,-40);goTo(-112,-47,.4);ticks(240);assert(lift.h===12&&g.aboard(p,lift));assert.match(g.objective(p)[0],/Lift needs power/);
goTo(-116.5,-42.4,.5);tap('KeyE');ticks(5);assert(!g.connected&&!g.carrying);
// 5. A fall into the chute: the water carries Joelbot back to the start bank, no reset.
at(-112,12,-38);const stopBefore=g.parkSave.stop;head(0,1);press('KeyW');until(()=>g.washing,600);keys.clear();
const washStart=n=0;until(()=>{n++;return !g.washing},400);const washTime=n/120;until(()=>!airborne&&p.vy===0,300);ticks(10);
assert(g.aboard(p,H.near)&&p.y===12,'washed onto the near bank '+JSON.stringify(p));
log.push('a fall into the chute washes back to the start bank in '+washTime.toFixed(2)+' s, no reset');
// v0.31 chute: rafts climb the roller feed, cross the flat and leave under the outlet
// housing. All lanes flow east. A rider is stopped at the housing face; the raft slips on
// beneath it and the fall washes him back. Nobody rides, walks, slides or dives through.
const F=C.feed,FL=C.flat,OUT=C.outlet,healthy=()=>health===maxHealth;
assert(FL.x1-FL.x0>=19&&F.x1-F.x0===6.5);
for(const r of C.rafts){
  assert(r.radius&&inBounds(r,r.x+1,r.z)&&!inBounds(r,r.x+1.3,r.z+1.3),'round footprint');
}
for(const L of C.lanes){
  const r=C.rafts.find(q=>q.lane===L),x0=r.x;ticks(30);assert(r.x>x0,'lane flows east');
  until(()=>Math.abs(r.x-O+112)<.05,4000);at(r.x-O,12,L.z);let lo=1e9,hi=-1e9;
  until(()=>{lo=Math.min(lo,p.x-O);hi=Math.max(hi,p.x-O);return g.washing},1500);
  assert(lo>FL.x0&&hi<OUT.x0&&r.x-O>OUT.x0,'rode under the housing '+lo+' '+hi);
  until(()=>!g.washing,400);until(()=>!airborne,300);ticks(10);assert(g.aboard(p,H.near),'outlet wash ends on the near bank');
}
log.push('rafts climb the rollers and flow east in all lanes; riders stop at the outlet housing and wash back to the near bank');
// Walking, sliding (Ctrl held while running) and diving (Ctrl in the air) east off a raft
// all meet the housing face: never past it, and the fall washes back.
const outletTries={walk:[],slide:['ControlLeft'],dive:null,chain:'chain'};
for(const [name,how] of Object.entries(outletTries)){
  const r=C.rafts.find(q=>q.lane===C.lanes[1]);until(()=>Math.abs(r.x-O+108.5)<.05,4000);at(r.x-O,12,r.z);
  let washed=false,hi=-1e9;const tk=ticks;ticks=m=>{while(m-->0){tk(1);if(g.washing)washed=true;else hi=Math.max(hi,p.x-O)}};
  head(1,0);press('KeyW');
  if(how==='chain')chain(['KeyW']);
  else if(how===null){ticks(20);tap('Space');ticks(12);tap('ControlLeft')}
  else for(const k of how)press(k);
  until(()=>washed,1500);ticks=tk;keys.clear();
  assert(hi<OUT.x0+.05,name+' reached under the housing '+hi);
  until(()=>!g.washing,400);until(()=>!airborne,300);ticks(10);assert(g.aboard(p,H.near),name+' ends on the near bank');
}
// Swimming in front of the slots is the chute water: washed back at once.
at(-104.6,10.6,-31.5);until(()=>g.washing,60);assert(g.washing&&!g.washing.kick);until(()=>!g.washing,400);until(()=>!airborne,300);ticks(10);
assert(g.aboard(p,H.near)&&healthy(),'swim wash');
log.push('outlet: walking, sliding, diving and a full chain off a raft all stop at the housing face (clearance '+(H.housing.h-H.housing.thickness-C.top).toFixed(2)+' over the rafts), and a swimmer washes back');
// 6. Take the cable from the reel. Its length holds Joelbot back gently: no snap, no wander.
goTo(g.reel.x-O,g.reel.z+1.2,.5);assert.match(g.objective(p)[0],/E · Take the cable/);tap('KeyE');ticks(5);
assert(g.carrying==='plug'&&g.rope.length===41);
steer(-75,1,()=>g.taut,2400);
let far=0;press('KeyW');for(let i=0;i<240;i++){head(O-75-p.x,1-p.z);ticks(1);far=Math.max(far,Math.hypot(p.x-g.reel.x,p.z-g.reel.z,p.y+.8-12.82))}keys.clear();ticks(10);
assert(far<=g.cableLength+.05&&g.carrying==='plug','cable length '+far);assert.match(g.objective(p)[0],/Cable taut/);
log.push('cable: taken from the reel, held to its '+g.cableLength+' length on the trail ('+far.toFixed(2)+')');
// E away from the outlet lets go: the cable reels home. A recover does the same.
tap('KeyE');ticks(5);assert(g.carrying===null&&g.rope.length===0);
goTo(-104,0);goTo(-104,-20);goTo(g.reel.x-O,g.reel.z+1.2,.5);tap('KeyE');ticks(5);assert.equal(g.carrying,'plug');
pauseGame();document.querySelector('#recover').onclick();ticks(30);assert(g.carrying===null&&g.rope.length===0&&!g.connected);
goTo(g.reel.x-O,g.reel.z+1.2,.5);tap('KeyE');ticks(5);assert.equal(g.carrying,'plug');
// The rollers are raft-only. Walking off the near bank onto them, dropping onto a raft
// still climbing, stepping in from the far bank and hopping the railing all kick
// Joelbot back to the near bank at the crossing, cable in hand, no damage.
function kicked(label,carry='plug'){
  const hp=health;until(()=>g.washing,900);assert(g.washing?.kick,label+' not kicked '+JSON.stringify(p));
  assert.match(g.objective(p)[0],/Rollers are raft-only/);n=0;
  until(()=>{n++;return !g.washing},400);keys.clear();until(()=>!airborne&&p.vy===0,300);ticks(10);
  assert(g.aboard(p,H.near)&&Math.abs(p.x-O-FL.x0-2)<1.2&&health===hp&&g.carrying===carry,label+' landing '+JSON.stringify({p,health,maxHealth,c:g.carrying,near:g.aboard(p,H.near)}));
  return n/120;
}
// v0.31.2: carrying allows one ground jump (0.96 high), so with the cable in hand the 1.0
// railing stops a walk, a jump and a jump with a second Space: the rollers are out of
// reach while carrying. Empty-handed, a double jump clears it and is kicked back.
goTo(F.x0+4.4,-25.4,.3);head(0,-1);press('KeyW');ticks(40);assert(p.z> -26.9&&!g.washing,'railing stops a walk');
press('Space');ticks(30);release('Space');until(()=>!airborne,300);ticks(20);assert(p.z> -26.9&&!g.washing&&p.y===12,'railing stops a single carried jump');
tap('Space');ticks(14);tap('Space');until(()=>!airborne,300);ticks(20);assert(p.z> -26.9&&!g.washing&&p.y===12&&g.carrying==='plug','railing stops a carried jump plus air Space');
keys.clear();tap('KeyE');ticks(5);assert(g.carrying===null,'cable reeled home');
goTo(F.x0+4.4,-25.4,.3);head(0,-1);press('KeyW');ticks(20);tap('Space');ticks(14);tap('Space');const rollerTime=kicked('empty-handed double jump over the railing',null);
goTo(g.reel.x-O,g.reel.z+1.2,.5);tap('KeyE');ticks(5);assert.equal(g.carrying,'plug');
{const r=C.rafts.find(q=>q.lane===C.lanes[0]);until(()=>Math.abs(r.x-O-F.x0-3)<.05,4000);at(r.x-O,13.2,r.z)}kicked('climbing raft');
keys.clear();tap('KeyE');ticks(5);at(F.x0+3,12,-37.4);head(0,1);press('KeyW');ticks(30);tap('Space');ticks(14);tap('Space');kicked('from the far bank (empty-handed)',null);
goTo(-112,-24,.5);goTo(g.reel.x-O,g.reel.z+1.2,.5);tap('KeyE');ticks(5);assert.equal(g.carrying,'plug');
log.push('rollers: with the cable (one ground jump) the 1.0 bank railing stops a walk, a jump and a jump plus air Space; an empty-handed double jump over it, dropping onto a climbing raft with the cable and coming in empty-handed from the far bank all kick back to the near bank at the crossing in '+rollerTime.toFixed(2)+' s, cable kept when carried, no damage');
// The carrying chain can't jump the whole chute in one go.
at(-112,12,-26.6);g.carrying='plug';tap('KeyE');ticks(3);
goTo(g.reel.x-O,g.reel.z+1.2,.5);tap('KeyE');ticks(5);goTo(-112,-26.4,.4);head(0,-1);press('KeyW');ticks(4);chain(['KeyW']);
assert(!g.aboard(p,H.far),'one chain carried the cable over the whole chute');until(()=>!g.washing,600);ticks(30);
// 7. Raft to raft with the cable: wait for each lane's raft to line up, then hop.
const inside=r=>{const x=r.x-O;return !r.broken&&x>FL.x0+1.6&&x<FL.x1-2.5};
function hop(i){
  const lane=C.lanes[i];let r=null;
  // Like a player: walk along the raft underfoot toward the next lane's nearest raft, and
  // hop once it is within reach. From the bank, just wait for one to come by.
  const under=C.rafts.find(q=>!q.broken&&g.aboard(p,q));
  if(i<3)until(()=>{
    if(g.washing)return true;
    const next=C.rafts.filter(q=>q.lane===lane&&inside(q)).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
    if(next&&Math.abs(next.x+lane.v*.3-p.x)<(under?1.3:.6))return r=next;
    if(under&&next){const goal=Math.max(under.x-1.2,Math.min(under.x+1.2,next.x));head(goal-p.x,0);if(Math.abs(goal-p.x)>.25)press('KeyW');else release('KeyW')}
    return false;
  },3000);
  keys.clear();
  if(g.washing||i<3&&!r)return false;
  const goal=()=>i<3?{x:r.x,z:lane.z}:{x:p.x,z:-38.5};
  press('KeyW');tap('Space');let k=0;
  until(()=>{k++;const t=goal(),dx=t.x-p.x,dz=t.z-p.z;head(dx,dz);
    if(Math.hypot(dx,dz)<.35)release('KeyW');else if(Math.hypot(dx,dz)>.8)press('KeyW');
    return g.washing||k>20&&!airborne&&p.vy===0},900);
  keys.clear();if(g.washing)return false;ticks(6);
  return i<3?g.aboard(p,r):g.aboard(p,H.far);
}
let tries=0,crossTime=0;
for(;;tries++){
  assert(tries<6,'no crossing in 6 tries');
  if(g.carrying!=='plug'){goTo(g.reel.x-O,g.reel.z+1.2,.5);tap('KeyE');ticks(5)}
  goTo(-112,-26.3,.4);const t0=n=0;const tk=ticks;ticks=m=>{n+=m;tk(m)};
  const ok=hop(0)&&hop(1)&&hop(2)&&hop(3);ticks=tk;
  if(ok){crossTime=n/120;break}
  until(()=>!g.washing,600);until(()=>!airborne,300);ticks(30);
}
assert(g.carrying==='plug'&&g.aboard(p,H.far),'crossed with the cable');
log.push('chute crossed raft to raft with the cable in '+crossTime.toFixed(1)+' s ('+tries+' wash-backs first)');
// 8. Plug in on the far bank: the lift is powered, the far bank becomes a checkpoint.
goTo(-116.5,-42.4,.5);assert.match(g.objective(p)[0],/E · Plug in/);tap('KeyE');ticks(5);
assert(g.connected&&!g.carrying&&JSON.parse(saves.get(key)).cable===true);
until(()=>!g.notice,600);ticks(5);assert.equal(g.parkSave.stop,'outlet');assert.match(g.objective(p)[0],/Lift powered/);
log.push('cable plugged in on the far bank: saved, lift powered, far bank checkpoint');
// The grates at each end stand past every chain: nothing walks along them to skip the chute.
for(const [x,z,dx,dz] of [[-101.2,-26.4,1,-1],[-101.2,-36.6,1,1],[F.x0+1.2,-26.4,-1,-1],[F.x0+1.2,-36.6,-1,1],[-104.6,-26.4,1,-1]]){
  at(x,12,z);head(dx,dz);press('KeyW');ticks(4);let topGround=0;const tk=ticks;
  ticks=m=>{while(m-->0){tk(1);if(!airborne&&p.vy===0)topGround=Math.max(topGround,p.y)}};chain(['KeyW']);ticks=tk;
  assert(topGround<17,'stood on a grate '+topGround);until(()=>!g.washing,600);ticks(20);
}
log.push('no chain stands on either grate or the outlet housing');
at(-110,12,-40);
// 6. Ride the lift up and step onto the upper terrace; the lift goes home after.
goTo(-112,-47,.4);until(()=>lift.h===22,600);assert(p.y===22);
// Standing on the seam at the terrace edge doesn't hold the lift or pull you down with it.
goTo(-112,-49.08,.06);until(()=>lift.h===12,900);assert(p.y===22&&g.aboard(p,H.terrace),'seam '+JSON.stringify(p));
head(0,-1);press('KeyW');until(()=>p.z< -51,300);keys.clear();ticks(10);assert.equal(g.parkSave.stop,'terrace');
log.push('lift: rises when stood on, comes home after being left at the top, terrace edge seam safe');
assert.match(g.objective(p)[0],/Gondola needs a battery · Reed pool/);
// Reload at the terrace keeps the cable plugged in and spawns on the terrace.
{const c=createGreybox();c.parkSave.load();assert(c.parkSave.stop==='terrace'&&c.connected&&c.rope.length===41);}
g.parkSave.load();pauseGame();document.querySelector('#recover').onclick();ticks(60);assert(g.aboard(p,H.terrace)&&g.connected);
// A fall off the terrace returns to it.
steer(-130,-57,()=>p.y<15,900);until(()=>g.aboard(p,H.terrace)&&p.vy===0,900);keys.clear();
log.push('terrace: checkpoint, reload and fall recovery');
// 10. Reed pool and gondola. Wrong order first: the pad does nothing without the battery.
const R=H.reeds,ST=H.station,cell=g.cell;
goTo(-117.5,-51,.4);ticks(120);assert(ST.car.z===ST.start&&g.aboard(p,ST.pad));assert.match(g.objective(p)[0],/Gondola needs a battery/);
// Swimming in is fine without the battery: no zap, hop out onto the island.
// Swim round the stones' west side; their sides stop a swimmer.
goTo(-120,-64);steer(-120,R.isle.z,()=>(flight==='float'||flight==='submerged')&&Math.hypot(O-120-p.x,R.isle.z-p.z)<.8,2200);assert(!g.zapping,'no zap without the battery');
press('KeyW');until(()=>{head(R.isle.x-p.x,R.isle.z-p.z);if((flight==='float')&&!airborne)tap('Space');return g.aboard(p,R.isle)},1200);keys.clear();ticks(20);
assert(g.aboard(p,R.isle),'swam out to the island');
log.push('reed pool: swim in without the battery, hop out onto the pedestal island');
// Pick up the battery; a nearby fall returns Joelbot to the island.
goTo(R.pedestal.x-O,R.pedestal.z+.9,.3);assert.match(g.objective(p)[0],/E · Pick up the battery/);tap('KeyE');ticks(60);
assert.equal(g.carrying,'battery');const hearts=health;
head(1,0);press('KeyW');until(()=>g.zapping,300);keys.clear();n=0;
until(()=>{n++;return !g.zapping},300);const zapTime=n/120;until(()=>!airborne&&p.vy===0,300);ticks(10);
assert(g.aboard(p,R.isle)&&g.carrying===null&&health===hearts,'zap lands on the nearest island '+JSON.stringify(p));
until(()=>!g.toss,120);assert(cell.battery.x===R.pedestal.x&&cell.battery.z===R.pedestal.z&&!cell.installed,'battery tossed home');
assert.match(g.objective(p)[0],/Zap/);
log.push('battery into the water: zapped back to the island in '+zapTime.toFixed(2)+' s, battery home, no health lost');
// Hop the stones out (no battery: a quick check of the dry route), pick up, hop back.
function hopTo(cur,nxt){
  // Use the unguarded side of each island instead of walking through the patrol.
  if(cur===R.islands[0])goTo(cur.x-O+1.45,cur.z,.25);
  if(cur===R.islands[1])goTo(cur.x-O-1.45,cur.z,.25);
  const dx=nxt.x-cur.x,dz=nxt.z-cur.z,L=Math.hypot(dx,dz),r=cur.radius||0;
  goTo(cur.x-O+dx/L*Math.max(0,r-.75),cur.z+dz/L*Math.max(0,r-.75),.2);
  press('KeyW');head(dx,dz);ticks(3);tap('Space');let k=0;
  // Near the target, brake in the air with the back key, as a player would.
  until(()=>{k++;head(nxt.x-p.x,nxt.z-p.z);const near=Math.hypot(nxt.x-p.x,nxt.z-p.z),fast=Math.hypot(p.vx,p.vz)>1.2;
    if(near<1.3){release('KeyW');if(fast)press('KeyS');else release('KeyS')}
    return g.zapping||k>20&&!airborne&&p.vy===0},600);
  keys.clear();ticks(60);
  if(nxt.h)assert(g.aboard(p,nxt),'missed jump '+JSON.stringify([cur,nxt,p]));
}
pauseGame();document.querySelector('#recover').onclick();ticks(20);assert(g.aboard(p,H.terrace));
const route=[{x:O-110.5,z:-64.4},...R.route];
for(let i=0;i<route.length-1;i++){hopTo(route[i],route[i+1]);assert(g.aboard(p,route[i+1]===route[0]?H.terrace:route[i+1]),'stone out '+i+' '+JSON.stringify(p))}
goTo(R.pedestal.x-O,R.pedestal.z+.9,.3);tap('KeyE');ticks(60);assert.equal(g.carrying,'battery');
for(let i=route.length-1;i>1;i--){hopTo(route[i],route[i-1]);assert(!g.zapping&&g.aboard(p,route[i-1]),'stone back '+i+' '+JSON.stringify(p))}
hopTo(route[1],{x:O-110.5,z:-62.6});assert(!g.zapping&&g.aboard(p,H.terrace)&&g.carrying==='battery','dry back on the terrace');
log.push('stones: out and back dry with the battery (carried jumps)');
// A reset with the battery in hand puts it back on its pedestal.
pauseGame();document.querySelector('#recover').onclick();ticks(30);
assert(g.carrying===null&&cell.battery.x===R.pedestal.x&&!cell.installed,'recover sends the battery home');
// Fetch it again the quick way (teleport to the island), seat it at the station.
at(R.pedestal.x-O,22,R.pedestal.z+.9);tap('KeyE');ticks(60);assert.equal(g.carrying,'battery');
at(-104,22,-57);goTo(ST.seat.x-O,ST.seat.z-1.6,.4);assert.match(g.objective(p)[0],/E · Seat the battery/);tap('KeyE');ticks(80);
assert(cell.installed&&g.carrying===null&&JSON.parse(saves.get(key)).gondola===true,'battery seated and saved');
until(()=>!g.notice,600);assert.match(g.objective(p)[0],/Gondola powered/);
// Board under normal control and walk off toward the pump.
goTo(-117.5,-46,.3);until(()=>ST.car.z===ST.end,1800);
assert(g.aboard(p,ST.car)&&p.y===22&&!g.transit);
goTo(ST.endX-O,ST.end+6,.4);assert(g.aboard(p,ST.overlook)&&g.parkSave.stop==='overlook');
{const c=createGreybox();c.parkSave.load();const q={};c.reset(q,true);assert(c.cell.installed&&c.connected&&q.z===ST.end+6&&c.hillside.station.car.z===ST.end)}
goTo(g.valves[0].x-O,g.valves[0].z-1,.4);tap('KeyF');until(()=>g.pumps===1,120);
goTo(g.palm.pad.x-O,g.palm.pad.z-5,.4);angle=targetAngle=0;press('KeyS');until(()=>g.sliding,600);keys.clear();
until(()=>!g.sliding&&flight==='float',2000);assert(g.waterAt(p)===g.runout);
angle=targetAngle=0;press('KeyW');until(()=>{if((flight==='float'||g.waterAt(p)===g.runout)&&!airborne)tap('Space');return p.y===8&&!airborne&&flight!=='float'},900);keys.clear();ticks(30);
assert.equal(g.parkSave.stop,'hub');log.push('full flow: level gondola to the pump, spin, slide to the runout, hop out to the hub');
// 7. One-way drops to the pump deck: no chain climbs from the ledge back to the terrace,
// so the terrace stays out of reach without the powered lift.
at(-104,22,-60);goTo(-100,-60,.6);steer(-92,-60,()=>p.y===16.4&&!airborne);assert(g.aboard(p,H.ledge));
let fell=0;
for(const dz of [-62,-60,-58]){
  at(-99,16.4,dz);head(-1,0);press('KeyW');ticks(10);
  // Watch every frame: a fall-and-respawn also ends on the terrace, a climb never dips.
  let low=99,top=0;const t0=ticks;ticks=n=>{while(n-->0){t0(1);low=Math.min(low,p.y);if(p.x-O< -100&&low>=0)top=Math.max(top,p.y)}};
  chain(['KeyW']);ticks=t0;
  assert(low<0||!g.aboard(p,H.terrace),'ledge chain reached the terrace '+JSON.stringify({p,low,top}));
  assert(top<22,'chain rose over the terrace edge '+top);if(low<0)fell++;
}
at(-82,12,-58);head(-1,0);press('KeyW');ticks(6);chain(['KeyW']);
log.push('drops: terrace to ledge 5.6, ledge to landing 4.4; 3 chains from the ledge never reach the terrace ('+fell+' overshot and recovered)');
at(-92,16.4,-60);steer(-68,-60,()=>p.x-O> -75&&p.y===12);
// 9. Saves: v0.27 and v0.28 saves migrate, the powered stops need the cable, erase clears it.
for(const [raw,stop,cable,gondola=false] of [[{stop:'palm',pumps:1},'palm',false],[{stop:'terrace',pumps:0},'meadow',false],
  [{stop:'terrace',pumps:0,battery:true},'terrace',true],[{stop:'meadow',pumps:0,battery:true},'meadow',true],
  [{stop:'meadow',pumps:0,battery:false},'meadow',false],[{stop:'outlet',pumps:1,cable:true},'outlet',true],
  [{stop:'outlet',pumps:0},'meadow',false],['hub','hub',false],
  [{stop:'terrace',pumps:0,cable:true},'terrace',true,false],[{stop:'terrace',pumps:0,cable:true,gondola:true},'terrace',true,true],[{stop:'meadow',pumps:0,gondola:true},'meadow',false,false]]){
  const text=typeof raw==='string'?raw:JSON.stringify(raw);
  saves.set(key,text);const c=createGreybox();c.parkSave.load();
  assert(c.parkSave.stop===stop&&c.connected===cable&&c.rope.length===(cable?41:0)&&c.cell.installed===gondola,text);
}
pauseGame();{const b=document.querySelector('#reset');b.onclick({currentTarget:b});b.onclick({currentTarget:b});}
assert(!g.connected&&!g.cell.installed&&lift.h===12&&g.carrying===null&&g.rope.length===0&&g.pumps===0);
assert.equal(JSON.parse(saves.get(key)).cable,false);
assert.equal(saves.get('joelbot.splash.v1'),original);
change('park');change('');change('greybox');assert(demo===g);
log.push('v0.27/v0.28 saves migrate, powered stops need the cable, erase and map switching');
console.log('Lower Palm River chute and gondola passed: '+log.join('; '));
`,sandbox);
