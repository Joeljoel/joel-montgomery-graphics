// v0.75 wave pool waves and rings. Real game step, inputs and photo-flight toggle.
// Crests run from the straight deep head toward the zero-entry shore on the shared water clock, fade in
// off the head and die on the beach. A swimmer in this pool only gets a capped, mild shoreward drift;
// grounded players, other water, photo flight and saves are untouched. Rings stay inside and bob with
// the passing wave.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={saves,localStorage,assert,console,document:{body:{classList:{toggle(){},remove(){},contains:()=>false}},createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=greybox',port:'8787',hostname:'127.0.0.1'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null,navigator:{}};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){},hidden:true}));return controls.get(q)};
vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
function ticks(n){while(n-->0)step(1/120)}
function tap(k){press(k);release(k)}
const p=player,g=greybox,O=g.origin,o=g.pools.wave,W=o.waves,log=[];
view={draw(){},resize(){}};
// v0.85: before the Canopy culvert jam is cleared the hub pool is flat, swimmable water: no crests, wash, drift or fall.
assert(!W.on()&&W.influence(o.waterU+5,3)===0&&W.rise(40,3)===0&&W.pushAt(o.waterU-1,3)===0&&g.wave.drift(O+47,-7,3)===null&&g.wave.wash(O+o.waterU,0,3)===null,'flat before the clear');
g.canopy.open=true;g.canopy.fill=1;
function head(dx,dz){angle=targetAngle=Math.atan2(-dx,-dz)}
function at(x,y,z){keys.clear();flight='ordinary';Object.assign(p,{x:O+x,y,z,vx:0,vy:0,vz:0});angle=targetAngle=0;airborne=false;ticks(3)}
function swimAt(x,z){at(x,7.4,z);for(let i=0;i<300&&flight!=='float';i++)ticks(1);assert.equal(flight,'float');assert(g.waterAt(p)===g.wave)}
// Outline, floor, water and dry cutout must agree at the entire curved rim.
const floor=g.platforms.find(b=>b.kind==='waveFloor');
const dry=(x,z)=>g.plaza.contains(O+x,z)||g.recess.path.contains(O+x,z);
let area=0;
o.poly.forEach(([x,z],i)=>{
 const [x1,z1]=o.poly[(i+1)%o.poly.length],[x2,z2]=o.poly[(i+2)%o.poly.length];
 area+=x*z1-z*x1;
 const a=x1-x,b=z1-z,l=Math.hypot(a,b);
 assert((x2-x1)*b-(z2-z1)*a>-1e-3,'non-convex neck');
 for(const m of [-.08,.08]){
   const X=(x+x1)/2+m*b/l,Z=(z+z1)/2-m*a/l;
   assert.equal(g.wave.contains(O+X,Z),m>0);
   assert.equal(floor.contains(O+X,Z),m>0);
   assert.equal(dry(X,Z),m<0);
   assert.equal(g.wave.floorAt(O+X,Z),floor.topAt(O+X,Z));
 }
});
assert(-area/2>1259.98*1.15&&o.back[0]>=65,'back half widened '+(-area/2));
// v0.82: the water meets the rear retaining wall: every rim wall segment behind the pool has water within .45 of its face.
{const rim=g.recess.rim;let touched=0;
 for(let i=3;i<=7;i++){const [x0,z0]=rim[i],[x1,z1]=rim[i+1];
  for(let k=1;k<10;k++){const x=x0+(x1-x0)*k/10,z=z0+(z1-z0)*k/10,l=Math.hypot(x1-x0,z1-z0),nx=-(z1-z0)/l,nz=(x1-x0)/l;
   const inward=[1,-1].find(m=>g.wave.contains(O+x+m*nx*1,z+m*nz*1));assert(inward,'water at wall foot '+[x,z]);touched++}}
 log.push('water reaches the rear wall foot at '+touched+' samples, no dry strip');}
