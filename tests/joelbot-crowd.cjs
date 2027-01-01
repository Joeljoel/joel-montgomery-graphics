// v0.98 crowd: visual-only NPC routes, counts and gating. Every route sample must stand on a real floor at the agent's
// height with nothing solid at body height and no water; staff only with their zone's completion flag; no guests in
// staff-only rooms; agents spaced along shared routes.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={saves,localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=greybox'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));return controls.get(q)};
vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
function ticks(n){while(n-->0)step(1/120)}
const g=greybox,O=g.origin,C=g.crowd,key='joelbot.greybox-v2.splash.v1',log=[];
function load(raw){saves.set(key,raw);g.parkSave.load();reset('greybox')}
const pumped=JSON.stringify({stop:'hub',pumps:1,cable:true,gondola:true,repairs:{mask:63,cleared:true,online:true}});
const trip=JSON.stringify({stop:'hub',pumps:1,cable:true,gondola:true,repairs:{mask:63}});
function check(x,z,y){const X=O+x;let sup=false,block=null;
  for(const b of g.platforms){if(b.broken||!inBounds(b,X,z,0))continue;const top=b.topAt?b.topAt(X,z):b.h,bot=b.h-(b.thickness||1.6);
    if(Math.abs(top-y)<.06)sup=true;else if(top>y+.06&&bot<y+1.8)block=b.kind}
  const w=g.waterAt({x:X,y:y+.1,z});return !block&&!w&&sup?null:(block||(w?'water':'no floor'))}
const inZone=(a,x,z)=>{const Z=C.zones.works;return x>Z.x0&&x<Z.x1&&z>Z.z0&&z<Z.z1};
const C2=g.canopy,GM=C2.geom;
function seatOk(a,q){if(a.wavePool)return check(q.x,q.z,q.y);  // sitting on the pool deck paving
  if(a.zone==='canopy'&&a.y>21.9)return null;  // lounger: on the lagoon plaza chairs
  if(a.zone==='canopy')return GM.wet(q.x,q.z)?null:'ring off the river';
  const R=g.runout;if(Math.abs(q.x-(R.x-O))<R.w/2+.2&&Math.abs(q.z-R.z)<R.d/2+.2)return null;  // floating in the runout
  let best=1e9;for(let u=0;u<=1;u+=.005){const p=g.slide.path(u);best=Math.min(best,Math.hypot(p.x-O-q.x,p.z-q.z,p.y-q.y))}return best<.6?null:'off the slide '+best.toFixed(2)}
function walk(a){const bad=[];for(let t=0;t<a.period;t+=.2){const q=a.pose(t),r=q.splash!==undefined&&q.x<g.pools.runout.rim?
    (g.runout.floorAt(O+q.x,q.z)<=q.y+.01&&q.y<=g.runout.surface+.2&&q.z===14?null:'off runout'):
    (q.seated||q.seat>0)?seatOk(a,q):check(q.x,q.z,q.y);if(r)bad.push([r,+q.x.toFixed(1),+q.z.toFixed(1),+q.y.toFixed(2)]);
  if(a.zone==='palm')assert(!(q.x<-100&&q.z<-6.2),'slide guest in the staff meadow '+[q.x,q.z]);
  if(a.role==='guest')assert(!inZone(a,q.x,q.z),'guest in a staff-only room '+[q.x,q.z]);if(bad.length>3)break}return bad}
