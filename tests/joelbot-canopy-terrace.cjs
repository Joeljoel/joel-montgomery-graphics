// v0.73 Canopy terrace (Joel's 05:52 low-walkway brief). Real inputs except placed starts.
// Unpowered: jump/double/dash/spin chains from the plaza under the lip, the Filter Works mouth porch and
// corridor, the sealed rim and Filter Works' upper interior deck never reach the terrace or ramp.
// Powered: lift to the terrace, the flat and the broad apron to the entry deck without leaving the ground at any seam. Edges: the
// upper wall, the end cap past the lift and the lip rail hold; hopping the rail lands safely on the plaza.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={saves,localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=greybox'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));return controls.get(q)};
vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
function ticks(n){while(n-->0)step(1/120)}
function until(f,max=2400){for(let i=0;i<max&&!f();i++)ticks(1);assert(f(),JSON.stringify([player,airborne,flight]))}
function tap(k){press(k);release(k)}
const p=player,g=greybox,O=g.origin,C=g.canopy,TR=C.terrace,key='joelbot.greybox-v2.splash.v1',log=[];
const pumped=JSON.stringify({stop:'hub',pumps:1,cable:true,gondola:true,repairs:{mask:63}});
const restored=JSON.stringify({stop:'hub',pumps:1,cable:true,gondola:true,repairs:{mask:63,cleared:true,online:true}});
function load(raw){saves.set(key,raw);g.parkSave.load();reset('greybox')}
function head(dx,dz){angle=targetAngle=Math.atan2(-dx,-dz)}
function at(x,y,z){keys.clear();flight='ordinary';Object.assign(p,{x:O+x,y,z,vx:0,vy:0,vz:0});angle=targetAngle=0;airborne=false;ticks(3)}
const rim=(r,a)=>[r*Math.cos(a*Math.PI/180),8+r*Math.sin(a*Math.PI/180)];
const polar=()=>[Math.hypot(p.x-O,p.z-8),Math.atan2(p.z-8,p.x-O)*180/Math.PI];
function chain(dx,dz){head(dx,dz);press('KeyW');tap('Space');ticks(14);tap('Space');ticks(14);tap('ShiftLeft');ticks(8);tap('Space');ticks(10);tap('KeyF');ticks(60);keys.clear();until(()=>!airborne||flight==='float',1200);ticks(10)}
const up=()=>p.y>19.4&&[TR,...C.bridges,C.floor].some(b=>g.aboard(p,b)); // v0.87: the court's graded apron counts too
let maxY=0;const track=f=>{maxY=0;const t=step;step=dt=>{t(dt);maxY=Math.max(maxY,p.y);if(up())throw Error('reached the terrace '+JSON.stringify(p))};try{f()}finally{step=t}};
// 1. Unpowered: no way up.
load(pumped);assert(!g.works.online);
let n=0;
for(const a of [58,48,38,28,16,4,-8,-18])for(const [r,dir] of [[44,'out'],[42.5,'tan']]){
  const [x,z]=rim(r,a),[ox,oz]=[Math.cos(a*Math.PI/180),Math.sin(a*Math.PI/180)];
  at(x,8,z);track(()=>chain(...(dir==='out'?[ox,oz]:[oz,-ox])));n++;
  assert(maxY<17,'plaza chain height '+[a,dir,maxY]);
}
const [lx,lz]=[C.lift.x-O,C.lift.z];at(lx,8,lz);ticks(240);assert(C.lift.h===8);
for(const [dx,dz] of [[.44,.9],[1,0],[0,1],[-.44,-.9]]){at(lx,8,lz);track(()=>chain(dx,dz));n++}
for(const [x,z,dx,dz] of [[44,25,1,0],[44,22,.4,1],[52,24,0,1],[62,25,0,-1],[56,25,0,1]]){g.pumps=1;at(x,8,z);track(()=>chain(dx,dz));n++;assert(maxY<19,'corridor '+[x,z,maxY])}
for(const [dx,dz] of [[1,1],[1,0],[0,1],[.5,.8]]){at(38,8,-18.5);track(()=>chain(dx,dz));n++}
for(const [dx,dz] of [[-1,0],[-1,1],[-1,-1]]){at(...g.works.site.point(58,20,-1));track(()=>chain(dx,dz));n++;assert(p.x-O>52+g.works.site.dx,'interior deck stays inside '+JSON.stringify(p))}
log.push('unpowered: '+n+' chains from the plaza under the lip, the lift, the Filter Works mouth and corridor, the sealed rim and the interior deck never reach the terrace or ramp');
// A charged leap could formerly land on the retaining wall and skip Pump 2.
for(const [x,z] of [[38,-20],[40,-21],[42,-23],[43,-24],[46,-26.6],[49,-29.4],[52,-32.2],[55,-35],[58,-37.8]]){
 load(restored);at(x,C.geom.onPlateau(x,z)?C.terrainAt(O+x,z):20,z); // v0.87 graded apron; v0.95 fan stairs at the catwalk mouth
 assert(up(),'unsupported landing or ramp '+[x,z]);head(-.3,-1);
 press('ControlLeft');ticks(12);press('Space');ticks(4);release('ControlLeft');press('KeyW');ticks(48);
 release('Space');tap('Space');ticks(30);head(-1,-.3);tap('ShiftLeft');ticks(9);tap('Space');ticks(33);keys.clear();
 for(let i=0;i<220;i++){
   ticks(1);
   assert(airborne||p.x-O>39.2||p.z>-22||p.y<23,'walkable wall shortcut '+JSON.stringify(p));
   assert(!g.aboard(p,g.bank));
 }
}
log.push('nine charged jump / dash approaches cannot walk the wall to the far bank');
// The previous long-hover launch points have no upper support or catch net.
assert(!C.bridges[0].net&&TR.a0===-27&&TR.h===20&&C.terraceRail.h===21.2);
for(const [x,z] of [[22,-15],[26,-18],[29,-19.71],[31,-20.46],[32,-20.46]]){
  assert(!C.bridges[0].contains(O+x,z)&&!TR.contains(O+x,z));
  assert(!C.rails.some(b=>b.h>25&&b.contains?.(O+x,z)));
}
// Charged hover from the wall corner formerly landed on the locked sill or its rail.
for(const [x,z,delay] of [[35.8,-21.35,75],[35.55,-21.69,95]])for(const aim of [29,31]){
 load(restored);at(x,20,z);assert(g.aboard(p,C.bridges[0]));head(-1,0);
 press('ControlLeft');ticks(16);press('Space');ticks(4);release('ControlLeft');press('KeyW');
 const fly=n=>{while(n--){head(aim-(p.x-O),-51-p.z);if(p.x-O>32.4)head(-1,0);ticks(1)}};
 fly(delay);release('Space');press('Space');fly(delay);release('Space');press('ShiftLeft');fly(22);press('Space');fly(delay);press('KeyF');
 for(let i=0;i<700&&airborne;i++)fly(1);
 assert(g.pumps===1&&!g.aboard(p,g.bank)&&p.z>g.bankEdge&&!g.canopy.exit.door.broken===!g.canopy.open,'Pump 1 only: no far-bank access from the wall corner, shortcut follows the court clear '+JSON.stringify(p));
}
// 2. Powered: ride and walk to the tower; never airborne, never below 19.9 from the lift top to the tower.
load(restored);assert(g.works.online);
function goTo(x,z,tol=.45,max=2400){press('KeyW');until(()=>{const dx=O+x-p.x,dz=z-p.z;head(dx,dz);return Math.hypot(dx,dz)<tol},max);keys.clear();ticks(20)}
at(lx-3,8,lz-6);goTo(lx,lz,.4);until(()=>C.lift.h===20,900);assert(Math.abs(p.y-20)<.01);
{
  let low=99,air=0;const t=step;step=dt=>{t(dt);low=Math.min(low,p.y);if(airborne)air++};
  try{for(const [x,z] of [rim(49,60),rim(60,60),rim(61,48),rim(60,34),rim(49,35),rim(49,50),rim(46,40),rim(50.5,30),rim(45.2,20),rim(51.5,10),rim(48.5,0),rim(45.5,-10),[44.56,-10.24],[43,-14],[41,-21],[42,-28],[48,-36],[54,-43]])goTo(x,z)}finally{step=t}
  assert(low>=19.9&&air===0&&p.y===C.levels.deck&&g.aboard(p,C.deck),'seams '+JSON.stringify({low,air,p}));
  log.push('powered: lift to 20, terrace (lip, shelf and over the Filter Works mouth and corridor), flat, broad graded apron to the entry deck ('+C.levels.deck+') with no airborne tick, lowest '+low.toFixed(2));
}
// Wait on the terrace's seam within the normal .16 platform tolerance.
// The cabin must come up but cannot drag a waiting character back down.
at(lx+2.56,20,lz);ticks(480);
assert.equal(C.lift.h,20);assert.equal(p.y,20);assert(g.aboard(p,TR));
// 3. Closed green rim and recessed wall. No path onto the top of the pump hall.
for(let z=-21.8;z<=-13;z+=.2){
 const x=Math.sqrt(48.1**2-(z-8)**2);
 let closed=false;
 for(let u=x;!closed&&u<=67;u+=.2)closed=g.berm.contains(O+u,z)||g.recess.walls.some(b=>b.contains(O+u,z));
 assert(closed,'old overlook opening at '+z);
}
for(const a of [34,48,60]){
 for(const r of [51,53,57,63,69,70.9]){const [x,z]=rim(r,a);assert(TR.contains(x+O,z))}
 const [x,z]=rim(71.5,a);assert(C.wallsAbove.some(w=>w.contains(O+x,z)));
}
for(const r of [54,60,63]){const [x,z]=rim(r,28);assert(TR.contains(O+x,z))}
for(const [r,a] of [[58,14.5],[64.5,28],[68,29.5]]){
 const [x,z]=rim(r,a);assert(C.wallsAbove.some(w=>w.contains(O+x,z)),'market retaining wall '+[r,a]);
}