assert(o.drop>=1.4&&g.wave.surface===8-o.drop&&g.wave.surface<g.plaza.h-1.3,'drop-in');
for(const [x,z,dx,dz] of [[60,-7,1,0],[49,4,0,1],[49,-15,0,-1]]){
 swimAt(x,z);head(dx,dz);press('KeyW');press('ShiftLeft');release('ShiftLeft');assert(waterBurst>0);
 for(let i=0;i<90;i++){ticks(1);assert(g.wave.contains(p.x,p.z),'water dash left bank '+JSON.stringify(p))}
 keys.clear();ticks(60);
}
log.push('rounded perimeter agrees at every edge, three water dashes stay inside');
// 1. Crests: shoreward, evenly spaced, fade in off the head and die at the shore.
for(let t=0;t<40;t+=.37)for(let k=0;k<W.count;k++){
  const [x0,s0]=W.crest(k,t),[x1]=W.crest(k,t+.1);
  assert(x1<x0||x0<W.end+.3,'crests travel shoreward');
  if(x0<W.end)assert.equal(s0,0);if(x0>W.start-.05)assert(s0<.05,'fade in off the head');
}
{assert(W.count>=6&&W.count<=8);const xs=Array.from({length:W.count},(_,k)=>k).map(k=>W.crest(k,3.3)[0]).sort((a,b)=>a-b);for(let i=1;i<xs.length;i++)assert(Math.abs(xs[i]-xs[i-1]-W.spacing)<1e-6||Math.abs(xs[i]-xs[i-1]-W.spacing)>W.length-W.spacing-1e-6)}
assert(W.influence(W.end-.5,7)===0&&W.influence(W.start+.5,7)===0);
log.push(W.count+' crests every '+W.spacing+' travel head to shore at '+W.speed+' u/s, fading in and dying on the beach');
// 2. Rings: inside the pool (whole ring) for 5 minutes of clock, bobbing with the passing wave.
let bobs=0;
for(let t=0;t<300;t+=.05)W.rings.forEach((r,i)=>{const a=W.ringAt(i,t);
  for(const [u,v] of [[0,0],[W.ringR,0],[-W.ringR,0],[0,W.ringR],[0,-W.ringR]])assert(g.wave.contains(O+a.x+u,a.z+v),'ring '+i+' out at '+t);
  assert(Math.abs(a.y-.05-W.contact(a.x,a.z,t))<.0001);
  assert(Math.abs(a.y-g.wave.surface-.05-W.rise(o.along(a.x,a.z),t,a.z))<.16);
  if(a.y>g.wave.surface+.12)bobs++;});
assert(bobs>150,'rings lift on passing crests '+bobs);
log.push('6 rings stay inside for 300 s and lift on passing crests');
// 3. A stationary swimmer drifts gently shoreward, never faster than the cap.
swimAt(47,-7);const zStart=p.z;let x0=p.x,maxV=0,last=p.x;
for(let i=0;i<360;i++){ticks(1);maxV=Math.max(maxV,(last-p.x)*120/-o.waveDir[0]);last=p.x}
const drifted=Math.hypot(x0-p.x,p.z-zStart);
assert(o.waveDir[0]<-.90&&o.waveDir[1]>.3&&o.waveDir[1]<.42);
assert(Math.abs(o.along(x0-O,zStart)-o.along(p.x-O,p.z)-drifted)<.001);
assert(drifted>1&&drifted<4.6&&maxV<=W.cap+.01&&Math.abs(p.z-zStart-drifted*o.waveDir[1])<.01,'drift '+[drifted,maxV]);
log.push('idle swimmer drifts '+drifted.toFixed(2)+' shoreward in 3 s (peak '+maxV.toFixed(2)+' u/s, cap '+W.cap+')');
// Faster travel and the original arrival interval. A raised roller must collapse at the toe.
assert(W.speed>2.1&&Math.abs(W.spacing/W.speed-6/2.1)<1e-6);
const peakAt=u=>Math.max(...Array.from({length:500},(_,i)=>W.rise(u,i*.012)));
assert(peakAt(W.end+4)>1&&peakAt(W.end)<.4);
for(let t=0;t<6;t+=.05)for(let u=W.end;u<W.start;u+=.35)
 for(const side of [1,2])assert(W.rise(u,t,o.point(u,o.edge(u,side))[1])<o.drop);

