// v0.373: no falling through sloped terrain or thin stair flights when jumping or dashing into them.
// Real key inputs from placed starts. A body is "embedded" when it overlaps a solid, non-one-way
// platform below that platform's local top; that is the state that used to end in a fall-through.
// Covers: the staff switchback low flight (0.4 slab, 12 -> 15.33) from both faces and from beneath,
// ordinary and fast ascent/descent, the flight-to-landing seam, the Palm trail hillside and guest
// steps at airborne speeds, and walking under the raised flights where the headroom is real.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={saves,localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=greybox'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));return controls.get(q)};
vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
function ticks(n){while(n-->0)step(1/120)}
function tap(k){press(k);release(k)}
function head(dx,dz){angle=targetAngle=Math.atan2(-dx,-dz)}
const p=player,g=greybox,O=g.origin,S=g.staff,H=g.hillside;
reset('greybox');assert(demo===g);
const E=S.stairs[0],W=S.stairs[2],landing=S.stairs[1];
// Semantics: a thin flight's underside follows its surface; terrain keeps its solid base.
assert(E.flight&&W.flight&&Math.abs(E.thickness-.4)<1e-9);
assert(Math.abs(undersideAt(E,E.x,1.3)-11.6)<.001,'low end of the staff flight is a 0.4 slab on the ground');
assert(Math.abs(undersideAt(E,E.x,6.2)-14.93)<.001);
assert.equal(undersideAt(H.slope,H.slope.x,-15),H.slope.h-H.slope.thickness);
function embedded(){
  for(const b of platforms){
    if(b.oneWay||b.radius||b.broken||b.car!==undefined||!inBounds(b,p.x,p.z,0))continue;
    const top=b.topAt?b.topAt(p.x,p.z):b.h;
    if(!Number.isFinite(top))continue;
    if(p.y<top-.08&&p.y+1>undersideAt(b,p.x,p.z)+.02)return b;
  }
  return null;
}
const moves={walk:[],jump:[[0,'Space']],double:[[0,'Space'],[16,'Space']],dash:[[0,'Space'],[14,'Dash']],
  doubleDash:[[0,'Space'],[16,'Space'],[30,'Dash']],late:[[0,'Space'],[40,'Space']]};
