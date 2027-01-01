// v0.415 Filter Works milestone 3: arena fight and freeze finale (game.js physics + key input, vm sandbox).
//  1. wake on entry, arrivals released from the hatch, prowl toward Joelbot, marked grounded slam: stand = 1 hit, step out = 0
//  2. lure to the coolant bay; off-port slams are only damage; the port bait bursts it (boss-only rupture)
//  3. protected freeze: no damage, standing player placed, visor tap distance, frozen hull collision, control back
//  4. persistence: frozen save, reload, death mid-fight restart, legacy cleared dormant, downstream switch, fresh mask
const assert=require('node:assert/strict');
const {world,KEY}=require('./joelbot-works-harness.cjs');
const log=[],ok=m=>{log.push(m);console.log('  ok · '+m)};
const breach=JSON.stringify({stop:'coolant',pumps:2,cable:true,gondola:true,repairs:{mask:63,breach:true},canopy:{open:true}});
const into=H=>{H.at(138,20.02,-18.3);H.run(150,-18.3,600,{until:()=>H.room().x>148.5})};
let H=world(breach);
const A=()=>H.M.arena,s2=()=>H.M.arena.st;
{
  assert.equal(A().state,'wait');assert(H.W.guard.dead,'no duplicate guard after the breach');
  into(H);H.ticks(4);
  assert(['wake','prowl'].includes(A().state),'wakes on entry '+A().state);
  H.ticks(120*3);assert.equal(H.B.arrivals.filter(e=>!e.dead).length>=1,true,'an arrival came out of the hatch');
  ok('wake on entry; no guard duplicate; first arrival out of the hatch by 3 s');
  // Prowl until a slam starts on a standing Joelbot, then hold still: one hit.
  H.health=3;H.W.breach.arrivals.forEach(e=>e.dead=true);
  let started=false;for(let i=0;i<120*12&&!started;i++){H.ticks(1);if(A().state==='slam'&&s2().end.mark)started=true}
  assert(started,'a marked slam starts during the prowl');
  const hp=H.health;for(let i=0;i<240&&A().state==='slam';i++)H.ticks(1);
  const standHit=hp-H.health;
  // Next slam: step out of the ring after the mark.
  H.health=3;let dodged=null;
  for(let i=0;i<120*12;i++){H.ticks(1);if(A().state==='slam'&&s2().end.mark&&s2().end.time>.2){
    const r=H.room();H.run(r.x,r.z+4.5,70,{sprint:true});for(let k=0;k<200&&A().state==='slam';k++)H.ticks(1);dodged=3-H.health;break}}
  assert.equal(standHit,1,'standing in the marked ring costs one heart');assert.equal(dodged,0,'stepping out of the ring dodges it');
  ok('prowl slam: marked; standing 1 hit, stepping out 0');
}
{
  // Lure to the bay. Off-port slams can hurt; only a lock on the port bursts it.
  H.health=3;H.at(170.5,20.02,-17.4,Math.PI/2);
  for(let i=0;i<120*10&&A().state!=='bay';i++)H.ticks(1);
  assert.equal(A().state,'bay','crawler takes the slam stop');
  assert(near(s2().boss.z,H.B.finale.stopZ)&&s2().state!=='freeze');
  // A player spin on the port never ruptures it.
  H.at(168.81,20.02,-22.04);H.tap('KeyF');H.ticks(30);assert.notEqual(s2().state,'freeze','player strike cannot rupture the port');
  // Wait on the port for the mark, then leave before the lock.
  let marked=false;for(let i=0;i<120*6;i++){H.ticks(1);if(s2().end.mark&&s2().end.bait){marked=true;break}}
  assert(marked,'port bait marked');
  H.run(171,-17,40,{sprint:true});
  const hp=H.health;let protectedHits=0,tap=null,frames=0;
  for(let i=0;i<120*9&&s2().state!=='frozen';i++){
    H.ticks(1);if(s2().state==='freeze'){frames++;if(H.health<hp)protectedHits++;
      const t=s2().end.time;if(tap==null&&t>=5.09){const a=s2().arms[0],b=s2().boss;
        tap=Math.hypot(b.x+a.x-H.M.arena.st.end.x*0-(-(H.p.z-H.W.site.dz)+H.B.finale.ZC),H.p.y+1.2-(20+a.y),b.z+a.z-(H.p.x-H.g.origin-H.W.site.dx))}}}
  assert(frames>800,'protected freeze ran '+frames);assert.equal(protectedHits,0,'no damage during the protected shots');
  assert.equal(s2().state,'frozen');assert(H.B.frozen&&H.W.cleared&&H.W.control.broken,'frozen completion unlocks control');
  const r=H.room();assert(r.y>=19.98&&Math.abs(r.x-(H.B.finale.stopZ+7.65))<.05&&Math.abs(r.z-(H.B.finale.ZC+.65))<.05,'standing at the tap spot '+JSON.stringify(r));
  ok('bay: player spin cannot rupture; port bait bursts; '+(frames/120).toFixed(2)+' s protected freeze, 0 damage; standing at the tap spot; wrist-to-head '+tap.toFixed(2)+' at the tap');
  // Hull collision and passable route around it.
  assert(H.B.hull.every(b=>b.broken===undefined));
  H.at(156,20.02,-20);const w1=H.run(168,-20,300);assert(w1.x<159.6,'hull blocks the middle '+w1.x);
  H.at(156,20.02,-26);const w2=H.run(170,-26,400,{until:()=>H.room().x>168});assert(w2.x>168,'route around the hull');
  H.at(161.5,26,-20);H.ticks(60);assert(H.p.y>=23.0&&H.p.y<24.6,'stand on the frozen hull '+H.p.y);
  const s=H.save();assert(s.repairs.frozen===true&&s.repairs.cleared===true&&s.repairs.breach===true);
  ok('frozen hull: blocks the centre, passable around, standable top y '+H.p.y.toFixed(2)+'; save repairs.frozen+cleared');
  // Downstream: the coolant switch now works from the control room.
  const sw=H.W.switch;H.at(sw.x-H.g.origin-H.W.site.dx-1.2,20.02,sw.z-H.W.site.dz);H.tap('KeyF');H.ticks(60);
  assert(H.W.online,'switch runs the pumps after the freeze');
  ok('downstream: control open, coolant switch → online (existing flow)');
}
{
  // Reload a frozen save: statue, no fight.
  const h=world(JSON.stringify({stop:'coolant',pumps:2,cable:true,gondola:true,repairs:{mask:63,breach:true,frozen:true,cleared:true},canopy:{open:true}}));h.ticks(10);
  assert.equal(h.M.arena.state,'frozen');assert.equal(h.M.arena.st.state,'frozen');assert(h.B.hull.every(b=>!b.broken));
  // Legacy cleared/online: solved, dormant crawler, no fight on entry.
  const l=world(JSON.stringify({stop:'coolant',pumps:2,cable:true,gondola:true,repairs:{mask:63,cleared:true,online:true},canopy:{open:true}}));
  l.ticks(5);into(l);l.ticks(240);assert(l.M.arena.state==='off'&&l.B.hull.every(b=>b.broken)&&l.W.online,'legacy dormant, no fight');
  // Death mid-fight restarts cleanly from the pre-fight boundary.
  const dd=world(breach);into(dd);dd.ticks(240);dd.health=1;
  for(let i=0;i<120*20&&dd.health;i++){dd.ticks(1);if(dd.M.arena.state==='prowl'){const r=dd.room();}}
  dd.reload();assert(dd.B.done&&!dd.B.frozen&&dd.M.arena.state==='wait'&&dd.B.hull.every(b=>b.broken),'restart at the boundary');
  // Fresh hall still starts with pumps 2/4/5 unplugged.
  const f=world(JSON.stringify({stop:'works',pumps:1,cable:true,gondola:true}));assert.equal(f.W.snapshot().mask,37);
  ok('saves: frozen reload = statue; legacy cleared/online = dormant, no fight; death mid-fight restarts at the boundary; fresh mask 37');
}
function near(a,b,e=.05){return Math.abs(a-b)<=e}
console.log('Works finale passed:\n'+log.join('\n'));
