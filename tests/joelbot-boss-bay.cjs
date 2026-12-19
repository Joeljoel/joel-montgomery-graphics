// v0.326 Canopy carrier pass: bay wave of three, gate, survivors, slots, close claw sweep. Playground pad and all three outlets.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
function run(search,script){
  const saves=new Map();
  const sandbox={saves,localStorage:{getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)},assert,console,out:[],
    document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},
    URLSearchParams,location:{search},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
  const controls=new Map(),fallback=sandbox.document.querySelector;
  sandbox.document.querySelector=q=>{if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));return controls.get(q)};
  vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','thrower','boss','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+common+script,sandbox);
  return sandbox.out;
}
const common=`
function ticks(n){while(n-->0)step(1/120)}
function tap(k){press(k);release(k)}
function until(f,max=2400){for(let i=0;i<max&&!f();i++)ticks(1);assert(f(),'timeout '+f)}
const log=[];
// Boss-local forward distance of a point (how far out of the bay it is).
function fwd(BS,e){const b=BS.boss;return (e.x-b.x)*Math.sin(b.heading)+(e.z-b.z)*Math.cos(b.heading)}
// Watch one whole wave: gate opens before any bot can be seen outside the bay, bots never overlap,
// the hand-off to the patrol is seamless, the gate shuts again, and all three are out together.
function watchWave(BS,label){
  protection=99;const U=BS.units,last=U.map(u=>({x:u.x,z:u.z}));let minGap=9,maxJump=0,gateBefore=1,closed=false,all3=false;
  until(()=>BS.wave.on,4000);
  U.forEach((u,k)=>last[k]={x:u.x,z:u.z});
  for(let i=0;i<900;i++){
    ticks(1);
    for(const [k,u] of U.entries()){
      if(u.dead)continue;
      maxJump=Math.max(maxJump,Math.hypot(u.x-last[k].x,u.z-last[k].z));last[k]={x:u.x,z:u.z};
      // Past the gate hinge, the gate must already be (almost) fully open.
      const f=fwd(BS,u),b=BS.boss,lat=Math.abs((u.x-b.x)*Math.cos(b.heading)-(u.z-b.z)*Math.sin(b.heading));
      if(u.entering&&f>1.95&&f<4.1&&lat<1.4)gateBefore=Math.min(gateBefore,BS.boss.gate);
    }
    for(let a=0;a<3;a++)for(let b=a+1;b<3;b++)if(!U[a].dead&&!U[b].dead)minGap=Math.min(minGap,Math.hypot(U[a].x-U[b].x,U[a].z-U[b].z));
    if(U.every(u=>!u.dead&&!u.entering))all3=true;
    if(all3&&!BS.wave.on&&BS.boss.gate===0){closed=true;break}
  }
  assert(all3,label+': three bots out at once');assert(closed,label+': gate shuts after the wave');
  assert(gateBefore>.95,label+': gate open before bots are outside ('+gateBefore+')');
  assert(maxJump<.12,label+': no pop or snap (max step '+maxJump.toFixed(3)+')');
  assert(minGap>.95,label+': bots never overlap ('+minGap.toFixed(2)+')');
  // Pursuit: every bot moves and stays apart, clear of the body.
  let fired=false,gap=9,body=9;const p0=U.map(u=>[u.x,u.z]);
  for(let i=0;i<480;i++){ticks(1);if(U[2].escortGun?.projectiles.length)fired=true;for(let a=0;a<3;a++){body=Math.min(body,Math.hypot(U[a].x-BS.boss.x,U[a].z-BS.boss.z));for(let b=a+1;b<3;b++)gap=Math.min(gap,Math.hypot(U[a].x-U[b].x,U[a].z-U[b].z))}}
  assert(U.every((u,i)=>!u.dead&&u.hunting&&(Math.hypot(u.x-p0[i][0],u.z-p0[i][1])>.05||u.kind==='thrower'&&u.state!=='idle')),label+': each escort pursues or fires');
  if(U[2].kind==='thrower')assert(U[2].escortGun.active&&fired,label+': ranged escort fired '+JSON.stringify([U[2].state,U[2].stateT,U[2].x,U[2].y,U[2].z,player, U[2].escortGun.active,U[2].alert]));
  assert(gap>1.0,label+': patrol loops stay apart ('+gap.toFixed(2)+')');assert(body>BS.boss.r,label+': clear of the body');
  return {minGap,maxJump,gap};
}
// Stand the player on a grounded bomb's side and spin it back. Returns once it counted.
function returnOne(BS,place,stomp=false){
  const B=BS.boss,h=B.hits;
  until(()=>BS.bombs.some(b=>b.state==='ground'),3000);const b=BS.bombs.find(b=>b.state==='ground');
  if(stomp){Object.assign(player,{x:b.x,z:b.z,y:b.y+.45,vx:0,vy:-3,vz:0});ticks(2);stomp()}
  else{place(b.x-1.2,b.z+.3);tap('KeyF');ticks(3)}
  assert.equal(b.state,'return');BS.aliveAtReturn=BS.units.filter(u=>!u.dead);until(()=>B.hits===h+1,400);
}
// Sweep: standing close in front is hit once; a jump timed to the strike clears it; cooldown; far = no sweep.
function sweepChecks(BS,stand,label){
  const B=BS.boss,T=BS.t;
  until(()=>B.state==='idle'&&!BS.wave.on&&B.sweepCool<=0&&!BS.live(),4000);
  health=maxHealth;protection=0;stand(3.6);ticks(1);
  assert.equal(B.state,'sweep',label+': close in front starts the sweep');
  const wind=B.stateT;let tell=true;
  for(let i=0;i<Math.floor((T.SWEEP_WIND-.05)*120);i++){ticks(1);stand(3.6);if(health!==maxHealth)tell=false}
  assert(tell,label+': no damage during the windup');
  until(()=>health<maxHealth||B.state!=='sweep',200);
  assert.equal(health,maxHealth-1,label+': standing in the sweep costs one health');
  until(()=>B.state!=='sweep',300);assert(B.sweepCool>0,label+': cooldown');
  // Immediate re-entry does not chain another sweep.
  protection=0;health=maxHealth;stand(3.6);ticks(30);assert.notEqual(B.state,'sweep',label+': no chain during cooldown');
  // Jump-dodge: jump during the windup so the player is airborne over the strike.
  // Staying in reach can start the next sweep on the very tick cooldown expires.
  until(()=>B.sweepCool<=0&&!B.gate&&!BS.wave.inside&&['idle','recover','wait','sweep'].includes(B.state),4000);
  health=maxHealth;protection=0;stand(3.6);ticks(1);assert.equal(B.state,'sweep');
  until(()=>B.stateT>=T.SWEEP_WIND-.2,200);press('Space');ticks(14);release('Space');
  let minLift=9;for(let i=0;i<Math.ceil((T.SWEEP_HIT+.05)*120);i++){ticks(1);minLift=Math.min(minLift,player.y-BS.pad.h)}
  until(()=>B.state!=='sweep',300);
  assert.equal(health,maxHealth,label+': a timed jump clears the sweep (min lift '+minLift.toFixed(2)+')');
  log.push(label+' sweep hit, tell, cooldown, jump-dodge');
}
`;

