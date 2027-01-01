const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','wave-spares']
  .map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
const d=createGreybox(),o=d.pools.wave,W=o.waves;
const guests=d.crowd.agents.filter(g=>g.wavePool),occupied=JSON.stringify(W.rings.slice(0,4));
const zone=waveSpares(d);
assert.equal(zone.count,7);
assert.equal(JSON.stringify(W.rings.slice(0,4)),occupied);
assert(zone.active());
guests.forEach(g=>g.pose(0));
d.canopy.open=true;d.canopy.fill=.99;assert(zone.active());
d.canopy.fill=1;assert(zone.active());
assert(zone.contains(15,0)&&!zone.contains(5,0)&&zone.contains(5,0,5));
let min=Infinity,lift=Array(zone.count).fill(0);
for(let t=0;t<300;t+=.05){
  const ps=guests.map(g=>g.pose(t));
  for(let i=0;i<zone.count;i++){
    const q=zone.at(i,t);
    assert(zone.contains(q.x,q.z));
    assert(q.y-o.depth(q.x,q.z)>.42);
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])assert(o.contains(q.x+dx,q.z+dz));
    assert(o.contains(q.x,q.z+4), "spare clear of south wall");
    for(const p of ps)min=Math.min(min,Math.hypot(q.x-p.x,q.z-p.z));
    ps.push(q);lift[i]=Math.max(lift[i],q.y-o.surface);
  }
}
assert(min>2&&lift.every(h=>h>.15));
d.canopy.fill=0;assert(zone.active());
console.log('Wave spare tubes, 300s. Closest guest:',min,'Peak lifts:',lift);
`,{assert,console});
