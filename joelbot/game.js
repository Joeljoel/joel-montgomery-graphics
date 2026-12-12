'use strict';
function sound(name){globalThis.joelAudio?.play(name)}
const buildVersion='0.3.5';
document.querySelector('#version').textContent='v'+buildVersion;
const canvas = document.querySelector('canvas');
const keys = new Set();
const dock={x:0,z:-23,w:9,d:6,h:.35,runway:true};
const pool={x:0,z:-33,w:10,d:14,h:0};
const wall={x:0,z:pool.z,w:12,d:1.2,h:4.4};
const floatY=-.58;
let waterClock=0, plunge=null;
const drops=[], ripples=[];
const platforms = [
  {x:0,z:1,w:7,d:7,h:0,runway:true}, {x:-1.6,z:-7,w:4,d:5,h:0,turf:"#81c6b4"},
  {x:2.7,z:-6.7,w:4,d:4.8,h:2,turf:"#f1c074"}, {x:6.25,z:1,w:5.5,d:4,h:0},
  {x:12,z:-54,w:6,d:117,h:0,track:true,turf:'#e8ab80'},
  {x:0,z:-13,w:6,d:4,h:.65},
  {x:-1,z:-17.5,w:5,d:3,h:1.55,turf:'#f1c074'},
  dock,
  {x:0,z:-42.5,w:10,d:5,h:.24,turf:'#81c6b4'},
  {x:1,z:-49,w:5,d:4,h:1.05},
  {x:2,z:-55,w:5,d:4.6,h:2.95,turf:'#f1c074'},
  {x:-.5,z:-61,w:4,d:3,h:1.6},
  {x:-2,z:-66,w:5,d:4,h:2.25},
  {x:0,z:-73,w:8,d:6,h:3.15,turf:'#81c6b4'},
  {x:-6,z:1,w:2,d:6,h:8,thickness:10,turf:'#f1c074'},
  {x:-1,z:-86.5,w:7,d:7,h:3.5,turf:'#f1c074'},
  {x:0,z:-100,w:8,d:7,h:3.15,turf:'#81c6b4'},
  {x:-12.2,z:1,w:2,d:6,h:9,thickness:11,turf:'#f1c074'},
  {x:-9.1,z:1,w:4.2,d:6,h:0},
  {x:-4,z:-24.5,w:2.6,d:4,h:8,turf:'#f1c074'},
  {x:-6.5,z:-20,w:3.5,d:4,h:4.2},
  {x:-5.5,z:-15.5,w:3.5,d:3,h:2.1},
  {x:-7.25,z:5.5,w:7.5,d:3,h:0}
];
// The second stretch starts flush with the last deck of the dash course.
const launchDeck={x:0,z:-107,w:8,d:7,h:3.15,runway:true};
const lagoon={x:0,z:-143.5,w:10,d:15,h:0};
const jet={x:0,z:-148,r:1.64};
const cracked={x:0,z:-159,w:6,d:5,h:3.35,thickness:.42,fragile:true};
const arena={x:0,z:-167,w:12,d:21,h:.2,turf:'#81c6b4'};
const ramp={from:-110.5,to:-122,top:3.15,bottom:.35,width:6};
// Grade is height gained per unit of +Z travel. Speed on the rail is signed.
const rail={x:0,from:ramp.to,to:-136,h:ramp.bottom,grade:0};
const incline={x:6,from:ramp.from,to:-130,h:ramp.top};
incline.grade=(incline.h-ramp.bottom)/(incline.from-incline.to);
const rails=[rail,incline];
const ride={ramp,rails,lagoon,jet,cracked};
function railHeight(r,z){return r.h+(z-r.from)*r.grade}
const upperStop={x:6,z:-108,w:4,d:5,h:ramp.top};
const lowerStop={x:6,z:-133,w:4,d:6,h:ramp.bottom};
platforms.push(launchDeck,{x:0,z:-153.75,w:8,d:5.5,h:3.35},cracked,arena,upperStop,lowerStop);
const player = {};
const enemies=[
  {home:platforms[5],range:1.65,phase:0},
  {home:platforms[8],range:2.5,phase:0},
  {home:platforms[10],range:1.34,phase:1,kind:'spring'},
  {home:arena,range:2.5,phase:1,kind:'spring',lane:3},
  {home:arena,range:3.55,phase:2,kind:'flyer',lane:-1},
  {home:arena,range:2.24,phase:0,lane:-6}
];
const maxHealth=3;
let health=maxHealth, protection=0, collected=0, checkpoint=false;
const pickups=[];
function trail(home,points){
  for(const [x,y,z,move] of points)pickups.push({home,x,y,z,move,taken:false});
}
trail(platforms[0],[[-.85,.7,-1],[-.8,2.2,-3.6]]);
trail(platforms[1],[[-1.6,.7,-7]]);
trail(platforms[2],[[2,2.45,-4.55,'Vault'],[2.7,2.7,-6.7],[2.7,4.9,-8,'Double jump']]);
trail(platforms[5],[[0,1.4,-12],[0,4,-13,'Stomp']]);
trail(platforms[6],[[-1,2.25,-17.5]]);
trail(platforms[18],[[-9.1,1.9,1],[-9.1,4,1,'Wall kick'],[-9.1,6.4,1,'Wall kick']]);
trail(platforms[17],[[-12,9.7,1]]);
trail(platforms[4],[[12,.7,0],[12,2.25,-4],[12,2.9,-11.5],[12,3.6,-21,'Triple jump'],
  [12,.7,-30,'Sprint'],[12,3.8,-37,'Mega jump'],[12,3.8,-47,'Mega jump']]);
