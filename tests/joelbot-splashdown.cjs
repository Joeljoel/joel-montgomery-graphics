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
const p=player,g=greybox,O=g.origin;
function walk(axis,to){
 const sign=Math.sign(to-p[axis]);if(Math.abs(to-p[axis])<.27)return;
 const key=axis==='x'?(sign>0?'KeyD':'KeyA'):(sign>0?'KeyS':'KeyW');
 press(key);until(()=>(to-p[axis])*sign<.24);release(key);ticks(37)
}
function at(x,y,z){keys.clear();Object.assign(p,{x:O+x,y,z,vx:0,vy:0,vz:0});angle=targetAngle=0;airborne=false;ticks(3)}
function change(value){pauseGame();selector.value=value;selector.onchange({target:selector});assert(!paused)}
const log=[];
change('greybox');assert(demo===g&&g.pumps===0&&g.level===0);
const original=saves.get('joelbot.splash.v1');
// Scripted powered stop. ascent.cjs covers the approach, socket, ride and pump.
g.connected=g.cell.installed=true;g.restoreCable();assert(g.pump(1));
const w=g.runout,slidePath=g.slide;
assert(w.w===30&&w.d===10&&slidePath.short&&slidePath.widthScale<1);
for(const sign of [-1,1]){
  const x=w.x+sign*(w.w/2-.1),z=w.z+sign*(w.d/2-.1);
  assert(w.contains(x,z)&&!g.plaza.contains(x,z));
  assert(!w.contains(x+sign*.2,z)&&g.plaza.contains(x+sign*.2,z));
}
function ridePalm(input){
  g.parkSave.mark('overlook');reset('greybox');
  at(g.palm.pad.x-O,22,g.palm.pad.z-5);press('KeyS');until(()=>g.sliding);keys.clear();
  if(input)press(input);
  let left=false,right=false;
  while(g.sliding){
    const u=slidePath.ride,q=slidePath.path(u);
    if(g.sliding.s>3)assert(Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)<1e-6,'fixed centreline');
    left||=q.bank<-.1;right||=q.bank>.1;
    const last=p.face;ticks(1);
    assert(Math.abs(Math.sin(last-p.face))<.13,'abrupt yaw');
  }
  keys.clear();
  assert(left&&right&&!g.transit&&flight==='skim'&&g.waterAt(p)===w);
  assert(Math.abs(p.vx-slidePath.speed)<.01&&Math.abs(p.vz)<.01);
  assert(Math.abs(p.y-w.surface-.05)<.001);
  assert(Math.abs(Math.sin(angle)+1)<.001,'camera faces down the pool');
}
for(const input of ['KeyA','KeyD',null]){
  ridePalm(input);
  const start=p.x;
  let steps=0;
  while(flight==='skim'&&steps++<300){
    const {vx,x,y}=p;ticks(1);
    assert(p.x>x&&p.vx<=vx+.0001&&p.vx>2.5&&p.vx>vx-.12,'continuous forward motion');
    assert(Math.abs(p.y-y)<.01&&p.y<=y+.0001&&w.contains(p.x,p.z),'smooth immersion');
  }
  assert(flight==='float'&&Math.abs(p.y-(w.surface-.58))<.001);
  assert(p.x-start>16&&p.x-start<19&&p.x<w.x+w.w/2-6);
  log.push([(steps/120).toFixed(2),(p.x-start).toFixed(2)]);
  const z=p.z;press('KeyD');ticks(42);keys.clear();assert(p.z>z+.4,'swim steering');
  tap('ShiftLeft');ticks(3);assert(waterBurst>0,'swim dash');
}
for(const key of ['KeyS','KeyA','KeyD']){
  ridePalm(null);press(key);const start=p.x;
  while(skim>0){ticks(1);assert(p.vx>0&&w.contains(p.x,p.z))}
  assert(p.x>start+16&&Math.abs(p.z-w.z)<4,'held direction stays inside lane');
  if(key!=='KeyS')assert(Math.abs(p.z-w.z)>1,'carve on the water');
  keys.clear();
}
ridePalm(null);ticks(40);tap('Space');ticks(8);assert(airborne&&!skim,'jump out of skim');
ridePalm(null);ticks(50);pauseGame();document.querySelector('#recover').onclick();
assert(!skim&&!g.sliding&&flight==='ordinary'&&g.parkSave.stop==='overlook');
change('park');assert(demo===lands&&!skim);change('');assert(!demo.active&&!skim);
console.log('Fixed line, both bends, forward skim [seconds, distance], swim, jump and recovery',log);
`,sandbox)
