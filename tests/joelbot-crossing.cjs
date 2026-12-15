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
// Every strong chain the controller has: jump, double jump, dash, jump again, spin, held forward.
function chain(keysDown){
  for(const k of keysDown)press(k);
  tap('Space');ticks(14);tap('Space');ticks(14);tap('ShiftLeft');ticks(8);tap('Space');ticks(10);tap('KeyF');ticks(60);
  keys.clear();until(()=>!airborne,1200);ticks(20);
}
// Climb the recovery steps eastward with ordinary single jumps, from the water or the floor.
function climbSteps(){
  angle=targetAngle=0;
  for(const b of g.steps){
    if(p.y>=b.h-.01)continue;
    until(()=>{
      if(p.x<b.x-.4)press('KeyD');else release('KeyD');
      const up=!airborne&&flight!=='float'&&p.y>=b.h-.01;
      if(!airborne&&!up)tap('Space');
      return up;
    },900);keys.clear();ticks(10);
  }
  walk('z',-20);
}
function onBank(){return g.aboard(p,g.bank)||p.z< -50.5&&p.y>=g.heights.bank-.1}
let peak=-1;
function attempts(label){
  const st=step;step=dt=>{const r=st(dt);peak=Math.max(peak,p.y);return r};
  // A sprint run-up along the third float before the chain.
  at(-2,g.floats[2].h,-43.5);peak=-1;press('KeyW');press('ShiftLeft');ticks(30);release('ShiftLeft');chain(['KeyW']);
  assert(!onBank(),label+' run-up chain reached the bank');
  log.push(label+' peak from float 3 '+(peak-g.floats[2].h).toFixed(2)+' above it');
  for(const [x,y,z] of [[0,8,-21.5],[-2,null,-48.5],[2,null,-39.5]]){
    for(const ks of [['KeyW'],['KeyW','KeyA'],['KeyW','KeyD']]){
      at(x,y??g.floats[0].h,z);if(y===null){p.x=O+(z<-45?-2:2);p.y=(z<-45?g.floats[2]:g.floats[1]).h;ticks(2)}
      chain(ks);assert(!onBank(),label+' chain reached the bank '+JSON.stringify([x,z,ks,p]));
    }
  }
  step=st;
}
const log=[];
function change(value){pauseGame();selector.value=value;selector.onchange({target:selector});assert(!paused)}
change('greybox');assert(demo===g&&g.pumps===0&&g.level===0);
const original=saves.get('joelbot.splash.v1');
// Arrive by keys and save the plaza.
press('KeyW');ticks(480);keys.clear();ticks(45);assert.equal(g.parkSave.stop,'hub');
assert.match(g.objective(p)[0],/Dry gap/);
// 1. Dry: floats sit on the floor and nothing crosses.
assert(g.floats.every(b=>b.h===g.heights.float)&&!g.waterAt({x:O,y:1,z:-39}));
attempts('dry');log.push('dry: no chain crosses');
// Pump 2 out of order is refused.
assert(!g.pump(2)&&g.pumps===0);assert.match(g.objective(p)[0],/Pump 1 at Palm River first/);ticks(260);
// 2. Pump 1 by a real spin at Palm River (teleport there; ascent.cjs covers the true route). The gap visibly part-fills; floats stay low.
g.connected=g.cell.installed=true;g.restoreCable();at(g.valves[0].x-O,22,g.valves[0].z-3);walk('z',g.valves[0].z-1);tap('KeyF');ticks(60);assert.equal(g.pumps,1);at(0,8,-14);
until(()=>g.level===g.levels[1]);ticks(10);
assert(g.floats.every(b=>Math.abs(b.h-3)<1e-9)&&g.waterAt({x:O,y:1,z:-39})===g.water);
until(()=>!g.notice);assert.match(g.objective(p)[0],/Part full · Floats too low/);
attempts('part full');log.push('part full: floats at 3, no chain reaches the 9 bank');
// Reload keeps the part-full state instantly and separately from the original save.
g.parkSave.save();
{const c=createGreybox();c.parkSave.load();assert(c.pumps===1&&c.level===2.9&&c.floats[0].h===3&&c.parkSave.stop==='hub');}
assert.equal(saves.get('joelbot.splash.v1'),original);
// Part-full recovery: fall in, swim to the ramp, walk out to the plaza.
at(14,3,-30);until(()=>flight==='float');walk('z',-24);climbSteps();
assert(p.y===8&&p.z> -22,'part-full steps '+JSON.stringify(p));log.push('part full: swim, hop onto the steps and climb out');
// 3. Pump 2 by E at its valve, now in Canopy Court (v0.58), once its basin is primed (greybox-canopy.cjs
// plays the sluice and floats). A rider on a float is carried up.
g.canopy.open=true;g.canopy.fill=1;at(g.valves[1].x-O,g.valves[1].y,g.valves[1].z+1.4);tap('KeyE');ticks(2);assert.equal(g.pumps,2);
// Teleport onto the first float while the water is still rising.
at(-2,g.floats[0].h,-28);assert(g.aboard(p,g.floats[0])&&g.level<5,JSON.stringify([p,g.level]));
until(()=>g.level===g.levels[2]);ticks(5);
assert(g.aboard(p,g.floats[0])&&p.y===8,'carried '+JSON.stringify(p));log.push('full: floats rise to 8 and carry a rider');
// Ordinary crossing by keys: hold forward, one single jump at each edge. No double jump or dash.
at(0,8,-14);press('KeyW');const landed=[];
for(const edge of [-21.7,-30.7,-39.7,-48.7]){
  until(()=>p.z<edge&&!airborne,900);tap('Space');until(()=>airborne,60);until(()=>!airborne,600);
  landed.push(g.floats.findIndex(b=>g.aboard(p,b)));
}
keys.clear();ticks(20);
assert.deepEqual(landed,[0,1,2,-1],'single jumps landed on '+JSON.stringify([landed,p]));
ticks(30);assert(g.aboard(p,g.bank)&&g.parkSave.stop==='bank','bank '+JSON.stringify(p));
until(()=>!g.notice);assert.match(g.objective(p)[0],/Far bank/);log.push('full: ordinary single jumps cross to the bank');
{const c=createGreybox();c.parkSave.load();const s={};c.reset(s,true);assert(c.pumps===2&&c.floats[2].h===8&&c.aboard({...s,vy:0},c.bank));}
// Full-water recovery: fall in, hop onto a float.
at(8,4,-37);until(()=>flight==='float');at(5.7,p.y,-37);angle=targetAngle=0;
press('KeyA');until(()=>{if(!airborne&&flight==='float')tap('Space');return g.aboard(p,g.floats[1])},600);keys.clear();ticks(30);
assert(g.aboard(p,g.floats[1]),'full hop out '+JSON.stringify([p,flight]));log.push('full: swim and hop onto a float');
// Recover from pause returns to the bank checkpoint.
pauseGame();document.querySelector('#recover').onclick();assert(g.aboard({...p,vy:0},g.bank));
// 4. Independent resets: erase the greybox, original untouched; dry recovery up the ramp.
pauseGame();{const b=document.querySelector('#reset');b.onclick({currentTarget:b});b.onclick({currentTarget:b});}
assert(g.pumps===0&&g.level===0&&g.floats[0].h===1.2&&p.z===74);assert.equal(saves.get('joelbot.splash.v1'),original);
at(12,0,-30);ticks(30);walk('z',-24);climbSteps();assert(p.y===8&&p.z> -22,'dry steps '+JSON.stringify(p));log.push('dry: step recovery; erase resets only the greybox');
// A bank save without both pumps is refused; old string saves still load.
saves.set('joelbot.greybox-v2.splash.v1',JSON.stringify({stop:'bank',pumps:1}));
{const c=createGreybox();c.parkSave.load();assert(c.parkSave.stop==='entry'&&c.pumps===0);}
saves.set('joelbot.greybox-v2.splash.v1','hub');
{const c=createGreybox();c.parkSave.load();assert(c.parkSave.stop==='hub'&&c.pumps===0);}
console.log('Greybox crossing passed: '+log.join('; '));
`,sandbox);