trail(platforms[21],[[-5.5,2.8,-15.5]]);
trail(platforms[20],[[-6.5,4.9,-20]]);
trail(platforms[19],[[-3.6,8.7,-26.2]]);
trail(pool,[[-3.6,-4.1,-31,'High dive'],[0,-2.25,-33,'Dive'],[0,.1,-38]]);
trail(platforms[8],[[0,1,-44]]);
for(const b of platforms.slice(9,14))trail(b,[[b.x,b.h+.7,b.z]]);
trail(platforms[13],[[0,6.4,-79.5,'Dash']]);
trail(platforms[15],[[-1,4.2,-86.5],[0,6.8,-93,'Dash']]);
trail(platforms[16],[[0,3.85,-100]]);
trail(launchDeck,[[0,2.65,-116,'Slide'],[0,1.1,-125,'Grind'],[0,1.1,-132,'Grind']]);
trail(lagoon,[[0,.74,-140,'Skim'],[0,.74,-145,'Skim'],[0,4.8,-151,'Jet']]);
trail(arena,[[0,1,-159],[0,1,-165],[0,2.3,-169],[0,1,-175]]);
const total=pickups.length;
for(const [home,x,z] of [[platforms[6],.6,-17.5],[dock,2,-24],[platforms[8],3,-44]]){
  pickups.push({home,x,y:home.h+.8,z,heart:true,taken:false});
}
const healthMeter=document.querySelector('#health'), score=document.querySelector('#coins');
const hint=document.querySelector('#hint'), retry=document.querySelector('#retry');
retry.onclick=()=>{reset(checkpoint);retry.blur()};
function updateHud(){
  const arc=360/maxHealth;
  const segments=Array.from({length:maxHealth},(_,i)=>
    (i<health?'#fc4561':'#c8d4d4')+' '+(i*arc)+'deg '+((i+1)*arc-4)+'deg, transparent '+((i+1)*arc-4)+'deg '+((i+1)*arc)+'deg');
  healthMeter.style.background='conic-gradient('+segments.join(',')+')';
  healthMeter.setAttribute('aria-label',health+' of '+maxHealth+' health');
  score.textContent=collected+' / '+total+' coins';
  retry.hidden=health>0;
}
// Remember moves through their follow-through, even after landing.
const recentMoves=new Map();
function mark(move){recentMoves.set(move,waterClock+1.4)}
function trackMoves(){
  if(slide>0)mark('Slide');
  if(grinding)mark('Grind');
  if(skim>0)mark('Skim');
  if(sprinting&&!airborne&&Math.hypot(player.vx,player.vz)>6)mark('Sprint');
  if(vault)mark('Vault');
  if(flight==='kick')mark('Wall kick');
  if(flight==='double')mark('Double jump');
  if(flight==='dash')mark('Dash');
  if(combo===3&&airborne)mark('Triple jump');
  if(mega&&flight==='rebound')mark('Mega jump');
  if(plunge){
    mark('Dive');
    if(plunge.depth>5)mark('High dive');
  }
}
function collect(dt){
  trackMoves();
  let nearest=Infinity, next;
  for(const item of pickups){
    if(item.taken){
      if(item.heart&&(item.cooldown-=dt)<=0)item.taken=false;
      continue;
    }
    const distance=Math.hypot(player.x-item.x,player.y+.68-item.y,player.z-item.z);
    const ready=!item.move||recentMoves.get(item.move)>=waterClock;
    // A vertical capsule covers glancing contact with the boots or helmet.
    const dy=item.y-player.y;
    const gap=Math.hypot(item.x-player.x,Math.max(0,.32-dy,dy-1.24),item.z-player.z);
    const inReach=item.heart?distance<1:gap<(item.move||item.home===pool?1.49:1.19);
    if(ready&&inReach){
      if(item.heart){
        if(health===maxHealth)continue;
        health++;sound('heart');
        item.cooldown=15;
      }else{
        collected++;sound('coin');
        score.animate?.([{transform:'scale(1.14)',color:'#ffda45'},{transform:'scale(1)',color:'#fff'}],
          {duration:205,easing:'ease-out'});
      }
      item.pickedAt=waterClock;
      item.taken=true;
      updateHud();
    }else if(!item.heart&&distance<nearest){
      nearest=distance;
      next=item;
    }
  }
  const tip=grinding===incline?'Momentum carries you uphill · Space to jump':
    grinding===rail?'Hold back to reverse · Space to jump':
    player.x>4&&player.z<=-130&&player.z>=-136?'Sprint or dash onto the uphill rail':
    player.z< -161?'F spin · Stomp the green springs':
    player.z< -155?'Jump then Ctrl on cracked tiles':
    player.z< -150?'Aim for the cracked tiles':
    player.z< -135?'Shift to skim · Aim for the jet':
    player.z< -121?'Space jumps off the rail':
    player.z< -103?'Ctrl to slide · Hold forward':null;
  const message=tip&&next?tip:!next?'All coins collected!':(next.move||'Next coin')+' · '+Math.ceil(nearest)+' m';
  if(hint.textContent!==message)hint.textContent=message;
}
// Each patrol follows a rounded loop. Distance along it is also the
// animation clock so changing speed or getting stunned cannot slide the feet.
function updateEnemies(dt){
  for(const e of enemies){
    const away=Math.hypot(player.x-e.home.x,player.z-e.home.z)>24;
    if(e.dead&&!away)continue;
    if(e.dead){e.dead=false;e.generation++;e.travel=0;e.stun=0}
    if(!dt){
      e.path=e.phase;
      e.travel=0;
      e.generation=resetId;
    }
    e.stun=Math.max(0,(e.stun||0)-dt);
    const radius=e.range*.39;
    const straight=2*(e.range-radius);
    const bend=Math.PI*radius,half=straight+bend;
    const local=e.path%half;
    const toEnd=local<straight?Math.min(local,straight-local):0;
    const speed=(1.32+.97*smooth(toEnd/.68))*(e.kind==='flyer'?1.32:1);
    const distance=e.stun?0:dt*speed;
    const oldX=e.x,oldZ=e.z;
    e.path=(e.path+distance)%(2*half);
    const u=e.path%half,sign=e.path<half?1:-1;
    const angle=Math.max(0,u-straight)/radius;
    e.x=e.home.x+sign*(Math.min(u,straight)-straight/2+radius*Math.sin(angle));
    e.z=e.home.z+(e.lane||0)-sign*radius*Math.cos(angle);
    e.y=e.home.h+(e.kind==='flyer'?1.04+.32*Math.sin(waterClock*3.6):0);
    e.heading=Math.atan2(sign*Math.cos(angle),sign*Math.sin(angle));
    if(dt)e.travel+=Math.hypot(e.x-oldX,e.z-oldZ);
  }
}
let attack=0,slide=0,skim=0,grinding=false,jetDelay=0;
const spinDuration=.33;
function spinAttack(){
  if(!health||attack>0||grip||vault||flight==='submerged')return;
  attack=spinDuration;sound('spin');
}
function defeat(e,spun=false){
  const angle=Math.atan2(e.x-player.x,e.z-player.z);
  e.launchX=spun?Math.sin(angle):0;
  e.launchZ=spun?Math.cos(angle):0;
  sound('pop');e.dead=true;e.defeatedAt=waterClock;
  // A spin can clear the patrol before the player gets its stomp coin.
  for(const item of pickups){
    if(item.home===e.home&&item.move==='Stomp'&&!item.taken){
      item.y=e.home.h+.86;item.move=null;
    }
  }
}
function spinHits(){
  if(attack<.045)return;
  for(const e of enemies){
    if(!e.dead&&Math.abs(player.y+.63-e.y-.46)<1.08&&Math.hypot(player.x-e.x,player.z-e.z)<1.93){
      defeat(e,true);
      if(e.kind==='flyer')refreshMoves();
    }
  }
}
function touchEnemy(oldY){
  const p=player;
  for(const e of enemies){
    if(e.dead||e.stun>0)continue;
    const distance=Math.hypot(p.x-e.x,p.z-e.z);
    const top=e.y+.87;
    if(distance>.82||p.y>top||p.y<e.y-.1)continue;
    if(oldY>=top-.2&&p.vy<0){
      mark('Stomp');
      defeat(e);
      contact(.85);
      p.y=top;
      if(flight==='dive')mega=true;
      refreshMoves();
      grip=null;
      launch(e.kind==='spring'?(mega?16.5:14.3):mega?11.7:10.4,'rebound');
      puff();
      return true;
    }
    if(distance<.65&&oldY<top-.2&&protection<=0){
      health--;sound('hurt');
      protection=1.5;
      updateHud();
      resetMoves();
      impact=null;
      launch(4.2,'hurt');
      puff();
      e.stun=.4;
      const push=5/Math.max(.01,distance);
      p.vx=(p.x-e.x)*push;
      p.vz=distance<.01?5:(p.z-e.z)*push;
      return true;
    }
  }
  return false;
}
let mega=false,sprinting=false;
function runSpeed(){
  return (sprinting?8.3:5.7)+Math.max(0,combo-1)*.7;
}
let angle, targetAngle, cx, cy, cz, width, height;
let jumpBuffer=0, grace=0, airborne=false, gait=0, clock=0;
let flight="ordinary", diveTime=0, impact=null;
const reboundWindow=.24;
const hangDuration=.18;
const dashDuration=.21;
let landingAge=1,landingForce=0,brakeTime=0;
function contact(force){
  landingAge=0;
  landingForce=Math.min(1,force);
}
function smooth(t){
  t=Math.max(0,Math.min(1,t));
  return t*t*(3-2*t);
}
let combo=0, chainTime=0, flipTime=0, dashTime=0, kickTime=0;
let canDouble=true, canDash=true, boostQueued=false;
let grip=null, lastWall=null, vault=null;
const dust=[];
function refreshMoves(){
  canDouble=true;
  canDash=true;
  lastWall=null;
}
function resetMoves(){
  refreshMoves();
  mega=sprinting=false;
  landingAge=1;landingForce=brakeTime=0;
  combo=chainTime=flipTime=dashTime=kickTime=0;
  grip=vault=null;
  boostQueued=false;
}
function puff(){
  for(let i=0;i<18;i++){
    const angle=i*2.4, speed=1.6+Math.random()*2.4;
    dust.push({x:player.x,y:player.y+.06,z:player.z,age:0,
      vx:Math.sin(angle)*speed,vz:Math.cos(angle)*speed,vy:.5+Math.random()*1.2});
  }
}
function launch(speed,kind){
  grinding=false;slide=skim=0;
  player.vy=speed;
  flight=kind;
  sound(kind==='ordinary'?'jump':kind);
  airborne=true;
  grace=jumpBuffer=flipTime=0;
}
function wallJump(){
  const {nx,nz}=grip;
  player.vx=nx*7;
  player.vz=nz*7;
  player.face=Math.atan2(nx,nz);
  grip=null;
  kickTime=.19;
  canDouble=true;
  launch(9.8,'kick');
}
function nearLanding(){
  return player.vy<0&&platforms.some(b=>!b.broken&&inBounds(b,player.x,player.z)&&
    player.y>=b.h&&player.y-b.h<.6);
}
function jumpInput(){
  if(flight==='submerged')return;
  if(grip){wallJump();return}
  if(flight==='dive'){boostQueued=true;return}
  if(flight==='skip'&&impact&&impact.age<=reboundWindow){highRebound();return}
  if(vault||grace>0||!airborne||nearLanding()){
    jumpBuffer=.21;
  }else if(canDouble){
    canDouble=false;
    dashTime=0;
    launch(8.6,'double');
  }else jumpBuffer=.21;
}
function beginSkim(){
  resetMoves();
  skim=1.18;sound('skim');
  flight='skim';airborne=false;grace=.12;
  player.y=.05;player.vy=0;
  player.vx=Math.sin(player.face)*11.5;player.vz=Math.cos(player.face)*11.5;
  splash(.55);
}
function startDash(){
  if(flight==='float'){beginSkim();return}
  if(!airborne||!canDash||grip||vault||flight==='dive')return;
  canDash=false;
  canDouble=true;
  dashTime=dashDuration;
  kickTime=0;
  launch(0,'dash');
  player.vx=Math.sin(player.face)*13;
  player.vz=Math.cos(player.face)*13;
}
function startDive(){
  if(!airborne&&flight==='ordinary'&&!grinding&&slide<=0){
    slide=.83;sound('skim');
    const speed=Math.max(9,Math.hypot(player.vx,player.vz)+1.3);
    player.vx=Math.sin(player.face)*speed;player.vz=Math.cos(player.face)*speed;
    puff();return;
  }
  if(skim>0){skim=0;flight='float'}
  if(vault||flight==='dive'||(!airborne&&flight!=='float'))return;
  const surface=flight==='float';
  grip=null;
  dashTime=kickTime=flipTime=0;
  boostQueued=jumpBuffer>0;
  diveTime=surface?hangDuration:0;
  flight='dive';sound('dive');
  grace=jumpBuffer=0;
  player.vy=Math.min(player.vy,-10);
}
const gravity=21;
function highRebound(){
  mega=true;
  // Late taps reach the same apex as a held jump.
  const rise=player.y-impact.y;
  player.vy=Math.sqrt(Math.max(0,11.7**2-2*gravity*rise));
  flight='rebound';sound('rebound');
  jumpBuffer=0;
}
let cameraDistance=7.5;
const distanceSlider=document.querySelector('#distance');
distanceSlider.oninput=()=>{
  cameraDistance=Number(distanceSlider.value);
  document.querySelector('#distance-value').textContent=cameraDistance.toFixed(1);
};
distanceSlider.onchange=()=>distanceSlider.blur();
let pitch, targetPitch;
let lookPointer=null, lastX=0, lastY=0, edgeTurn=0;
let resetId=0;
function reset(area=false){
  resetId++;railHit=null;
  attack=slide=skim=jetDelay=0;grinding=false;
  recentMoves.clear();
  checkpoint=area;
  if(!health)health=maxHealth;
  protection=0;
  updateHud();
  Object.assign(player,{x:0,y:0,z:1.5,vx:0,vy:0,vz:0,face:Math.PI});
  if(area===true){player.y=dock.h;player.z=dock.z}
  if(area==='walls')Object.assign(player,{x:-9.1,z:1});
  if(area==='track')Object.assign(player,{x:12,z:2});
  if(area==='board')Object.assign(player,{x:-3.6,y:8,z:-25});
  if(area==='gap')Object.assign(player,{x:0,y:3.15,z:-73});
  if(area==='ride')Object.assign(player,{x:0,y:3.15,z:-106});
  if(area==='incline')Object.assign(player,{x:6,y:ramp.bottom,z:-135,face:0});
  if(area==='arena')Object.assign(player,{x:0,y:.2,z:-162});
  if(Math.abs(player.z-cracked.z)>26)cracked.broken=false;
  for(const e of enemies)e.stun=0;
  updateEnemies(0);
  resetMoves();dust.length=0;
  plunge=null;drops.length=0;ripples.length=0;
  cx=player.x; cy=player.y+.85; cz=player.z; angle=targetAngle=area==='incline'?Math.PI:0;
  pitch=targetPitch=area==='board'?.78:.36; edgeTurn=0;
  grace=.11; jumpBuffer=0; airborne=false; gait=0; flight="ordinary"; impact=null; diveTime=0;
}
let view;
function resize(){
  width=canvas.clientWidth; height=canvas.clientHeight;
  view?.resize(width,height);
}
function press(key){
  if(!health){if(key==='Space')reset(checkpoint);return}
  if(keys.has(key))return;
  if(key==='KeyP'){reset(true);return}
  if(key==='KeyF')spinAttack();
  if(key==='Space')jumpInput();
  if(key==='ControlLeft'||key==='ControlRight')startDive();
  if(key==='ShiftLeft'||key==='ShiftRight')startDash();
  keys.add(key);
}
function release(key){
  keys.delete(key);
  if(key==='Space'&&flight==='ordinary'&&combo<=1&&player.vy>6.7)player.vy=6.7;
}
const allowed=new Set(['KeyF','KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ControlLeft','ControlRight','ShiftLeft','ShiftRight','KeyP','KeyQ','KeyE']);
onkeydown=e=>{if(e.target===distanceSlider&&e.code.startsWith('Arrow'))return;if(!allowed.has(e.code)||e.target.tagName==='BUTTON'&&e.code==='Space')return;e.preventDefault();if(!e.repeat)press(e.code)};
onkeyup=e=>release(e.code);
document.querySelectorAll('[data-key]').forEach(b=>{
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(b.dataset.key)};
  b.onlostpointercapture=()=>release(b.dataset.key);
});
function beginLook(e){
  lookPointer=e.pointerId;lastX=e.clientX;lastY=e.clientY;
}
canvas.onpointerenter=e=>{if(e.pointerType==='mouse')beginLook(e)};
const mouseHint=document.querySelector('#mouse-hint');
function lockFailed(){mouseHint.textContent='Mouse lock unavailable · Move mouse to look'}
document.addEventListener('pointerlockerror',lockFailed);
document.addEventListener('pointerlockchange',()=>{
  endLook();
  mouseHint.textContent=document.pointerLockElement===canvas?'Esc to release mouse':'Click to lock mouse';
});
function rotateView(dx,dy){
  targetAngle-=dx*.006;
  targetPitch=Math.max(-.105,Math.min(.87,targetPitch+dy*.004));
}
document.addEventListener('mousemove',e=>{
  if(document.pointerLockElement===canvas)rotateView(e.movementX,e.movementY);
});
let lastPointerType;
canvas.onpointerdown=e=>{
  if(e.button===0&&document.pointerLockElement===canvas)spinAttack();
  lastPointerType=e.pointerType;
  beginLook(e);
  if(e.pointerType!=='mouse')canvas.setPointerCapture(e.pointerId);
};
canvas.onclick=async e=>{
  if(lastPointerType!=='mouse'||e.button!==0||document.pointerLockElement===canvas)return;
  try{await canvas.requestPointerLock()}catch{lockFailed()}
};
canvas.onpointermove=e=>{
  if(document.pointerLockElement===canvas)return;
  if(e.pointerId!==lookPointer){
    if(e.pointerType==='mouse')beginLook(e);
    return;
  }
  rotateView(e.clientX-lastX,e.clientY-lastY);
  lastX=e.clientX;lastY=e.clientY;
  // Continue a turn at the edge of the window without capturing the mouse.
  const edge=2*lastX/width-1;
  edgeTurn=e.pointerType==='mouse'?-Math.sign(edge)*Math.max(0,(Math.abs(edge)-.90)/.10):0;
};
function endLook(){lookPointer=null;edgeTurn=0}
canvas.onpointerleave=canvas.onlostpointercapture=endLook;
document.querySelector('#practice').onchange=e=>{
  reset(e.target.value);
  e.target.selectedIndex=0;
  e.target.blur();
};
document.querySelector('#pool').onclick=e=>{reset(true);e.currentTarget.blur()};
document.querySelector('#reset').onclick=e=>{health=maxHealth;
  collected=0;
  for(const e of enemies)e.dead=false;
  cracked.broken=false;
  for(const item of pickups){
    item.taken=false;
    if(item.home===platforms[5]&&item.z===-13){item.y=4;item.move='Stomp'}
  }
  reset();e.currentTarget.blur()};