function run(x,y,z,dx,dz,move,sprint,runup){
  reset('greybox');keys.clear();
  Object.assign(p,{x:O+x,y,z,vx:0,vy:0,vz:0});flight='ordinary';airborne=false;ticks(3);
  head(dx,dz);press('KeyW');if(sprint)press('ShiftLeft');ticks(runup);
  const r={embedded:null,lowest:p.y,respawned:false};
  for(let i=0;i<480;i++){
    for(const [t,k] of moves[move])if(t===i){
      if(k==='Dash'){if(sprint){release('ShiftLeft');ticks(1)}tap('ShiftLeft');if(sprint)press('ShiftLeft')}else tap(k);
    }
    head(dx,dz);const before=p.z;ticks(1);
    if(Math.abs(p.z-before)>3)r.respawned=true;
    const e=embedded();if(e&&!r.embedded)r.embedded=e;
    r.lowest=Math.min(r.lowest,p.y);
    if(i>60&&!airborne)break;
  }
  keys.clear();ticks(30);
  for(let i=0;i<600&&airborne;i++){ticks(1);const e=embedded();if(e&&!r.embedded)r.embedded=e;r.lowest=Math.min(r.lowest,p.y)}
  r.x=p.x-O;r.y=p.y;r.z=p.z;return r;
}
const runups=[2,10,24],every=(f)=>{for(const move of Object.keys(moves))for(const sprint of [false,true])for(const runup of runups)f(move,sprint,runup)};
const log=[];
// 1. Side approaches into the low flight: from the meadow under the W flight, at both heights, and
//    from beneath the flight's own high end. Never inside the slab, never below the meadow.
for(const [label,x,z,dx] of [['west face low',-133.4,3.6,1],['west face mid',-133.4,5.2,1],['from beneath',-128.9,4.4,-1]]){
  every((move,sprint,runup)=>{
    const r=run(x,12,z,dx,0,move,sprint,runup),tag=[label,move,sprint,runup,r.x.toFixed(2),r.y.toFixed(2),r.z.toFixed(2)].join(' ');
    assert(!r.respawned&&r.lowest>=12-1e-6,'fell below the meadow '+tag);
    assert(!r.embedded,'inside '+r.embedded?.kind+' '+tag);
    const onE=Math.abs(r.y-E.topAt(O+r.x,r.z))<.02&&inBounds(E,O+r.x,r.z);
    assert(Math.abs(r.y-12)<.01||onE||r.y>=15.32,'ends on the meadow or on the stairs '+tag);
  });
}
log.push('switchback low flight: 108 side and beneath approaches, no entry, no fall');
// A late double jump used to snap the feet 0.039 higher than the overhead
// flight permits and leave Joelbot unable to move in any direction.
{
  const r=run(-133.4,12,5.2,1,0,'late',false,2);
  assert(!r.embedded&&Math.abs(r.y-12)<.01,'falls back to the meadow at the tight joint');
  head(-1,0);press('KeyW');ticks(45);keys.clear();
  assert(p.x-O<r.x-1&&Math.abs(p.y-12)<.01,'can walk away from the switchback joint');
}
// 2. Ordinary and fast ascent from the foot: always ends on the flight or above, never back under it.
every((move,sprint,runup)=>{
  const r=run(-130,12,-.8,0,1,move,sprint,runup),tag=[move,sprint,runup,r.y.toFixed(2),r.z.toFixed(2)].join(' ');
  assert(!r.embedded&&!r.respawned,'ascent '+tag);
  if(r.z>1.6)assert(r.y>12.15&&Math.abs(r.y-E.topAt(O-130,r.z))<.02,'ascent stays on the flight '+tag);
});
// Walking speed climbs the whole flight onto the landing; descent walks back down flush.
reset('greybox');keys.clear();Object.assign(p,{x:O-130,y:12,z:-.8,vx:0,vy:0,vz:0});ticks(3);
head(0,1);press('KeyW');for(let i=0;i<500&&p.z<7.6;i++){ticks(1);assert(!embedded(),'walk up '+p.y+' '+p.z)}
keys.clear();ticks(20);assert(Math.abs(p.y-landing.h)<.01&&p.z>6.6,'walked onto the 15.33 landing '+p.y+' '+p.z);
press('ShiftLeft');head(0,-1);press('KeyW');let maxGap=0;
for(let i=0;i<500&&p.z>0;i++){ticks(1);assert(!embedded(),'run down '+p.y+' '+p.z);if(!airborne&&p.z>1.6&&p.z<6.2)maxGap=Math.max(maxGap,Math.abs(p.y-E.topAt(p.x,p.z)))}
keys.clear();ticks(30);assert(Math.abs(p.y-12)<.01&&maxGap<.02,'sprinted down flush '+maxGap);
log.push('ascent: 36 walk/jump/dash/double starts stay on the flight; walk up to the landing; sprint down flush');
// 3. Flight-to-landing seam: jumping and dashing up across the seam lands on the landing or flight.
every((move,sprint,runup)=>{
  const r=run(-130,E.topAt(O-130,4.2),4.2,0,1,move,sprint,runup),tag=[move,sprint,runup,r.y.toFixed(2),r.z.toFixed(2)].join(' ');
  assert(!r.embedded&&!r.respawned&&r.lowest>=12,'seam '+tag);
  // Past the landing's far edge the tower floor is the meadow again.
  assert(r.z>landing.z+landing.d/2+.16?Math.abs(r.y-12)<.01:r.y>=E.topAt(O-130,4.2)-.01,'seam keeps height '+tag);
});
log.push('flight-to-landing seam: 36 crossings');
// 4. Real hillside: the Palm trail slope (8 -> 12) and the guest steps up from the trail.
for(const [label,x,y,z,dx,dz,lo] of [['palm slope',H.slope.x-O,8,-8,0,-1,8],['palm slope side run',H.slope.x-O-2.5,8,-7,.2,-1,8],['guest steps',-106.5,8,-.5,-1,0,8]]){
  every((move,sprint,runup)=>{
    const r=run(x,y,z,dx,dz,move,sprint,runup),tag=[label,move,sprint,runup,r.x.toFixed(2),r.y.toFixed(2),r.z.toFixed(2)].join(' ');
    assert(!r.respawned&&r.lowest>=lo-1e-6,'fell through '+tag);
    assert(!r.embedded,'inside '+r.embedded?.kind+' '+tag);
  });
}
log.push('hillside: 108 jump/dash/double runs up the Palm slope and guest steps, none sink or respawn');
// 5. Travel below a legitimate raised structure: the meadow under the upper W flight stays open,
//    and under the low flight walking stops where its real underside meets head height.
reset('greybox');keys.clear();Object.assign(p,{x:O-132.7,y:12,z:-.6,vx:0,vy:0,vz:0});ticks(3);
head(0,1);press('KeyW');for(let i=0;i<400&&p.z<6;i++)ticks(1);keys.clear();ticks(10);
assert(p.z>=6&&Math.abs(p.y-12)<.01,'walks under the W flight '+p.z);
reset('greybox');keys.clear();Object.assign(p,{x:O-130,y:12,z:8.6,vx:0,vy:0,vz:0});ticks(3);
head(0,-1);press('KeyW');for(let i=0;i<400;i++)ticks(1);keys.clear();ticks(10);
assert(Math.abs(p.y-12)<.01&&p.z>3&&p.z<4,'stops under the low flight where the headroom ends '+p.z);
log.push('headroom: open under the upper flight, a solid underside under the low flight');
console.log(log.join('\\n'));
`,sandbox);
