// v0.421 Lazy River groups and the post-clear Canopy Court cohort (real greybox data, vm sandbox).
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=['progress','slide-park','arrival','lands','thrower','boss','greybox','lazy-spares'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n');
const d=vm.runInNewContext(src+';createGreybox()'),C=d.canopy,G=C.geom,R=vm.runInNewContext(src+';lazySpares(d)',{d});
const riders=d.crowd.agents.filter(a=>a.zone==='canopy'&&a.ringIndex!==undefined),walkers=d.crowd.agents.filter(a=>a.zone==='canopy'&&a.roaming);
const groups=new Map();for(let j=0;j<C.guestCount;j++){const g=C.guestAt(j,0).group;groups.set(g,(groups.get(g)||0)+1)}
const sizes=[...groups.values()],solo=sizes.filter(n=>n===1).length,pairs=sizes.filter(n=>n===2).length,trios=sizes.filter(n=>n===3).length;
assert.equal(riders.length,C.guestCount);assert.equal(C.guestCount,16);assert(pairs>=2&&trios>=2&&solo>=4);
assert.equal(walkers.length,4);
// Full orbit after the refill: every rider in valid river water, group gaps natural, never overlapping, spares clear.
C.fill=1;C.river.surface=G.levels.water;
let inMin=1e9,inMax=0,outMin=1e9,spareMin=1e9;
for(let t=0;t<=G.loopLen/.6;t+=.25){
  const q=Array.from({length:C.guestCount},(_,j)=>C.guestAt(j,t));
  for(const a of q)assert(G.wet(a.x,a.z),'rider in valid water '+JSON.stringify(a));
  for(let i=0;i<q.length;i++)for(let j=i+1;j<q.length;j++){const s=Math.hypot(q[i].x-q[j].x,q[i].z-q[j].z);
    if(q[i].group===q[j].group){inMin=Math.min(inMin,s);if(Math.abs(i-j)===1)inMax=Math.max(inMax,s)}else outMin=Math.min(outMin,s)}
  for(let i=0;i<R.count;i++){const s=R.at(i,t);for(const a of q)spareMin=Math.min(spareMin,Math.hypot(s.x-a.x,s.z-a.z))}
}
assert(inMin>1.7&&inMax<3.6,'group gaps '+inMin+' '+inMax);assert(outMin>15,'groups apart '+outMin);assert(spareMin>3,'free tubes clear '+spareMin);
// Walkers: flat lagoon plaza, dry, reachable pad height.
const P=G.pads.find(p=>p.id==='plaza');
for(const w of walkers)for(let t=0;t<w.period;t+=.5){const q=w.pose(t);assert(!G.wet(q.x,q.z)&&Math.abs(G.groundAt(q.x,q.z)-P.h)<.05&&q.y===P.h,'walker on the plaza '+JSON.stringify(q))}
// Reveal only once all three outlets are clear and no outlet boss or intro is live (clean, partial, clear, reload).
const shown=()=>walkers.every(w=>w.shown()),hidden=()=>walkers.every(w=>!w.shown());
const restore=m=>{const s=JSON.parse(d.snapshot?d.snapshot():'{}');};
for(const mask of [0,1,2,3,4,5,6]){C.open=mask===7;C.mask=mask;assert(hidden(),'hidden at mask '+mask)}
C.open=true;C.mask=7;C.intro=null;C.fill=.9;assert(hidden(),'hidden mid-refill');C.fill=1;
const live=(C.outlets||[]).filter(o=>o.station);
assert(live.length>=2,'outlet bosses present');
live[0].station.active=true;assert(hidden(),'hidden while a boss is active');live[0].station.active=false;
live[1].station.active=true;assert(hidden(),'hidden while the other boss is active');live[1].station.active=false;
C.intro={};assert(hidden(),'hidden during an intro');C.intro=null;
for(const o of live)o.station.active=false;
assert(shown(),'shown once clear');
console.log(`Canopy guests: ${C.guestCount} river riders in ${groups.size} groups (${solo} solo, ${pairs} pairs, ${trios} trios); group gap ${inMin.toFixed(2)}-${inMax.toFixed(2)} m; groups ${outMin.toFixed(1)} m apart; free tubes ${spareMin.toFixed(2)} m clear; ${walkers.length} post-clear walkers, hidden for masks 0-6, mid-refill, either boss, intro`);
// Real saves through the game (works harness): clean, partial, clear and reload.
{
  const {world}=require('./joelbot-works-harness.cjs');
  const cohort=h=>h.g.crowd.agents.filter(a=>a.zone==='canopy'&&a.roaming);
  const save=c=>JSON.stringify({stop:'hub',pumps:1,cable:true,gondola:true,canopy:c});
  const out=[];
  for(const [label,c,want] of [['clean',undefined,false],['partial 1/3',{open:false,mask:1},false],['partial 2/3',{open:false,mask:5},false],['clear',{open:true,mask:7},true]]){
    const h=world(save(c));h.ticks(30);
    const w=cohort(h);assert.equal(w.length,4);assert.equal(w.every(a=>a.shown()),want,label);assert(w.every(a=>a.shown()===want),label+' all or none');
    if(want){h.reload();h.ticks(30);assert(cohort(h).every(a=>a.shown()),'clear after reload');
      // Riders only show in a refilled river.
      assert(h.g.crowd.agents.filter(a=>a.zone==='canopy'&&a.ringIndex!==undefined).every(a=>a.shown()===(h.g.canopy.fill>=1)))}
    out.push(label+'='+want);
  }
  console.log('Saves: '+out.join(', ')+', clear reload kept');
}
