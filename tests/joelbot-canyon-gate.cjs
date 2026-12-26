// Canyon gateway, extended landing and adjacent park boundaries.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={saves,localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=greybox'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));return controls.get(q)};
const dir=process.env.PLAYGROUND||'joelbot';
vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync(dir+'/'+f+'.js','utf8')).join('\n')+`
function ticks(n){while(n-->0)step(1/120)}
const p=player,g=greybox,O=g.origin,P=g.orange,BW=P.bowl,log=[];
function head(dx,dz){angle=targetAngle=Math.atan2(-dx,-dz)}
function at(x,y,z){keys.clear();flight='ordinary';Object.assign(p,{x:O+x,y,z,vx:0,vy:0,vz:0});airborne=false;ticks(3)}
function walk(pts,max=3000){let air=0;for(const [x,z] of pts){press('KeyW');let i=0;for(;i<max;i++){const dx=O+x-p.x,dz=z-p.z;head(dx,dz);ticks(1);if(airborne)air++;if(Math.hypot(dx,dz)<.6)break}assert(i<max,'stuck before '+[x,z]+' at '+[p.x-O,p.y,p.z])}keys.clear();ticks(10);return air}
const C=g.canyon,save=g.parkSave;
const line=u=>C.point(u);
function stand(u,v=0){const [x,z]=C.point(u,v);at(x,C.height(u),z)}
function spin(){press('KeyF');ticks(20);release('KeyF')}
for(const raw of ['hub','entry','{"stop":"hub","pumps":0,"canyonGate":"false"}']){
  save.load(raw);assert(!C.open);
}
save.load('hub');reset('greybox');
for(const v of [0,-4.9,4.9,-6,6,-10,10]){
  stand(40,v);head(C.nx,C.nz);press('KeyW');press('ShiftLeft');ticks(180);
  assert(C.along(p.x-O,p.z)<48.2,'closed lane '+v);keys.clear();
}
stand(43);spin();assert(!C.open&&!C.inside&&!C.visited);
at(-59.2,15,64.1);assert(!C.inside&&!C.visited);
at(-59.2,9.5,64.1);assert.equal(walk([[-62.5,64]]),0);
assert(C.inside&&C.visited&&!C.open&&g.arrival>3&&g.banner==='canyon');
save.load();assert(C.visited&&!C.open);
stand(80);assert(C.inside&&!g.arrival);
at(-62.5,9.5,64);
spin();assert(C.open&&C.angle>0&&C.angle<Math.PI/2);
ticks(200);assert.equal(C.angle,Math.PI/2);
assert.equal(walk([line(66),line(54),line(40)]),0);
assert(!C.inside);
reset('greybox');save.load();assert(C.open&&C.visited);
stand(48.3);assert(!C.inside);
stand(49);assert(C.inside);
stand(47.7);assert(C.inside);
stand(47);assert(!C.inside);
save.load('{"stop":"hub","pumps":0,"canyonGate":true}');assert(C.visited);
save.load('{"stop":"hub","pumps":0,"canyonGate":true,"canyonVisited":false}');assert(!C.visited);
stand(40);assert.equal(walk([line(54)]),0);
assert(C.inside&&C.visited&&g.arrival>0);
assert.equal(walk([line(66),line(80)]),0);
ticks(481);assert.equal(g.arrival,0);
g.clear();assert(!C.open&&!C.visited);
startTest('orange');at(-62.2,9.5,64);spin();assert(C.open);
startTest('orange');assert(C.open&&C.visited);save.resumeSave();assert(!C.open&&!C.visited);
// Walk beyond the old landing on three sides, then sprint into each boundary.
save.load('hub');reset('greybox');at(-58,9.5,63);
assert.equal(walk([[-77,60],[-88,57],[-70,74],[-55,83],[-58,63]]),0);
for(const [x,z,dx,dz] of [[-80,55,0,-1],[-90,58,-1,0],[-56,80,0,1],[-53,74,1,0],[164,-17,0,1],[220,-48,1,0]]){
  at(x,x<0?9.5:21.4,z);head(dx,dz);press('KeyW');press('ShiftLeft');ticks(290);keys.clear();
  const dist=(p.x-O-x)*dx+(p.z-z)*dz;
  assert(dist>5&&dist<21,'unexpected boundary at '+[p.x-O,p.z]);
  if(x<0)assert.equal(p.y,9.5);
  else assert(p.y>18 && p.z<-8 && p.x-O<229);
}
console.log('Canyon gate passed: closed approaches, switch, both ramp directions, reload, clear, retry isolation');
`,sandbox);
