'use strict';
const canvas = document.querySelector('canvas');
let ctx = canvas.getContext('2d', {alpha:false});
const keys = new Set();
const dock={x:0,z:-23,w:9,d:6,h:.35,runway:true};
const pool={x:0,z:-33,w:10,d:14,h:0};
const wall={x:0,z:pool.z,w:12,d:1.2,h:4.4};
const floatY=-.58;
let waterClock=0, plunge=null;
const drops=[], ripples=[];
const waterSprite=document.createElement('canvas');
const spriteContext=waterSprite.getContext('2d');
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
const player = {};
const enemies=[
  {home:platforms[5],range:1.65,phase:0},
  {home:platforms[8],range:2.5,phase:2}
];
function updateEnemies(dt){
  for(const enemy of enemies){
    enemy.x=enemy.home.x+Math.sin(waterClock*1.45+enemy.phase)*enemy.range;
    enemy.z=enemy.home.z;
    enemy.stun=Math.max(0,(enemy.stun||0)-dt);
  }
}
function touchEnemy(oldY){
  const p=player;
  for(const e of enemies){
    if(e.stun>0)continue;
    const distance=Math.hypot(p.x-e.x,p.z-e.z);
    const top=e.home.h+.87;
    if(distance>.74||p.y>top||p.y<e.home.h-.1)continue;
    if(oldY>=top-.04&&p.vy<0){
      e.stun=1.45;
      contact(.85);
      p.y=top;
      if(flight==='dive')mega=true;
      refreshMoves();
      grip=null;
      launch(mega?11.7:10.4,'rebound');
      puff();
      return true;
    }
    if(distance<.6&&oldY<top-.04){
      e.stun=.4;
      p.vx=(p.x-e.x)*8;
      p.vz=(p.z-e.z)*8;
    }
  }
  return false;
}
let mega=false,sprinting=false;
function runSpeed(){
  return (sprinting?8.3:5.7)+Math.max(0,combo-1)*.7;
}
let angle, targetAngle, cx, cy, cz, width, height, focal, sin, cos, sky;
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
  player.vy=speed;
  flight=kind;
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
  return player.vy<0&&platforms.some(b=>inBounds(b,player.x,player.z)&&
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
function startDash(){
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
  if(vault||flight==='dive'||(!airborne&&flight!=='float'))return;
  const surface=flight==='float';
  grip=null;
  dashTime=kickTime=flipTime=0;
  boostQueued=jumpBuffer>0;
  diveTime=surface?hangDuration:0;
  flight='dive';
  grace=jumpBuffer=0;
  player.vy=Math.min(player.vy,-10);
}
const gravity=21;
function highRebound(){
  mega=true;
  // Late taps reach the same apex as a held jump.
  const rise=player.y-impact.y;
  player.vy=Math.sqrt(Math.max(0,11.7**2-2*gravity*rise));
  flight='rebound';
  jumpBuffer=0;
}
const cameraDistance=5.9, near=.18;
let pitch, targetPitch, tiltSin, tiltCos, eyeX, eyeY, eyeZ;
let lookPointer=null, lastX=0, lastY=0, edgeTurn=0;
function reset(area=false){
  Object.assign(player,{x:0,y:0,z:1.5,vx:0,vy:0,vz:0,face:Math.PI});
  if(area===true){player.y=dock.h;player.z=dock.z}
  if(area==='walls')Object.assign(player,{x:-9.1,z:1});
  if(area==='track')Object.assign(player,{x:12,z:2});
  if(area==='board')Object.assign(player,{x:-3.6,y:8,z:-25});
  if(area==='gap')Object.assign(player,{x:0,y:3.15,z:-73});
  for(const e of enemies)e.stun=0;
  updateEnemies(0);
  resetMoves();dust.length=0;
  plunge=null;drops.length=0;ripples.length=0;
  cx=player.x; cy=player.y+.85; cz=player.z; angle=targetAngle=0;
  pitch=targetPitch=area==='board'?.78:.36; edgeTurn=0;
  grace=.11; jumpBuffer=0; airborne=false; gait=0; flight="ordinary"; impact=null; diveTime=0;
}
function resize(){
  width=canvas.clientWidth; height=canvas.clientHeight;
  const ratio=Math.min(devicePixelRatio,1.5);
  canvas.width=Math.round(width*ratio); canvas.height=Math.round(height*ratio);
  ctx.setTransform(ratio,0,0,ratio,0,0);
  focal=Math.min(height*.94,width*1.14);
  sky=ctx.createLinearGradient(0,0,0,height);
  sky.addColorStop(0,'#b4dcdf');sky.addColorStop(.57,'#dfede4');sky.addColorStop(1,'#b2d5ca');
}
function press(key){
  if(keys.has(key))return;
  if(key==='KeyP'){reset(true);return}
  if(key==='Space')jumpInput();
  if(key==='ControlLeft'||key==='ControlRight')startDive();
  if(key==='ShiftLeft'||key==='ShiftRight')startDash();
  keys.add(key);
}
function release(key){
  keys.delete(key);
  if(key==='Space'&&flight==='ordinary'&&combo<=1&&player.vy>6.7)player.vy=6.7;
}
const allowed=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ControlLeft','ControlRight','ShiftLeft','ShiftRight','KeyP','KeyQ','KeyE']);
onkeydown=e=>{if(!allowed.has(e.code)||e.target.tagName==='BUTTON'&&e.code==='Space')return;e.preventDefault();if(!e.repeat)press(e.code)};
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
document.querySelector('#reset').onclick=e=>{reset();e.currentTarget.blur()};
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
  const p=player;
  airborne=false;
  jumpBuffer=0;
  p.y=floatY;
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
  flight='rebound';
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
function step(dt){
  waterClock+=dt;
  landingAge+=dt;
  brakeTime=Math.max(0,brakeTime-dt);
  updateEnemies(dt);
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
  else if(reversing&&flight==='ordinary'){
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
  const accel=1-Math.exp(-response*dt);
  p.vx+=(inputX*speed-p.vx)*accel;
  p.vz+=(inputZ*speed-p.vz)*accel;
  if((x||z)&&response>0)p.face=Math.atan2(p.vx,p.vz);
  if(jumpBuffer>0&&grace>0){
    if(flight==='float')splash(.78);
    combo=chainTime>0?Math.min(3,combo+1):1;
    const power=combo===1&&!keys.has('Space')?6.7:[0,8.4,9.65,11.1][combo];
    if(mega){launch(11.7,'rebound');puff()}
    else launch(power,'ordinary');
    if(combo===3)flipTime=.72;
  }
  jumpBuffer-=dt;grace-=dt;
  function barrier(x,z){
    if(inBounds(wall,x,z)&&p.y> -1.55&&p.y<wall.h)return wall;
    if((flight==='float'||flight==='submerged')&&!inBounds(pool,x,z,0))return pool;
    if(flight==='submerged'&&Math.abs(z-pool.z)>pool.d/2-.18)return pool;
    return platforms.find(b=>p.y<b.h-.001&&p.y+1>b.h-(b.thickness||1.6)&&inBounds(b,x,z));
  }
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
  if(vault)climb(dt);
  else if(flight==='submerged')advancePlunge(dt);
  else if(dashTime<=0&&!hanging&&!compressing)moveVertically(dt);
  if(p.y< -5&&flight!=='submerged'){reset(p.z< -20);return}

  if(!airborne)gait+=Math.hypot(p.vx,p.vz)*dt*2;
  const follow=1-Math.exp(-4*dt);
  cx+=(p.x+p.vx*.19-cx)*follow;cz+=(p.z+p.vz*.19-cz)*follow;
  const targetY=flight==='submerged'?p.y+.95:p.y+.85-.095*landingForce*(1-smooth(landingAge/.16));
  const tracking=flight==='submerged'?12:airborne?5:8;
  cy+=(targetY-cy)*(1-Math.exp(-tracking*dt));
}
function moveVertically(dt){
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
  if(touchEnemy(oldY))return;
  for(const b of platforms){
    if(oldY>=b.h-.001&&p.y<=b.h&&inBounds(b,p.x,p.z)){
      p.y=b.h;
      if(flight==='dive'){
        contact(1);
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
      break;
    }
  }
  if(inBounds(pool,p.x,p.z,0)&&p.y<=floatY){
    enterWater();
  }
}
function cameraPoint(x,y,z){
  x-=cx;y-=cy;z-=cz;
  const back=x*sin+z*cos;
  return [x*cos-z*sin,y*tiltCos-back*tiltSin,cameraDistance-back*tiltCos-y*tiltSin];
}
function screen([x,y,depth]){
  const size=focal/depth;
  return [width*.5+x*size,height*.57-y*size,size];
}
function project(x,y,z){
  const point=cameraPoint(x,y,z);
  return point[2]>=near?screen(point):null;
}
// Clip faces that cross the eye plane before the perspective divide.
function poly(points,color){
  ctx.fillStyle=color;ctx.beginPath();
  let prev=points[points.length-1],count=0;
  function vertex(point){
    const [x,y]=screen(point);
    if(count++)ctx.lineTo(x,y);else ctx.moveTo(x,y);
  }
  for(const next of points){
    if((prev[2]>=near)!==(next[2]>=near)){
      const t=(near-prev[2])/(next[2]-prev[2]);
      vertex([prev[0]+t*(next[0]-prev[0]),prev[1]+t*(next[1]-prev[1]),near]);
    }
    if(next[2]>=near)vertex(next);
    prev=next;
  }
  if(count>=3){ctx.closePath();ctx.fill()}
}
function disc(x,y,z,r,col,flat=1){
  const point=project(x,y,z);if(!point)return;
  const [a,b,size]=point;ctx.beginPath();ctx.ellipse(a,b,r*size,r*size*flat,0,0,Math.PI*2);ctx.fillStyle=col;ctx.fill();
}
function box(x,y,z,w,h,d,top,a,b,trim=false){
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
  const layer=alt=>corners.map(([i,j])=>cameraPoint(x+i*w/2,alt,z+j*d/2));
  const low=layer(y),high=layer(y+h);
  const face=(i,j,col)=>poly([low[i],low[j],high[j],high[i]],col);
  if(eyeX>x+w/2)face(1,2,a);else if(eyeX<x-w/2)face(3,0,a);
  if(eyeZ>z+d/2)face(2,3,b);else if(eyeZ<z-d/2)face(0,1,b);
  // The turf is a rim on a solid island. Only its outer sides face the camera.
  if(!trim){
    if(eyeY>y+h)poly(high,top);
    else if(eyeY<y)poly(low,a);
  }
}
function island(p){
  const thickness=p.thickness||1.6;
  box(p.x,p.h-thickness,p.z,p.w,thickness,p.d,p.turf||'#a6ce8a','#b29479','#d7ba9a');
  box(p.x,p.h-.26,p.z,p.w,.26,p.d,null,'#77a774','#89b67d',true);
  if(eyeY<=p.h)return;
  if(p.track){
    for(const x of [9.35,14.65]){
      poly([[x,4.5],[x+.07,4.5],[x+.07,-112.5],[x,-112.5]].map(([x,z])=>cameraPoint(x,.01,z)),'#fff0cc');
    }
    for(let z=0;z>=-110;z-=5){
      poly([[9.4,z],[10.2,z],[10.2,z-.1],[9.4,z-.1]].map(([x,z])=>cameraPoint(x,.012,z)),'#fff0cc');
    }
    return;
  }
  if(p.runway){
    for(const offset of [1.25,.82,.39]){
      const z=p.z-p.d/2+offset;
      poly([[-2,z],[2,z],[2,z-.12],[-2,z-.12]].map(([x,z])=>cameraPoint(x,p.h+.008,z)),'#f7edbd');
    }
  }
  for(let i=0;i<9;i++){
    const x=p.x+((i*.381)%1-.5)*(p.w-.5),z=p.z+((i*.617)%1-.5)*(p.d-.5);
    disc(x,p.h+.002,z,.055,i%2?'#cde2a2':'#86b579',.48);
  }
}
function shadow(x,y,z,r,color){
  if(eyeY<=y)return;
  const points=[];
  for(let i=0;i<24;i++){
    const angle=i*Math.PI/12;
    points.push(cameraPoint(x+r*Math.cos(angle),y+.006,z+r*Math.sin(angle)));
  }
  poly(points,color);
}
function drawEnemy(e){
  const {x,z,home}=e;
  const y=home.h;
  const flat=e.stun>0?Math.min(1,e.stun*6):0;
  const bob=.04*Math.sin(waterClock*9+e.phase);
  shadow(x,y,z,.52,'#23435255');
  for(const side of [-1,1]){
    disc(x+side*.22,y+.12+side*bob,z,.17,'#402e58',.69);
  }
  const middle=y+.47-.31*flat+bob;
  disc(x,middle,z,.48+.06*flat,'#8253aa',.87-.61*flat);
  if(flat<.5){
    for(const side of [-1,1]){
      const ex=x+side*.17*cos+.34*sin,ez=z-side*.17*sin+.34*cos;
      disc(ex,middle+.12,ez,.115,'#fff9d9',1.18);
      disc(ex,middle+.1,ez,.062,'#352740',1.24);
    }
  }
}
function dashStreaks(p,s,c,amount){
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const lateral=side*(.34+i*.095),alt=.51+i*.16;
      const length=amount*(1.95-i*.39);
      const points=[[0,0],[-length*.3,.035],[-length,0],[-length*.25,-.035]];
      poly(points.map(([back,lift])=>cameraPoint(p.x+c*lateral+s*back,
        p.y+alt+lift,p.z-s*lateral+c*back)),i===1?'#fff4b5df':'#fffc');
    }
  }
}
function avatar(){
  const p=player,ground=platforms.find(b=>b.h<=p.y+.01&&inBounds(b,p.x,p.z,0));
  if(ground)shadow(p.x,ground.h,p.z,.38,'#638c7688');
  const s=Math.sin(p.face),c=Math.cos(p.face);
  const diving=flight==='dive'||flight==='submerged';
  const slam=flight==='dive'?smooth((diveTime-hangDuration+.04)/.085):0;
  const tuck=plunge?Math.max(0,1-plunge.age/plunge.duration*1.6):
    diving?smooth(diveTime/.095)*(1-slam):0;
  const speed=Math.hypot(p.vx,p.vz);
  const lean=tuck*Math.min(1,speed/5);
  const squash=landingForce*(1-smooth(landingAge/.115));
  const recovery=landingForce*Math.max(0,1-Math.abs(landingAge-.155)/.09);
  const extension=airborne&&!grip&&!vault&&!diving?smooth(Math.abs(p.vy)/10):0;
  const stretch=.14*recovery+.15*extension+.19*slam;
  const stridePhase=Math.sin(gait);
  const run=airborne||flight!=='ordinary'?0:Math.min(1,speed/7);
  const brake=Math.sin(Math.PI*brakeTime/.14);
  const pose=1-.36*tuck-.39*squash+stretch-.16*brake-(vault?.15:0);
  const dash=smooth(dashTime/.085)*smooth((dashDuration-dashTime)/.045);
  if(dash>0)dashStreaks(p,s,c,dash);
  const tilt=run*(sprinting?.29:.15)-brake*.24;
  const turn=flipTime>0?2*Math.PI*(1-flipTime/.72):1.29*dash+tilt;
  const spin=Math.sin(turn),upright=Math.cos(turn);
  function bodyPoint(side,up,forward){
    const offset=forward*upright+(up-.62)*spin;
    return [p.x+c*side+s*offset,p.y+.62+(up-.62)*upright-forward*spin,p.z-s*side+c*offset];
  }
  const stride=airborne?.08:stridePhase*.21*run;
  if(impact&&eyeY>impact.y){
    const ring=project(impact.x,impact.y+.025,impact.z);
    if(ring){
      const [u,v,size]=ring;
      const radius=size*(.34+impact.age*3.7);
      ctx.save();
      ctx.globalAlpha=1-impact.age/.32;
      ctx.strokeStyle='#fffbd6';
      ctx.lineWidth=Math.max(1,size*.045);
      ctx.beginPath();
      ctx.ellipse(u,v,radius,radius*Math.max(.035,Math.abs(tiltSin)),0,0,Math.PI*2);
      ctx.stroke();
      ctx.restore();
    }
  }
  for(const side of [-1,1]){
    const back=side*stride-.32*lean+side*.14*dash;
    const lift=Math.max(0,side*Math.cos(gait))*.17*run;
    disc(...bodyPoint(side*.17,.12+.28*lean+lift,back),.16,'#253f45',.76);
  }
  const bob=.065*run*Math.abs(stridePhase);
  const breadth=1+.21*squash+.12*tuck-.35*stretch;
  disc(...bodyPoint(0,.47*pose+bob,0),.32*breadth,'#eb6548',1.1*pose);
  for(const side of [-1,1]){
    const reach=side*(.33+.34*stretch+.09*tuck+.12*dash);
    const handHeight=grip||vault?(side>0?1.14:.78):.45*pose+.29*tuck+.54*stretch+bob;
    disc(...bodyPoint(reach,handHeight-.24*dash,grip?.23:-side*stride),.115,'#ffad79');
  }
  const [headX,headY,headZ]=bodyPoint(0,.91*pose+bob,.4*lean);
  disc(headX,headY,headZ,.39*breadth,'#ff8056',.5+.5*pose);
  const front=s*sin+c*cos;
  if(front*upright*tiltCos-spin*tiltSin>-.45){
    const point=project(headX+s*.25,headY+.02,headZ+c*.25);if(!point)return;
    const [u,v,scale]=point;
    ctx.fillStyle='#263e43';ctx.beginPath();ctx.roundRect(u-scale*.26,v-scale*.12,scale*.52,scale*.23,scale*.11);ctx.fill();
    ctx.fillStyle='#e2ffea';for(const off of [-.1,.1])ctx.fillRect(u+off*scale,v-.047*scale,.042*scale,.085*scale);
  }
}
function tree(x,y,z,size){
  box(x,y,z,.15,size*.9,.15,'#99795d','#927759','#ab8666');
  disc(x,y+size,z,size*.42,'#588e74',1.4);
  disc(x-.09,y+size*1.16,z-.04,size*.31,'#73a487',1.35);
}
const trees=[[2.7,0,2.6,1.45],[-2.8,0,-.8,1.1],[8.9,1.95,-2.2,1.55]];
function drawPool(){
  const underwater=eyeY<pool.h;
  const floor=-15;
  box(0,floor,pool.z,10,15,14,'#53b9cd55','#147c9c99','#248da499');
  // Undulating seams refract the submerged tiles as the surface moves.
  function tilePoint(x,z){
    const wave=Math.sin(z*2.7+waterClock*2.8+x)*.072;
    return cameraPoint(x+wave,-2.1+wave,z+.07*Math.cos(x*3+waterClock*2));
  }
  if(!underwater){
    ctx.save();
    poly([[-5,-26],[5,-26],[5,-40],[-5,-40]].map(([x,z])=>cameraPoint(x,0,z)),'#2586a8');
    ctx.clip();
    for(let x=-5;x<5;x++){
      for(let z=-40;z<-26;z++){
        const blue=154+Math.round(12*Math.sin(x*2+z+waterClock));
        poly([tilePoint(x,z),tilePoint(x+1,z),tilePoint(x+1,z+1),tilePoint(x,z+1)],
          'rgb(42,'+blue+',181)');
      }
    }
    const sheen=ctx.createLinearGradient(0,0,0,height);
    sheen.addColorStop(0,'#e2fffaa8');
    sheen.addColorStop(.65,'#54e5dd73');
    sheen.addColorStop(1,'#078fb43d');
    ctx.fillStyle=sheen;ctx.fillRect(0,0,width,height);
    ctx.restore();
  }
  for(let i=0;i<84;i++){
    const x=(i*3.73%9.2)-4.6;
    const z=-26.4-(i*2.37%13.2)+.12*Math.sin(i+waterClock*2);
    disc(x,.015,z,.18+.12*Math.sin(i+waterClock),'#d5fffc88',.08);
  }
  for(const z of [wall.z+2.8,wall.z-2.8]){
    for(let x=-4;x<=4;x++)disc(x,.04,z,.13,'#fff3b5',.5);
  }
}
function drawSwimmer(){
  const center=project(player.x,player.y+.65,player.z);
  if(!center)return;
  const [x,y,size]=center;
  const line=project(player.x,pool.h,player.z);
  const waterline=eyeY<=0||!line?0:line[1];
  const side=Math.min(1536,Math.ceil(size*2.6));
  if(waterSprite.width<side){
    waterSprite.width=waterSprite.height=Math.ceil(side/128)*128;
  }
  const left=Math.round(x-side/2),top=Math.round(y-side/2);
  const main=ctx;
  ctx=spriteContext;
  ctx.setTransform(1,0,0,1,-left,-top);
  ctx.clearRect(left,top,side,side);
  avatar();
  ctx=main;
  const split=Math.max(0,Math.min(side,Math.round(waterline-top)));
  if(split)ctx.drawImage(waterSprite,0,0,side,split,left,top,side,split);
  ctx.save();
  ctx.globalAlpha=.78;
  for(let row=split;row<side;row+=3){
    const shift=size*(.018*Math.sin(row*.13+waterClock*6)+.011*Math.cos(row*.29-waterClock*4));
    ctx.drawImage(waterSprite,0,row,side,3,left+shift,top+row,side,3);
  }
  ctx.restore();
}
function drawSplashes(){
  for(const r of ripples){
    const point=project(r.x,0,r.z);
    if(!point)continue;
    const [x,y,size]=point;
    ctx.save();
    ctx.globalAlpha=1-r.age/.8;
    ctx.strokeStyle='#dfffff';ctx.lineWidth=Math.max(1,size*.026);
    for(const factor of [.7,1]){
      const radius=size*(.3+r.age*2.5*r.strength)*factor;
      ctx.beginPath();ctx.ellipse(x,y,radius,radius*Math.max(.035,Math.abs(tiltSin)),0,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();
  }
  for(const d of drops)disc(d.x,d.y,d.z,d.radius,'#e1ffffdf',1.35);
}
function drawWall(opacity){
  ctx.save();
  ctx.globalAlpha=opacity;
  box(0,-.25,wall.z,wall.w,wall.h+.25,wall.d,'#a5c1c1','#43677c','#50768b');
  box(0,.06,wall.z,wall.w+.05,.18,wall.d+.05,'#ffe5a1','#d99152','#ffc86c');
  const side=Math.sign(eyeZ-wall.z);
  if(Math.abs(eyeZ-wall.z)>wall.d/2){
    for(const y of [1.55,2.25]){
      const z=wall.z+side*(wall.d/2+.01);
      const arrow=[[-.72,0],[0,-.41],[.72,0],[.72,.23],[0,-.18],[-.72,.23]];
      poly(arrow.map(([x,dy])=>cameraPoint(x,y+dy,z)),'#fff2c8');
    }
  }
  ctx.restore();
}
// Partition the static course at empty planes. A ray from the camera always
// meets the near half first, even when a long platform spans most of the view.
function partition(nodes){
  if(nodes.length===1)return nodes[0];
  let best=null;
  for(const axis of ['z','x','y']){
    const ordered=nodes.slice().sort((a,b)=>a.min[axis]-b.min[axis]);
    let end=ordered[0].max[axis];
    for(let i=1;i<ordered.length;i++){
      const start=ordered[i].min[axis];
      const imbalance=Math.abs(nodes.length-2*i);
      if(end<=start+.0001&&(!best||imbalance<best.imbalance)){
        best={axis,plane:(end+start)/2,imbalance,left:ordered.slice(0,i),right:ordered.slice(i)};
      }
      end=Math.max(end,ordered[i].max[axis]);
    }
  }
  if(!best)throw new Error('Overlapping course geometry: '+nodes.map(n=>n.platform?.z));
  return {axis:best.axis,plane:best.plane,left:partition(best.left),right:partition(best.right)};
}
const course=partition([...platforms,pool].map(b=>{
  const halfWidth=b===pool?wall.w/2:b.w/2;
  return {
    platform:b,opacity:1,
    min:{x:b.x-halfWidth,y:b===pool?-15:b.h-(b.thickness||1.6),z:b.z-b.d/2},
    max:{x:b.x+halfWidth,y:b===pool?wall.h:b.h,z:b.z+b.d/2},
    trees:trees.filter(([x,y,z])=>y===b.h&&inBounds(b,x,z,0)),
    enemies:enemies.filter(e=>e.home===b)
  };
}));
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
function drawCourse(node,eye,fade){
  if(node.axis){
    const onLeft=eye[node.axis]<node.plane;
    drawCourse(onLeft?node.right:node.left,eye,fade);
    drawCourse(onLeft?node.left:node.right,eye,fade);
    return;
  }
  const b=node.platform;
  if(b===pool){
    drawPool();
    const obstructed=(eyeZ-wall.z)*(player.z-wall.z)<=0&&Math.abs(player.x)<wall.w/2;
    const target=(flight==='submerged'||obstructed) ? .18 : 1;
    node.opacity+=(target-node.opacity)*fade;
    drawWall(node.opacity);
    return;
  }
  const opacity=blocksCamera(node,eye) ? .14 : 1;
  node.opacity+=(opacity-node.opacity)*fade;
  ctx.save();
  ctx.globalAlpha=node.opacity;
  // From below, the slab occludes objects standing on it.
  if(eyeY>b.h)island(b);
  for(const treeData of node.trees)tree(...treeData);
  for(const enemy of node.enemies)drawEnemy(enemy);
  if(eyeY<=b.h)island(b);
  ctx.restore();
}
function render(elapsed){

  sin=Math.sin(angle);cos=Math.cos(angle);
  tiltSin=Math.sin(pitch);tiltCos=Math.cos(pitch);
  eyeX=cx+sin*tiltCos*cameraDistance;eyeZ=cz+cos*tiltCos*cameraDistance;eyeY=cy+tiltSin*cameraDistance;
  ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
  // Distant cloud banks give the orbit a stable horizon.
  for(let i=0;i<12;i++){
    const u=((i*.349-angle*.035)%1+1)%1*width,v=height*(.18+(i%4)*.09);
    ctx.fillStyle='#f4f7e95c';ctx.beginPath();ctx.ellipse(u,v,width*(.055+i%3*.018),height*.013,0,0,Math.PI*2);ctx.fill();
  }
  drawCourse(course,{x:eyeX,y:eyeY,z:eyeZ},1-Math.exp(-18*elapsed));
  if(flight==='submerged'||flight==='float'){
    if(flight==='submerged'){
      ctx.fillStyle=eyeY<0?'#006f94ae':'#007fa344';
      ctx.fillRect(0,0,width,height);
      for(let i=0;i<9;i++){
        const trail=(i+waterClock*5)%9;
        disc(player.x-player.vx*trail*.035+.23*Math.sin(i*4),player.y+.4+trail*.18,
          player.z-player.vz*trail*.035,.045+(i%3)*.018,'#c5ffffbb');
      }
    }
    drawSwimmer();
  }else if(inBounds(pool,player.x,player.z,0)&&player.y<0){
    drawSwimmer();
  }else{
    avatar();
  }
  ctx.save();
  for(const d of dust){
    ctx.globalAlpha=.75*(1-d.age/.42);
    disc(d.x,d.y,d.z,.075+d.age*.46,'#fff1d9',.83);
  }
  ctx.restore();
  drawSplashes();
}
const meter=document.querySelector('output'), samples=[];
meter.hidden=!new URLSearchParams(location.search).has('perf');
let previous=0,accumulator=0;
function frame(now){
  const elapsed=previous?(now-previous)/1000:0;previous=now;
  accumulator+=Math.min(elapsed,.08);
  while(accumulator>=1/120){step(1/120);accumulator-=1/120}
  render(elapsed);
  if(!meter.hidden&&elapsed){
    samples.push(elapsed*1000);if(samples.length>240)samples.shift();
    if(now-clock>500){const sorted=[...samples].sort((a,b)=>a-b);meter.textContent='p95 frame '+sorted[Math.floor(sorted.length*.95)].toFixed(1)+' ms';clock=now}
  }
  requestAnimationFrame(frame);
}
onblur=()=>{keys.clear();jumpBuffer=0;endLook()};
document.addEventListener('visibilitychange',()=>{previous=0;accumulator=0;samples.length=0});
reset();resize();addEventListener('resize',resize);requestAnimationFrame(frame);