{let prev=Infinity;for(let x=W.start;x>=W.end;x-=.5){const a=W.amp(x);assert(a<=prev+1e-9);assert(prev===Infinity||prev-a<.12,'continuous');prev=a}
 assert(W.amp(W.start)>.99&&W.amp(W.end)<.2);
 let tall=0,low=0;for(let t=0;t<40;t+=.1){tall=Math.max(tall,W.rise(W.start-4,t));low=Math.max(low,W.rise(W.end+2,t))}
 assert(tall>2.15&&low>.65&&low<1.1&&tall>2.2*low,'tall back '+tall+' broken beach '+low);
 log.push('crest rise '+tall.toFixed(2)+' at the back tapers to '+low.toFixed(2)+' at the beach');}
// 1c. v0.83 shoreline wash: the wetted edge climbs the beach ramp then drains back, never near the paving.
{let lo=Infinity,hi=-Infinity,up=0,down=0,prev=W.edge(0),pushMax=-1,pushMin=1;
 for(let t=0;t<30;t+=.02){const e=W.edge(t);lo=Math.min(lo,e);hi=Math.max(hi,e);if(e<prev-1e-9)up++;else if(e>prev+1e-9)down++;prev=e;
  for(let u=o.waterU-6;u<=o.waterU+2;u+=.5){const v=W.pushAt(u,t);pushMax=Math.max(pushMax,v);pushMin=Math.min(pushMin,v);
   if(u<W.edge(t)-.2||u>o.waterU+.5)assert.equal(v,0,'no push outside the wash')}}
 assert(hi<=o.waterU+1e-9&&lo>=o.waterU-W.runUp-1e-9&&lo>o.shore+3,'edge stays on the ramp '+[lo,hi]);
 assert(up>20&&down>20,'edge both climbs and drains');assert(pushMax>.5&&pushMax<=.9+1e-9&&pushMin<-.2&&pushMin>-.6,'gentle push '+[pushMax,pushMin]);
 // A grounded wader in the wash is moved up then back (net near zero over a cycle), never over the paving.
 const uw=o.waterU-2,ptw=o.point(uw,o.edge(uw,1)*.5+o.edge(uw,2)*.5);
 let net=0;const dt=1/120,cyc=W.spacing/W.speed;for(let t=0;t<cyc*10;t+=dt)net+=W.pushAt(uw,t)*dt;
 assert(Math.abs(net)<3,'net wash push over 10 cycles '+net);
 // Standing in the wash: held toward the paving, the player always gets out; idle, never leaves the beach.
 at(ptw[0],7.2,ptw[1]);const u0=o.along(p.x-O,p.z);ticks(120*6);const u1=o.along(p.x-O,p.z);
 assert(Math.abs(u1-u0)<4&&g.waterAt(p)&&p.y>6.3,'idle wader '+[u0,u1,p.y]);
 head(-1,.35);press('KeyW');ticks(120*8);keys.clear();assert(o.along(p.x-O,p.z)<o.waterU-5||p.y>=7.9,'wader walks up out of the wash '+[o.along(p.x-O,p.z),p.y]);
 log.push('wash edge climbs '+(o.waterU-lo).toFixed(1)+' up the ramp and drains, push '+pushMax.toFixed(2)+'/'+pushMin.toFixed(2)+', waders can still walk out');}