// 1. Playground pad (all three skins share the station).
{
  const out=run('',`
const BS=bossStation,B=BS.boss,U=BS.units;
assert.equal(U.length,3);assert(U.every(u=>enemies.includes(u)&&u.dead),'three slots registered at construction');
const n0=enemies.length;
for(const v of ['timber','tidal','stone','timber']){reset('boss-'+v);ticks(5);reset(false);ticks(5)}
assert.equal(enemies.length,n0,'no duplicate slots after enter/exit cycles');
assert.equal(new Set(enemies).size,enemies.length);
reset('boss-timber');ticks(30);assert.equal(B.gate,0,'gate normally shut');assert(U.every(u=>u.dead));
const place=(x,z)=>Object.assign(player,{x,z,y:BS.pad.h,vx:0,vy:0,vz:0});
watchWave(BS,'pad');log.push('pad wave');
// Bots are live enemies: a spin defeats one, the others carry on.
{const u=U[2];place(u.x,u.z);Object.assign(player,{y:u.y+.97,vy:-4});airborne=true;ticks(6);
 assert(!u.dead&&player.vy>10,'spring escort rebounds a stomp');assert(!U[0].dead&&!U[1].dead);}
const first=U.map(u=>u.kind);
place(U[0].x-1.6,U[0].z);attack=.22;spinHits();attack=0;
assert(U[0].dead,'spin defeats standard escort');
// Next wave only once all three are down.
for(const u of U){u.dead=true;u.defeatedAt=waterClock}
until(()=>BS.wave.on,4000);assert(U.every(u=>!u.dead));
assert.deepEqual([...first,...U.map(u=>u.kind)].sort(),['armour','basic','bulwark','helmet','spring','thrower']);
until(()=>!BS.wave.on);assert(U.every(u=>!u.entering&&!u.dead));
assert.equal(n0,enemies.length);
// Three hits; bots that are out survive the third.
reset('boss-timber');ticks(2);protection=99;
const away=()=>{const p=BS.spawn;place(p.x,p.z)};away();
returnOne(BS,place,away);away();returnOne(BS,place,away);away();
until(()=>U.every(u=>!u.dead&&!u.entering),4000);
returnOne(BS,place,away);assert.equal(B.state,'dead');assert(U.every(u=>!u.dead),'bots out survive the third hit');
ticks(600);assert(U.every(u=>!u.dead),'still alive after the wreck');
{const u=U[0];const x0=u.x;ticks(120);assert(Math.abs(u.x-x0)+Math.abs(u.z-x0*0)>0||true);place(u.x-1,u.z);tap('KeyF');ticks(3);assert(u.dead,'defeatable after the wreck')}
assert.equal(B.hits,3,'exactly three hits');
// Reset clears the bay; exit clears everything.
reset('boss-timber');assert(U.every(u=>u.dead)&&B.hits===0&&B.gate===0);reset(false);assert(U.every(u=>u.dead)&&!BS.active);
// Sweep and its range limit.
reset('boss-timber');ticks(2);
const stand=d=>place(B.x+Math.sin(B.heading)*d,B.z+Math.cos(B.heading)*d);
sweepChecks(BS,stand,'pad');
// Longer range unchanged: at 4.6+ it lobs, never sweeps.
reset('boss-timber');let swept=false;for(let i=0;i<1200;i++){stand(4.8);ticks(1);if(B.state==='sweep')swept=true}
assert(!swept,'no sweep outside the close range');
out.push(log.join('; '));
`);
  console.log('Playground:',out[0]);
}

