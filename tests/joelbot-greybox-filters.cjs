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
change('greybox');
const w=g.works;
const reload=()=>{const c=createGreybox();c.parkSave.load();return c};
function spin(){tap('KeyF');ticks(49)}
function jump(x,z){
 x+=O;angle=targetAngle=Math.atan2(p.x-x,p.z-z);
 press('KeyW');press('Space');ticks(39);release('Space');press('Space');
 until(()=>Math.hypot(p.x-x,p.z-z)<2.9,180);keys.clear();
 until(()=>!airborne,220);ticks(33);angle=targetAngle=0;
}
assert.equal(w.units.map(u=>u.running).join(), 'true,false,true,false,true,false');
at(70,20,0);spin();assert(!w.online);
g.pumps=1;reset('greybox');at(42,8,9);walk('x',O+58);assert.equal(g.parkSave.stop,'works');
walk('x',O+95);walk('z',13.5);tap('KeyE');ticks(5);assert(w.held===w.units[1]);
reset('greybox');assert(!g.carrying&&!w.held);
for(const i of [1,3,5]){
 const u=w.units[i];
 walk('x',u.bank.x);walk('z',13.5);tap('KeyE');ticks(6);assert(w.held===u);
 walk('z',6.8);tap('KeyE');ticks(6);
 assert(u.connected&&!g.carrying&&reload().works.units[i].connected,JSON.stringify([p,g.message]));
 if(i<5)assert(!w.tripped&&!w.arena.broken);
 walk('z',9);
}
assert(w.tripped&&w.fault>0&&w.arena.broken&&w.units.every(u=>!u.running));
walk('x',O+131);walk('z',26);walk('x',O+134);
function rideLine(){
 const [a,b,c]=w.pistons;
 until(()=>a.h===a.lo);jump(134,20);assert(g.aboard(p,a),JSON.stringify(p));
 until(()=>a.h===a.hi);jump(141,20);assert(g.aboard(p,b),JSON.stringify(p));
 until(()=>b.h===b.hi);jump(150,20);assert(g.aboard(p,w.runway),JSON.stringify(p));
 until(()=>w.clock%4<.05);walk('z',9);assert(health===3&&g.aboard(p,w.runway));
 until(()=>c.h===c.lo);jump(150,3);assert(g.aboard(p,c),JSON.stringify(p));
 until(()=>c.h===c.hi);
 angle=targetAngle=Math.PI/2;press('KeyW');press('Space');ticks(39);release('Space');press('Space');
 until(()=>p.x<O+145.9,180);keys.clear();until(()=>w.pipe,240);
 until(()=>!w.pipe,300);assert(airborne&&flight==='jet');
 until(()=>!airborne,240);ticks(35);
 assert(g.aboard(p,w.deck)&&g.parkSave.stop==='coolant',JSON.stringify(p));
}
rideLine();assert.equal(reload().parkSave.stop,'coolant');
walk('z',-11);walk("x",O+67);
assert(!w.control.broken&&!w.exit.broken);
walk("x",O+64);
until(()=>Math.hypot(p.x-w.guard.x,p.z-w.guard.z)<1.65,500);
spin();assert(w.control.broken&&w.guard.dead&&reload().works.cleared);
walk('x',O+62);walk('z',0);walk('x',O+70);spin();
assert(w.online&&w.shot>0&&!w.exit.broken);
ticks(200);assert(w.units.every(u=>u.running)&&w.fill===1&&w.shot>0);
until(()=>!w.shot,700);ticks(70);
assert(g.level===3.75&&w.exit.broken&&reload().works.online&&reload().level===3.75);
walk('x',O+60);walk('z',10);until(()=>!airborne);walk('x',O+43);
assert(g.parkSave.stop==='hub'&&health===3);
g.clear();assert(!w.online&&!w.tripped&&!w.cleared&&!w.arena.broken&&w.snapshot().mask===21);
// Old completed saves retain their unlock. A reset mid-shot also opens the return.
const key='joelbot.greybox-v2.splash.v1';
saves.set(key,JSON.stringify({stop:'works',pumps:1,repairs:{pressure:true,fuse:true,open:true,circuit:3}}));
const legacy=reload();assert(legacy.works.online&&legacy.works.exit.broken&&legacy.level===3.75);
g.pumps=1;w.restore({mask:63,cleared:true});reset('greybox');
at(70,20,0);spin();assert(w.shot>0);reset('greybox');
assert(!w.shot&&w.online&&w.exit.broken&&w.guard.dead&&g.level===3.75);
// A late crossing costs one hit, releases the player and leaves time to retry.
at(150,14.6,14);until(()=>health===2,540);ticks(40);
assert(g.aboard(p,w.runway)&&p.z>17&&health===2,JSON.stringify(p));
// Miss the first lift and retry. Riding through a complete stroke never
// detaches the feet, even during the fast downstroke.
startTest('climb');ticks(3);
const head=w.pistons[0];
at(134,head.h,20);walk('x',O+130);until(()=>!airborne);assert.equal(p.y,8);
until(()=>head.h===head.lo);jump(134,20);
let warned=false,fastDrop=false;
for(let i=0;i<620;i++){
  ticks(1);assert(g.aboard(p,head));warned||=head.warn;fastDrop||=head.previousH-head.h>.1;
}
assert(warned&&fastDrop);
// Exercise different arrival phases and an interrupted pipe ride.
for(const delay of [7,173,389]){
  startTest('climb');ticks(delay);rideLine();
}
startTest('climb');at(143,19.4,3);ticks(90);assert(w.pipe);
reset('greybox');assert(!w.pipe&&p.y===8);
console.log('Pump gallery route, moving support, pipe launch, recovery and migration passed');
`,sandbox);
