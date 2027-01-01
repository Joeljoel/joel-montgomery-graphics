const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=park'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
vm.runInNewContext(['progress','slide-park','arrival','lands','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
const p=player;
function ticks(n){while(n-->0)step(1/120)}
function until(f){for(let i=0;i<2800&&!f();i++)ticks(1);assert(f(),JSON.stringify([p,demo.objective(p),airborne,flight]))}
function tap(k){press(k);release(k)}
function walk(axis,to){
 const sign=Math.sign(to-p[axis]);
 if(Math.abs(to-p[axis])<.27)return;
 const key=axis==='x'?(sign>0?'KeyD':'KeyA'):(sign>0?'KeyS':'KeyW');
 press(key);until(()=>(to-p[axis])*sign<.24);release(key);ticks(37)
}
const d=demo;
function from(x,z,y){
  keys.clear();reset('park');Object.assign(p,{x,z,y});
  angle=targetAngle=0;
}
d.power=d.installed=d.connected=d.water=true;d.restoreMachinery();from(-86,-50,12);
const s=d.sun;
assert(s.r>=9&&s.r<=12);
for(const [power,pump] of [[false,false],[true,false],[false,true]]){
  d.fuse=power;d.pressure=pump;d.circuit=power?3:0;
  from(s.x,s.z+10,s.floor);walk('z',s.z);ticks(450);
  assert(!d.turn&&!d.boarded&&!d.combined&&d.aboard(p,s.apron));
  assert(d.cars.every(b=>b.broken));
  // Try the strongest chained crouch jump with both air jumps and a dash.
  for(const start of [s.apron,s.queue[1]]){
    from(start.x,start.z,start.h);ticks(3);
    combo=4;chainTime=.42;press('ControlLeft');press('Space');ticks(6);keys.clear();
    until(()=>p.vy<=0);tap('Space');until(()=>p.vy<=0);
    tap('ShiftLeft');ticks(1);tap('Space');until(()=>p.vy<=0);
    assert(p.y<s.exit.h&&!d.combined);
  }
}
d.fuse=d.pressure=true;d.circuit=3;
let missed=0;
for(let i=0;i<12;i++){
  d.turn=i/12;d.combined=false;
  from(s.x+[-1.4,0,1.4][i%3],s.z+10,s.floor);ticks(2);
  walk('z',s.z);
  if(!d.boarded){assert(d.aboard(p,s.apron));missed++}
  until(()=>d.boarded&&s.aligned(d.boarded));
  assert(!d.combined&&health===3);
  ticks([0,60,118,160][i%4]);
  walk('x',s.exit.x);assert(d.combined&&d.aboard(p,s.exit));
}
assert(missed>0&&missed<12);
walk('z',s.exit.z-7);assert(d.aboard(p,d.entry.overlook));
const copy=createLands();copy.parkSave.load();
assert(copy.combined&&copy.parkSave.label==='Sun landing');
// Stay for a full revolution, including the pass above the landing.
d.turn=0;d.combined=false;d.restoreMachinery();from(s.x,s.z,s.apron.h);ticks(1);
const car=d.boarded;assert(car);
const offset=p.x-car.x;
for(let i=0;i<Math.round(120*s.period*d.cars.length);i++){
  const before=d.turn;ticks(1);
  assert(d.turn!==before&&d.boarded===car&&!airborne&&!d.combined,JSON.stringify([i,p,car,d.boarded]));
  assert(Math.abs(p.x-car.x-offset)<.01&&Math.abs(p.y-car.h)<.001);
}
until(()=>s.aligned(car));
press('KeyD');press('Space');ticks(1);assert(airborne&&p.vy>8.4);
until(()=>p.x>s.exit.x-1.7);keys.clear();until(()=>!airborne);ticks(10);
assert(d.combined&&d.aboard(p,s.exit));
console.log('Sun Wheel passed 12 walk-ons and exits, '+missed+' missed cars, full lap, jump transfer, reload and inactive routes');
`,sandbox);
