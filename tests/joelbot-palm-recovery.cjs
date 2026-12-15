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
const H=g.hillside,C=H.chute,R=H.reeds,hp=health;
at(g.reel.x-O,12,g.reel.z+1.2);tap('KeyE');ticks(5);
assert(g.carrying==='plug');
const slack=g.cableLength-Math.hypot(g.reel.x-g.outlet.x,g.reel.z-g.outlet.z);
assert(slack>.3&&slack<1);
function orbit(){
  angle=targetAngle=.61;pitch=targetPitch=.24;
  rotateView(-90,45);ticks(32);
  assert(angle>1.08&&pitch>.39&&Math.abs(targetAngle-1.15)<.001);
}
for(const {z} of C.lanes)for(const start of [-116,-110]){
  at(start,11.3,z);assert(g.washing?.tether&&!g.transit);
  orbit();
  press('KeyQ');ticks(8);release('KeyQ');assert(targetAngle>1.27);
  press('KeyE');ticks(8);release('KeyE');assert(Math.abs(targetAngle-1.15)<.001);
  assert(p.x<O+start-1&&p.y<C.surface);
  const drift=p.x;
  tap('KeyE');assert(g.carrying==='plug','no dropping a plug during recovery');
  let peak=0;
  while(g.washing){
    ticks(1);peak=Math.max(peak,p.y);
    assert(p.x>O+C.outlet.x1);
    assert(Math.hypot(p.x-g.reel.x,p.z-g.reel.z,p.y-g.reel.y)<g.cableLength+.05);
  }
  assert(Math.abs(p.x-g.reel.x)<Math.abs(drift-g.reel.x)&&peak>13&&g.aboard(p,H.near));
  assert(Math.abs(angle-1.15)<.001&&g.carrying==='plug'&&health===hp);
  const tip=g.rope.at(-1);assert(Math.hypot(tip.x-p.x,tip.z-p.z)<.01);
}
at(-116.5,12,-43.4);tap('KeyE');ticks(30);
assert(g.connected&&Math.abs(g.slack-slack)<.02,'only a little slack at outlet');
console.log('All lanes, downstream drift, camera, pullback, retry, socket slack',g.slack);
for(const [x,z,target] of [[-107,-65.4,H.terrace],[-108.8,-67.8,R.stones[0]],[-112.6,-73,R.stones[2]],[-110,-78.3,R.islands[0]],[-108.8,-107.8,R.isle]]){
  at(R.pedestal.x-O,22,R.pedestal.z+.9);tap('KeyE');ticks(60);assert.equal(g.carrying,'battery');
  at(x,21.7,z);assert(g.zapping&&!g.transit);orbit();
  const b=g.cell.battery,first=b.x;
  assert(g.zap>.8&&b.y+.56<R.water.surface,'cell dipped under the surface');
  ticks(4);assert(Math.abs(first-b.x)>.01,'cell shaking');
  ticks(34);assert(b.y>22&&g.toss);
  until(()=>!g.zapping,120);assert(g.aboard(p,target)&&health===hp,'nearest '+target.kind+' '+JSON.stringify(p));
  assert(b.y>25&&g.toss&&!g.carrying&&Math.abs(angle-1.15)<.001);
  until(()=>!g.toss,100);assert.deepEqual(b,R.pedestal);assert(!g.zap);
}
at(R.pedestal.x-O,22,R.pedestal.z+.9);tap('KeyE');ticks(60);at(-108,21.7,-71);
pauseGame();document.querySelector('#recover').onclick();ticks(5);
assert(!g.zapping&&!g.toss&&!g.carrying&&!g.zap&&g.connected);
assert.deepEqual(g.cell.battery,R.pedestal);
console.log('Nearest terrace, stones and island, camera, dip, shake, arc and reset passed');
`,sandbox)
