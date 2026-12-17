// Fixed plaza gate to relocated hall. Placed starts, controller movement, legacy and fresh saves.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={saves,localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:''},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));return controls.get(q)};
const files=withChase=>['progress','slide-park','arrival','lands','greybox','thrower','boss',...(withChase?['chase']:[]),'game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n');
const common=`
function ticks(n){while(n-->0)step(1/120)}
function tap(k){press(k);release(k)}
const rec=()=>JSON.stringify({p:[player.x,player.y,player.z].map(v=>+v.toFixed(4)),h:health,e:enemies.filter(e=>e.kind!=='thrower').map(e=>[+(e.x||0).toFixed(4),+(e.z||0).toFixed(4),!!e.dead,e.kind||''])});
`;
function run(withChase,script){
  const sb=Object.assign({},sandbox,{saves:new Map()});
  sb.localStorage={getItem:k=>sb.saves.get(k),setItem:(k,v)=>sb.saves.set(k,v)};
  const out=[];sb.out=out;
  vm.runInNewContext(files(withChase)+common+script,sb);
  return out;
}
const inv=`
out.push(rec());ticks(400);out.push(rec());
reset('park');ticks(300);out.push(rec());
reset('greybox');ticks(300);out.push(rec());
reset(false);press('KeyW');ticks(240);release('KeyW');tap('Space');ticks(120);out.push(rec());
`;
const A=run(true,inv),B=run(false,inv);
for(let i=0;i<A.length;i++)assert.deepEqual(JSON.parse(A[i]),JSON.parse(B[i]),'invariant @'+i);
console.log('invariance ok over',A.length,'checkpoints');
const behave=`
const CS=chaseStation,B=CS.boss,P=CS.pad,C=CS.t,log=[];
const until=(f,max=6000)=>{let n=0;while(!f()&&n++<max)ticks(1);assert(f(),'timeout '+f+' '+JSON.stringify([CS.state,B.mode,player.z,B.z]))};
assert(CS&&!CS.active&&CS.state==='off','inert by default');ticks(300);assert(!CS.active);
// entry: placed at the start line, boss dormant at the far end during the countdown
reset('chase');assert(CS.active&&CS.state==='countdown'&&checkpoint==='chase'&&selector.value==='chase','enter');
assert(Math.abs(player.x-P.x)<.01&&Math.abs(player.z-CS.startZ)<.01&&player.y===P.h,'start line');
const z0=B.z;ticks(Math.floor(120*(C.COUNT-.5)));assert.equal(B.z,z0,'boss dormant during the countdown');assert.equal(CS.state,'countdown');
until(()=>CS.state==='chasing');assert.equal(B.mode,'drag');
log.push('opt-in entry, start line, dormant countdown, wakes');
// no health or kill state of any kind on the robot; stomp and spin do nothing to it (it is not an enemy)
for(const k of ['hp','health','hits','dead','defeated'])assert(!(k in B),'no '+k+' on the robot');
assert(!enemies.includes(B)&&!enemies.some(e=>e.kind==='claw'),'not in the enemies list');
// pursuit: stand still and it closes the gap in jerky pulls, telegraphs a swing, then catches you once
reset('chase');health=maxHealth;protection=0;until(()=>CS.state==='chasing');
const gaps=[];let last=B.z,pulls=0,wasPull=false;
until(()=>{if(B.pulling&&!wasPull)pulls++;wasPull=B.pulling;gaps.push(player.z-B.z);return B.mode==='tele'},4000);
assert(pulls>=2,'drags itself in separate claw pulls '+pulls);assert(gaps[gaps.length-1]<C.SWING_GAP+.1&&gaps[0]>gaps[gaps.length-1],'closes the gap');
assert(B.zone&&B.zone.z1>B.zone.z0,'swing zone marked on the floor');
log.push('claw-planted pulls close the gap, swing zone telegraphed');
// swing: jump clears it, staying low takes a hit
let zoneHit=false;
{const h0=health;until(()=>B.mode==='swing');Object.assign(player,{y:P.h+1.6,vy:0});until(()=>B.mode==='drag',200);assert.equal(health,h0,'a jump clears the swing');}
reset('chase');health=maxHealth;protection=0;until(()=>CS.state==='chasing');until(()=>B.mode==='tele',4000);
{const h0=health;until(()=>B.mode==='swing');Object.assign(player,{z:Math.min(B.zone.z1-.5,Math.max(B.zone.z0+.5,player.z)),y:P.h,vy:0,vz:0});until(()=>B.mode==='drag',200);assert(health<h0||B.mode==='stagger','low inside the zone is hit')}
log.push('jump clears the swing, standing low in the zone is hit');
// caught: one hit, then it staggers and does not chain-hit
reset('chase');health=maxHealth;protection=0;until(()=>CS.state==='chasing');
until(()=>B.mode==='stagger',9000);assert(health<maxHealth,'caught costs health');const h1=health;ticks(Math.floor(120*(C.STAGGER-.4)));assert.equal(health,h1,'staggers instead of chain-hitting');
log.push('caught: one hit then stagger');
// retry: reset restores the start
reset('chase');assert(CS.state==='countdown'&&Math.abs(B.z-CS.topZ-6)<.01&&Math.abs(player.z-CS.startZ)<.01&&B.mode==='idle','retry restarts at the start');
// escape: run away from it (hold S toward the camera, sprint) and reach the exit
health=maxHealth;protection=0;until(()=>CS.state==='chasing');press('KeyS');press('ShiftLeft');
let minGap=99;until(()=>{minGap=Math.min(minGap,player.z-B.z);return CS.state==='escaped'},30000);release('KeyS');release('ShiftLeft');
assert(minGap>3.7,'sprinting stays ahead of it, min gap '+minGap.toFixed(1));assert(player.z>CS.exitZ);assert.equal(B.mode,'idle','it stops once you escape');
const zEnd=B.z;ticks(300);assert.equal(B.z,zEnd,'stays stopped after escape');
log.push('running away reaches the exit (min gap '+minGap.toFixed(1)+'), robot stops');
// a plain run (no sprint) is still a chase: it gains when you dawdle
reset('chase');health=maxHealth;protection=0;until(()=>CS.state==='chasing');press('KeyS');ticks(240);release('KeyS');
const g1=player.z-B.z;ticks(360);assert(player.z-B.z<g1,'dawdling lets it catch up');
// leaving stops it
reset(false);assert(!CS.active&&CS.state==='off','leaving stops the test');
out.push(log.join('; '));
`;
const L=run(true,behave);
console.log('Chase passed: '+L[0]);
