// v0.45: DualSense / standard-mapping controller through a deterministic fake Gamepad API.
// Joel's mapping: left stick move, right stick camera, Cross jump, Square or R2 spin, Circle
// crouch/slide/ground pound (Ctrl), Triangle use, L2 or L3 sprint (hold) / dash (fresh press, air or
// water), Options pause/resume. Checks move/look with deadzone, held vs pressed actions, overlapping
// duplicate buttons, menu control, disconnect/reconnect without stuck actions, insecure-context
// failure, and that keyboard and touch input still work alongside the fpad.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const pads=[];let padsThrow=false;
const navigator={getGamepads(){if(padsThrow)throw Error('SecurityError');return pads}};
const windowListeners={};
const bodyClasses=new Set();
const sandbox={saves,localStorage,assert,console,navigator,pads,bodyClasses,setThrow:v=>{padsThrow=v},
  document:{body:{classList:{remove:c=>bodyClasses.delete(c),toggle:(c,on)=>on?bodyClasses.add(c):bodyClasses.delete(c),contains:c=>bodyClasses.has(c)}},createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){},activeElement:null,pointerLockElement:null,hasFocus:()=>true,exitPointerLock(){}},
  URLSearchParams,location:{search:'?map=greybox'},devicePixelRatio:1,addEventListener(t,f){(windowListeners[t]??=[]).push(f)},windowListeners,
  requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null,isSecureContext:true};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{
  if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},focus(){sandbox.document.activeElement=this},click(){this.onclick?.()},showModal(){this.open=true},close(){this.open=false},open:false,tagName:'BUTTON',closest:()=>null}));
  return controls.get(q)
};
vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
const p=player,g=greybox,O=g.origin;
function ticks(n){while(n-->0)step(1/120)}
// One animation frame: poll the fpad, then simulate 1/60 s.
function frames(n){while(n-->0){pollGamepads(1/60);if(!paused)ticks(2)}}
function makePad(index=0){return {index,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}}
function btn(fpad,i,on,value){fpad.buttons[i]={pressed:on,value:value??(on?1:0)}}
function at(x,y,z){keys.clear();Object.assign(p,{x:O+x,y,z,vx:0,vy:0,vz:0});angle=targetAngle=0;pitch=targetPitch=.13;airborne=false;flight='ordinary';ticks(3)}
const log=[],padHintEl=document.querySelector('#pad-hint'),menuNote=document.querySelector('#pad-menu');
padHintEl.hidden=menuNote.hidden=true;
// Count every virtual key the pad sends.
const sent=[];const press0=press,release0=release;
press=k=>{sent.push('+'+k);press0(k)};release=k=>{sent.push('-'+k);release0(k)};
assert.equal(demo,g);
// 0. No pad: polling is a no-op and the hint stays hidden.
at(0,8,20);frames(10);assert(padHintEl.hidden&&gamepad.index===null&&!sent.length);
// 1. Connect: hint shown, wording switches to the controller.
stick.id=7;stick.x=.4;stick.z=-.6;
const fpad=makePad();pads.push(fpad);frames(1);
assert(bodyClasses.has('pad')&&stick.id===null&&stick.x===0&&stick.z===0,'connect hides touch controls (body.pad) and lets go of the touch stick');
assert(gamepad.index===0&&!padHintEl.hidden&&!menuNote.hidden,'hint on connect');
assert.equal(padWords('WASD · Space · F · Spin · Hold Shift · Ctrl · E'),'Left stick · Cross · Square · Spin · Hold L2 · Circle · Triangle');
log.push('connect shows the controller hint');
// A new greybox start gets the rehearsal once. No positioned starts in this walk.
{
  const key='joelbot.greybox-v2.splash.v1';
  g.clear();reset('greybox');assert(p.z===86&&g.opening.armed);
  fpad.axes[1]=-1;frames(225);fpad.axes[1]=0;
  assert(g.opening.playing&&g.opening.weight>0);
  btn(fpad,PAD.cross,true);frames(1);btn(fpad,PAD.cross,false);frames(46);
  assert(!g.opening&&!airborne&&p.y===8&&g.pumps===0);
  const liveRing=()=>g.starters.filter(e=>!e.dead);
  assert.equal(liveRing().length,6);assert.equal(p.z,46.71);
  const roaming=()=>g.crowd.agents.filter(a=>a.zone==='hub'&&a.shown()).length;
  assert(g.evac.pending&&!roaming()&&!g.orange.ready()&&!g.canopy.open&&!g.works.online);
  assert.deepEqual(liveRing().map(e=>e.kind),['basic','spring','basic','helmet','spring','basic']);
  const marks=liveRing().map(e=>[e.x,e.z]);
  assert(liveRing().every(e=>g.inPlaza(e)&&e.safeUntil>waterClock));
  frames(38);assert(liveRing().every(e=>!e.alert&&!e.travel));
  frames(16);assert(g.starters[0].alert>.45&&liveRing().every(e=>!e.travel));
  frames(67);assert(health===3&&g.starters[0].travel>0);
  btn(fpad,PAD.square,true);frames(12);btn(fpad,PAD.square,false);frames(12);
  assert.equal(liveRing().length,5);assert.equal(health,3);
  fpad.axes[1]=-1;frames(210);fpad.axes[1]=0;frames(20);
  assert.equal(liveRing().length,0);
  assert(g.parkSave.stop==='hub'&&!g.opening);
  assert.equal(JSON.parse(saves.get(key)).openingComplete,true);
  assert(g.evac.mask===1&&!roaming()&&JSON.parse(saves.get(key)).plazaDefeats===1);
  g.parkSave.load();reset('greybox');assert(g.evac.pending&&!roaming()&&!g.opening);
  fpad.axes[1]=1;frames(175);fpad.axes[1]=0;
  assert.equal(liveRing().length,5);assert(g.starters[0].dead);
  assert(!roaming()&&g.evac.mask===1);
  reset('greybox');
  fpad.axes[1]=1;frames(560);assert(p.z>69);fpad.axes[1]=-1;frames(200);
  assert(!g.opening);fpad.axes[1]=0;
  reset('greybox');assert(!g.opening&&p.z===20);
  g.parkSave.load('entry');reset('greybox');assert(p.z===74&&!g.opening);
  g.clear();reset('greybox');setScout(true);setScout(false);assert(!g.opening);
  startTest('entrance');assert(!g.opening);g.parkSave.resumeSave();
  g.clear();reset('greybox');fpad.axes[1]=-1;frames(204);fpad.axes[1]=0;
  assert(g.opening.playing);frames(315);
  assert(g.opening.playing&&p.z>45&&p.z<48);frames(600);
  assert(g.opening.playing&&g.pumps===0&&!g.works.online);frames(749); // Reveal trimmed by 51 frames at 60 Hz.
  assert(g.opening.playing&&g.pumps===0);frames(63);
  assert(g.opening.assembled&&health===3&&liveRing().length===6);
  for(const [i,e] of liveRing().entries()){
    assert(Math.hypot(e.x-marks[i][0],e.z-marks[i][1])<.01);
    assert(e.safeUntil===Infinity&&!e.travel);
  }
  btn(fpad,PAD.square,true);frames(4);btn(fpad,PAD.square,false);frames(180);
  assert(!attack&&health===3&&liveRing().every(e=>!e.travel&&!e.alert));
  assert(!g.opening&&g.parkSave.stop==='hub'&&p.z>45&&p.z<48&&g.pumps===0);
  btn(fpad,PAD.cross,true);frames(4);assert(airborne);
  btn(fpad,PAD.cross,false);frames(70);
  health=0;reset('greybox');assert(!g.opening&&p.z===20&&!liveRing().length);
  g.parkSave.load();reset('greybox');assert(!g.opening&&!liveRing().length);
  assert(g.evac.pending&&!roaming());
  // Return by ordinary stick input, then use real spins to clear all six.
  fpad.axes[1]=1;frames(278);fpad.axes[1]=0;
  assert(liveRing().length===6&&g.evac.pending);
  for(let i=0;i<40&&g.evac.pending;i++){
    assert(!roaming());
    btn(fpad,PAD.square,true);frames(15);btn(fpad,PAD.square,false);frames(12);
  }
  assert(g.evac.mask===63&&!liveRing().length&&health>0);
  frames(240);assert(roaming()>0&&!g.orange.ready()&&!g.pumps);
  g.parkSave.load();reset('greybox');
  assert(g.evac.mask===63&&roaming()>0&&!g.orange.ready()&&!g.opening);
  startTest('orange');assert(g.orange.ready()&&!g.evac.offline);
  g.parkSave.resumeSave();assert(g.evac.mask===63&&!g.orange.ready());
  g.parkSave.load('hub');reset('greybox');sent.length=0;
  assert(!g.evac.offline&&g.orange.ready()&&roaming()>0);
  log.push('fresh entry, Cross skip, return walk, recovery, old save, scout, debug start and complete shot');
}
// 2. Left stick: deadzone, analogue speed, forward is camera-forward (-z at angle 0).
at(0,8,20);fpad.axes[1]=-.12;frames(30);assert(Math.abs(p.z-20)<1e-9&&Math.abs(p.x-O)<1e-9,'deadzone');
const run=v=>{at(0,8,20);fpad.axes[1]=v;frames(60);fpad.axes[1]=0;const d=20-p.z;frames(30);return d};
const half=run(-.55),full=run(-1);
assert(half>.5&&full>half*1.3,'analogue speed '+[half,full]);
at(0,8,20);fpad.axes[0]=1;frames(40);fpad.axes[0]=0;assert(p.x-O>1&&Math.abs(p.z-20)<.3,'stick right moves right');frames(30);
log.push('left stick: deadzone, analogue (half '+half.toFixed(2)+' vs full '+full.toFixed(2)+')');
// 3. Right stick: orbit and pitch, with a deadzone.
at(0,8,20);const a0=targetAngle,p0=targetPitch;fpad.axes[2]=.1;fpad.axes[3]=-.1;frames(20);
assert.equal(targetAngle,a0);assert.equal(targetPitch,p0);
fpad.axes[2]=1;frames(30);assert(targetAngle<a0-1,'orbit '+(targetAngle-a0));fpad.axes[2]=0;
fpad.axes[3]=1;frames(20);assert(targetPitch>p0+.2,'pitch');fpad.axes[3]=0;frames(2);
log.push('right stick orbits and pitches');
// 4. Cross: pressed vs held (keyboard's variable jump), double jump on a second press.
function jumpPeak(holdFrames){at(0,8,20);btn(fpad,0,true);frames(holdFrames);btn(fpad,0,false);let top=p.y;for(let i=0;i<200&&airborne;i++){frames(1);top=Math.max(top,p.y)}frames(10);return top-8}
const tapH=jumpPeak(1),holdH=jumpPeak(30);
assert(tapH>.3&&holdH>tapH+.2,'held jump higher '+[tapH,holdH]);
at(0,8,20);sent.length=0;btn(fpad,0,true);frames(6);btn(fpad,0,false);frames(6);btn(fpad,0,true);frames(2);
assert.equal(sent.filter(s=>s==='+Space').length,2);assert(combo>=2||p.vy>6,'double jump');btn(fpad,0,false);frames(120);
log.push('Cross: tap '+tapH.toFixed(2)+' vs hold '+holdH.toFixed(2)+', second press doubles');
// 5. Square or R2 spin, including hold and overlap: one press, held until the last is up.
at(0,8,20);sent.length=0;btn(fpad,2,true);frames(1);assert(keys.has('KeyF')&&attack>0,'Square spins');
btn(fpad,7,true,.6);frames(5);btn(fpad,2,false);frames(5);assert(keys.has('KeyF'),'R2 keeps the hold');
btn(fpad,7,false,0);frames(1);assert(!keys.has('KeyF'));assert.deepEqual(sent,['+KeyF','-KeyF']);
frames(90);sent.length=0;btn(fpad,7,true,.35);frames(1);assert(keys.has('KeyF')&&sent[0]==='+KeyF','light R2 pull spins');btn(fpad,7,false,0);frames(90);
log.push('Square / R2 spin with overlap (one press, released on the last button up)');
// 6. L2 or L3: hold on the ground sprints; overlap keeps it; a fresh press in the air dashes.
at(0,8,20);fpad.axes[1]=-1;frames(30);const walk=Math.hypot(p.vx,p.vz);
btn(fpad,6,true,.8);frames(30);assert(sprinting&&Math.hypot(p.vx,p.vz)>walk+1,'L2 sprint '+[walk,Math.hypot(p.vx,p.vz)]);
btn(fpad,10,true);frames(5);btn(fpad,6,false,0);frames(5);assert(sprinting&&keys.has('ShiftLeft'),'L3 keeps the sprint');
btn(fpad,10,false);frames(2);assert(!keys.has('ShiftLeft'));frames(20);assert(!sprinting);fpad.axes[1]=0;frames(40);
at(0,8,20);fpad.axes[1]=-1;btn(fpad,0,true);frames(8);btn(fpad,0,false);assert(airborne);sent.length=0;btn(fpad,10,true);frames(1);
assert(sent.includes('+ShiftLeft')&&dashTime>0,'L3 dashes in the air');btn(fpad,10,false);fpad.axes[1]=0;frames(160);
log.push('L2 / L3: hold sprints, overlap holds, fresh press dashes in the air');
// 7. Circle: Ctrl semantics (in the air it starts the dive / ground pound).
at(0,8,20);btn(fpad,0,true);frames(10);btn(fpad,0,false);frames(4);btn(fpad,1,true);frames(2);
assert(keys.has('ControlLeft')&&(flight==='dive'||diveTime>0),'Circle dives '+flight);btn(fpad,1,false);frames(200);assert(!keys.has('ControlLeft'));
log.push('Circle: Ctrl dive in the air');
// 8. Triangle: interact (E), once per press.
{let calls=0;const real=g.interact;g.interact=q=>{calls++;return real.call(g,q)};at(0,8,20);btn(fpad,3,true);frames(10);btn(fpad,3,false);frames(2);g.interact=real;assert.equal(calls,1,'Triangle interacts once')}
log.push('Triangle: one interact per press');
// 9. Options pauses and resumes; the menu works from the pad; held buttons do not leak across.
const resumeB=document.querySelector('#resume'),creditsB=document.querySelector('#credits'),backB=document.querySelector('#credits-back');
const creditPg=document.querySelector('#credit-page');creditPg.hidden=true;
const sel=document.querySelector('#practice');Object.assign(sel,{tagName:'SELECT'});
pauseMenu.querySelectorAll=()=>[resumeB,creditsB];pauseMenu.contains=()=>true;
at(0,8,20);fpad.axes[1]=-1;btn(fpad,6,true,.8);frames(10);assert(keys.has('ShiftLeft'));btn(fpad,9,true);frames(1);
assert(paused&&!keys.size&&padMove.x===0&&padMove.z===0,'Options pauses and drops pad holds');
const z0=p.z;frames(30);assert.equal(p.z,z0);btn(fpad,9,false);btn(fpad,6,false,0);fpad.axes[1]=0;frames(1);
btn(fpad,13,true);frames(1);btn(fpad,13,false);frames(1);assert.equal(document.activeElement,creditsB,'D-pad down moves focus');
btn(fpad,0,true);frames(1);btn(fpad,0,false);frames(1);assert(!creditPg.hidden&&document.activeElement===backB,'Cross opens credits');
btn(fpad,1,true);frames(1);btn(fpad,1,false);frames(1);assert(paused&&creditPg.hidden,'Circle backs out of credits');
btn(fpad,12,true);frames(1);btn(fpad,12,false);resumeB.focus();sent.length=0;btn(fpad,0,true);frames(1);assert(!paused,'Cross on Resume');
frames(20);assert(!airborne&&!sent.includes('+Space'),'the Cross that resumed does not jump '+JSON.stringify([airborne,sent,p.y,flight]));btn(fpad,0,false);frames(2);
btn(fpad,9,true);frames(1);btn(fpad,9,false);frames(1);assert(paused);btn(fpad,9,true);frames(1);btn(fpad,9,false);frames(1);assert(!paused,'Options resumes');
btn(fpad,9,true);frames(1);btn(fpad,9,false);frames(1);btn(fpad,1,true);frames(1);btn(fpad,1,false);frames(1);assert(!paused,'Circle resumes');
log.push('Options pause/resume, D-pad + Cross menu, Circle back/resume, no leaked jump');
// 10. Disconnect while holding everything: all released, hint hidden; reconnect with buttons
// still held does nothing until they are pressed again.
at(0,8,20);fpad.axes[1]=-1;btn(fpad,6,true);btn(fpad,2,true);frames(10);assert(keys.has('ShiftLeft')&&keys.has('KeyF')&&padMove.z<0);
pads.length=0;frames(1);
assert(!keys.has('ShiftLeft')&&!keys.has('KeyF')&&padMove.z===0&&gamepad.index===null&&padHintEl.hidden,'released on disconnect');
assert(!bodyClasses.has('pad'),'touch controls come back on disconnect');
frames(30);assert(!sprinting&&Math.hypot(p.vx,p.vz)<.5,'no stuck movement '+Math.hypot(p.vx,p.vz));
const again=makePad(1);btn(again,6,true);btn(again,2,true);pads.push(again);sent.length=0;frames(5);
assert(gamepad.index===1&&!sent.some(s=>s[0]==='+'),'reconnect with held buttons sends nothing');
btn(again,2,false);frames(1);btn(again,2,true);frames(1);assert(sent.includes('+KeyF'),'fresh press after reconnect works');btn(again,2,false);btn(again,6,false);frames(60);
// The disconnect event alone also releases.
btn(again,6,true);again.axes[1]=-1;frames(1);btn(again,6,true);frames(2);
for(const f of windowListeners.gamepaddisconnected)f({gamepad:again});
assert(gamepad.index===null&&!keys.has('ShiftLeft')&&padMove.z===0,'disconnect event releases');
pads.length=0;frames(2);
log.push('disconnect (missing pad or event) releases everything; reconnect needs a fresh press');
// 11. Keyboard and touch still work, alongside an idle pad and without it.
const idle=makePad(0);pads.push(idle);frames(1);
at(0,8,20);onkeydown({code:'ShiftLeft',repeat:false,preventDefault(){},target:{}});onkeydown({code:'KeyW',repeat:false,preventDefault(){},target:{}});
frames(40);assert(sprinting&&keys.has('ShiftLeft')&&p.z<18,'keyboard sprint with an idle pad');
onkeyup({code:'KeyW'});onkeyup({code:'ShiftLeft'});frames(30);
at(0,8,20);onkeydown({code:'Space',repeat:false,preventDefault(){},target:{}});frames(2);assert(airborne,'keyboard jump');onkeyup({code:'Space'});frames(120);
at(0,8,20);stick.x=0;stick.z=-1;frames(40);stick.z=0;assert(p.z<18,'touch stick still moves');frames(30);
const jumpBtn={dataset:{key:'Space'}};press0('Space');frames(2);assert(airborne,'touch button path (press) still jumps');release0('Space');frames(120);
pads.length=0;frames(1);
log.push('keyboard and touch unaffected');
// 12. Insecure context: getGamepads throwing never breaks the loop.
setThrow(true);at(0,8,20);frames(10);assert(gamepad.blocked&&gamepad.index===null);setThrow(false);
log.push('getGamepads throwing (insecure page) is harmless');
console.log('Gamepad passed: '+log.join('; '));
`,sandbox);
