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
const p=player,g=greybox,D=g.works.site,O=g.origin+D.dx,Z=D.dz; // room-local fixture coordinates
function walk(axis,to){
 if(axis==='z')to+=Z;
 const sign=Math.sign(to-p[axis]);if(Math.abs(to-p[axis])<.27)return;
 const key=axis==='x'?(sign>0?'KeyD':'KeyA'):(sign>0?'KeyS':'KeyW');
 press(key);until(()=>(to-p[axis])*sign<.24);release(key);ticks(37)
}
function at(x,y,z){keys.clear();Object.assign(p,{x:O+x,y,z:z+Z,vx:0,vy:0,vz:0});angle=targetAngle=0;airborne=false;ticks(3)}
function change(value){pauseGame();selector.value=value;selector.onchange({target:selector});assert(!paused)}
change('greybox');
const w=g.works;
const reload=()=>{const c=createGreybox();c.parkSave.load();return c};
function spin(){tap('KeyF');ticks(49)}
function jump(x,z){
 x+=O;z+=Z;angle=targetAngle=Math.atan2(p.x-x,p.z-z);
 press('KeyW');press('Space');ticks(39);release('Space');press('Space');
 until(()=>Math.hypot(p.x-x,p.z-z)<2.9,180);keys.clear();
 until(()=>!airborne,220);ticks(33);angle=targetAngle=0;
}
assert.equal(w.units.map(u=>u.running).join(), 'true,false,true,false,false,true');
at(70,20,0);spin();assert(!w.online);
g.pumps=1;reset('greybox');at(44-D.dx,8,25-Z);walk('x',g.origin+59);at(59-D.dx,8,g.works.hall.z-Z);walk('x',O+58);/* v0.87: placed at the L bend (works-corridor walks it) */assert.equal(g.parkSave.stop,'works'); // v0.87 L corridor (Works moved south)
walk('x',O+95);walk('z',13.5);tap('KeyE');ticks(5);assert(w.held===w.units[1]);
reset('greybox');assert(!g.carrying&&!w.held);
const loose=[1,3,4];
for(const i of loose){
 const u=w.units[i];
 walk('x',u.bank.x);walk('z',13.5);tap('KeyE');ticks(6);assert(w.held===u);
 walk('z',6.8);tap('KeyE');ticks(6);
 // v0.372: seated at the end of the plug-in animation; nothing is powered or saved before.
 assert(!u.connected&&g.transfer?.kind==='insert'&&!reload().works.units[i].connected,'plugging in, not yet saved');
 until(()=>u.connected,240);
 assert(u.connected&&!g.carrying&&reload().works.units[i].connected,JSON.stringify([p,g.message]));
 if(i!==loose.at(-1))assert(!w.tripped&&!w.arena.broken);
 walk('z',9);
}
// v0.414: the overload no longer opens the guard room; the crawler breach does (tests/works-chase.cjs).
assert(w.tripped&&w.fault>0&&!w.arena.broken&&w.units.every(u=>!u.running)&&!w.breach.done);
// Continue downstream from the milestone-2 save boundary, exactly as a breach:true save restores it.
w.breach.done=true;w.breach.settle();assert(w.arena.broken);
walk('x',O+131);walk('z',15);walk('x',O+134);
function rideLine(){
 const [a,b,c,q]=w.pistons;
 // v0.57 flipped route: pistons 1 and 2 north, runway north end, south through the jaws.
 until(()=>a.h===a.lo);jump(134,8);assert(g.aboard(p,a),JSON.stringify(p));
 until(()=>a.h===a.hi);jump(141,8);assert(g.aboard(p,b),JSON.stringify(p));
 until(()=>b.h===b.hi);jump(150,9);assert(g.aboard(p,w.runway),JSON.stringify(p));
 until(()=>w.clock%4<.05);walk('z',20);assert(health===3&&g.aboard(p,w.runway),'through the jaws '+JSON.stringify(p));
 // Pistons 3 and 4 at the south end, onto the back-wall landing.
 until(()=>c.h===c.lo);jump(150,25.5);assert(g.aboard(p,c),JSON.stringify(p));
 until(()=>c.h===c.hi&&q.h===q.lo,700);jump(156.5,25.5);assert(g.aboard(p,q),'piston 4 '+JSON.stringify(p));
 until(()=>q.h===q.hi,700);walk('x',O+161.25);assert(g.aboard(p,w.landing),'landing '+JSON.stringify(p));
 // The ladder: hold forward into it, climb, step off onto the ledge.
 walk('z',22);assert(p.y===27.5&&g.aboard(p,w.ledge),'up the ladder '+JSON.stringify(p));
 // Along the ledge: to the gap before each ram, wait for it to lift, run under.
 for(const r of w.rams){
  walk('z',r.z-Z+2.6);assert(health===3&&p.y===27.5);
  until(()=>{const t=(w.clock+r.offset)%3.4;return t>3.2||t<.15},500);walk('z',r.z-Z-2.6);
  assert(health===3&&p.y===27.5,'past ram '+r.z+' '+JSON.stringify(p));
 }
 jump(157.5,-2.5);until(()=>w.pipe,240);
 let peak=0,trace=[];until(()=>{peak=Math.max(peak,p.y);trace.push(p.x-O);return !w.pipe},400);
 assert(peak>29.5&&Math.min(...trace)<141,'through the riser and across '+peak);
 // Out of the down-facing nozzle onto the drain grate, which holds; then straight onto the catwalk.
 assert(airborne&&Math.hypot(p.x-w.drain.x,p.z-w.drain.z)<1);
 until(()=>!airborne,240);ticks(35);
 assert(g.aboard(p,w.deck)&&p.y===20&&Math.abs(p.x-w.drain.x)<w.drain.w/2&&Math.abs(p.z-w.drain.z)<w.drain.d/2&&g.parkSave.stop==='coolant',JSON.stringify(p));
 angle=targetAngle=0;walk('x',O+128);assert(g.aboard(p,w.deck)&&p.y===20&&health===3&&Math.abs(p.z-w.drain.z)<.5,'walks off the grate onto the catwalk');
}
rideLine();assert.equal(reload().parkSave.stop,'coolant');
// Approach the handrail where a pipe passes through and in a plain bay.
// Check the lane back past the coolers stays clear after a stop at the lip.
for(const x of [127,116]){
 walk('x',O+x);press('KeyS');ticks(150);release('KeyS');ticks(10);
 assert(p.y===20&&p.z-Z< -6.29&&p.z-Z> -7&&health===3,'handrail holds '+[p.x-O,p.y,p.z-Z]);
 walk('z',-11);
}
walk('z',-11);walk("x",O+67);
assert(!w.control.broken&&!w.exit.broken);
walk("x",O+64);
// Close in and spin; if the guard gets the first hit (arrival timing varies with the climb), go again.
for(let i=0;i<6&&!w.guard.dead;i++){until(()=>Math.hypot(p.x-w.guard.x,p.z-w.guard.z)<1.65,500);spin()}
assert(health>0);assert(w.control.broken&&w.guard.dead&&reload().works.cleared);
walk('x',O+62);walk('z',0);walk('x',O+70);spin();
assert(w.online&&w.shot>0&&!w.exit.broken);
ticks(200);assert(w.units.every(u=>u.running)&&w.fill===1&&w.shot>0);
until(()=>!w.shot,700);ticks(70);
assert(g.level===3.75&&w.exit.broken&&reload().works.online&&reload().level===3.75);
walk('x',O+60);walk('z',10);until(()=>!airborne);walk('x',g.origin+59);at(59-D.dx,8,25-Z);walk('x',g.origin+43); // v0.87 L corridor
assert(g.parkSave.stop==='hub'&&health>0);
g.clear();assert(!w.online&&!w.tripped&&!w.cleared&&!w.arena.broken&&w.snapshot().mask===37);
// Old completed saves retain their unlock. A reset mid-shot also opens the return.
const key='joelbot.greybox-v2.splash.v1';
// Old hall saves keep their exact sockets, including 5 on / 6 off.
// A zero mask is explicit, and a pre-Palm save must not change on load.
for(const [pumps,mask] of [[0,21],[1,21],[1,31],[1,0],[1,37],[1,63]]){
 saves.set(key,JSON.stringify({stop:pumps?'works':'hub',pumps,repairs:{mask}}));
 const loaded=reload();
 assert.equal(loaded.works.snapshot().mask,mask);
 assert.equal(loaded.works.tripped,mask===63);
 assert.equal(loaded.works.online,false);
 loaded.parkSave.save();
 assert.equal(reload().works.snapshot().mask,mask);
}
saves.set(key,JSON.stringify({stop:'works',pumps:1}));
assert.equal(reload().works.snapshot().mask,37);
saves.set(key,JSON.stringify({stop:'works',pumps:1,repairs:{pressure:true,fuse:true,open:true,circuit:3}}));
const legacy=reload();assert(legacy.works.online&&legacy.works.exit.broken&&legacy.level===3.75);
g.pumps=1;w.restore({mask:63,cleared:true});reset('greybox');
at(70,20,0);spin();assert(w.shot>0);reset('greybox');
assert(!w.shot&&w.online&&w.exit.broken&&w.guard.dead&&g.level===3.75);
// A late crossing costs one hit, releases the player and leaves time to retry.
{const hp0=health;at(150,14.6,14);until(()=>health===hp0-1,540);ticks(40);
assert(g.aboard(p,w.runway)&&p.z-Z<10&&health===hp0-1,'released at the runway entry '+JSON.stringify(p));}
// Miss the first lift and retry. Riding through a complete stroke never
// detaches the feet, even during the fast downstroke.
startTest('climb');ticks(3);
const head=w.pistons[0];
at(134,head.h,8);walk('x',O+130);until(()=>!airborne);assert.equal(p.y,8);
until(()=>head.h===head.lo);jump(134,8);
let warned=false,fastDrop=false;
for(let i=0;i<620;i++){
  ticks(1);assert(g.aboard(p,head));warned||=head.warn;fastDrop||=head.previousH-head.h>.1;
}
assert(warned&&fastDrop);
// Exercise different arrival phases and an interrupted pipe ride.
for(const delay of [7,173,389]){
  startTest('climb');ticks(delay);rideLine();
}
startTest('climb');at(157.5,26,-2.5);ticks(90);assert(w.pipe);
// v0.56: a mistimed hop at piston 4 (while it is up) drops safely to the bay floor; the IN branch is
// out of reach from piston 3 and the runway even with a full chain; the trunk is solid underfoot.
{
  const [,,c,q]=w.pistons;
  startTest('climb');ticks(3);reset('greybox');
  at(150,c.h,25.5);until(()=>q.h===q.hi&&c.h<17&&g.aboard(p,c),1500);
  angle=targetAngle=Math.atan2(p.x-(O+156.5),p.z-Z-25.5);press('KeyW');press('Space');ticks(39);release('Space');press('Space');ticks(60);keys.clear();until(()=>!airborne,400);ticks(20);
  assert(!w.pipe&&p.y===8&&health===3&&!g.aboard(p,q),'mistimed hop lands on the bay floor '+JSON.stringify(p));
  for(const [x,y,z,dx,dz] of [[150,18.5,25.5,1,0],[150,18.5,24,1,-.6],[150,14.6,21,1,.3],[150,14.6,8,1,-.6]]){
    reset('greybox');at(x,y,z);const hold=y===18.5?c:null;
    if(hold){until(()=>c.h===c.hi,1500);Object.assign(p,{x:O+x,y:c.h,z:z+Z})}
    angle=targetAngle=Math.atan2(-dx,-dz);press('KeyW');press('ShiftLeft');ticks(20);
    tap('Space');ticks(14);tap('Space');ticks(14);tap('ShiftLeft');ticks(8);tap('Space');ticks(10);tap('KeyF');
    let entered=false,usedQ=false;for(let i=0;i<500;i++){ticks(1);entered||=!!w.pipe;usedQ||=g.aboard(p,q)}
    keys.clear();assert(usedQ||!entered&&!(p.x-O>159.4&&p.y>24.3),'wall or IN branch reached without piston 4 from '+[x,y,z]+' '+JSON.stringify(p));
  }
  reset('greybox');at(150,24.2,-2.5);ticks(30);assert(Math.abs(p.y-24.2)<.01&&!airborne,'trunk is solid underfoot');
  // A ram coming down on Joelbot costs one hit and puts him back on the ledge just south of it.
  reset('greybox');const r=w.rams[0],hp=health;at(161.25,27.5,r.z-Z);until(()=>health<hp,800);ticks(20);
  assert(health===hp-1&&p.y===27.5&&p.z>r.z+r.d/2&&g.aboard(p,w.ledge),'ram crush releases behind it '+JSON.stringify(p));
  // A jump lets go of the ladder backwards; pushing toward it again grabs on.
  reset('greybox');at(161.25,24.5,24.2);angle=targetAngle=0;press('KeyW');ticks(30);assert(p.y>24.8&&p.y<27.5,'climbing '+p.y);
  tap('Space');ticks(3);keys.clear();until(()=>!airborne,300);ticks(10);assert(p.z-Z>23.4&&p.y===24.5,'jumped off the ladder onto the landing '+JSON.stringify(p));
}
reset('greybox');assert(!w.pipe&&p.y===8);
console.log('Pump gallery route, moving support, pipe launch, recovery and migration passed');
`,sandbox);