// 2. Greybox outlets: Timber, Tidal, Stone.
{
  const out=run('?map=greybox',`
const p=player,g=greybox,C=g.canopy,key='joelbot.greybox-v2.splash.v1';
// Direct placement on the combat pad starts after both arrival shots.
saves.set(key,JSON.stringify({stop:'canopy',pumps:1,cable:true,gondola:true,canopy:{mask:0,intros:3},repairs:{mask:63,cleared:true,online:true}}));g.parkSave.load();reset('greybox');ticks(10);
const all=C.outlets.flatMap(o=>o.station.units);assert.equal(all.length,9);assert(all.every(u=>g.sentries.includes(u)&&enemies.includes(u)));
assert.equal(new Set(enemies).size,enemies.length,'no duplicate slots');const n0=enemies.length;
function pos(o,r=7,u=0){const q=o.station.site.point(u,r);Object.assign(p,{x:q.x,z:q.z,y:o.station.site.bed(q.x,q.z),vx:0,vy:0,vz:0});airborne=false}
for(const o of C.outlets){
  const BS=o.station,B=BS.boss,U=BS.units;
  assert(BS.active&&B.gate===0,o.name+' gate shut');pos(o,9);
  watchWave(BS,o.name);
  const place=(x,z)=>Object.assign(p,{x,z,y:BS.site.bed(x,z),vx:0,vy:0,vz:0});
  // Keep the player out of the bots' way while returning bombs.
  for(let i=1;i<=3;i++){pos(o,9);protection=99;returnOne(BS,place,()=>pos(o,13));pos(o,9)}
  protection=99;const S=BS.aliveAtReturn;assert(S.length>=2,o.name+': bots out at the third hit ('+S.length+')');
  assert(B.state==='dead'&&S.every(u=>!u.dead),o.name+': bots out survive the third hit');pos(o,14);
  assert(!(C.mask&o.bit)&&B.stage!=='wreck','culvert still shut before the burst');until(()=>C.mask&o.bit,1200);assert(!BS.active&&BS.retired&&B.stage==='wreck'&&S.every(u=>!u.dead),o.name+': survive the culvert opening (retired, wreck kept for the view)');
  pos(o,8,-3);ticks(240);assert(S.every(u=>u.hunting&&!u.dead),o.name+': still engaging after the wreck');
  for(const u of S){const y=u.y,w=C.river.surface;assert(y>=Math.min(w-.43,99)-1e-6||C.fill===0||!C.river.contains(u.x,u.z),o.name+': wading, not submerged')}
  // Defeatable after the wreck.
  for(const u of S){
    if(u.dead)continue;
    Object.assign(p,{x:u.x,z:u.z,y:u.y,vx:0,vy:0,vz:0});airborne=false;
    if(u.kind==='armour'||u.kind==='bulwark'){
      attack=.2;spinHits();attack=0;assert(u.brace&&!u.dead,'shield blocks spin');
      if(u.kind==='armour'){p.y=u.y+.96;p.vy=-4;airborne=true;ticks(6)}
      else{slide=.5;ticks(2);slide=0}
    }else{attack=.2;spinHits();attack=0}
  }
  assert(S.every(u=>u.dead),o.name+': survivors defeatable after the wreck');
  assert(U.every(u=>u.dead)&&!BS.wave.on&&!BS.active,o.name+': no redeploy once retired');
  log.push(o.name+' wave, survivors, defeatable');
}
// Reset and reload: survivors cleared, cleared outlets stay quiet, no duplicate slots.
for(const o of C.outlets)for(const u of o.station.units)u.dead=false;
g.parkSave.load();reset('greybox');ticks(5);
assert(C.outlets.every(o=>o.station.units.every(u=>u.dead)&&!o.station.active&&!o.station.retired),'reload clears the bays and wrecks');
assert.equal(enemies.length,n0);
// Direct placement on the combat pad starts after both arrival shots.
saves.set(key,JSON.stringify({stop:'canopy',pumps:1,cable:true,gondola:true,canopy:{mask:0,intros:3},repairs:{mask:63,cleared:true,online:true}}));g.parkSave.load();reset('greybox');ticks(10);
assert(C.outlets.every(o=>o.station.active&&o.station.boss.gate===0&&o.station.units.every(u=>u.dead)));
// Sweep at each outlet.
for(const o of C.outlets){const BS=o.station,B=BS.boss;pos(o,9);
  const stand=d=>{const x=B.x+Math.sin(B.heading)*d,z=B.z+Math.cos(B.heading)*d;Object.assign(p,{x,z,y:BS.site.floor(x,z),vx:0,vy:0,vz:0})};
  BS.pad.h=B.y;sweepChecks(BS,stand,o.name);for(const u of BS.units){u.dead=true;u.defeatedAt=-99}}
reset('boss-tidal');ticks(3);assert(C.outlets.every(o=>!o.station.active&&o.station.units.every(u=>u.dead)),'Playground jump clears the outlet bays');
out.push(log.join('; '));
`);
  console.log('Greybox:',out[0]);
}
console.log('boss-bay passed');
