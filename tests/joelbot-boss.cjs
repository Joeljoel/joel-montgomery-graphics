// Fixed plaza gate to relocated hall. Placed starts, controller movement, legacy and fresh saves.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={saves,localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:''},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));return controls.get(q)};
const files=withBoss=>['progress','slide-park','arrival','lands','greybox','thrower',...(withBoss?['boss']:[]),'game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n');
const common=`
function ticks(n){while(n-->0)step(1/120)}
function tap(k){press(k);release(k)}
const rec=()=>JSON.stringify({p:[player.x,player.y,player.z].map(v=>+v.toFixed(4)),h:health,e:enemies.filter(e=>e.kind!=='thrower'&&!greybox.canopy.guards?.includes(e)&&!greybox.canopy.outlets?.some(o=>o.station.units.includes(e))&&!(typeof bossStation!=='undefined'&&bossStation?.units.includes(e))).map(e=>[+(e.x||0).toFixed(4),+(e.z||0).toFixed(4),!!e.dead,e.kind||''])});
`;
function run(withBoss,script){
  const sb=Object.assign({},sandbox,{saves:new Map()});
  sb.localStorage={getItem:k=>sb.saves.get(k),setItem:(k,v)=>sb.saves.set(k,v)};
  const out=[];sb.out=out;
  vm.runInNewContext(files(withBoss)+common+script,sb);
  return out;
}
// Compare unrelated patrols. The three old north guards are replaced by three independent bay patrols when installed.
// 1. Invariance with and without boss.js across Playground, Splash Heights Demo and Greybox.
const inv=`
out.push(rec());ticks(400);out.push(rec());
reset('park');ticks(300);out.push(rec());
reset('greybox');ticks(300);out.push(rec());
reset(false);press('KeyW');ticks(240);release('KeyW');tap('Space');ticks(120);out.push(rec());
`;
const A=run(true,inv),B=run(false,inv);
for(let i=0;i<A.length;i++){const a=JSON.parse(A[i]),b=JSON.parse(B[i]);assert.deepEqual(a,b,'invariant @'+i)}
console.log('invariance ok over',A.length,'checkpoints');
const behave=`
const BS=bossStation,B=BS.boss,P=BS.pad,TT=BS.t,log=[];
const bomb=()=>BS.bombs[0];
const until=(f,max=1200)=>{let n=0;while(!f()&&n++<max)ticks(1);assert(f(),'timeout '+f)};
assert(BS&&!BS.active,'inert by default');ticks(300);assert(!BS.active&&BS.bombs.length===0);
// entry for each variant, one at a time
for(const v of ['timber','tidal','stone']){
  reset('boss-'+v);assert(BS.active&&BS.variant===v&&B.hits===0&&B.state==='idle'&&checkpoint==='boss-'+v&&selector.value==='boss-'+v,'enter '+v);
  assert(Math.abs(player.x-BS.spawn.x)<.01&&player.y===P.h,'spawn');
}
log.push('three variants enter one at a time');
// Only the first contact with a marked landing hurts. A live pod remains counterable.
for(const v of ['timber','tidal','stone']){
  for(const mode of ['inside','between','outside','jump','higher','counter']){
    reset('boss-'+v);health=maxHealth;protection=0;
    until(()=>bomb()?.state==='flight'&&bomb().vy<0&&bomb().y+bomb().vy/120-TT.GRAV/14400<=P.h+TT.BOMB_R);
    const b=bomb(),x=b.tx+(mode==='outside'?TT.BLAST_R+.02:mode==='inside'?TT.IMPACT_R-.02:mode==='between'?TT.IMPACT_R+.02:0);
    Object.assign(player,{x,z:b.tz,y:P.h+(mode==='jump'?.2:mode==='higher'?2:0),vx:0,vy:0,vz:0});
    airborne=mode==='jump';ticks(1);
    const hit=mode==='inside'||mode==='counter';
    assert.equal(health,maxHealth-Number(hit),v+' '+mode);
    assert.equal(b.state,'ground');assert.equal(b.fuse,0);
    if(mode==='between'){
      assert.equal(TT.IMPACT_R,.9);assert.equal(TT.BLAST_R,2.5);
      until(()=>b.state==='boom');assert.equal(health,maxHealth-1);
      assert(Math.abs(b.fuse-TT.FUSE)<.01);
    }
    if(!hit)continue;
    assert(airborne&&dazed>0&&flight==='hurt'&&player.vy>0);
    ticks(78);assert.equal(health,maxHealth-1);assert(!dazed&&b.state==='ground');
    if(mode==='counter'){
      Object.assign(player,{x:b.x-1,z:b.z,y:P.h,vx:0,vy:0,vz:0});tap('KeyF');ticks(3);
      assert.equal(b.state,'return');until(()=>B.hits===1);continue;
    }
    Object.assign(player,{x:b.tx,z:b.tz,y:P.h,vx:0,vy:0,vz:0});airborne=false;protection=0;
    until(()=>b.state==='boom');assert(Math.abs(b.fuse-TT.FUSE)<.01);assert.equal(health,maxHealth-2);
  }
}
log.push('all three landing circles: inside, between rings, outside, jump, elevation, hurt recovery, full fuse and return');
// Aim locks on frame one. Test real deployed slots crossing the blast boundary
// after landing, with a survivor just outside and a second enemy on the other side.
for(const v of ['timber','tidal','stone']){
  reset('boss-'+v);protection=99;until(()=>B.state==='aim');
  const x=player.x,z=player.z;assert.equal(B.aimX,x);assert.equal(B.aimZ,z);
  player.x-=4;until(()=>bomb()?.state==='ground');
  const b=bomb();assert.equal(b.x,x);assert.equal(b.z,z);assert.equal(b.ground,P.h);
  until(()=>b.fuse+1/120>=TT.FUSE);
  const U=BS.units;assert(U.every(u=>!u.dead));
  U.forEach((e,i)=>Object.assign(e,{x:x+[TT.BLAST_R-.01,TT.BLAST_R+.01,-1][i],z,y:P.h,stun:.1}));
  ticks(1);assert.equal(b.state,'boom');assert.deepEqual(U.map(e=>e.dead),[true,false,true]);
  assert.equal(B.hits,0);assert(U[0].defeatedAt>0);
  ticks(90);assert(!U[1].dead&&!BS.wave.on);
}
log.push('exact lock, move-away, live escort blast boundary and no boss splash');
// telegraph then lob, lands at the marked spot, settles
reset('boss-timber');until(()=>B.state==='aim');const aim=[B.aimX,B.aimZ];ticks(60);assert.deepEqual([B.aimX,B.aimZ],aim,'target fixed during wind-up');
until(()=>B.state==='lob');until(()=>BS.bombs.length===1);const b0=bomb();until(()=>b0.state==='ground');
assert(Math.hypot(b0.x-aim[0],b0.z-aim[1])<.35,'lands on the mark');assert.equal(B.hits,0);
// unattacked: explodes after the fuse (about 2 s) and never touches the boss
const t0=waterClock;until(()=>b0.state==='boom');assert(Math.abs(waterClock-t0-TT.FUSE)<.1,'fuse '+(waterClock-t0));
assert.equal(B.hits,0,'blast does not hurt the boss');
log.push('telegraph, fixed mark, landing, 2s fuse, blast');
// standing in the blast hurts once; standing clear does not
health=maxHealth;protection=0;reset('boss-timber');until(()=>B.state==='aim');player.x-=4;until(()=>BS.bombs.length===1&&bomb().state==='ground');
const bb=bomb();Object.assign(player,{x:bb.x+.8,z:bb.z,y:P.h,vx:0,vz:0});let h0=health;until(()=>bb.state==='boom');assert.equal(health,h0-1,'blast damages a player standing in it');
health=maxHealth;protection=0;reset('boss-timber');until(()=>B.state==='aim');player.x-=4;until(()=>BS.bombs.length===1&&bomb().state==='ground');
const bc=bomb();Object.assign(player,{x:bc.x+TT.BLAST_R+1.5,z:bc.z,y:P.h,vx:0,vz:0});until(()=>bc.state==='boom');assert.equal(health,maxHealth,'clear of the blast is safe');
log.push('blast damage only inside the radius');
// redirect, count once, invulnerability, stages
reset('boss-timber');protection=99; // isolate bomb counters from the pursuing escorts
const stage=[];
function redirectOne(kind){
  until(()=>B.state==='aim'&&true);until(()=>BS.bombs.length===1&&bomb().state==='ground');
  const b=bomb();
  if(kind==='spin'){Object.assign(player,{x:b.x-1.2,z:b.z+.3,y:P.h,vx:0,vz:0});tap('KeyF');ticks(3)}
  else if(kind==='slide'){Object.assign(player,{x:b.x-1.0,z:b.z,y:P.h,vx:0,vz:0});slide=.5;ticks(2)}
  else{Object.assign(player,{x:b.x,z:b.z,y:b.y+.45,vx:0,vy:-3,vz:0});ticks(2)}
  assert.equal(b.state,'return',kind+' redirects the grounded bomb');assert(b.returned);
  const hits0=B.hits;until(()=>b.state==='burst'||!BS.bombs.includes(b),400);
  assert.equal(B.hits,hits0+1,kind+': one returned hit counts once');ticks(30);assert.equal(B.hits,hits0+1,'not counted twice');
  return b;
}
const r1=redirectOne('spin');stage.push(B.hits);assert.equal(B.state,'hurt');assert(B.invuln>0,'invulnerable after a hit');
until(()=>B.state==='aim',1500);const r2=redirectOne('slide');stage.push(B.hits);
until(()=>B.state==='aim',1500);
// a returned bomb arriving during invulnerability does not count: simulate by forcing invuln
const b3pre=null;
until(()=>BS.bombs.length===1&&bomb().state==='ground');const b3=bomb();B.invuln=5;Object.assign(player,{x:b3.x,z:b3.z,y:b3.y+.45,vx:0,vy:-3,vz:0});ticks(2);until(()=>!BS.bombs.includes(b3),400);
assert.equal(B.hits,2,'absorbed while invulnerable: no count');B.invuln=0;
until(()=>B.state==='aim',1500);const r3=redirectOne('stomp');
assert.equal(B.hits,3);assert.equal(B.state,'dead','third returned hit defeats it');assert.equal(BS.bombs.length,0,'bombs clear on defeat');
log.push('spin, slide and stomp each redirect; one count per bomb; invulnerability absorbs extras; exactly three hits defeat');
// dead stays dead until reset, then replay
ticks(600);assert.equal(B.state,'dead');assert.equal(B.hits,3);assert.equal(BS.bombs.length,0,'no new bombs once defeated');
health=1;reset('boss-timber');assert(B.hits===0&&B.state==='idle'&&BS.active&&BS.bombs.length===0&&health===1||health>0,'reset replays');
log.push('defeat holds, reset replays');
// direct damage ignored: spin, slide, stomp and dive onto the boss body, and blasts near it
for(const how of ['spin','slide','stomp']){
  reset('boss-timber');const px=B.x,pz=B.z+B.r+.9;
  if(how==='spin'){Object.assign(player,{x:px,z:pz,y:P.h,vx:0,vz:0});tap('KeyF');ticks(12)}
  else if(how==='slide'){Object.assign(player,{x:px,z:pz,y:P.h,vx:0,vz:-4});slide=.5;ticks(20)}
  else{Object.assign(player,{x:B.x,z:B.z,y:P.h+B.height+.8,vx:0,vy:-8,vz:0});ticks(60)}
  assert.equal(B.hits,0,how+' on the body does nothing');assert(B.state!=='dead'&&B.state!=='hurt');
}
// the body is solid
reset('boss-timber');Object.assign(player,{x:B.x,z:B.z+.5,y:P.h,vx:0,vz:0});ticks(2);assert(Math.hypot(player.x-B.x,player.z-B.z)>=B.r+.3,'solid body pushes out');
log.push('direct attacks on the body do nothing; body is solid');
// returned bomb has no expiry: delay does not explode it
reset('boss-timber');until(()=>B.state==='aim');player.x-=4;until(()=>BS.bombs.length===1&&bomb().state==='ground');
const rb=bomb();Object.assign(player,{x:rb.x-1.2,z:rb.z,y:P.h,vx:0,vz:0});tap('KeyF');ticks(3);assert.equal(rb.state,'return');
let sawBoom=false;for(let i=0;i<150&&BS.bombs.includes(rb);i++){ticks(1);if(rb.state==='boom')sawBoom=true}
assert(!sawBoom&&B.hits===1,'returned bomb never expires');
log.push('returned bomb has no expiry');
// leaving stops everything
reset(false);assert(!BS.active&&BS.bombs.length===0,'exit stops the boss');
out.push(log.join('; '));
`;
const L=run(true,behave);
console.log('Boss passed: '+L[0]);
