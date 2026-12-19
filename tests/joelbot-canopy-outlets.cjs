const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={saves,localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=greybox'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));return controls.get(q)};
vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','thrower','boss','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
function ticks(n){while(n-->0)step(1/120)}
function until(f,max=2400){for(let i=0;i<max&&!f();i++)ticks(1);assert(f(),JSON.stringify([player,demo.objective(player),airborne,flight,demo.level]))}
function tap(k){press(k);release(k)}
const p=player,g=greybox,O=g.origin,C=g.canopy,key='joelbot.greybox-v2.splash.v1';
// Direct placement on the combat pad starts after both arrival shots.
saves.set(key,JSON.stringify({stop:'canopy',pumps:1,cable:true,gondola:true,canopy:{mask:0,intros:3},repairs:{mask:63,cleared:true,online:true}}));g.parkSave.load();reset('greybox');ticks(10);
function pos(o,r=7){const {x,z}=o.station.site.point(0,r);Object.assign(p,{x,z,y:o.station.site.bed(x,z),vx:0,vy:0,vz:0});airborne=false}

function win(o){
 const st=o.station; pos(o);protection=99; // progression fixture; contact tested separately in boss-bay
 for(let i=1;i<=3;i++){
   until(()=>st.bombs.some(b=>b.state==='ground'),1200);
   assert(!st.unit.dead||st.unit.generation>0);assert.equal(flight,'ordinary');const b=st.bombs.find(b=>b.state==='ground');
   Object.assign(p,{x:b.x+.5,z:b.z,y:st.site.bed(b.x+.5,b.z),vx:0,vy:0,vz:0});airborne=false;
   press('KeyF');ticks(5);release('KeyF');until(()=>st.boss.hits===i,200);pos(o);
 }
 ticks(160);assert.equal(st.boss.stage,'disabled');assert(!(C.mask&o.bit));ticks(240);
 assert(C.mask&o.bit);ticks(950);console.log(o.name,C.mask,C.fill,C.river.surface,C.hydro.q,g.pools.wave.waves.on(),C.exit.door.broken);
}
pos(C.outlets[1]);ticks(345);assert(C.outlets[1].station.unit.entering);
reset('boss-tidal');ticks(3);assert(C.outlets.every(o=>!o.station.active&&o.station.unit.dead));
reset('greybox');ticks(4);assert(C.outlets.every(o=>o.station.active&&!o.station.boss.hits));
let mask=0;
for(const o of C.outlets){
  assert(o.station.active);win(o);mask|=o.bit;
  assert.equal(C.mask,mask);const full=mask===7;
  assert(g.crowd.agents.filter(a=>a.zone==='canopy').every(a=>a.shown()===full));
  assert.equal(C.open,full);assert.equal(!!C.exit.door.broken,full);
  assert.equal(g.pools.wave.waves.on(),full);assert.equal(C.hydro.q,+full);
  assert.equal(JSON.parse(saves.get(key)).canopy.mask,mask);
  g.parkSave.load();reset('greybox');ticks(5);
  assert.equal(C.mask,mask);assert.equal(C.fill,[0,.10,.27,1][C.outlets.filter(q=>mask&q.bit).length]);
  for(const q of C.outlets){assert.equal(q.station.active,!(mask&q.bit));assert.equal(q.jam,+(!!(mask&q.bit)))}
  pos(o);ticks(150);assert.equal(C.mask,mask);assert(!o.station.bombs.length);
}
for(const legacy of [{pumps:2},{pumps:1,canopy:{open:true}}]){
  saves.set(key,JSON.stringify({...JSON.parse(saves.get(key)),canopy:undefined,...legacy}));
  g.parkSave.load();reset('greybox');ticks(3);assert(C.mask===7&&C.fill===1&&g.pools.wave.waves.on());
}
reset('boss-tidal');ticks(10);assert(bossStation.active&&C.outlets.every(o=>!o.station.active));
console.log('three independent clears, reloads, legacy and Playground isolation passed');
`,sandbox)
