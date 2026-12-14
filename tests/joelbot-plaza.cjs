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
  else if(local.z<C.seam-.2)kind='gap';
  else if(opening)kind='opening';
  else if(local.z>=g.bay.z0-.2&&local.z<=g.bay.z1+2&&local.x<-44){kind='bay';assert(p.y===8&&low>=8-1e-9&&local.x>=g.bay.x0-.3&&g.inPlaza(p)&&!g.bay.inWall(local.x,local.z),'bay rim, stopped by the bay wall '+JSON.stringify(p))}
  else if(p.y>8.1)kind='kids';
  else{kind='berm';assert(r<=R+.2&&r>R-1.2&&p.y===8&&low>=8-1e-9,'berm '+i+' '+JSON.stringify([p,r,low]));worst=Math.max(worst,r-R)}
  outcome[kind]++;
}
assert(outcome.berm>=8&&outcome.berm+outcome.opening+outcome.gap+outcome.pool+outcome.kids+outcome.bay===24,'berm hits '+JSON.stringify(outcome));
log.push('round edge, 24 sprints: '+JSON.stringify(outcome)+', furthest '+worst.toFixed(2)+' past radius');
// Strong chains into the berm at four points stay inside.
for(const a of [.3,1.9,2.6,3.5]){
  const dx=Math.cos(a),dz=Math.sin(a);at(C.x+dx*(R-3),8,C.z+dz*(R-3));head(dx,dz);
  press('KeyW');tap('Space');ticks(14);tap('Space');ticks(14);tap('ShiftLeft');ticks(8);tap('Space');ticks(10);tap('KeyF');ticks(60);
  keys.clear();until(()=>!airborne,1200);ticks(10);
  assert(rOf(p)<=R+.2&&p.y>=8,'berm chain '+a+' '+JSON.stringify(p));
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
const across=timed([0,74],0,-1,()=>p.z< -20);
const westEast=timed([-56,1],104.5/Math.hypot(104.5,8),8/Math.hypot(104.5,8),()=>p.x-O>48.5);
const walk1=timed([0,20],0,-1,()=>p.z<10);const speed=10/walk1;
log.push('arrival to seam '+across.toFixed(1)+' s, west mouth to east mouth '+westEast.toFixed(1)+' s, perimeter loop ~'+(2*Math.PI*g.npcLoop.r/speed).toFixed(0)+' s at '+speed.toFixed(1)+' u/s');
// 3. Wave pool: walk in down the beach, swim, out by the beach, and hop out at a paved edge.
const w=g.pools.wave,[bx,bz]=w.beach;
at(w.cx+bx*(w.r+2),8,w.cz+bz*(w.r+2));head(-bx,-bz);press('KeyW');until(()=>flight==='float',900);ticks(120);keys.clear();
assert(g.waterAt(p)===g.wave,'walked into the wave pool');
head(bx,bz);press('KeyW');until(()=>{if(flight==='float'&&!airborne)tap('Space');return flight!=='float'&&!airborne&&!g.waterAt(p)},1200);keys.clear();ticks(20);
assert(rOf({x:p.x,z:p.z})<R&&p.y>=7.4,'beach exit '+JSON.stringify(p));
at(w.cx,7.4,w.cz);until(()=>flight==='float',300);head(0,-1);press('KeyW');until(()=>{if(flight==='float'&&!airborne)tap('Space');return p.y===8&&!airborne&&flight!=='float'},1200);keys.clear();
assert(g.aboard(p,g.plaza),'paved hop-out');
log.push('wave pool: walk in by the beach, out by the beach or a paved hop');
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
