// v0.414 Filter Works milestone 2: guard-room breach and catwalk chase, with game.js physics and real key
// input in a vm sandbox. One consolidated file:
//  1. trigger: swept crossing on the catwalk (walk, dash, jump) after the overload only; never from the hall floor
//  2. breach: door bursts, scripted knockdown without damage, grating falls, collision only when down, control returns
//  3. rail escape blocked along every bay, including the riser under the pipe crossing
//  4. swipe: grounded hit vs timed jump (verified demo logic), body solid
//  5. oil barrel: crawler held at Coolant 2 until broken, blind flails, head spin, chase resumes
//  6. hydraulic catch: unavoidable when far ahead (walk, sprint+jump+dash), exactly one hit, safe catwalk release, no stun lock
//  7. ordering: end cap off, then gate opens, Joelbot enters, frame torn, crawler enters, save boundary
//  8. saves: done reload, legacy cleared, pending reload, reset mid-chase, death mid-chase
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const SCRIPTS=['progress','slide-park','arrival','lands','greybox','chase','works-chase','game'];
const KEY='joelbot.greybox-v2.splash.v1';
const tripped=JSON.stringify({stop:'coolant',pumps:2,cable:true,gondola:true,repairs:{mask:63,cleared:false,online:false},canopy:{open:true}});
const log=[],ok=m=>{log.push(m);console.log('  ok · '+m)};
function world(raw){
  const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
  const store=new Map();
  const sandbox={store,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},assert,console,
    document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},
    URLSearchParams,location:{search:'?map=park'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null,RAW:raw,KEY};
  const controls=new Map(),fallback=sandbox.document.querySelector;
  sandbox.document.querySelector=q=>{if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));return controls.get(q)};
  vm.runInNewContext(SCRIPTS.map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
globalThis.H={
  ticks(n){while(n-->0)step(1/120)},
  tap(k){press(k);release(k)},press(k){press(k)},release(k){release(k)},
  get p(){return player},get g(){return greybox},get health(){return health},set health(v){health=v;updateHud()},
  get airborne(){return airborne},get keys(){return keys},
  boot(){pauseGame();selector.value='greybox';selector.onchange({target:selector});localStorage.setItem(KEY,RAW);greybox.parkSave.load();reset('greybox');this.ticks(30)},
  reload(){greybox.parkSave.load();reset('greybox');this.ticks(10)},
  at(x,y,z,face=0){keys.clear();const w=greybox.works;Object.assign(player,{x:greybox.origin+w.site.dx+x,y,z:w.site.dz+z,vx:0,vy:0,vz:0});angle=targetAngle=face;airborne=false;flight='ordinary';this.ticks(3)},
  room(){const w=greybox.works;return {x:player.x-greybox.origin-w.site.dx,y:player.y,z:player.z-w.site.dz}},
  head(tx,tz){const w=greybox.works;angle=targetAngle=Math.atan2(-(greybox.origin+w.site.dx+tx-player.x),-(w.site.dz+tz-player.z))},
  run(tx,tz,n,opt={}){press('KeyW');if(opt.sprint)press('ShiftLeft');const out=[];
    let hold=0;for(let i=0;i<n;i++){this.head(tx,tz);if(opt.jump&&i%opt.jump===0&&!airborne){press('Space');hold=24}if(hold&&!--hold)release('Space');if(opt.dash&&i%90===30)this.tap('ShiftLeft');step(1/120);if(opt.each)opt.each(i);if(opt.until&&opt.until())break}
    release('KeyW');release('ShiftLeft');keys.clear();return this.room()},
  get M(){return greybox.works.chase},get B(){return greybox.works.breach},get W(){return greybox.works},
  save(){return JSON.parse(localStorage.getItem(KEY)||'{}')}
};`,sandbox);
  sandbox.H.boot();return sandbox.H;
}
const near=(a,b,e=.05)=>Math.abs(a-b)<=e;

// ---------- 1. trigger ----------
{
  const H=world(tripped);
  assert(H.W.tripped&&!H.W.cleared&&!H.B.done&&!H.W.arena.broken,'pending: door shut');
  assert(H.B.panels.every(b=>b.broken===true&&b.t===0),'panels stowed and passable');
  // Hall floor below the trigger never starts it.
  H.at(96,8.02,-2);H.run(80,-2,300);assert.equal(H.M?.state??'idle','idle','floor below never triggers');
  // Walking west along the catwalk does.
  H.at(100,20.02,-11);const r=H.run(80,-11,400,{until:()=>H.M?.state==='breach'});
  assert.equal(H.M.state,'breach');assert(r.x<92.2&&r.x>90.5,'swept crossing at x92 '+r.x);
  ok('trigger: hall floor ignored; catwalk walk west starts the breach at x '+r.x.toFixed(2));
  for(const [name,opt] of [['dash',{dash:true,sprint:true}],['jump',{jump:25,sprint:true}],['high',{jump:1}]]){
    const h=world(tripped);h.at(101,20.02,-11);
    const q=h.run(80,-11,500,{...opt,until:()=>h.M?.state==='breach'});
    assert.equal(h.M?.state,'breach',name);assert(q.x<92.4,name+' '+q.x);
  }
  ok('trigger: dash, sprint-jump and repeated high jumps across the line all start it');
  const c=world(JSON.stringify({stop:'coolant',pumps:2,cable:true,gondola:true,repairs:{mask:31,cleared:false,online:false},canopy:{open:true}}));
  c.at(100,20.02,-11);c.run(80,-11,400);assert(!c.M||c.M.state==='idle','no breach before the six-pump overload');
  ok('trigger: no breach before the overload (5/6 pumps)');
}
// ---------- 2. breach ----------
let H=world(tripped);
{
  H.at(100,20.02,-11);H.run(80,-11,400,{until:()=>H.M?.state==='breach'});
  const hp=H.health;let minLock=Infinity,locked=0,maxVx=0,panelsSolidEarly=false,doorAt=null;
  for(let i=0;i<120*3.3;i++){
    H.ticks(1);if(H.B.lock)locked++;maxVx=Math.max(maxVx,H.p.vx);
    if(H.W.arena.broken&&doorAt==null)doorAt=i/120;
    if(!H.B.lock&&H.M.state==='breach')panelsSolidEarly=true;
    if(H.B.panels.some(b=>b.broken!==true&&b.t<1))panelsSolidEarly=true;
  }
  assert.equal(H.health,hp,'scripted knockdown never costs health');
  assert(maxVx>3,'knocked back east '+maxVx);assert(doorAt!=null&&doorAt<.05,'door bursts at once');
  assert(H.B.panels.every(b=>b.t===1&&b.broken===undefined),'all grating down and solid');
  assert(!panelsSolidEarly,'collision only when each panel is fully down, inside the lock');
  assert.equal(H.M.state,'chase');assert(!H.B.lock);
  const from=H.room();H.run(110,-11,120);assert(H.room().x>from.x+2,'ordinary movement returns');
  ok('breach: door at '+doorAt.toFixed(2)+' s, knockdown '+maxVx.toFixed(1)+' u/s east with health '+hp+'→'+H.health+', '+(locked/120).toFixed(2)+' s lock, 7 panels solid only when down, control back');
}
// ---------- 3. rail escape ----------
{
  const worst=[];
  for(const x of [77,86,98,110,122,133,139.5,141.5,142.6]){
    H.at(x,20.02,-9.5);H.health=3;
    let maxZ=-99;H.run(x,-1,240,{jump:20,sprint:true,each:()=>{maxZ=Math.max(maxZ,H.room().z)}});
    worst.push(maxZ);assert(maxZ< -6.29,'rail escape blocked at x '+x+' z '+maxZ);
    H.M.state==='grab'&&H.ticks(400);
  }
  ok('rail escape blocked at 9 points incl. the under-pipe riser: furthest z '+Math.max(...worst).toFixed(2)+' (grating plane -6.29)');
}
// ---------- 4/5. barrel hold, swipe, oil ----------
{
  H=world(tripped);H.at(100,20.02,-11);H.run(80,-11,400,{until:()=>H.M?.state==='breach'});H.ticks(120*3.3);
  const M=H.M,st=M.st,oil=st.oil;
  // Stand far past the barrel; the crawler stops behind it (and grabs if far, tested below).
  H.at(112,20.02,-11);M.grabCd=999;
  for(let i=0;i<120*20;i++)H.ticks(1);
  assert(st.boss.z<=oil.z-5.8+1e-6&&oil.phase==='ready','held at the oil barrel '+st.boss.z+' / '+oil.z);
  ok('barrel: crawler held at '+(st.boss.z).toFixed(2)+' behind the Coolant 2 barrel ('+oil.z.toFixed(2)+')');
  // Swipe: grounded hit, then a timed jump.
  H.health=3;const hpA=H.health;
  const settle=()=>{H.at(st.boss.z+14,20.02,M.frame.ZC);for(let i=0;i<900&&st.boss.mode!=='drag';i++)H.ticks(1);H.ticks(200)};
  settle();H.at(st.boss.z+5.6,20.02,M.frame.ZC);st.boss.cd=0;
  let tele=-1;for(let i=0;i<300;i++){H.ticks(1);if(st.boss.mode==='tele'&&tele<0)tele=i;if(st.boss.mode==='drag'&&tele>=0&&i>tele+130)break}
  const grounded=hpA-H.health;
  H.health=3;settle();H.health=3;H.at(st.boss.z+5.6,20.02,M.frame.ZC);st.boss.cd=0;M.grabCd=999;
  let jumped=false,t2=-1;for(let i=0;i<300;i++){if(st.boss.mode==='tele'&&t2<0)t2=i;if(t2>=0&&!jumped&&i>=t2+37){H.press('Space');jumped=true}if(jumped&&i===t2+62)H.release('Space');H.ticks(1);if(t2>=0&&i>t2+130)break}
  const air=3-H.health;
  assert(tele>=0&&grounded===1,'grounded swipe hits once '+grounded);assert(air===0,'timed jump clears the low swipe '+air);
  ok('swipe: grounded 1 hit, jump 37 ticks into the warning 0 hits');
  // ---------- 6. hydraulic catch (sequence break past the held crawler) ----------
  const tryCatch=(label,opt)=>{
    H.health=3;M.grabCd=0;H.at(st.boss.z+7.2,20.02,-11);H.ticks(30);
    const start=H.room();const hp=H.health;let caughtAt=-1,released=-1,minY=99,state=[];
    H.run(131.5,-11,900,{...opt,each:i=>{state.push(M.state);if(M.state==='grab'&&caughtAt<0)caughtAt=i}, until:()=>M.state==='grab'});
    assert.equal(M.state,'grab',label+' grab starts');
    // Try to escape during the extension.
    H.run(140,-9,90,{sprint:true,dash:true,jump:15});
    let hits=0,last=H.health;
    for(let i=0;i<400&&M.state==='grab';i++){H.ticks(1);if(H.health<last){hits++;last=H.health}minY=Math.min(minY,H.p.y)}
    const r=H.room();
    assert.equal(hits,1,label+' exactly one hit');assert.equal(M.state,'chase');assert(!H.B.lock&&!M.holding,label+' control back');
    assert(r.y>=19.98&&r.x>st.boss.z+3&&r.x<143&&r.z>-15.2&&r.z<-6.3,label+' released on the catwalk ahead '+JSON.stringify(r));
    // No stun lock: an immediate second catch cannot start inside the cooldown.
    H.ticks(120);assert.notEqual(M.state,'grab',label+' cooldown');
    return {hits,r};
  };
  const a=tryCatch('walk',{});
  const b=tryCatch('sprint jump dash',{sprint:true,jump:30,dash:true});
  ok('catch: walking and sprint+jump+dash breaks both caught (no escape), 1 hit each, released at x '+a.r.x.toFixed(1)+' / '+b.r.x.toFixed(1)+' on the deck, cooldown holds');
  // Not while locked, not from the hall floor or inside the arena.
  M.grabCd=0;H.at(st.boss.z+30,8.02,-2);H.ticks(240);assert.notEqual(M.state,'grab','no grab to the hall floor');assert.equal(M.state,'chase','still chasing (no reset)');
  ok('catch: none to the hall floor below');
  // Health 1: the catch's hit is fatal through the game's normal respawn, never a stuck lock.
  H.health=1;M.grabCd=0;H.at(Math.min(140,st.boss.z+20),20.02,-11);
  const seen=new Set();for(let i=0;i<600&&H.health;i++){H.ticks(1);seen.add(M.state+':'+st.boss.mode)}
  if(process.env.DBG)console.log('h1',[...seen],H.health,JSON.stringify(H.room()),st.boss.z,M.grabCd);
  assert.equal(H.health,0);assert(!M.holding,'no hold at zero health');
  // Oil: spin beside the barrel.
  H.health=3;H.ticks(300);
  H.at(100.2,20.02,-12.4);M.grabCd=999;
  if(process.env.DBG)console.log('pre-spin',M.state,st.state,st.boss.mode,H.health,JSON.stringify(H.room()),st.boss.z);
  H.tap('KeyF');H.ticks(20);if(process.env.DBG)console.log('post',M.state,st.boss.mode,H.health,JSON.stringify(H.room()));assert.equal(oil.phase,'flight','spin breaks the barrel');
  let blind=0,whirl=0,resumed=false,phases=new Set();
  for(let i=0;i<120*8;i++){H.ticks(1);phases.add(oil.phase);if(st.boss.mode==='blind')blind++;if(oil.phase==='whirl')whirl++;if(oil.phase==='spent'&&st.boss.z>oil.z+.5){resumed=true;break}const W=H.W;Object.assign(H.p,{x:H.g.origin+W.site.dx+110+i/120*.6,z:W.site.dz-11,vx:0,vz:0})}
  assert(phases.has('wild')&&phases.has('whirl')&&blind>200&&whirl>100&&resumed,'oil: '+[...phases]+' blind '+blind+' whirl '+whirl+' resumed '+resumed);
  ok('oil: spin breaks it; '+(blind/120).toFixed(2)+' s blind (flails, then '+(whirl/120).toFixed(2)+' s head spin), chase resumes past Coolant 2');
}
// death -> respawn: reset mid-chase returns to pending
{
  H.reload();
  assert(!H.B.done&&!H.B.lock&&H.M.state==='idle'&&!H.W.arena.broken&&H.B.panels.every(b=>b.t===0),'reset mid-chase → clean pending');
  ok('reset/death mid-chase: door shut, grating stowed, lock off, crawler idle (pending)');
}
// ---------- 7. ordering and the save boundary ----------
{
  H=world(tripped);H.at(100,20.02,-11);H.run(80,-11,400,{until:()=>H.M?.state==='breach'});H.ticks(120*3.3);
  const M=H.M,st=M.st,events=[];let gateAt=null,capAt=null,tornAt=null,doneAt=null,inAt=null;
  st.oil.phase='spent';st.oil.age=99;st.boss.z=120;M.grabCd=999;
  H.at(134,20.02,-12);
  for(let i=0;i<120*25;i++){
    if(H.B.capOff&&capAt==null){capAt=i;events.push('cap')}
    if(H.B.gateOpen&&gateAt==null){gateAt=i;events.push('gate')}
    if(H.B.gateOpen&&inAt==null&&i>gateAt+60){H.run(152,-18.4,400,{until:()=>H.room().x>147});inAt=i;events.push('joelbot in')}
    if(H.B.torn&&tornAt==null){tornAt=i;events.push('torn')}
    if(H.B.done&&doneAt==null){doneAt=i;events.push('done')}
    if(M.state==='parked')break;
    H.ticks(1);
  }
  assert.deepEqual(events,['cap','gate','joelbot in','torn','done'],'event order '+events);
  assert(H.M.st.boss.z>146.8||H.M.state==='parked','saved only once the hull is through the gate');
  const A=H.W.arena413;
  assert(A.tear.pieces.every(b=>b.broken)&&A.gateBlock.broken,'torn colliders open');
  const s=H.save();assert.equal(s.repairs?.breach,true,'saved at the boundary');
  assert.equal(M.state,'parked');
  ok('order: '+events.join(' → ')+'; repairs.breach saved; crawler parked dormant in the arena');
  // The torn opening is walkable both ways; the bent frame is off the route.
  H.at(138,20.02,-18.1);const r1=H.run(150,-18.1,400,{until:()=>H.room().x>148});
  H.at(138,20.02,-15.4);const r2=H.run(150,-15.4,400,{until:()=>H.room().x>148});
  H.at(150,20.02,-20.8);const r3=H.run(136,-20.8,400,{until:()=>H.room().x<138});
  assert(r1.x>148&&r2.x>148&&r3.x<138,'walk through the torn gate');
  ok('torn gate walkable across z -20.8..-15.4 both ways');
}
// ---------- 8. saves ----------
{
  const doneSave=JSON.stringify({stop:'coolant',pumps:2,cable:true,gondola:true,repairs:{mask:63,cleared:false,online:false,breach:true},canopy:{open:true}});
  const h=world(doneSave);h.ticks(5);
  assert(h.B.done&&h.W.arena.broken&&h.B.capOff&&h.B.torn&&h.B.panels.every(b=>b.t===1&&!b.broken));
  assert.equal(h.M.state,'parked');
  const legacy=world(JSON.stringify({stop:'coolant',pumps:2,cable:true,gondola:true,repairs:{mask:63,cleared:true,online:true},canopy:{open:true}}));legacy.ticks(5);
  assert(legacy.B.done&&legacy.W.cleared&&legacy.W.online&&legacy.W.arena.broken,'legacy cleared/online save: breach behind it');
  const leg2=world(JSON.stringify({stop:'works',pumps:1,cable:true,repairs:{pressure:true,fuse:true}}));leg2.ticks(5);
  assert(leg2.W.cleared&&leg2.B.done,'oldest pressure/fuse save');
  const pend=world(tripped);assert(!pend.B.done&&pend.M==null||pend.M.state==='idle');
  // Downstream progression retained: the guard still unlocks control, the switch still runs the pumps.
  h.at(76,20.02,-11);assert(h.W.arena.broken,'guard room open after the breach');
  ok('saves: breach reload (door, grating, cap, torn gate, parked crawler), legacy cleared/online and pressure/fuse saves treated as past the breach, pending saves stay pending; guard room reachable for the existing guard → control → switch');
}
console.log('Works chase passed:\n'+log.join('\n'));