function inBounds(p,x,z,r=.16){return Math.abs(x-p.x)<p.w/2+r&&Math.abs(z-p.z)<p.d/2+r}
function splash(strength){
  const {x,z,vx,vz}=player;
  ripples.push({x,z,age:0,strength});
  for(let i=0;i<Math.round(24*strength);i++){
    const direction=i*2.4, speed=(1+Math.random()*2.3)*strength;
    drops.push({x,z,y:.04,vx:vx*.18+Math.cos(direction)*speed,
      vz:vz*.18+Math.sin(direction)*speed,vy:(2+Math.random()*5)*strength,
      radius:.022+Math.random()*.045});
  }
}
function updateSplashes(dt){
  for(let i=drops.length-1;i>=0;i--){
    const d=drops[i];
    d.vy-=24*dt;
    d.y+=d.vy*dt;d.x+=d.vx*dt;d.z+=d.vz*dt;
    if(d.y<0)drops.splice(i,1);
  }
  for(let i=ripples.length-1;i>=0;i--){
    ripples[i].age+=dt;
    if(ripples[i].age>.8)ripples.splice(i,1);
  }
}
function enterWater(){
  if(flight!=='float')sound('splash');
  const p=player;
  airborne=false;
  jumpBuffer=0;
  p.y=floatY;
  if(flight!=='float'&&flight!=='dive'&&Math.hypot(p.vx,p.vz)>7.5){
    beginSkim();return;
  }
  if(flight!=='float')resetMoves();
  if(flight==='dive'){
    const speed=Math.abs(p.vy);
    // Compress the extra depth of very long falls while preserving their energy.
    const depth=2.35+12*(1-Math.exp(-Math.max(0,speed*speed-100)/1220));
    plunge={depth,duration:1.25+.09*(depth-2.35),age:0,deepest:0};
    flight='submerged';
    grace=0;
    impact=null;
    splash(Math.min(1.65,speed/10));
  }else{
    if(flight!=='float')splash(Math.min(1.3,.45+Math.abs(p.vy)*.055));
    flight='float';
    grace=.11;
  }
  p.vy=0;
}
function advancePlunge(dt){
  const p=player;
  plunge.age+=dt;
  const t=Math.min(1,plunge.age/plunge.duration);
  const depth=4*plunge.depth*t*(1-t);
  plunge.deepest=Math.max(plunge.deepest,depth);
  p.y=floatY-depth;
  if(inBounds(wall,p.x,p.z)&&p.y> -1.55){
    // Slide to the nearest opening when buoyancy pushes against the underside.
    p.y=-1.55;
    p.vz=p.z>=wall.z?3:-3;
    return;
  }
  if(t<1)return;
  p.y=floatY;
  p.vy=Math.sqrt(2*gravity*plunge.deepest*.9);
  flight='rebound';sound('rebound');
  airborne=true;
  splash(Math.min(1.7,.76+plunge.deepest*.12));
  plunge=null;
}
function handleFace(b,nx,nz){
  if(!airborne||flight==='dive'||flight==='submerged'||grip||vault||kickTime>0)return;
  const gap=b.h-player.y;
  if(gap<=1.12&&b!==wall&&player.vy<=3){
    vault={x:player.x,y:player.y,z:player.z,b,nx,nz,age:0};
    dashTime=flipTime=0;
    return;
  }
  if(b===lastWall||gap<=1.12||player.vy>2)return;
  grip={b,nx,nz,time:1,away:0};
  lastWall=b;
  dashTime=flipTime=0;
  player.face=Math.atan2(-nx,-nz);
  player.vx=player.vz=player.vy=0;
  if(jumpBuffer>0)wallJump();
}
function climb(dt){
  const v=vault;
  v.age+=dt;
  const t=Math.min(1,v.age/.18);
  const forward=.62*t*t;
  player.x=v.x-v.nx*forward;
  player.z=v.z-v.nz*forward;
  player.y=v.y+(v.b.h-v.y)*(1-(1-t)**3)+.12*Math.sin(t*Math.PI);
  if(t===1){
    vault=null;
    player.y=v.b.h;
    land();
  }
}
function land(){
  if(airborne){
    if(player.vy< -5&&flight!=='dive')sound('land');
    chainTime=.48;
    contact(Math.max(.22,-player.vy/16));
    if(player.vy< -13)puff();
  }
  refreshMoves();
  grip=null;
  dashTime=kickTime=flipTime=0;
  flight='ordinary';
  player.vy=0;
  airborne=false;
  grace=.13;
}
function basin(){return player.z< -100?lagoon:pool}
function rampHeight(z){
  return ramp.top+(ramp.bottom-ramp.top)*(z-ramp.from)/(ramp.to-ramp.from);
}
let reverseTime=0,railHit=null;
function catchRail(r,inputZ,pound=false){
  const p=player;
  const direction=Math.sign(Math.abs(p.vz)>.3?p.vz:inputZ||Math.cos(p.face))||-1;
  const speed=Math.hypot(p.vx,p.vz);
  const entry=r.grade?speed/Math.hypot(1,r.grade):Math.max(8.3,speed);
  // The full catch width is forgiving. The inner band converts fall speed
  // into grind speed, even for a stationary pound aimed up the slope.
  const precision=1-smooth((Math.abs(p.x-r.x)-.24)/.98);
  const boost=pound?precision*Math.min(9,4-p.vy*.19):0;
  p.y=railHeight(r,p.z);
  land();slide=0;reverseTime=0;grinding=r;
  p.vx=0;
  p.vz=direction*(pound?Math.min(21,Math.max(7,entry)+boost):entry);
  p.face=direction<0?Math.PI:0;
  if(pound){
    boostQueued=false;jumpBuffer=0;impact=null;
    contact(.95);
    railHit={x:r.x,y:p.y,z:p.z,time:waterClock,boost};
  }
  sound(boost>3?'boost':'rail');
}
function rideRail(p,inputZ,dt){
  const r=grinding;
  p.vx=0;
  if(r.grade){
    // Project gravity onto the rail. The speed passes through zero naturally.
    p.vz-=gravity*r.grade/(1+r.grade*r.grade)*dt;
  }else{
    reverseTime=inputZ*p.vz< -2?reverseTime+dt:0;
    if(reverseTime>=.16){p.vz=-p.vz;reverseTime=0}
  }
  if(Math.abs(p.vz)>.06)p.face=p.vz<0?Math.PI:0;
}
function step(dt){
  if(!health)return;
  protection=Math.max(0,protection-dt);
  attack=Math.max(0,attack-dt);
  slide=Math.max(0,slide-dt);
  jetDelay=Math.max(0,jetDelay-dt);
  if(Math.abs(player.z-cracked.z)>26)cracked.broken=false;
  if(skim>0){
    skim=Math.max(0,skim-dt);
    if(!skim){flight='float';enterWater()}
  }
  collect(dt);
  waterClock+=dt;
  landingAge+=dt;
  brakeTime=Math.max(0,brakeTime-dt);
  updateEnemies(dt);spinHits();
  if(!airborne)sprinting=flight==='ordinary'&&(keys.has('ShiftLeft')||keys.has('ShiftRight'));
  updateSplashes(dt);
  for(let i=dust.length-1;i>=0;i--){
    const d=dust[i];
    d.age+=dt;d.x+=d.vx*dt;d.z+=d.vz*dt;d.y+=d.vy*dt;
    if(d.age>.42)dust.splice(i,1);
  }
  flipTime=Math.max(0,flipTime-dt);
  kickTime=Math.max(0,kickTime-dt);
  if(dashTime>0){
    dashTime=Math.max(0,dashTime-dt);
    // A quick burst eases into running pace without a hard stop at the end.
    const dashSpeed=runSpeed()+(15-runSpeed())*smooth(dashTime/.11);
    const scale=dashSpeed/Math.max(.01,Math.hypot(player.vx,player.vz));
    player.vx*=scale;
    player.vz*=scale;
  }
  if(!airborne){
    chainTime-=dt;
    if(chainTime<=0){combo=0;mega=false}
  }
  const p=player;
  targetAngle+=(Number(keys.has('KeyQ'))-Number(keys.has('KeyE'))+edgeTurn)*2*dt;
  pitch+=(targetPitch-pitch)*(1-Math.exp(-14*dt));
  angle+=(targetAngle-angle)*(1-Math.exp(-14*dt));
  const s=Math.sin(angle),c=Math.cos(angle);
  let x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
  let z=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
  if(grip){
    grip.time-=dt;
    const away=(x*c+z*s)*grip.nx+(z*c-x*s)*grip.nz;
    // Even a reversal at the end of the slide gets one full jump window.
    if(away>.5&&grip.away===0&&!grip.extended){
      grip.time=Math.max(grip.time,.2);
      grip.extended=true;
    }
    grip.away=away>.5?grip.away+dt:0;
    if(grip.time<=0||grip.away>=.2)grip=null;
  }
  const runningSpeed=flight==='float'?4.5:runSpeed();
  const speed=runningSpeed/Math.max(1,Math.hypot(x,z));
  const inputX=x*c+z*s,inputZ=-x*s+z*c;
  const reversing=p.vx*inputX+p.vz*inputZ< -2;
  let response=x||z?14:21;
  if(airborne)response=x||z?(reversing?9:6.7):.4;
  else if(reversing&&!grinding&&flight==='ordinary'){
    response=23;
    brakeTime=.14;
  }
  if(flight==='submerged')response=x||z?2.3:.16;
  if(flight==='dive'){
    diveTime+=dt;
    response=0;
  }
  if(grip||vault||kickTime>0||dashTime>0)response=0;
  if(impact){
    impact.age+=dt;
    if(impact.age>.32)impact=null;
  }
  const downhill=p.z<=ramp.from&&p.z>=ramp.to&&Math.abs(p.x)<=3&&!airborne&&p.vz<0;
  if(downhill&&slide>0)slide=Math.max(slide,.18);
  if(slide>0||skim>0){
    response=0;
    const steer=x||z?1-Math.exp(-dt*5):0;
    const goal=Math.atan2(inputX,inputZ);
    p.face+=Math.atan2(Math.sin(goal-p.face),Math.cos(goal-p.face))*steer;
    const pace=skim>0?11.5:downhill?Math.min(15,Math.hypot(p.vx,p.vz)+10*dt):6+4*slide;
    p.vx=Math.sin(p.face)*pace;p.vz=Math.cos(p.face)*pace;
  }
  if(grinding){
    response=0;rideRail(p,inputZ,dt);
  }
  const accel=1-Math.exp(-response*dt);
  p.vx+=(inputX*speed-p.vx)*accel;
  p.vz+=(inputZ*speed-p.vz)*accel;
  if((x||z)&&response>0)p.face=Math.atan2(p.vx,p.vz);
  if(jumpBuffer>0&&grace>0){
    if(flight==='float'||skim>0)splash(.78);
    const boosted=grinding||slide>0||skim>0;
    grinding=false;slide=skim=0;
    if(boosted)kickTime=.26;
    combo=chainTime>0?Math.min(3,combo+1):1;
    const power=combo===1&&!keys.has('Space')?6.7:[0,8.4,9.65,11.1][combo];
    if(mega){launch(11.7,'rebound');puff()}
    else launch(boosted?9.9:power,'ordinary');
    if(combo===3)flipTime=.72;
  }
  jumpBuffer-=dt;grace-=dt;
  function barrier(x,z){
    if(inBounds(wall,x,z)&&p.y> -1.55&&p.y<wall.h)return wall;
    if((flight==='float'||flight==='submerged'||skim>0)&&!inBounds(basin(),x,z,0))return basin();
    if(flight==='submerged'&&Math.abs(z-basin().z)>basin().d/2-.18)return basin();
    return platforms.find(b=>!(b===upperStop&&grinding===incline)&&!(b===launchDeck&&z<=ramp.from+.16&&Math.abs(x)<=3&&p.z<=ramp.from)&&!b.broken&&p.y<b.h-.001&&p.y+1>b.h-(b.thickness||1.6)&&inBounds(b,x,z));
  }
  const startX=p.x,startZ=p.z;
  const hanging=flight==='dive'&&diveTime<hangDuration;
  const compressing=impact&&impact.age<.042&&(flight==='skip'||flight==='rebound');
  if(!vault&&!grip&&!hanging){
    const nx=p.x+p.vx*dt,nz=p.z+p.vz*dt;
    const side=barrier(nx,p.z);
    if(!side)p.x=nx;
    else if(p.vx){const normal=-Math.sign(p.vx);p.vx=0;handleFace(side,normal,0)}
    const front=barrier(p.x,nz);
    if(!front)p.z=nz;
    else if(p.vz){const normal=-Math.sign(p.vz);p.vz=0;handleFace(front,0,normal)}
  }
  const onRail=rails.find(r=>p.z<=r.from&&p.z>=r.to&&Math.abs(p.x-r.x)<1.32&&
    p.y>=railHeight(r,p.z)-.23&&p.y<=railHeight(r,p.z)+.15&&p.vy<=0);
  const onRamp=p.z<=ramp.from&&p.z>ramp.to&&Math.abs(p.x)<=3&&p.y>=rampHeight(p.z)-.19&&p.y<=rampHeight(p.z)+.19&&p.vy<=0;
  if(!jetDelay&&p.y<.6&&p.y> -1.6&&Math.hypot(p.x-jet.x,p.z-jet.z)<jet.r){
    plunge=null;resetMoves();splash(1.4);mark('Jet');jetDelay=1.4;
    p.vz=-6.8;p.vx*=.25;p.face=Math.PI;kickTime=.4;launch(14.8,'jet');
  }else if(grinding&&!onRail){
    const r=grinding;
    grinding=false;
    if(r===rail&&p.z<r.to)beginSkim();
    else{
      p.y=r===rail?rampHeight(p.z):p.z>r.from?upperStop.h:lowerStop.h;
      land();
    }
  }else if(onRail&&!vault&&!grip&&flight!=='dive'){
    if(!grinding)catchRail(onRail,inputZ);
    p.x+=(onRail.x-p.x)*(1-Math.exp(-26*dt));
    p.y=railHeight(onRail,p.z);p.vy=0;grace=.13;
  }else if(onRamp&&!vault&&!grip&&flight!=='dive'){
    p.y=rampHeight(p.z);land();
  }else if(skim>0){
    grace=.13;
    if(Math.floor(waterClock*13)!==Math.floor((waterClock-dt)*13))splash(.24);
  }else if(vault)climb(dt);
  else if(flight==='submerged')advancePlunge(dt);
  else if(dashTime<=0&&!hanging&&!compressing)moveVertically(dt,inputZ,startX,startZ);
  if(p.y< -5&&flight!=='submerged'){reset(p.z< -102?(p.z< -161?'arena':checkpoint==='incline'?'incline':'ride'):checkpoint||p.z< -20);return}

  if(airborne)slide=0;
  if(!airborne)gait+=Math.hypot(p.x-startX,p.z-startZ);
  const follow=1-Math.exp(-4*dt);
  cx+=(p.x+p.vx*.19-cx)*follow;cz+=(p.z+p.vz*.19-cz)*follow;
  const targetY=flight==='submerged'?p.y+.95:p.y+.85-.095*landingForce*(1-smooth(landingAge/.16));
  const tracking=flight==='submerged'?12:airborne?5:8;
  cy+=(targetY-cy)*(1-Math.exp(-tracking*dt));
}
function groundImpact(wasAirborne){
  const p=player;
  if(flight==='dive'){
    contact(1);
    sound('slam');
    impact={x:p.x,y:p.y,z:p.z,age:0};
    mega=true;
    flight='skip';
    p.vy=6.8;
    refreshMoves();
    puff();
    const low=keys.has('ControlLeft')||keys.has('ControlRight');
    if(!low||boostQueued||keys.has('Space'))highRebound();
    boostQueued=false;
    jumpBuffer=0;
  }else{
    airborne=wasAirborne;
    land();
  }
}
function moveVertically(dt,inputZ,startX,startZ){
  const p=player,oldY=p.y;
  if(grip)p.vy=-.72*smooth((1-grip.time)/.16);
  else if(flight==='dive'){
    p.vy-=gravity*dt*(1+1.35*smooth((diveTime-hangDuration)/.1));
  }else{
    // Soften the apex for steering, then accelerate into a decisive landing.
    const apex=1-smooth(Math.abs(p.vy)/2.3);
    const falling=smooth(-p.vy/6);
    p.vy-=gravity*(1-.34*apex+.28*falling)*dt;
  }
  p.y+=p.vy*dt;
  const wasAirborne=airborne;
  airborne=true;
  spinHits();
  if(touchEnemy(oldY)){slide=0;return}
  if(flight==='dive'){
    // Test the whole descent step against the rail plane to catch fast falls.
    for(const r of rails){
      const before=oldY-railHeight(r,startZ),after=p.y-railHeight(r,p.z);
      if(before<0||after>0||before<=after)continue;
      const u=before/(before-after);
      const x=startX+(p.x-startX)*u,z=startZ+(p.z-startZ)*u;
      if(z>r.from||z<r.to||Math.abs(x-r.x)>=1.32)continue;
      p.x=x;p.z=z;
      catchRail(r,inputZ,true);
      return;
    }
  }
  if(p.z<=ramp.from&&p.z>ramp.to&&Math.abs(p.x)<=3){
    const h=rampHeight(p.z);
    if(oldY>=h-.19&&p.y<=h&&p.vy<=0){
      p.y=h;
      groundImpact(wasAirborne);
      return;
    }
  }
  for(const b of platforms){
    if(b.broken)continue;
    if(oldY>=b.h-.001&&p.y<=b.h&&inBounds(b,p.x,p.z)){
      if(b.fragile&&flight==='dive'){
        sound('slam');b.broken=true;b.brokeAt=waterClock;puff();continue;
      }
      p.y=b.h;
      groundImpact(wasAirborne);
      break;
    }
  }
  if(inBounds(basin(),p.x,p.z,0)&&p.y<=floatY){
    enterWater();
  }
}
function blocksCamera(node,eye){
  let enter=0,exit=1;
  const target={x:player.x,y:player.y+.65,z:player.z};
  for(const axis of ['x','y','z']){
    const delta=eye[axis]-target[axis];
    const low=node.min[axis]-target[axis],high=node.max[axis]-target[axis];
    if(Math.abs(delta)<.00001){
      if(low>0||high<0)return false;
      continue;
    }
    enter=Math.max(enter,Math.min(low/delta,high/delta));
    exit=Math.min(exit,Math.max(low/delta,high/delta));
    if(exit<=enter)return false;
  }
  return true;
}
const surfaces=[...platforms,wall];
function approachingWall(){
  if(grip||vault||flight==='submerged')return null;
  const p=player;
  for(const b of surfaces){
    if(b.broken||p.y>=b.h-.01||p.y+1<b.h-(b.thickness||1.6))continue;
    const x=p.x-b.x,z=p.z-b.z;
    const dx=Math.abs(x)-b.w/2,dz=Math.abs(z)-b.d/2;
    const catchable=airborne&&flight!=='dive'&&p.vy<=3&&b.h-p.y>1.12&&b!==lastWall;
    if(dz<=.16&&dx>=.15&&dx<.91)return {b,nx:Math.sign(x),nz:0,catchable:catchable&&p.vx*x<=0};
    if(dx<=.16&&dz>=.15&&dz<.91)return {b,nx:0,nz:Math.sign(z),catchable:catchable&&p.vz*z<=0};
  }
  return null;
}
function render(elapsed){
  view.draw({
    approach:approachingWall(),elapsed, resetId, time:waterClock, cx,cy,cz,angle,pitch,cameraDistance,
    flight,grip,vault,airborne,plunge,impact,protection,landingForce,landingAge,
    combo,mega,canDash,sprinting,gait,brakeTime,flipTime,dashTime,dashDuration,
    attack,spinDuration,slide,skim,grinding,railHit,diveTime,hangDuration
  });
}
const meter=document.querySelector('output'), samples=[];
meter.hidden=!new URLSearchParams(location.search).has('perf');
let previous=0,accumulator=0;
function frame(now){
  const elapsed=previous?(now-previous)/1000:0;previous=now;
  accumulator+=Math.min(elapsed,.08);
  while(accumulator>=1/120){step(1/120);accumulator-=1/120}
  globalThis.joelAudio?.grind(health&&grinding&&!document.hidden?Math.abs(player.vz):0);
  render(elapsed);
  if(!meter.hidden&&elapsed){
    samples.push(elapsed*1000);if(samples.length>240)samples.shift();
    if(now-clock>500){const sorted=[...samples].sort((a,b)=>a-b);meter.textContent='p95 frame '+sorted[Math.floor(sorted.length*.95)].toFixed(1)+' ms';clock=now}
  }
  requestAnimationFrame(frame);
}
onblur=()=>{keys.clear();jumpBuffer=0;endLook()};
document.addEventListener('visibilitychange',()=>{previous=0;accumulator=0;samples.length=0;globalThis.joelAudio?.grind(0)});
reset();
function startGame(createView){
  view=createView({ride,canvas,platforms,pool,wall,player,enemies,pickups,drops,ripples,dust,blocksCamera,smooth});
  resize();
  addEventListener('resize',resize);
  requestAnimationFrame(frame);
}
