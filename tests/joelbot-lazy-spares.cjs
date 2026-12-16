// Run against the real guest route, water footprint and elevation.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=['progress','slide-park','arrival','lands','greybox','lazy-spares'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n');
const d=vm.runInNewContext(src+';createGreybox()'),C=d.canopy,R=vm.runInNewContext(src+';lazySpares(d)',{d});
assert.equal(R.count,3);
assert.equal(R.active(),false);
C.fill=.95;assert.equal(R.active(),false);
C.fill=1;C.river.surface=C.geom.levels.water;assert(R.active());
assert(!R.contains(0,0,10));
assert(R.contains(118,-126));
assert(!R.contains(118,-132));assert(R.contains(118,-132,5));
let min=Infinity,step=0;
const prev=[];
for(let t=0;t<=C.geom.loopLen/.6;t+=.25){
  const other=Array.from({length:C.ringCount},(_,j)=>C.ringAt(j,t));
  for(let i=0;i<R.count;i++){
    const a=R.at(i,t);
    assert(R.contains(a.x,a.z)&&C.geom.wet(a.x,a.z),JSON.stringify(a));
    assert.equal(a.y,C.river.surface+.08);
    for(const b of other)min=Math.min(min,Math.hypot(a.x-b.x,a.z-b.z));
    other.push(a);
    if(prev[i])step=Math.max(step,Math.hypot(a.x-prev[i].x,a.z-prev[i].z));
    prev[i]=a;
  }
}
assert(min>3);assert(step<.6&&step>.1);
C.fill=0;assert(!R.active());
console.log('Lazy River complete orbit, min centre separation',min,'max quarter-second displacement',step);