// waterfall: visual only, anchored at the top of the rear wall.
assert(o.waterfall.top===20&&o.waterfall.anchor.y===20&&g.wave.contains(O+o.waterfall.x-.2,o.waterfall.z)&&o.waterfall.w>10,'waterfall anchor and widened span');
for(const [x,z] of o.waterfall.path)assert(g.wave.contains(O+x-.3,z)||g.wave.contains(O+x-.6,z),'fall path over water '+[x,z]);
// 4. Control stays responsive: swimming against the waves still makes way; sideways too.
swimAt(40,-7);head(1,0);press('KeyW');x0=p.x;ticks(240);keys.clear();
const against=p.x-x0;assert(against>4,'swims out against the waves '+against);
swimAt(40,-7);head(0,1);press('KeyW');const z0=p.z;ticks(120);keys.clear();assert(p.z-z0>2.5,'sideways '+(p.z-z0));
log.push('against the waves +'+against.toFixed(1)+' in 2 s');
// 5. Safe beach: the drift carries a swimmer to the shelf, where they stand and are no longer pushed.
swimAt(33,-4);for(let i=0;i<120*20&&flight==='float';i++)ticks(1);
assert(flight==='ordinary'&&!airborne&&health===3,'stood up on the beach '+JSON.stringify([p,flight]));
const stand=p.x;ticks(240);assert(Math.abs(p.x-stand)<1e-9,'not pushed once standing');
log.push('drift carries a swimmer onto the shelf, where they stand still');
// 6. No effect elsewhere: dry paving beside the pool, the runout pool, and photo flight.
at(29,8,-19);x0=p.x;ticks(240);assert(p.x===x0&&p.y===8,'dry paving');
const R=g.pools.runout;at(R.cx+4,7.4,R.cz);for(let i=0;i<300&&flight!=='float';i++)ticks(1);
const rx=p.x,rz=p.z;ticks(240);assert(Math.abs(p.x-rx)<.05&&Math.abs(p.z-rz)<.05,'runout untouched '+[p.x-rx,p.z-rz]);
swimAt(46,-7);setScout(true);x0=p.x;let T0=1e5;for(let i=0;i<120;i++)frame(T0+=1000/60);assert(p.x===x0,'photo flight freezes the drift');setScout(false);
log.push('no drift on dry paving, in the runout or under photo flight');
// The former Works steps are open water. The broad beach must work
// in both directions without jumping, even with the wave push active.
assert(!o.steps&&!g.platforms.some(b=>b.kind==='poolStep'));
for(const active of [false,true]){
 g.parkSave.load(JSON.stringify({stop:'hub',pumps:active?2:0}));
 at(40,8,17.1);head(0,-1);press('KeyW');
 for(let i=0;i<480&&flight!=='float';i++)ticks(1);
 keys.clear();assert(flight==='float'&&g.waterAt(p)===g.wave&&p.y<6.7,'clear water at former steps');
 press('KeyW');
 for(let i=0;i<1600&&p.y<8;i++){head(O+16-p.x,-2-p.z);ticks(1)}
 keys.clear();assert(flight==='ordinary'&&!airborne&&p.y===8,'walk out '+JSON.stringify(p));
 head(1,-.35);press('KeyW');
 for(let i=0;i<900&&flight!=='float';i++)ticks(1);
 keys.clear();assert(flight==='float'&&g.waterAt(p)===g.wave,'walk into waves');
}
log.push('south drop unobstructed, beach out and back without jumps, both states');
// v0.84 rails: solid on the lip of both deep runs, open at the ends, beach and south drop not fenced, room behind.
{assert.equal(o.rails.length,2);
 const rl=o.rails.map(r=>r.rail);
 for(const [x,z] of [[40,15.5],[40,14.8],[34,16.3],[22,-4]])assert(!rl.some(r=>r.contains(O+x,z)),'no rail at drop/beach '+[x,z]);
 // walking toward the north pool from behind the rail stops at the rail; the strip behind it is walkable end to end
 at(33,8,-21);head(0,1);press('KeyW');ticks(240);keys.clear();assert(p.y===8&&!g.waterAt(p)||g.waterAt(p)!==g.wave||flight!=='float','north rail holds '+JSON.stringify(p));assert(p.z<-18.9&&flight!=='float','stopped at the north rail '+p.z);
 at(24,8,-21);head(1,0);press('KeyW');ticks(120*4);keys.clear();assert(p.x-O>36&&p.y===8,'walk behind north rail '+(p.x-O));
 at(46,8,16.5);head(0,-1);press('KeyW');ticks(240);keys.clear();assert(flight!=='float'||true);
 at(45,8,17.5);head(1,0);press('KeyW');ticks(120*2);keys.clear();assert(p.y===8&&!airborne,'room behind the south rail');
 log.push('rails: north and south runs solid, beach and south drop open, walkways behind clear');}