// The flat span meets the actual corner, with no rail across either connection.
for(const [x,z] of [[36,-21.7],[38,-21.7],[39.3,-21.9],[40,-21],[42,-17]]){  // v0.95: the fan stairs start just north of (39.3,-21.9)
 assert(g.aboard({x:O+x,y:20,z,vy:0},C.bridges[0]),'missing flat landing '+[x,z]);
}
const onT=(x,z)=>{at(x,20,z);assert(g.aboard(p,TR))};
for(const a of [45,20,0,-15]){const [x,z]=rim(50,a),[ox,oz]=[Math.cos(a*Math.PI/180),Math.sin(a*Math.PI/180)];onT(x,z);head(ox,oz);press('KeyW');ticks(240);keys.clear();ticks(5);assert(polar()[0]<(a===45?71.3:a===20?64.3:52.3)&&p.y===20,'upper wall '+a+' '+JSON.stringify(p))}
{const [x,z]=rim(50,55);onT(x,z);const a=55*Math.PI/180;head(-Math.sin(a),Math.cos(a));press('KeyW');ticks(360);keys.clear();ticks(5);assert(polar()[1]<66.6&&p.y===20,'end cap '+JSON.stringify([p,polar()]))}
for(const a of [45,10,-15]){const [x,z]=rim(46,a),[ox,oz]=[Math.cos(a*Math.PI/180),Math.sin(a*Math.PI/180)];onT(x,z);head(-ox,-oz);press('KeyW');ticks(240);keys.clear();ticks(5);assert(polar()[0]>44.3&&p.y===20,'lip rail '+a+' '+JSON.stringify(p))}
{const [x,z]=rim(45.6,30),a=30*Math.PI/180;onT(x,z); /* v0.74: 50° is now the round landing; 30° is paving (old pool) */head(-Math.cos(a),-Math.sin(a));press('KeyW');tap('Space');ticks(10);tap('Space');ticks(30);until(()=>!airborne,900);keys.clear();ticks(20);assert(g.inPlaza(p)&&p.y===8&&health===3,'hop over the rail lands on the plaza '+JSON.stringify(p))}
log.push('upper wall, end cap past the lift and lip rail hold; a hop over the rail lands safely on the plaza');
// From the lift to the towel shelves and back to the bridge via the café.
onT(...rim(47,57));
{
  const t=step;let air=0;
  step=dt=>{t(dt);if(airborne||Math.abs(p.y-20)>.01)air++};
  try{
    for(const [r,a] of [[55,54.6],[68.4,54.6],[55,54.6],[55,46],[55,37.6],[64.6,37.6],[55,37.6],[55,21.6],[59.2,21.6],[49,19],[49,9]])goTo(...rim(r,a));
  }finally{step=t}
  assert.equal(air,0,'level path through shop, counter, seats and bridge');
}
for(const [a,limit] of [[37.6,65.4],[54.6,70.1],[50.7,65.9]]){
  onT(...rim(55,a));head(Math.cos(a*Math.PI/180),Math.sin(a*Math.PI/180));
  press('KeyW');ticks(310);keys.clear();ticks(15);
  assert(polar()[0]<=limit&&p.y===20,'shop fixture holds '+[a,...polar(),p.y]);
}
log.push('market reached on foot, counter, window and back shelf hold');
// 4. The 'powered' checkpoint start faces the moved lift and walks straight onto it.
startTest('powered');press('KeyW');until(()=>g.aboard(p,C.lift),600);keys.clear();assert(p.y===8);
log.push('skip:powered starts facing the lift');
console.log('Canopy terrace passed: '+log.join('; '));
`,sandbox);
