// Run against the real guest route, water footprint and elevation.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=['progress','slide-park','arrival','lands','greybox','lazy-spares'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n');
const d=vm.runInNewContext(src+';createGreybox()'),C=d.canopy,R=vm.runInNewContext(src+';lazySpares(d)',{d});
assert.equal(R.count,3);
assert.equal(R.active(),false);
C.fill=.95;assert.equal(R.active(),true);
C.fill=1;C.river.surface=C.geom.levels.water;assert(R.active());
assert(!R.contains(0,0,10));
assert(R.contains(118,-126));
assert(!R.contains(118,-132));assert(R.contains(118,-132,5));
let min=Infinity,step=0;
const prev=[];
for(let t=0;t<=C.geom.loopLen/.6;t+=.25){
  const other=Array.from({length:C.guestCount},(_,j)=>C.guestAt(j,t));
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

// Dry hulls sit on the sand. Their fleet reference is .30 above the
// model pivot, and its underside is .09 above that pivot.
for(const t0 of [0,32,113,402]){
  C.waveEpoch=(C.waveEpoch||0)+1;C.open=false;C.fill=0;C.river.surface=C.levels.sheen;
  const last=Array.from({length:R.count},(_,i)=>{
    const q=R.at(i,t0);
    assert.deepEqual(q,R.at(i,t0+20));
    assert(Math.abs(q.y-.21-C.geom.groundAt(q.x,q.z))<1e-5);
    return q;
  });
  C.fill=.1;C.river.surface=C.levels.sheen+(C.levels.water-C.levels.sheen)*C.fill;
  assert(R.active());
  for(let i=0;i<R.count;i++)assert.equal(R.at(i,t0).y,C.river.surface+.08);
  C.open=true;
  for(let j=0;j<=110;j++){
    const t=t0+j/20;
    C.fill=Math.min(1,.27+j/140);
    C.river.surface=C.levels.sheen+(C.levels.water-C.levels.sheen)*C.fill;
    for(let i=0;i<R.count;i++){
      const q=R.at(i,t);
      assert(C.geom.wet(q.x,q.z)&&Math.hypot(q.x-last[i].x,q.z-last[i].z)<.18);
      assert.equal(q.y,C.river.surface+.08);
      if(C.fill===1)for(let k=0;k<C.guestCount;k++){
        const g=C.guestAt(k,t);assert(Math.hypot(g.x-q.x,g.z-q.z)>1.65);
      }
      last[i]=q;
    }
  }
}
console.log('Lazy River dry rest, partial draft and continuous relaunch passed');