// Routes walk on real floors in both states (geometry does not change with progress; staff gates are open).
load(pumped);ticks(4);
let n=0;const fails=[];for(const [i,a] of C.agents.entries()){const bad=walk(a);if(bad.length)fails.push([i,a.role,JSON.stringify(a.pose(0)).slice(0,60),bad]);n++}
assert(!fails.length,'off a valid surface '+JSON.stringify(fails));
log.push(n+' agents: every route sample on a real floor, clear at body height, dry');
// Counts and gating.
const guests=C.agents.filter(a=>a.role==='guest'&&a.zone==='hub');assert(guests.length>=25,'hub guests '+guests.length);
assert.equal(C.staffCount(),12,'12 Filter Works staff once restored');
load(trip);ticks(4);assert(!g.works.online&&C.staffCount()===0,'no engineers before Filter Works is restored');
assert(guests.every(a=>a.shown()),'hub guests independent of progress');
log.push(guests.length+' hub guests always; Filter Works staff 0 before restore, 12 after');
// Spacing: agents sharing a route never bunch (checked over a full period).
const byRoute=new Map();for(const a of C.agents)if(a.period>1&&a.role==='guest'){const k=a.pose(0).y+':'+a.period.toFixed(0);}
let minGap=1e9,worst=null;const H=C.agents.filter(a=>a.zone==='hub');for(let t=0;t<240;t+=.25){const P=H.map(a=>a.pose(t));for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const dd=Math.hypot(P[i].x-P[j].x,P[i].z-P[j].z);if(dd<minGap){minGap=dd;worst=[i,j,t,P[i].x.toFixed(1),P[i].z.toFixed(1)]}}}
assert(minGap>.75,'hub guests never overlap '+minGap.toFixed(2)+' '+JSON.stringify(worst));log.push('closest hub pair over 4 min '+minGap.toFixed(2));
// Milestone 2 gating: river riders and loungers only once Canopy has refilled; slide guests only with the ride open.
const cleared=JSON.stringify({stop:'canopy',pumps:1,cable:true,gondola:true,repairs:{mask:63,cleared:true,online:true},canopy:{open:true}});
const riders=C.agents.filter(a=>a.zone==='canopy'),sliders=C.agents.filter(a=>a.zone==='palm');
load(pumped);ticks(4);assert(riders.every(a=>!a.shown()),'no river riders or loungers before the refill');
assert(sliders.length>=10&&sliders.every(a=>a.shown()),'slide loop running with Palm open (pump 1)');
load(JSON.stringify({stop:'hub'}));ticks(4);assert(g.pumps===0&&sliders.every(a=>!a.shown())&&!g.slide.ready(),'no slide guests before Palm River opens');
load(cleared);ticks(4);assert(riders.length>=14&&riders.every(a=>a.shown()),'riders and loungers after the refill');
// Pre-clear behaviour preserved: the refill (not the clear) brings them; mid-fill they are still hidden.
load(pumped);ticks(2);for(const e of g.canopy.guards){e.dead=true;e.onDefeat&&e.onDefeat()}ticks(120*3);assert(g.canopy.open&&g.canopy.fill<.98&&riders.every(a=>!a.shown()),'still hidden mid-fill');
ticks(120*8);assert(riders.every(a=>a.shown()),'shown once full');
log.push(riders.length+' river riders/loungers only after the refill; '+sliders.length+' slide guests only with Palm open');
// Stateful FIFO. Advance the same queue clock as the station, including
// dry resets, all bays occupied and a single newly available raft.
{
 const Q=g.palm.queue,dt=1/120,p={x:O,y:8,z:0},stock=g.palm.dispatch={lanes:[0,1,2].map(()=>({stock:false}))};
 Q.reset();for(let j=0;j<960;j++)Q.tick(dt,p);
 assert.equal(Q.line[0].id,0);assert(!Q.boarding);
 assert(![0,1,2].some(Q.signal),'guards hold when all trays empty');
 stock.lanes[1].stock=true;Q.tick(dt,p);
 assert.equal(Q.boarding.id,0);assert.equal(Q.boarding.lane,1);assert(!Q.available(1));
 assert.deepEqual([0,1,2].map(Q.signal),[false,true,false],'only the reserved guest is waved through');
 Q.reset();stock.lanes.forEach(l=>l.stock=true);
 Q.playerLaunch(0);
 assert(!Q.signal(2)&&Q.available(2),'shared hold does not lock the player out');
 Q.reset();
 const logins=[],seen=new Set(),prev=sliders.map(a=>a.pose()),atLip=[],returns=[];
 let maxJump=0,last=0;
 for(let j=0;j<120*405;j++){
   const head=Q.line[0],was=Q.boarding;
   Q.tick(dt,p);
   if(Q.boarding&&!was)assert.equal(Q.boarding,head,'queue head reserves');
   for(const a of sliders){
     const q=a.pose(),r=prev[a.id];prev[a.id]=q;
     const delta=Math.hypot(q.x-r.x,q.z-r.z,q.y-r.y);
     maxJump=Math.max(maxJump,delta);
     assert(delta<15*dt*1.6,'continuous guest '+JSON.stringify([a.phase,q,r]));
     if(a.phase==='walk'){
       if(j%36===0)assert(!check(q.x,q.z,q.y),'real return floor '+JSON.stringify(q));
       if(q.y>25.5&&q.y<Q.top)seen.add('flights');
       if(q.x<-108&&q.x>-114&&q.y>8&&q.y<12)seen.add('steps');
       if(!a.moving)seen.add('queue');
       if(r.splash!==undefined)returns.push(a.id);
     }else if(a.phase==='ride'){
       if(a.ticket>last){
         last=a.ticket;logins.push([a.launch,a.id,a.lane]);
         const t=g.staff.trays[a.lane];assert(Math.hypot(q.x+O-t.x,q.z-t.z)<.2);
       }
       if(q.y>8.5)seen.add('ride');
     }else if(a.phase==='pool'){
       assert(q.x>r.x&&q.y>=g.pools.runout.floorAt(q.x)-.011);
       if(r.splash===undefined){
         assert(Math.abs(q.x-r.x-15*dt)<.018,'carry through lip');
         assert(Math.abs(q.z-g.palm.courses[a.lane].track.at(-1).z)<.01);
         atLip.push(Q.time);
       }else assert(Math.abs(q.y-r.y)<.025);
       if(a.age<.25)assert(q.seat>.9);
       if(a.age>2&&a.age<3.8)assert.equal(q.stroke,1);
       if(a.age>Q.poolT-.1)assert(q.v===1&&Math.abs((q.x-r.x)/dt-1.3)<.03);
       if(q.seated&&q.y<8)seen.add('float');
       if(q.x>-24.5)seen.add('shore');
     }
   }
 }
 assert.equal(seen.size,6,[...seen].join(','));
 assert(logins.length>=24&&new Set(logins.map(e=>e[2])).size===3);
 assert.deepEqual(logins.slice(0,6).map(e=>e[2]),[0,1,2,0,1,2],'fair ties');
 for(let i=1;i<logins.length;i++)assert(logins[i][0]-logins[i-1][0]>=Q.minGap-.001);
 for(let i=1;i<atLip.length;i++)assert(atLip[i]-atLip[i-1]>=Q.exitGap-.001);
 assert.equal(new Set(returns).size,sliders.length);
 log.push('FIFO launches '+logins.length+' first six (time,guest,bay) '+JSON.stringify(logins.slice(0,6))+' max step '+maxJump);
 delete g.palm.dispatch;
}
// v1.00 wave-pool guests: flat -> live activation -> established reload. Poses are driven every tick on one clock, as the view does.
{const WG=C.agents.filter(a=>a.wavePool),WV=g.pools.wave.waves,o=g.pools.wave,inPool=(x,z)=>g.wave.contains(O+x,z);
 assert(WG.length>=8&&WG.length<=10,'wave-pool batch '+WG.length);
 load(pumped);let t=100;const spots=WG.map(a=>a.pose(t));
 const tick=()=>{ticks(1);t+=1/120;return WG.map(a=>a.pose(t))};
 for(let i=0;i<120*20;i++){const P=tick();P.forEach((q,k)=>{assert(Math.hypot(q.x-spots[k].x,q.z-spots[k].z)<1e-6,'still on the deck while flat');if(i%240===0)assert(!check(q.x,q.z,8),'dry deck spot '+[q.x,q.z])})}
 assert(!WV.on());
 for(const e of g.canopy.guards){e.dead=true;e.onDefeat&&e.onDefeat()}
 let onT=null,prev=WG.map(a=>a.pose(t)),left=new Map(),maxStep=0;
 for(let i=0;i<120*100;i++){const P=tick();if(onT===null&&WV.on())onT=t;
   P.forEach((q,k)=>{const step=Math.hypot(q.x-prev[k].x,q.z-prev[k].z,q.y-prev[k].y);if(step>.1&&step>maxStep)console.log('JUMP',k,WG[k].fate,(t-(onT??t)).toFixed(2),JSON.stringify(prev[k]).slice(0,90),JSON.stringify(q).slice(0,90));maxStep=Math.max(maxStep,step);
     if(!left.has(k)&&Math.hypot(q.x-spots[k].x,q.z-spots[k].z)>.05)left.set(k,t);
     if(i%12)return;
     if(q.stage==='jump'){
       assert(WG[k].fate==='swim'&&q.x>=37.7&&q.x<=40&&q.z<=16.25&&q.z>=11.6);
       assert(q.y>=o.depth(q.x,q.z)&&q.y<10&&!o.rails.some(r=>r.rail.contains(O+q.x,q.z)));
       return;
     }
     if(inPool(q.x,q.z)){const fl=o.depth(q.x,q.z),sf=o.surface;assert(q.y>=fl-.05&&q.y<=sf+2.2,'in the pool at a real height '+[q.x,q.y,q.z,fl]);
       if(onT!==null)assert(t-onT>.5,'nobody in the water at activation')}
     else assert(!check(q.x,q.z,8)&&Math.abs(q.y-8)<1e-6,'dry walk off the paving or through a rail '+[q.x,q.z,check(q.x,q.z,8)])});prev=P}
 assert(onT!==null,'waves started');const starts=[...left.values()].map(v=>v-onT).sort((a,b)=>a-b);
 assert(starts.length===WG.length-1&&starts[0]>.5&&new Set(starts.map(v=>v.toFixed(1))).size===starts.length,'staggered departures '+starts.map(v=>v.toFixed(1)));
 assert(maxStep<.1,'continuous (max step per tick '+maxStep.toFixed(3)+')');
 const check80=(label)=>{let rings=0,swim=0,deck=0;WG.forEach((a,k)=>{const q=a.pose(t);
   if(a.fate==='ring'){const r=[0,1,2,3].map(i=>WV.ringAt(i,t)).find(r=>Math.hypot(r.x-q.x,r.z-q.z)<.05);assert(r&&q.seated,label+': rider in a ring');rings++}
   else if(a.fate==='swim'){assert(inPool(q.x,q.z)&&q.swim&&q.y>o.depth(q.x,q.z),label+': swimmer in the water');swim++}
   else{assert(Math.hypot(q.x-spots[k].x,q.z-spots[k].z)<1e-6,label+': deck guest stays');deck++}});return [rings,swim,deck]};
 const live=check80('live');
 load(cleared);t+=5;const est=check80('reload');
 const circuits=new Map(),restored=t;
 for(let n=0;n<208*20;n++){
   const clock=restored+n/20;
   let out=0;
   for(const a of WG){
     const q=a.pose(clock);if(!q.stage)continue;
     assert(a.fate==='swim'&&++out===1);
     if(!circuits.has(a))circuits.set(a,new Set());
     circuits.get(a).add(q.stage);
     if(q.swim)assert(inPool(q.x,q.z)&&q.y>=o.depth(q.x,q.z));
     if(q.stage==='surf'&&q.ride===1){
       const u=o.along(q.x,q.z),v=WV.cross(u,q.z);
       const phase=(u-WV.start+WV.speed*clock+WV.bend(v,clock))/WV.spacing;
       assert(Math.abs(phase-Math.round(phase))<.001);
     }
     if(q.stage==='run'&&!inPool(q.x,q.z))assert(!check(q.x,q.z,q.y));
     if(q.stage==='jump')assert(!o.rails.some(r=>r.rail.contains(O+q.x,q.z)));
   }
 }
 assert.equal(circuits.size,4);
 for(const visited of circuits.values())assert.equal(visited.size,6);
 log.push(WG.length+' wave-pool guests: flat 20 s on dry deck spots; live start departures at +'+starts.map(v=>v.toFixed(1)).join('/')+' s, nobody in the water at activation, dry paths clear of rails, wading on the ramp floor, '+live.join('/')+' ring/swim/deck after 80 s; reload with waves running shows '+est.join('/')+' at once')}
{
 load(JSON.stringify({stop:'hub',pumps:0,openingComplete:true,plazaDefeats:63}));
 const returning=C.agents.filter(a=>a.zone==='hub'),prev=[];
 assert.deepEqual([...new Set(returning.map(a=>a.shelter.room))].sort(),[0,1,2]);
 for(let n=0;n<=370;n++){
   g.evac.age=n/10;
   returning.forEach((a,i)=>{
     const q=a.pose(n/10);
     assert(!check(q.x,q.z,q.y),'shelter exit off path '+i+' at '+n);
     if(n)assert(Math.hypot(q.x-prev[i].x,q.z-prev[i].z)<.55,'shelter exit jump '+i+' at '+n);
     for(let j=0;j<i;j++)assert(Math.hypot(q.x-prev[j].x,q.z-prev[j].z)>.7,'shelter walkers overlap '+i+' / '+j+' at '+n);
     prev[i]=q;
   });
 }
 log.push(returning.length+' guests walk from three shelters onto dry routes');
}
console.log('Crowd passed: '+log.join('; '));
`,sandbox);
