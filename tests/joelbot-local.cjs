const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const sandbox={assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=park'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
vm.runInNewContext(fs.readFileSync('joelbot/game.js','utf8')+`
function ticks(n){for(let i=0;i<n;i++)step(1/120)}


function fresh(){keys.clear();reset()}
function tap(k){press(k);release(k)}
function until(f){for(let i=0;i<650&&!f();i++)ticks(1);assert.ok(f(),JSON.stringify({player,flight,combo}))}
fresh();press('ControlLeft');ticks(20);assert(crouching());assert.equal(player.z,1.5);
press('Space');ticks(1);assert(mega&&player.vy>11);
fresh();press('KeyW');ticks(5);tap('ControlLeft');assert(slide>0);
for(const slope of [false,true]){
  fresh();player.z=slope?-116:1;player.y=slope?rampHeight(-116)+2:2;airborne=true;
  press('ControlLeft');until(()=>!airborne);ticks(2);assert.equal(player.vy,0);
  assert(slope?slide>0&&player.vz<0:crouching());
}
fresh();player.y=2;airborne=true;tap('ControlLeft');until(()=>player.vy>0);assert(mega);
console.log('1 passed')
fresh();let apex=0;
for(let i=1;i<=6;i++){
 press('Space');ticks(1);assert.equal(combo,Math.min(5,i));assert.equal(flipTime>0,i>=3);
 until(()=>player.vy<=0);assert(i>5||player.y>apex);apex=player.y;release('Space');until(()=>!airborne);
}
ticks(65);assert.equal(combo,0);
fresh();airborne=true;player.y=1;handleFace(wall,0,1);assert(!grip&&!vault);
Object.assign(player,{z:-30,y:-.58});flight='dive';enterWater();tap('ShiftLeft');ticks(2);
assert(plunge.burst>0&&Math.abs(player.vz)<1);ticks(20);assert.equal(plunge.burst,0);
console.log('2 passed')
fresh();tap('KeyF');ticks(43);assert.equal(attack,0);
mouseSpin=true;spinAttack();ticks(172);assert(attack>0&&extraTurns>2);ticks(32);assert(dazed>0&&!attack);
tap('Space');ticks(5);assert(!airborne);ticks(120);assert(!dazed);
fresh();player.y=4;player.vy=0;airborne=true;tap('KeyF');ticks(23);assert(player.y<=4&&player.y>3.8);
tap('ControlLeft');assert(corkscrew);until(()=>hero>0);assert(!airborne&&!attack&&!corkscrew);ticks(60);assert(!hero&&!airborne);
console.log('3 passed')
for(const kind of ['armour','helmet']){
 fresh();health=3;reset('arena');const e=enemies.find(e=>e.kind===kind);
 Object.assign(player,{x:e.x,y:e.y,z:e.z});
 spinAttack();spinHits();assert.equal(e.dead===true,kind==='helmet');e.dead=false;attack=0;
 player.y=e.y+.8;player.vy=-6;touchEnemy(e.y+1);
 assert.equal(e.dead,kind==='armour');assert.equal(health,kind==='helmet'?2:3);
 if(kind==='helmet')assert(dazed&&protection>0);
}
fresh();health=3;daze();damage(0,0);assert.equal(health,2);assert(dazed);damage(0,0);assert.equal(health,2);
console.log('4 passed')
fresh();reset('arena');Object.assign(player,{x:1.7,z:-159,y:5});airborne=true;tap('ControlLeft');until(()=>cracked.broken);
const gone=cracked.tiles.filter(t=>t.broken);assert(gone.length>0&&gone.length<10&&gone.every(t=>t.x>=0));
until(()=>player.y<2);Object.assign(player,{x:-2,z:-159,y:5,vy:-2});flight='ordinary';airborne=true;
until(()=>!airborne);assert.equal(player.y,cracked.h);reset('ride');assert(cracked.tiles.every(t=>!t.broken));
console.log('5 passed')

fresh();player.y=9;airborne=true;press('KeyF');ticks(220);
assert(attack>0&&airborne&&player.vy>=-2.46&&player.y<9);
release('KeyF');ticks(25);assert(!attack&&!dazed);
fresh();press('ControlLeft');ticks(25);press('Space');ticks(1);
assert(player.vy>15&&chargedLaunch&&dust.some(d=>d.smoke));
ticks(15);assert(player.vy<11&&player.vy>8);
function boostAt(speed,when){
  fresh();Object.assign(player,{z:-29,y:floatY,vy:-speed});flight='dive';enterWater();
  until(()=>plunge.age/plunge.duration>=when);
  const start=player.y;
  if(when){
    tap('Space');ticks(1);assert(player.y>start);
    if(plunge){const v=plunge.lift;tap('Space');assert.equal(plunge.lift,v)}
  }
  until(()=>flight==='rebound');return player.vy;
}
const normal=boostAt(24,0),rising=boostAt(24,.73),early=boostAt(24,.23),shallow=boostAt(10,.73);
assert(rising>normal+4&&rising>early&&rising>shallow);
console.log('Rotor, charged liftoff and underwater jump passed',{normal,rising,early,shallow});


for(const dir of [-1,1]){
  fresh();
  reset('track');player.z=-35;
  press(dir>0?'KeyS':'KeyW');press('KeyF');until(()=>dazed);
  const z=player.z;keys.clear();ticks(32);
  assert((player.z-z)*dir>.85&&tumbleSpeed>4);
  ticks(90);assert(!dazed&&Math.abs(player.vz)<.1);
}


fresh();press('Space');ticks(35);release('Space');press('KeyF');ticks(18);
assert(attack&&canDouble);tap('Space');assert(!attack&&flight==='double'&&!canDouble);
release('KeyF');press('KeyF');ticks(13);tap('ShiftLeft');
assert(!attack&&flight==='dash'&&!canDash&&canDouble);
fresh();press('KeyF');ticks(25);tap('Space');ticks(1);
assert(airborne&&!attack);
console.log('Spin interruption passed');

fresh();Object.assign(player,{x:0,z:-29,y:floatY,vz:-7,vy:-16});flight='dive';diveTime=.33;corkscrew=true;enterWater();assert(plunge.rollTime===.33&&player.vz< -6);ticks(12);assert(player.z< -29.5);
for(const kind of ['helmet','spring','armour',undefined]){
  fresh();press('KeyW');ticks(7);tap('ControlLeft');
  const enemy=enemies[0],beforeSlide=health;
  Object.assign(enemy,{x:player.x,z:player.z-1.1,y:player.y,kind,dead:false,stun:0});
  touchEnemy(player.y);
  assert.equal(!!enemy.dead,kind!=='armour');
  assert(kind==='armour'?enemy.brace&&slide===0:slide>0);
  assert.equal(health,beforeSlide);
}
`,sandbox);
