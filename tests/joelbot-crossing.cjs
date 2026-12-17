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
function at(x,y,z){flight='ordinary';keys.clear();Object.assign(p,{x:O+x,y,z,vx:0,vy:0,vz:0});angle=targetAngle=0;airborne=false;ticks(3)}
// Face the shore from the water or the channel floor.
function climbSteps(){
 angle=targetAngle=0;press('KeyS');
 until(()=>{
   if(!airborne&&p.y<8)tap('Space');
   return p.z> -36&&p.y===8&&!airborne;
 },1800);keys.clear();ticks(10);
 assert(g.inPlaza(p)&&health===3,'safe recovery');
}
function attempts(label){
 const W=g.canopy.hydro.wheel;
 const last=g.spur.at(-2);at(last.x-O,last.h,last.z);
 press('ControlLeft');ticks(14);press('Space');ticks(5);release('ControlLeft');press('KeyW');
 ticks(44);release('Space');tap('Space');ticks(40);tap('ShiftLeft');ticks(22);tap('Space');ticks(45);press('KeyF');
 until(()=>!airborne,900);keys.clear();assert(g.aboard(p,g.bank),'charged early landing');
 assert(W.speed===0&&W.decks.every(b=>b.broken)&&g.parkSave.stop!=='bank');
 walk('x',O+13);assert(g.aboard(p,g.bank));climbSteps();
 assert(g.inPlaza(p)&&health===3,label+' return '+JSON.stringify(p));
 log.push(label+' early return, wheel off');
}
const log=[];
function change(value){pauseGame();selector.value=value;selector.onchange({target:selector});assert(!paused)}
change('greybox');assert(demo===g&&g.pumps===0&&g.level===0);
const original=saves.get('joelbot.splash.v1');
// Arrive by keys and save the plaza.
press('KeyW');ticks(960);keys.clear();ticks(45);assert.equal(g.parkSave.stop,'hub');
if(g.opening?.playing){press('Space');release('Space');ticks(90)}
assert(!g.opening,'control returned before route checks');
assert.match(g.objective(p)[0],/Protect the guests/);
for(let i=0;i<40&&g.evac.pending;i++){
  press('KeyF');ticks(30);release('KeyF');ticks(24);
}
assert.equal(g.evac.mask,63);ticks(480);
assert.match(g.objective(p)[0],/Dry gap/);
// 1. Dry: deployed posts stay low.
assert.equal(g.floats.length,5);
assert(Math.abs(g.bankEdge+77.25-3.5*g.floats[0].d)<1e-6);
assert(g.bank.h===9.5&&g.westWall.h===13.5&&g.westWall.w===2&&g.westWall.x===O-17&&!g.water.contains(O-20,-52));
assert(g.water.contains(O-10,-52)&&!g.lookout&&!g.shoulder);
assert(g.floats.every((b,i)=>b.baseY===.43&&Math.abs(b.h-1.5-b.rise*.5)<.001)&&!g.waterAt({x:O+10,y:1,z:-49}));
// Souvenirs extends through the northwest berm. All three shops (including
// their walls and roofs) share the swimSupplies tag, so identify its floor.
const souvenirs=g.shop.neighbours[1];
const floor=g.platforms.find(b=>b.kind==='swimSupplies'&&b.h===8&&b.contains(O+souvenirs.x,souvenirs.z));
assert(floor&&!floor.broken,'Souvenirs floor at plaza height');
for(let x=-31;x<=31;x++){
 const z=8-Math.sqrt(48**2-x*x);
 assert(g.plaza.contains(O+x,z+.05)&&!g.water.contains(O+x,z+.05));
 const outside=z-.05;
 assert(!g.plaza.contains(O+x,outside),'plaza rim at '+x);
 if(x<=-26){
   assert(floor.contains(O+x,outside)&&!g.berm.contains(O+x,outside)&&!g.water.contains(O+x,outside),'Souvenirs rim at '+x);
 }else assert(g.water.contains(O+x,outside)||g.berm.contains(O+x,outside)||x===-16,'outer rim at '+x);
}
// Cross the rim through the open doorway and return without jumping.
{
 const [x,z]=souvenirs.point(0,5);
 at(x,8,z);angle=targetAngle=souvenirs.angle;
 for(const key of ['KeyW','KeyS']){
   press(key);
   const inward=key==='KeyW';
   until(()=>{
     assert(!airborne&&p.y===8,'Souvenirs threshold '+key);
     const v=souvenirs.v(p.x-O,p.z);
     return inward?v< -4:v>3;
   },360);
   release(key);ticks(24);
   assert(inward?floor.contains(p.x,p.z)&&!g.plaza.contains(p.x,p.z):g.plaza.contains(p.x,p.z));
 }
 log.push('Souvenirs: six rim samples and grounded round trip');
}
attempts('dry');log.push('dry recovery');
// Pump 2 out of order is refused.
assert(!g.pump(2)&&g.pumps===0);assert.match(g.objective(p)[0],/Pump 1 at Palm River first/);ticks(260);
// 2. Pump 1 by a real spin at Palm River (teleport there; ascent.cjs covers the true route). The gap visibly part-fills; floats stay low.
g.connected=g.cell.installed=true;g.restoreCable();at(g.valves[0].x-O,g.valves[0].y,g.valves[0].z-3);walk('z',g.valves[0].z-1);tap('KeyF');ticks(60);assert.equal(g.pumps,1);at(0,8,-14);
until(()=>g.level===g.levels[1]);ticks(10);
assert(g.floats.every(b=>Math.abs(b.baseY-2.9)<.04)&&g.waterAt({x:O+10,y:1,z:-49})===g.water);
until(()=>!g.notice);assert.match(g.objective(p)[0],/Part full · Floats too low/);
attempts('part full');
// Reload keeps the part-full state instantly and separately from the original save.
g.parkSave.save();
{const c=createGreybox();c.parkSave.load();assert(c.pumps===1&&c.level===2.9&&Math.abs(c.floats[0].h-3.97)<.04&&c.parkSave.stop==='hub');}
assert.equal(saves.get('joelbot.splash.v1'),original);
// Part-full recovery: fall in, swim to the ramp, walk out to the plaza.
at(13,3,-60);until(()=>flight==='float');climbSteps();
assert(p.y===8&&p.z> -36,'part-full steps '+JSON.stringify(p));log.push('part full: swim, hop onto the steps and climb out');
// 3. Pump 2 by E at its valve, now in Canopy Court (v0.58), once its basin is primed (greybox-canopy.cjs
// plays the sluice and floats). A rider on a float is carried up.
g.canopy.open=true;g.canopy.fill=1;at(g.valves[1].x-O,g.valves[1].y,g.valves[1].z+1.4);tap('KeyE');ticks(2);assert.equal(g.pumps,2);
// The controller carries a passenger through the final rise and bob.
const high=g.floats.at(-1);
at(high.x-O,high.h,high.z);assert(g.aboard(p,high)&&g.level<5);
let lo=99,hi=0;
for(let i=0;i<850;i++){
 ticks(1);assert(g.aboard(p,high)&&!airborne,'lost passenger '+JSON.stringify(p));
 if(g.level>=7.9){lo=Math.min(lo,p.y);hi=Math.max(hi,p.y)}
}
assert(hi-lo>.06&&lo>9.4&&hi<9.6&&g.dock===undefined);
log.push('passenger carried, bob '+(hi-lo).toFixed(3));
// The west door meets the high branch. Walk through the actual sill, then hop north.
at(42,g.canopy.exit.floor.h,-44);assert(Math.abs(g.spur[0].h-g.canopy.exit.floor.h)<.001);walk('x',O+30);
assert(g.aboard(p,g.spur[0]),'shortcut '+JSON.stringify(p));
for(const b of [...g.spur.slice(1),g.bank]){
 const z=b===g.bank?g.bankEdge-1.4:b.z,x=b===g.bank?O+22:b.x;
 const face=()=>angle=targetAngle=Math.atan2(p.x-x,p.z-z);
 face();press('KeyW');until(()=>{face();return p.z-z<3.1},300);
 tap('Space');ticks(4);until(()=>!airborne||p.z-z<.85,300);keys.clear();until(()=>!airborne,300);ticks(50);
 assert(g.aboard(p,b),'shortcut miss '+b.z+' '+JSON.stringify(p));
}
log.push('Canopy door to far shore');
// Single jumps with directional input, no double, sprint, dash or spin.
at(5,8,-37);
for(const b of [...g.floats,g.bank]){
 const z=b===g.bank?g.bankEdge-1.3:b.z;
 const face=()=>angle=targetAngle=Math.atan2(p.x-(b===g.bank?O+8:b.x),p.z-z);
 face();press('KeyW');until(()=>{face();return p.z-z<3},300);
 press('Space');ticks(12);release("Space");until(()=>!airborne||p.z-z<.85,300);keys.clear();until(()=>!airborne,300);ticks(50);
 assert(g.aboard(p,b),'miss '+b.z+' '+JSON.stringify(p));
}
assert.equal(g.parkSave.stop,'bank');assert.match(g.objective(p)[0],/Far bank/);
log.push('5 elevated pontoons to y9.5 by single jumps');
{const c=createGreybox();c.parkSave.load();const s={};c.reset(s,true);assert(c.pumps===2&&c.aboard({...s,vy:0},c.bank));}
at(13,8,-60);until(()=>flight==='float');climbSteps();log.push('full swim back to steps');
at(0,g.bank.h,g.bankEdge-3);ticks(5);
// Recover from pause returns to the bank checkpoint.
pauseGame();document.querySelector('#recover').onclick();assert(g.aboard({...p,vy:0},g.bank));
// 4. Independent resets: erase the greybox, original untouched; dry recovery up the ramp.
pauseGame();{const b=document.querySelector('#reset');b.onclick({currentTarget:b});b.onclick({currentTarget:b});}
assert(g.pumps===0&&g.level===0&&g.floats[0].h===1.5&&p.z===86);assert.equal(saves.get('joelbot.splash.v1'),original);
at(13,0,-59);ticks(30);climbSteps();assert(p.y===8&&p.z> -36,'dry steps '+JSON.stringify(p));log.push('dry: step recovery; erase resets only the greybox');
// A bank save without both pumps is refused; old string saves still load.
saves.set('joelbot.greybox-v2.splash.v1',JSON.stringify({stop:'bank',pumps:1}));
{const c=createGreybox();c.parkSave.load();assert(c.parkSave.stop==='entry'&&c.pumps===0);}
saves.set('joelbot.greybox-v2.splash.v1','hub');
{const c=createGreybox();c.parkSave.load();assert(c.parkSave.stop==='hub'&&c.pumps===0);}
console.log('Greybox crossing passed: '+log.join('; '));
`,sandbox);
