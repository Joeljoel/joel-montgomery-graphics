const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=park'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
vm.runInNewContext(['progress','slide-park','arrival','lands','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
const p=player;
function from(x,z,y=0){
  keys.clear();reset('park');
  Object.assign(p,{x,z,y});
}
function hold(key,n){
  press(key);while(n-->0)step(1/120);release(key);
}
for(const booth of demo.district.booths){
  from(booth.x,236);hold('KeyW',160);
  assert(Math.abs(p.z-booth.z-booth.d/2)<.25);
}
for(const lane of [-82.6,-80,-77.4]){
  from(lane,233);hold('KeyW',145);assert(p.z<227);
}
from(-80,229);press('ControlLeft');hold('Space',46);
assert(p.y<=4.54-1.12+.001);
from(-56,0);hold('KeyD',110);assert(Math.abs(p.x+53)<.25);
from(-34,4);hold('KeyD',200);assert(p.x<=-29&&p.x> -29.25&&p.y===0);
from(-55,10);hold('KeyD',260);assert.equal(p.y,2.4);
hold('KeyA',300);assert.equal(p.y,0);assert(p.x< -54);
from(-37,-7.5);demo.interact(p);assert(!demo.carrying);
from(-37,-7.5,3.65);demo.interact(p);assert.equal(demo.carrying,'battery');
console.log('Ticket lanes, clock clearance, store, perimeter seam, two-way ramp and raised pickup passed');
`,sandbox);
