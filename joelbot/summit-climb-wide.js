'use strict';
// Summit Slide north climb, wide terraces. index.html only loads this for ?summitlayout=wide, with
// summit-ascent-wide.js. ?summitlayout=ascent still loads the narrow climb in summit-climb.js, which this never touches.
// Shapes and collision only; nothing is saved. Local park coordinates: x is relative to d.origin, north is -z.
//
//   The Sun Wheel faces the plaza and three long terraces run behind it. The way up goes back and forth across them:
//   ridge 25.9 -F1, far west-> T1 31.0, cross east -F2, far east-> T2 36.5, cross west over the river
//   -F3, far west-> T3 42.4, cross east -F4, under the roof's east half-> arena 49.0
//   Every flight still climbs north. The arena, the slide and everything west of it are where summit-climb.js has them.
//
// greybox.js calls this once with the original Summit control points, before it builds the ride.
globalThis.summitLayoutPilot=(d,LA)=>{
  const O=d.origin,H=[25.9,31,36.5,42.4,49],TOP=H[4],clamp=t=>Math.max(0,Math.min(1,t));
  // The roofed arena is the approved one, moved as a whole: 46.5 north and 1.5 down.
  const ARENA=-46.5;
  const length=points=>{
    let len=0;for(let i=1;i<points.length;i++)len+=Math.hypot(...[0,1,2].map(k=>points[i][k]-points[i-1][k]));
    const n=points.length-1;
    return shortFlumePath(points.map(([x,z,y])=>[x,z,y]),undefined,{arc:n*Math.ceil(len*4/n),track:4}).length;
  };
  // The west extension has a south-facing launch, straight on a gentle early grade.
  // Preserve the original helix control k=1 and every later ride point.
  const k1=LA[4],before=length(LA),start=[-51,-155.9];
  LA.splice(0,5,
    [...start,TOP+.19,'o'],[-51,-152,48.93,'o'],[-51,-147,47.9,'o'],[-51.2,-138,45.8,'o'],
    [-52,-128,43.55,'o'],[-54,-118,41.7,'o'],[-57.5,-108.5,40.5,'o'],[-62.2,-101.9,39.3,'o'],k1);
  const shift=length(LA)-before;

  // Square to the plaza, 7.7 south and 1.4 east of its old place. The south shift opens the ground its back gear needs
  // in front of the first terrace; the east shift keeps a level gondola clear of the ridge now that it arrives flat on.
  const wheel={x:2.2,z:-88.5,yaw:0};

  // [x0,x1,z0,z1,height]. t1-t3 are solid rock down to the ground and reach back to the next cliff, so each stair
  // stands on the terrace it leaves and nothing is ever walked under.
  const decks={t1:[-33.2,20,-111,-91.3,H[1]],t2:[-38.4,18.5,-134,-111,H[2]],
    t3:[-38.4,14.8,-155,-134,H[3]],top:[-59.8,-13.2,-128+ARENA,-108.5+ARENA,TOP]};
  const combatDeck=[-41.4,-13.2,decks.top[2],decks.top[3],TOP];
  // The shutter and both lengths of guard share this line. The gold
  // cap is .12 high, centred on the ridge rail's 1.08 m datum.
  const westGate={x:combatDeck[0]+.06,z:-163,d:5,cap:TOP+1.08+.06};
  // Two maintenance runs above a common deep race and a cross-flow return.
  const channel={x0:-24.7,x1:10.3,z0:decks.t2[2],z1:decks.t2[3],bed:32.15,water:33.85,
    pier:[-9.5,-4.9,-127.5,-117.5,H[2]]};
  const [tx0,tx1]=decks.t2;
  // Solid ground. shelf: natural shoulders with no path to them; the slide's own columns stand on the west one.
  const rocks=[
    {name:'t1',r:decks.t1},
    {name:'east bank',r:[channel.x1,tx1,channel.z0,channel.z1,H[2]]},
    {name:'west bank',r:[tx0,channel.x0,channel.z0,channel.z1,H[2]]},
    {name:'channel',r:[channel.x0,channel.x1,channel.z0,channel.z1,channel.bed]},
    {name:'pier',r:channel.pier},
    {name:'t3',r:decks.t3},{name:'summit',r:[-59.1,-13.9,-173.8,-155,TOP-.5]},
    {name:'west shelf',shelf:true,r:[-54,-38.4,-171,-125,30.6]},{name:'west step',shelf:true,r:[-45.4,-38.4,-168,-136,36.2]},
    {name:'east shelf',shelf:true,r:[-16.7,-6.5,-166,-134,32.6]},{name:'east step',shelf:true,r:[-14.7,-9.6,-164,-141,38.4]},
    {name:'east ledge',shelf:true,r:[4,11.5,-151,-134,32.8]}];
  // x centre, width, foot z, head z, foot height, head height. Every head is north of its foot.
  const runs=[[-28.4,6,-82.5,-91.3,H[0],H[1]],[14,6,-101.5,-111,H[1],H[2]],
    [-33,6,-124,-134,H[2],H[3]],[-17.95,7,-144.5,-155,H[3],H[4]]];
  const boss={x:-27.3,z:-126.3+ARENA,y:TOP,r:3.15,screen:3.15};
  // Both column rows keep their exact places. The last flight comes up between the two eastern ones of the south row.
  const south=-108.8+ARENA,north=-127.7+ARENA;
  const roof={x0:-42.3,x1:-12.3,z0:-129.2+ARENA,z1:-107.3+ARENA,eave:TOP+8.6,ridge:TOP+11.4,
    columns:[[-41.1,south],[-32.2,south],[-22.4,south],[-13.5,south],[-41.1,north],[-33.4,north],[-21.2,north],[-13.5,north]]};
  // Low planted beds. They break up the long floors and stay out of every line the encounter uses. [x,z,w,d,terrace]
  const beds=[[-28.3,-107.04,6,1.7,1],[-8.3,-107.04,5.4,1.7,1],[17.9,-97,2.4,7,1],[14.8,-131.6,5.4,2.6,2],[-27.4,-132.3,4.4,2,2],
    [-34.4,-152.8,5.4,2.6,3],[12.9,-152.5,2.5,3.5,3]];
  const lay=d.summitLayout={pilot:true,arena:true,climb:true,wide:true,wheel,beds,shift,H,decks,combatDeck,westGate,rocks,channel,runs,mounts:[],boss,roof,start,
    posts:[],flights:[],tiers:[],entry:{x:runs[0][0],y:H[0],z:-84.37},
    // Everything the climb owns, for music, compass and recovery.
    bounds:{x0:-64,x1:-5,z0:-180,z1:-66}};
  // East of the old ridge the climb only owns the terraces themselves. The gondolas pass just south of that line.
  const near=(x,z)=>x>-64&&x<26&&z>-180&&z<-66;
  lay.within=(x,z)=>near(x,z)&&(x<-5&&(z<-91||x<-13.5)||z<-91);
  // Wide enough to catch someone falling off the front of a terrace.
  lay.near=near;
  lay.build=(bed,platforms)=>{
    const slab=([x0,x1,z0,z1,h],kind,thickness)=>Object.assign(bed((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,h,kind,thickness),{layoutPart:true,wardenPart:true,noClimb:true});
    // Rock goes down to the same -8 as the park's own north wall.
    const solid=Object.fromEntries(rocks.map(q=>[q.name,slab(q.r,'summitRock',q.r[4]+8)]));
    const C=channel,prior=d.waterAt;
    const pool=C.pool={kind:'sluice',x:O+(C.x0+C.x1)/2,z:(C.z0+C.z1)/2,w:C.x1-C.x0,d:C.z1-C.z0,
      surface:C.water,h:C.bed,contains(X,z){return X>O+C.x0&&X<O+C.x1&&z>C.z0&&z<C.z1}};
    // Install before the park caches its water queries. Leave every other basin untouched.
    d.waterAt=p=>pool.contains(p.x,p.z)&&p.y>C.bed-.6?pool:prior(p);
    C.ladder={x:O+C.x1,z:-113.62,nx:-1,nz:0,half:1.31,y0:C.water-1.21,y1:H[2],lip:1.47};
    d.ladders.push(C.ladder);
    // The intake is recessed in the lower half of the existing front parapet.
    slab([C.x0,C.x1,C.z1-.54,C.z1,H[2]],'summitRock',H[2]-C.bed);
    const top=slab(decks.top,'terrace',.5),banks=[];
    for(const [x,z,w,l,k] of beds)banks.push(slab([x-w/2,x+w/2,z-l/2,z+l/2,H[k]+.75],'ascentSolid',.75));
    lay.flights=runs.map(([x,w,z0,z1,y,h])=>{
      const run=Math.abs(z1-z0),dir=Math.sign(z1-z0);
      const b=bed(x,(z0+z1)/2,w,run,h,'stairs',.4);
      b.topAt=(X,Z)=>y+(h-y)*clamp(dir*(Z-z0)/(run-.44));
      // Hinged flights use the existing discrete stair tolerance. The last tread
      // meets the upper slab before its collision margin. Keep each step under .255.
      if(y!==H[0]){
        const n=28;
        b.topAt=(X,Z)=>y+(h-y)*Math.min(n,1+Math.floor(n*clamp((z0-Z)/run)))/n;
        return Object.assign(b,{flight:true,summitFlight:true,layoutPart:true,dir,z0,z1,foot:y,
          timberStair:true,steps:n,deploy:0,broken:true,rails:[]});
      }
      // Solid core under the treads, just below them, so the stair has real sides.
      for(let i=1;i<6;i++){
        const a=z0+(z1-z0)*i/6,top=b.topAt(0,a)-.12;
        banks.push(slab([x-w/2,x+w/2,z1,a,top],'summitRock',top-y));
      }
      return Object.assign(b,{flight:true,summitFlight:true,layoutPart:true,dir,z0,z1,foot:y});
    });
    const tier={t1:solid.t1,t2:solid['east bank'],west:solid['west bank'],t3:solid.t3,top};
    // Feet meet the flights before the landings, and the landings before the ground, as in the original.
    const order=[...lay.flights,top,tier.t3,tier.t2,tier.west,tier.t1,solid.pier],rest=[...Object.values(solid).filter(b=>!order.includes(b)),...banks];
    for(const b of [...order,...rest])platforms.splice(platforms.indexOf(b),1);
    platforms.unshift(...order,...rest);
    for(const [x,z] of roof.columns){
      // Thin, open steel: it stops the player but not the camera.
      const b=bed(x,z,.36,.36,roof.eave,'wardenRail',roof.eave-TOP);b.layoutPart=b.wardenPart=true;
    }
    lay.tiers=order;
    // The first few treads put the orange test camera past the ridge leaves.
    lay.entry.y=lay.flights[0].topAt(O+lay.entry.x,lay.entry.z);
    const base=d.placeTestStart,reset=d.reset,place=p=>Object.assign(p,{x:O+lay.entry.x,y:lay.entry.y,z:lay.entry.z,vx:0,vy:0,vz:0,face:Math.PI});
    d.placeTestStart=p=>{const yaw=base(p);if(d.parkSave.testing!=='orange')return yaw;place(p);return 0};
    d.reset=function(p,active,clubRetry){reset.call(this,p,active,clubRetry);if(active&&!clubRetry&&d.parkSave.testing==='orange')place(p)};
    return {f1:lay.flights[0],land:tier.t1,f2:lay.flights[3],deck:top,start,tiers:lay.tiers};
  };
  // rail(x,z,w,depth,floor) is the ridge's own guard rail.
  lay.guard=(rail,rails)=>{
    const first=rails.length,[,T1,T2,T3]=H,[F1,F2,F3,F4]=runs;
    const ew=(z,y,...spans)=>{for(const [a,b] of spans)rail((a+b)/2,z,b-a,.12,y)};
    const ns=(x,y,...spans)=>{for(const [a,b] of spans)rail(x,(a+b)/2,.12,b-a,y)};
    // A terrace's south lip, open only where its stair arrives; then its two long sides.
    const lip=([x0,x1,,z1,y],[x,w])=>ew(z1-.06,y,[x0,x-w/2],[x+w/2,x1]);
    const sides=([x0,x1,z0,z1,y])=>{ns(x0+.06,y,[z0,z1]);ns(x1-.06,y,[z0,z1])};
    const b=decks.t1[1];
    lip(decks.t1,F1);sides(decks.t1);
    lip(decks.t2,F2);sides(decks.t2);lip(decks.t3,F3);sides(decks.t3);
    // Each terrace is shorter than the one below. Close its back wherever the next cliff does not.
    ew(decks.t1[2]+.06,T1,[decks.t2[1],b]);ew(decks.t2[2]+.06,T2,[decks.t3[1],decks.t2[1]]);ew(decks.t3[2]+.06,T3,[-13.9,decks.t3[1]]);
    // Guard the extension perimeter, leaving the south-facing slide and F4 open.
    const [x0,x1,z0,z1]=decks.top,slideHalf=2.6;
    ew(z1-.06,TOP,[x0,start[0]-slideHalf],[start[0]+slideHalf,F4[0]-F4[1]/2],[F4[0]+F4[1]/2,x1]);
    ns(x0+.06,TOP,[z0,z1]);ns(x1-.06,TOP,[z0,z1]);
    ew(z0+.06,TOP,[x0,-30.5],[-24.1,x1]);
    // Keep all three bodies in platforms, in the same order. Draw these
    // spans with the arena instead of baking them into the park shell.
    const gate=westGate,firstVault=rails.length;
    ns(gate.x,TOP,[z0,gate.z-gate.d/2],[gate.z+gate.d/2,z1],[gate.z-gate.d/2,gate.z+gate.d/2]);
    for(const f of lay.flights)for(const side of [-1,1]){
      const n=9,len=f.d/n;
      for(let j=0;j<n;j++){
        const z=f.z-f.d/2+len*(j+.5);
        rail(f.x-O+side*(f.w/2-.02),z,.1,len,f.topAt(f.x,z));
        // The .30 m stone stringer is solid all the way down. A thin
        // sloping slab left a slot under the high end that caught a
        // player walking back along the outside of the railing.
        const r=rails.at(-1);r.w=.30;r.h+=.37;r.thickness=r.h-f.foot+.5;
        if(f.rails){f.rails.push(r);r.broken=true}
        r.topAt=(X,Z)=>f.topAt(X,Z)+1.08;
      }
    }
    // Open bars: they stop the player, not the follow camera.
    for(const r of rails.slice(first))r.kind='wardenRail';
    lay.vaultRails=rails.splice(firstVault,3);
  };
  lay.task=p=>{
    const S=d.orange.summit,at=b=>d.aboard(p,b);
    if(at(S.deck))return ['Summit · Walk into the orange slide',null];
    const [f1,f2,f3,f4,,t3,east,west,t1,pier]=lay.tiers;
    const f=at(f4)||at(t3)?f4:at(f3)||at(east)||at(west)||at(pier)?f3:at(f2)||at(t1)?f2:at(f1)||at(d.canopy.hydro.wheel.ridge)?f1:null;
    return f&&['Summit · Climb the stairs',{x:f.x,y:f.foot,z:f.z0}];
  };
  return lay;
};
