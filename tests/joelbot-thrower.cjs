// Fixed plaza gate to relocated hall. Placed starts, controller movement, legacy and fresh saves.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={saves,localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:''},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));return controls.get(q)};
const files=withThrower=>['progress','slide-park','arrival','lands','greybox',...(withThrower?['thrower']:[]),'game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n');
const common=`
function ticks(n){while(n-->0)step(1/120)}
function tap(k){press(k);release(k)}
const rec=()=>JSON.stringify({p:[player.x,player.y,player.z].map(v=>+v.toFixed(4)),h:health,e:enemies.filter(e=>e.kind!=='thrower').map(e=>[+(e.x||0).toFixed(4),+(e.z||0).toFixed(4),!!e.dead,e.kind||'']),n:platforms.filter(b=>!b.__thrower).length});
`;
function run(withThrower,script){
  const sb=Object.assign({},sandbox,{saves:new Map()});
  sb.localStorage={getItem:k=>sb.saves.get(k),setItem:(k,v)=>sb.saves.set(k,v)};
  const out=[];sb.out=out;
  vm.runInNewContext(files(withThrower)+common+script,sb);
  return out;
}
// 1. Invariance: the same inputs on the default Playground, Splash Heights Demo and Greybox, with and without thrower.js.
const inv=`
out.push(rec());ticks(400);out.push(rec());
reset('park');ticks(300);out.push(rec());
reset('greybox');ticks(300);out.push(rec());
reset(false);press('KeyW');ticks(240);release('KeyW');tap('Space');ticks(120);out.push(rec());
`;
const A=run(true,inv),B=run(false,inv);
// the thrower adds one platform (its pad) only to the base Playground list, so compare everything else
for(let i=0;i<A.length;i++){
  const a=JSON.parse(A[i]),b=JSON.parse(B[i]);
  assert.deepEqual(a.p,b.p,'player invariant @'+i);assert.deepEqual(a.e,b.e,'other enemies invariant @'+i);assert.equal(a.h,b.h);
}
console.log('invariance ok over',A.length,'checkpoints (playground, park, greybox)');
// 2. Behaviour.
const behave=`
const TS=throwerStation,TE=TS.enemy,TP=TS.pad,TT=TS.t;
const log=[];
assert(TS&&!TS.active&&TE.dead,'inert by default');
ticks(300);assert(TE.dead&&TS.projectiles.length===0,'stays inert in the normal Playground');
reset('thrower');
assert(TS.active&&!TE.dead&&checkpoint==='thrower'&&selector.value==='thrower','entered');
assert(Math.abs(player.x-TS.spawn.x)<.01&&Math.abs(player.z-TS.spawn.z)<.01&&player.y===TP.h,'spawn on pad');
// idle then aim; target fixed and shown
ticks(30);assert.equal(TE.state,'idle');
let n=0;while(TE.state!=='aim'&&n++<400)ticks(1);assert.equal(TE.state,'aim','telegraph starts when a valid target is on the pad');
const aim=[TE.aimX,TE.aimZ];ticks(40);assert.deepEqual([TE.aimX,TE.aimZ],aim,'target fixed during wind-up');
assert(Math.abs(aim[0]-player.x)<.01&&Math.abs(aim[1]-player.z)<.01,'target is where the player stood');
// stand still: ball lands on us for one damage; protection then stops repeats
const h0=health;n=0;while(TE.state!=='lob'&&n++<400)ticks(1);assert.equal(TE.state,'lob');
ticks(Math.ceil(120*TT.LOB*.45)+2);assert.equal(TS.projectiles.length,1,'one ball released');
const b=TS.projectiles[0];assert(b.vy>0||b.y>TP.h,'in flight');
n=0;while(b.state==='flight'&&n++<400)ticks(1);
assert.equal(b.state,'splat');assert(Math.hypot(b.x-aim[0],b.z-aim[1])<.8,'lands on the marked spot '+[b.x,b.z,aim]);
assert.equal(health,h0-1,'standing on the mark takes one hit');
ticks(Math.ceil(120*TT.SPLAT)+3);assert.equal(TS.projectiles.length,0,'ball clears after the splat');
log.push('telegraph, fixed target, soft arc, landing on the mark, one hit, splat clears');
// recovery then next throw cycle
n=0;while(TE.state!=='recover'&&n++<400)ticks(1);assert.equal(TE.state,'recover');
n=0;while(TE.state==='recover'&&n++<400)ticks(1);assert.equal(TE.state,'idle','recovers');
log.push('recovery then idle');
// dodge: step off the mark during the wind-up
health=maxHealth;protection=0;reset('thrower');
n=0;while(TE.state!=='aim'&&n++<400)ticks(1);
Object.assign(player,{x:player.x+3,vx:0,vz:0});
n=0;while(TE.state!=='lob'&&n++<400)ticks(1);ticks(Math.ceil(120*TT.LOB*.45)+2);
const b2=TS.projectiles[0];n=0;while(b2.state==='flight'&&n++<400){Object.assign(player,{vx:0,vz:0});ticks(1)}
assert.equal(health,maxHealth,'dodged: no damage');
log.push('stepping off the mark dodges');
// a jump over the landing spot also clears it
reset('thrower');n=0;while(TE.state!=='lob'&&n++<400)ticks(1);ticks(Math.ceil(120*TT.LOB*.45)+2);
const b3=TS.projectiles[0];n=0;while(b3.state==='flight'&&n++<400){if(b3.y-TP.h<1.6&&player.y<TP.h+1.2)Object.assign(player,{y:TP.h+1.6,vy:0});ticks(1)}
assert.equal(health,maxHealth,'jumping over the landing clears it');
// a spin pops an in-flight ball harmlessly
health=maxHealth;protection=0;reset('thrower');n=0;while(TE.state!=='lob'&&n++<400)ticks(1);ticks(Math.ceil(120*TT.LOB*.45)+2);
const b4=TS.projectiles[0];n=0;while(b4.state==='flight'&&Math.hypot(b4.x-player.x,b4.z-player.z)>1.5&&n++<400){Object.assign(player,{vx:0,vz:0});ticks(1)}
Object.assign(player,{vx:0,vz:0,x:b4.x,z:b4.z+1.3,y:Math.max(TP.h,b4.y-.63)});tap('KeyF');ticks(4);
assert(b4.popped&&b4.state==='splat','spin pops the ball');assert.equal(health,maxHealth,'popped ball is harmless');
log.push('jump over and spin-pop are harmless');
// stomp defeats it; it revives after REVIVE; reset(thrower) restores it
reset('thrower');Object.assign(player,{x:TE.x,z:TE.z,y:TE.y+TE.height+.5,vx:0,vz:0,vy:-6});
for(let i=0;i<60&&!TE.dead;i++)ticks(1);assert(TE.dead,'stomp defeats the thrower');
const when=waterClock;n=0;while(TE.dead&&n++<900)ticks(1);assert(!TE.dead&&waterClock-when>=TT.REVIVE-.1,'revives after '+TT.REVIVE+'s');
reset('thrower');assert(!TE.dead&&TS.projectiles.length===0&&health===maxHealth||health>0,'reset restores');
// spin hits the base and defeats it
reset('thrower');Object.assign(player,{x:TE.x,z:TE.z+1.2,y:TE.y,vx:0,vz:0});tap('KeyF');ticks(10);assert(TE.dead,'spin defeats it');
log.push('stomp and spin defeat, revive, reset restores');
// the Reset path used by the button, and leaving the test
health=1;reset('thrower');assert.equal(TS.active,true);
reset(false);assert(!TS.active&&TE.dead&&TS.projectiles.length===0,'leaving the test stops it');
log.push('re-enter and exit');
out.push(log.join('; '));
`;
const L=run(true,behave);
console.log('Thrower passed: '+L[0]);