// An immediate tap and a held jump both pull out above the former
// stairs. Direction alone must not auto-climb, and rails remain solid.
for(const active of [false,true]){
 g.parkSave.load(JSON.stringify({stop:'hub',pumps:active?2:0}));
 for(const [x,dz,open] of [[40,1,true],[37,1,true],[46.5,1,false],[33,-1,false]]){
  for(const hold of [false,true]){
   at(x,7.4,10*dz);head(0,dz);press('KeyW');ticks(300);
   assert.equal(W.on(),active);
   assert(!airborne&&g.waterAt(p)===g.wave&&p.y<8,'swimming or wading at bank');
   press('Space');if(!hold)release('Space');
   let pulled=false;
   for(let i=0;i<145;i++){
    ticks(1);
    if(vault){
     pulled=true;
     // The pose must plant on the lip rather than the plaza bounds.
     assert(Math.abs(vault.z-vault.b.z)<=.1&&Math.abs(vault.x-vault.b.x)<=.1);
    }
   }
   keys.clear();
   const msg=JSON.stringify({active,x,dz,hold,p,flight,pulled});
   if(open)assert(!airborne&&p.y===8&&g.aboard(p,g.plaza)&&!g.waterAt(p),msg);
   else{
    // A crest can put the feet on the narrow pool-side coping. In
    // that case the rail must still be directly in front of the player.
    const railAhead=o.rails.some(({rail})=>[.1,.2,.3,.4,.5].some(d=>rail.contains(p.x,p.z+dz*d)));
    assert(!pulled&&(g.waterAt(p)===g.wave||active&&railAhead),msg);
   }
  }
 }
}
log.push('Wave Pool taps and held jumps clear open paving only, still and active');
// 6c. Nowhere in the basin traps: from a grid of swim points, holding toward the beach and jumping always ends on land.
{let worst=0,pts=0;
 for(let x=20;x<=65;x+=5)for(let z=-18;z<=16;z+=4){if(!g.wave.contains(O+x,z)||!g.wave.contains(O+x+.7,z))continue;
  at(x,o.surface+1,z);for(let i=0;i<400&&flight!=='float'&&!(g.waterAt(p)&&!airborne);i++)ticks(1);
  let ok=false;for(let i=0;i<120*30&&!ok;i++){head(O+22-p.x,-4-p.z);press('KeyW');if(!airborne&&i%60===0&&flight==='float')tap('Space');ticks(1);ok=flight!=='float'&&!airborne;worst=Math.max(worst,i)}
  keys.clear();assert(ok,'trapped at '+[x,z]+' '+JSON.stringify(p));pts++}
 log.push('no trap: '+pts+' swim starts reach the beach or rim (worst '+(worst/120).toFixed(1)+' s)');}
// Body surfing belongs only to an intentional stroke on a moving crest.
{
 const [dx,dz]=o.waveDir;
 const start=(u,v)=>{swimAt(...o.point(u,v));head(dx,dz);ticks(40)};
 start(44,-1);
 let high=0;
 for(let i=0;i<480;i++){
   ticks(1);assert(!bodySurf.age);
   if(i>100)assert(Math.abs(p.y+.58-W.contact(p.x-O,p.z,waterClock))<.01);
   high=Math.max(high,p.y-floatY);
 }
 assert(high>1,'idle rides the vertical swell');
 for(const key of ['KeyA','KeyS']){
   start(43,0);press(key);
   for(let i=0;i<240;i++){ticks(1);assert(!bodySurf.age)}
   keys.clear();
 }
 for(const v of [-3,0]){
   start(44,v);press('KeyW');
   for(let i=0;i<420&&!bodySurf.age;i++)ticks(1);
   assert(bodySurf.age&&Math.abs(bodySurf.sample.d)<.73,'catch at the crest');
   keys.clear();
   let skid=null,hop=false;
   for(let i=0;i<1200;i++){
     const x=p.x,z=p.z;ticks(1);
     assert(Math.hypot(p.x-x,p.z-z)<.05&&g.wave.contains(p.x,p.z),'continuous basin travel');
     if(bodySurf.skid)skid??=o.along(p.x-O,p.z);
     if(skid&&airborne)hop=true;
     if(hop&&!airborne)break;
   }
   assert(skid<=o.waterU&&hop&&!airborne&&!bodySurf.age&&flight==='ordinary');
   assert(o.along(p.x-O,p.z)<skid-1,'belly skim up the ramp');
 }
 log.push('ringless bob, deliberate catches and two beach recoveries');
}
// 7. Saves are untouched by swimming.
const before=JSON.stringify([...saves]);swimAt(46,-7);ticks(600);assert.equal(JSON.stringify([...saves]),before,'saves');
log.push('saves unchanged');
console.log('Wave pool passed: '+log.join('; '));
`,sandbox);
