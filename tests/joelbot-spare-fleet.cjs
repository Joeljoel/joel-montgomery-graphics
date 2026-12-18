// Real greybox input with positioned starts at the unoccupied hulls.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={saves,localStorage,assert,console,document:{body:{classList:{toggle(){},remove(){},contains:()=>false}},createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=greybox',port:'8787',hostname:'127.0.0.1'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null,navigator:{}};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){},hidden:true}));return controls.get(q)};
vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','wave-spares','lazy-spares','spare-fleet','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
const g=greybox,F=g.spares,O=g.origin,p=player;
function ticks(n){while(n-->0)step(1/120)}
function tap(k){press(k);release(k)}
function load(){saves.set('joelbot.greybox-v2.splash.v1',JSON.stringify({stop:'hub',pumps:2,cable:true,gondola:true,repairs:{mask:63,cleared:true,online:true}}));g.parkSave.load();reset('greybox')}
function at(x,y,z){keys.clear();flight='ordinary';Object.assign(p,{x:O+x,y,z,vx:0,vy:0,vz:0});angle=targetAngle=0;airborne=false;ticks(6)}
const count=F.boats[0].zone.count;
assert.equal(count,7);assert.equal(F.boats.length,10);
assert.equal(new Set(F.boats.slice(0,count).map(b=>b.color)).size,count);
assert(F.boats.every((b,i)=>b.zone.active()===(i<count)));
for(let i=0;i<F.boats.length;i++){
  load();
  const b=F.boats[i],q=F.position(b,waterClock),w=i<count?g.wave:g.canopy.river;
  const npc=i<count?g.pools.wave.waves.ringAt(0,waterClock):g.canopy.ringAt(0,waterClock);
  assert(!F.nearest({x:O+npc.x,y:w.surface,z:npc.z},waterClock));
  at(q.x,w.surface-.55,q.z);ticks(8);
  assert.equal(flight,'float');assert(!F.rider);
  tap('KeyE');assert.equal(F.rider,b,'E '+i);const x=p.x;
  press('KeyD');ticks(45);release('KeyD');assert(p.x>x+.25);
  tap('ControlLeft');ticks(3);assert(b.parked&&!F.rider&&flight==='submerged');
  const parked=[b.x,b.z];
  F.tick(p,200,false);assert.deepEqual([b.x,b.z],parked);assert(b.parked);
  at(b.x,w.surface-.55,b.z);ticks(10);tap('KeyE');assert.equal(F.rider,b);
  tap('Space');ticks(5);assert(!F.rider&&b.parked);
  at(0,8,20);assert(!b.parked&&!F.rider);
  const back=F.position(b,waterClock);
  at(back.x,w.surface-.55,back.z);ticks(10);tap('KeyE');assert.equal(F.rider,b);
  reset('greybox');assert(!F.rider&&F.boats.every(a=>!a.parked&&!a.mounted));
}
// A passive current can move a resting rider. Only intent wakes them.
load();waterClock=0;
{
  const b=F.boats[count],q=F.position(b,waterClock);
  at(q.x,g.canopy.river.surface-.55,q.z);ticks(8);tap('KeyE');
  const start={x:p.x,z:p.z};
  ticks(240);assert.equal(b.doze,0);
  ticks(60);assert(b.doze>0&&b.doze<1);
  ticks(50);assert.equal(b.doze,1);
  assert(Math.hypot(p.x-start.x,p.z-start.z)>.05);
  for(const input of [stick,padMove]){
    input.x=.65;ticks(32);input.x=0;assert.equal(b.doze,0);
    ticks(350);assert.equal(b.doze,1);
  }
  tap('Space');ticks(4);assert(!F.rider&&b.parked);
}
// Follow the beach slope and the outer river bank without jumping.
for(const i of [0,count]){
  load();waterClock=i?10:0; // River exit past the bridge, clear of the abutment.
  const b=F.boats[i],q=F.position(b,waterClock),w=i?g.canopy.river:g.wave;
  at(q.x,w.surface-.55,q.z);ticks(8);tap('KeyE');
  const h=g.canopy.ringAt(.5,waterClock).h;
  const [dx,dz]=i?[Math.cos(h),-Math.sin(h)]:g.pools.wave.waveDir;
  angle=targetAngle=Math.atan2(-dx,-dz);press('KeyW');ticks(i?270:365);release('KeyW');ticks(40);
  assert(flight==='ordinary'&&p.y>w.surface&&F.rider===b);
  tap('ControlLeft');ticks(3);assert(b.parked&&!F.rider&&!b.afloat);
  tap('KeyE');assert(F.rider===b);
}
// Before the pump starts, use real jump/dive inputs at an empty tube.
function calm(offset=0){
  saves.set('joelbot.greybox-v2.splash.v1',JSON.stringify({stop:'hub',pumps:0}));
  g.parkSave.load();reset('greybox');waterClock=2;
  const q=F.position(F.boats[3],waterClock);
  at(q.x+offset,g.wave.surface-.55,q.z);ticks(24);
  assert(!g.pools.wave.waves.on()&&!F.rider);
}
calm();tap('KeyE');assert.equal(F.rider,F.boats[3]);
calm();press('Space');ticks(30);assert(airborne&&!F.rider);
ticks(78);release('Space');assert.equal(F.rider,F.boats[3]);
tap('Space');ticks(140);assert(!F.rider&&!airborne,'finish an intentional exit');
calm(1.12);press('Space');ticks(108);release('Space');assert(!F.rider,'near miss');
calm();press('Space');ticks(24);tap('ControlLeft');release('Space');ticks(55);
assert(!F.rider&&flight==='submerged','dive through');
calm(1.18);
{
  const b=F.boats[3],q=F.position(b,waterClock);
  assert.equal(F.nearest(p,waterClock),b);
  const boot={x:O+q.x+.52,z:q.z,y:q.y+.54,vy:-1};
  const land=()=>F.catchLanding(boot,waterClock,1/120,q.y+.56,true);
  g.platforms.push({x:O+q.x+.29,z:q.z,w:.13,d:2,h:g.wave.surface+2,thickness:4});
  assert(!F.nearest(p,waterClock)&&!land(),'no boarding through a wall');
  g.platforms.pop();
  boot.vy=1;assert(!land(),'rising');
  boot.vy=-1;boot.y=q.y-.25;
  assert(!F.catchLanding(boot,waterClock,1/120,q.y-.23,true),'from below');
  boot.y=q.y+.54;assert(land());assert.equal(F.rider,b);
  assert(!land()&&F.boats.filter(v=>v.mounted).length===1);
}
// A tall crest doesn't put the neighbouring swimmer out of reach.
load();waterClock=16.05;
{
  const b=F.boats[6],q=F.position(b,waterClock);
  at(q.x-1.1,g.wave.surface-.5,q.z);ticks(24);
  assert(F.position(b,waterClock).y-p.y>1.75);
  tap('KeyE');assert.equal(F.rider,b);
}
console.log('Ten spares passed. Manual boarding, jump catch, miss, wall, dive, dismount, crest, NPC exclusion, steering, rest, return and reset.');
`,sandbox);
