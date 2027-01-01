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
saves.set(key,JSON.stringify({stop:'canopy',pumps:1,cable:true,gondola:true,repairs:{mask:63,cleared:true,online:true}}));g.parkSave.load();reset('greybox');ticks(10);
const span=C.spans.source, all=span.pieces.length;
const broken=()=>span.pieces.filter(b=>b.broken).length;
const others=Object.values(C.spans).filter(s=>s!==span).flatMap(s=>s.pieces);
function place(x,z){
 keys.clear();Object.assign(p,{x:O+x,y:C.geom.groundAt(x,z),z,vx:0,vy:0,vz:0});flight='ordinary';airborne=false;ticks(20);
}
function approach(i){
 const o=C.outlets[i],q=o.station.site.point(0,20);
 if(i)place(q.x-O,q.z);else place(104.4,-111.5);
 angle=targetAngle=i?o.yaw:-Math.PI/2;press('KeyW');until(()=>C.intro,280);release('KeyW');
 assert.equal(C.intro.o,o);
}
function walk(x,z){
 press('KeyW');until(()=>{
  angle=targetAngle=Math.atan2(p.x-O-x,p.z-z);
  return Math.hypot(p.x-O-x,p.z-z)<.3;
 },1000);release('KeyW');assert(!C.intro);
}
assert(all>0);
const base=JSON.parse(saves.get(key));
// No acquisition in the inner pad while a first entrance is pending.
for(const i of [0,1]){
 const st=C.outlets[i].station,q=st.site.point(0,7);
 place(q.x-O,q.z);ticks(140);assert(st.onPad(p));assert.equal(st.boss.state,'idle');
}
reset('greybox');ticks(8);
approach(0);ticks(115);assert.equal(broken(),0);
reset('greybox');assert(!C.intro);assert.equal(C.intros,0);
for(const i of [0,1]){
 approach(i);
 const hp=health,clock=waterClock,x=p.x,z=p.z,o=C.intro.o;
 tap('KeyF');tap('Space');assert(!attack&&!jumpBuffer);
 while(C.intro.t+1/120<C.intro.hit)ticks(1);
 assert.equal(C.intros,i);
 assert.equal(broken(),i?all:0);
 ticks(1);
 assert.equal(broken(),all);assert(!others.some(b=>b.broken));
 assert.equal(C.intros,i?3:1);
 assert.equal(JSON.parse(saves.get(key)).canopy.intros,C.intros);
 until(()=>!C.intro,350);
 assert.equal(health,hp);assert.equal(waterClock,clock);assert.equal(p.x,x);assert.equal(p.z,z);
 assert(!o.station.wave.on&&!o.station.bombs.length&&!C.mask);
 g.parkSave.load();reset('greybox');ticks(5);assert.equal(C.intros,i?3:1);assert.equal(broken(),all);
 press('KeyW');ticks(50);release('KeyW');assert(!C.intro);
}
// Extended lob reach on actual river approaches. The escort pads stay
// short. A log across the channel, distant water and high ground mask aim.
for(const [i,u,v,seen] of [[0,0,17.38,false],[1,0,21,false],[2,0,15,false],
    [0,-4,16,true],[1,2,18,true],[2,-8,14,true]]){
 g.parkSave.load(JSON.stringify({...base,canopy:{mask:0,intros:3}}));reset('greybox');ticks(12);
 const st=C.outlets[i].station,q=st.site.point(u,v);
 place(q.x-O,q.z);ticks(140);
 assert(!st.onPad(p));assert.equal(st.site.notice(p),seen);
 assert.equal(st.boss.state,seen?'aim':'idle');
}
for(const mask of [0,1,3,7])for(const east of [true,false]){
 g.parkSave.load(JSON.stringify({...base,canopy:{mask,intros:1}}));reset('greybox');ticks(12);
 const x=east?106.6:129.4;
 place(x,-111.5);walk(118,-111.5);
 assert(p.y<20.3);assert.equal(flight,mask===7?'float':'ordinary');
 walk(236-x,-111.5);ticks(45);
 assert.equal(flight,'ordinary');assert(!airborne&&p.y>21.3);assert.equal(C.mask,mask);
}
g.parkSave.load(JSON.stringify({...base,canopy:{open:true}}));reset('greybox');ticks(10);
place(104,-111.5);walk(118,-111.5);
assert.equal(C.mask,7);assert.equal(broken(),0);assert(p.y>22);
reset('boss-timber');ticks(10);assert(!C.intro&&bossStation.active);
console.log('Canopy entrances passed: sightlines, retry, locked controls, impact, save, 8 crossings, old bridge and practice');
`,sandbox);
