'use strict';
// Splash Heights (Greybox) v2 · Basin Plaza crossing and Palm River slice.
// Seed coordinates are local (north is -z). The shell sits clear of both existing maps.
// Two pumps fill the gap in two stages. Stage one is visibly
// part-full. Skilled early visitors can return, but only the river drives the wheel.
function createGreybox(){
  const key='joelbot.greybox-v2.splash.v1',origin=320;
  const platforms=[];
  const clamp=t=>Math.max(0,Math.min(1,t));
  function bed(x,z,w,d,h,kind,thickness=h+8){
    const b={x:x+origin,z,w,d,h,kind,thickness,noClimb:true,demo:true};
    platforms.push(b);return b;
  }
  // The high shortcut descends from the Canopy sill to the far deck.
  const PLAZA=8,BANK=PLAZA+1.5;
  const LEVELS=[0,2.9,7.9]; // dry, pump 1, pump 2 water surface over the gap floor (0)
  // Round helpers. game.js's inBounds honours b.contains(x,z) for any platform, so the
  // plaza paving and pool edges follow their rendered footprints.
  const hyp=Math.hypot;
  function shaped(x,z,w,d,h,kind,contains,thickness){
    const b=bed(x,z,w,d,h,kind,thickness);b.contains=(X,Z)=>contains(X-origin,Z);return b;
  }
  // Basin Plaza: a ground-supported circle. Radius is a greybox hypothesis (90–100 across).
  const R=48,CX=0,CZ=8,SEAM=CZ-R;
  const bankEdge=-64.3,backEdge=-119;
  const circle=(x,z,cx,cz,r)=>hyp(x-cx,z-cz)<r;
  const pools={
    // West: Palm River runout, against the berm where the short slide comes through.
    // v0.42: moved OUT to the west of v0.40 (x -45..-15, lip -41): x -49..-19, lip -46, 30 x 9. The
    // west end butts the bay's back wall (v0.43 bay). Floor shelves from the lip (deepest) to the paving.
    // v0.44: shortened lengthwise only. West end, lip, width and mouths fixed; the hub-facing end moves
    // from -19 to -24.5 (24.5 long) and the trimmed strip is plaza paving again.
    runout:{cx:-36.75,cz:14,w:24.5,d:9,lip:-46,deep:4},
    wave:waveBasin()
  };
  // One rounded perimeter. Sample four tangent-matched cubics once, then slice
  // perpendicular to the flow for the floor, crest clipping and inside tests.
  function waveBasin(){
    const poly=[];
    function arc(a,b,c,d){
      for(let i=0;i<24;i++){
        const t=i/24,q=1-t;
        poly.push([0,1].map(k=>q*q*q*a[k]+3*q*q*t*b[k]+3*q*t*t*c[k]+t*t*t*d[k]));
      }
    }
    // v0.82: the back half is widened out to the foot of the rear retaining wall (the recess rim,
    // inset .65 so water meets the wall face with no dry strip). Chaikin rounding keeps it convex.
    const back=[66,-6],north=[35,-18.9],front=[14.5,-.5],south=[29,16.5];
    const chain=[[49.5,13.5],[63,6],[67,2],back,[63,-14],[60,-17.5],[54,-18.9]];
    let round=chain;
    for(let n=0;n<3;n++){const r=[round[0]];for(let i=0;i<round.length-1;i++){const a=round[i],b=round[i+1];
      r.push([.75*a[0]+.25*b[0],.75*a[1]+.25*b[1]],[.25*a[0]+.75*b[0],.25*a[1]+.75*b[1]])}r.push(round.at(-1));round=r}
    round.slice(0,-1).forEach(q=>poly.push(q));
    arc(round.at(-1),[47,-18.93],[41,-18.9],north);
    arc(north,[22,-18.9],[14.5,-12.5],front);
    arc(front,[14.5,11.5],[20,16.5],south);
    arc(south,[38,16.5],[44,15.6],round[0]);

    // U points up the pool from the beach. V runs along a crest. The deep
    // end is north of the beach, so shoreward motion has a +Z component.
    const angle=.36,c=Math.cos(angle),s=Math.sin(angle);
    const along=(x,z)=>60+(x-60)*c-(z+7.5)*s;
    const across=(x,z)=>(x-60)*s+(z+7.5)*c;
    const point=(u,v)=>[60+(u-60)*c+v*s,-7.5-(u-60)*s+v*c];
    const uv=poly.map(([x,z])=>[along(x,z),across(x,z)]);
    const shore=19.2,deepTo=53;
    const cuts=[...uv.map(p=>p[0]),shore,deepTo,(shore+deepTo)/2].sort((a,b)=>a-b);
    const sections=cuts.map(u=>{
      let lo=Infinity,hi=-Infinity;
      uv.forEach(([x,v],i)=>{
        const [y,w]=uv[(i+1)%uv.length];
        if(u<Math.min(x,y)||u>Math.max(x,y))return;
        const at=x===y?v:v+(w-v)*(u-x)/(y-x);
        lo=Math.min(lo,at);hi=Math.max(hi,at);
      });
      return [u,lo,hi];
    });
    // The convex banks are piecewise linear between the same vertices used
    // by the paving. Interpolate exactly, including at the curved ends.
    function edge(u,side){
      let i=0,j=cuts.length-1;
      while(j-i>1){const k=(i+j)>>1;if(u<cuts[k])j=k;else i=k}
      return sections[i][side]+(sections[j][side]-sections[i][side])*(u-cuts[i])/(cuts[j]-cuts[i]);
    }
    const xs=poly.map(q=>q[0]),zs=poly.map(q=>q[1]),box={x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)};
    function contains(x,z){
      if(x<box.x0||x>box.x1||z<box.z0||z>box.z1)return false;
      const u=along(x,z),v=across(x,z);
      return u>cuts[0]&&u<cuts.at(-1)&&v>edge(u,1)&&v<edge(u,2);
    }
    return {cx:(box.x0+box.x1)/2,cz:(box.z0+box.z1)/2,w:box.x1-box.x0,d:box.z1-box.z0,
      back,poly,angle,along,point,sections,edge,contains,shore,deepTo,head:cuts.at(-1),waveDir:[-c,s]};
  }
  const inPoly=(poly,x,z)=>{let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,zi]=poly[i],[xj,zj]=poly[j];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)inside=!inside}return inside};
  const poolContains=(o,x,z)=>o.contains?o.contains(x,z):o.r?circle(x,z,o.cx,o.cz,o.r):
    Math.abs(x-o.cx)<o.w/2&&Math.abs(z-o.cz)<o.d/2;
  const inPool=(x,z)=>Object.values(pools).some(o=>poolContains(o,x,z));
  // Bay (v0.43): the round rim bends outward WEST into a broad slide-exit bay. The pool itself is
  // unchanged; the bay adds a dry apron either side (north flows into the Palm River path mouth) for
  // later scenery, and its shoulders blend into the circle with a smooth union of the two shapes.
  // Behind the pool a back wall (x back..wall) carries three flume mouths: the teal ride in the
  // middle lane and two outer runs. x0 = apron west edge.
  const RO=pools.runout;
  const bay={x0:-52,z0:4,z1:26,corner:3,blend:6,back:-54.3,wall:RO.cx-RO.w/2,depth:3.2,
    lanes:[RO.cz-3.1,RO.cz,RO.cz+3.1]};
  const circleSdf=(x,z)=>hyp(x-CX,z-CZ)-R;
  const rectSdf=(x,z)=>{
    // Rounded box from the apron west edge to well inside the circle.
    const cx=(bay.x0+(-20))/2,hw=(-20-bay.x0)/2,cz=(bay.z0+bay.z1)/2,hd=(bay.z1-bay.z0)/2,r=bay.corner;
    const qx=Math.abs(x-cx)-hw+r,qz=Math.abs(z-cz)-hd+r;
    return hyp(Math.max(qx,0),Math.max(qz,0))+Math.min(Math.max(qx,qz),0)-r;
  };
  // Smooth union: identical to the circle away from the bay, a fillet of radius ~blend at the shoulders.
  const hubSdf=(x,z)=>{
    const a=circleSdf(x,z),b=rectSdf(x,z),k=bay.blend,h=Math.max(k-Math.abs(a-b),0)/k;
    return Math.min(a,b)-h*h*k/4;
  };
  // The back wall keeps v0.42's 3.2 depth, so the chase camera behind the rider stays outside it.
  const inWall=(x,z)=>x<bay.wall&&x>=bay.wall-bay.depth-.01&&Math.abs(z-RO.cz)<RO.d/2;
  const inTunnel=(x,z)=>x<bay.wall-bay.depth&&Math.abs(z-RO.cz)<RO.d/2;
  const inCircle=(x,z)=>circle(x,z,CX,CZ,R)&&z>SEAM;
  const inBay=(x,z)=>hubSdf(x,z)<0&&!inCircle(x,z)&&z>SEAM&&!inWall(x,z);
  const inHub=(x,z)=>(inCircle(x,z)||inBay(x,z))&&!inWall(x,z);
  Object.assign(bay,{sdf:hubSdf,inBay,inWall});
  const plaza=shaped(CX,CZ,2*R,2*R,PLAZA,'hub',(x,z)=>inCircle(x,z)&&!inPool(x,z));
  // The bay paving: only what lies outside the circle (the rest is the plaza platform).
  const bayPaving=shaped((bay.x0-40)/2,(bay.z0+bay.z1)/2+1,-40-bay.x0+6,bay.z1-bay.z0+12,PLAZA,'hub',(x,z)=>inBay(x,z)&&!inPool(x,z));
  // Berm: a grassy ring wall (12 above the paving) with openings for the arrival (south),
  // Palm River (west) and Filter Works (east). The gap edge is the north opening. Round the bay it
  // follows the bay outline, thinned at the back so it stays clear of the reserved flume corridor,
  // and it includes the back wall behind the pool (open behind that wall where the slide comes in, as in v0.42).
  // Cut the same opening for the lower path, the basin and the rendered paving.
  const rimAt=z=>[Math.sqrt(R*R-(z-CZ)**2),z];
  // Trace the head directly from the rounded basin. Each station shares
  // a normal for the wall face, spill edge, splash and upstream grate.
  const fallBank=pools.wave.poly.slice(0,50).reverse();
  const crest=fallBank.slice(1,29).filter((_,i)=>i%3===0).map((p,i)=>{
    const a=fallBank[i*3],b=fallBank[2+i*3],dx=b[0]-a[0],dz=b[1]-a[1],l=hyp(dx,dz);
    return d=>[p[0]+d*dz/l,p[1]-d*dx/l];
  });
  const wallLine=crest.map(at=>at(.66));
  const rim=[rimAt(-19.5),[53,-19.5],...wallLine,[66.9,2.5],[65.6,4.4],[61,8],[50,14.1],rimAt(19)];
  const annex=[...rim,[38,19],[38,-19.5]];
  const angles=rim.map(([x,z])=>Math.atan2(z-CZ,x));
  const inRecess=(x,z)=>x>38&&inPoly(annex,x,z);
  // A shallow storefront cut into the west berm, just north of Palm River.
  // Align the booth and both counters on one radius. u runs across the
  // shop, v points out through its doorway. Positions here are hub-local.
  const shopArc=24.6*Math.PI/180,sc=Math.cos(shopArc),ss=Math.sin(shopArc);
  const shop={x:-45*sc,z:CZ-45*ss,angle:Math.PI/2-shopArc,w:10,depth:6.4};
  shop.point=(u,v)=>[shop.x+ss*u+sc*v,shop.z-sc*u+ss*v];
  shop.u=(x,z)=>ss*(x-shop.x)-sc*(z-shop.z);
  shop.v=(x,z)=>sc*(x-shop.x)+ss*(z-shop.z);
  shop.inside=(p,w,limit)=>Math.abs(shop.u(p.x-origin,p.z))<w&&
    shop.v(p.x-origin,p.z)<limit&&shop.v(p.x-origin,p.z)>-shop.depth;
  shop.near=p=>shop.inside(p,1.65,-2.55)&&Math.abs(p.y-PLAZA)<.12;
  const [matX,matZ]=shop.point(0,-4);
  shop.target={x:origin+matX,z:matZ};
  const store=(u,v,w,d,h,base=0)=>{
    const [x,z]=shop.point(u,v);
    const b=shaped(x,z,ss*w+sc*d,sc*w+ss*d,h,'swimSupplies',(X,Z)=>
      Math.abs(shop.u(X,Z)-u)<=w/2&&Math.abs(shop.v(X,Z)-v)<=d/2,h-base);
    b.camera=true;
    if(base){b.base=base;b.riverPart=true}
  };
  store(0,-2.4,10,8,PLAZA);
  // The entry glass uses the same oriented collision as the jambs.
  store(0,.28,4.28,.44,13);
  const shutterGlass=platforms.at(-1);
  shutterGlass.broken=true;
  store(0,-6.1,10,.6,17);
  store(0,-5.54,4.18,.52,12);
  for(const side of [-1,1]){
    store(side*4.24,-3.3,.55,3.8,11);
    store(side*4.75,-3.2,.5,6.4,17);
    store(side*3.56,-.25,2.88,.5,13);
  }
  store(0,-3.2,10,6.4,17,13);
  shop.glass=shutterGlass;
  // Shop fronts follow the rim. The flume post over Souvenirs lands on
  // its roof via the normal ground query. The outer guest walk is at r=43.
  shop.neighbours=[38.35,51.65].map((deg,i)=>{
    const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a),r=45,w=9.65;
    const x=-r*c,z=CZ-r*s,height=i?9.45:8.95;
    const room={x,z,w,height,angle:Math.PI/2-a,
      point:(u,v)=>[x+s*u+c*v,z-c*u+s*v],
      u:(X,Z)=>(X-x)*s-(Z-z)*c,v:(X,Z)=>(X-x)*c+(Z-z)*s};
    function block(u,v,width,depth,base,top){
      const [X,Z]=room.point(u,v);
      const b=shaped(X,Z,s*width+c*depth,c*width+s*depth,PLAZA+top,'swimSupplies',
        (px,pz)=>Math.abs(room.u(px,pz)-u)<=width/2&&Math.abs(room.v(px,pz)-v)<=depth/2,top-base);
      b.camera=top>0;
      if(base>0){b.base=PLAZA+base;b.riverPart=true}
      return b;
    }
    block(0,-3,w,6.4,-8,0);
    block(0,-3,w,6.4,4.55,height);
    block(0,-5.95,w,.5,0,4.55);
    for(const side of [-1,1]){
      block(side*4.54,-3,.57,6.1,0,4.55);
      block(side*3.42,-.23,2.7,.46,0,4.55);
      if(i)block(side*3.84,-3,.84,4.8,0,4.4);
    }
    if(!i)block(0,-4.57,8.65,1.46,0,1.66);
    room.glass=block(0,.28,4.28,.44,0,4.55);
    room.glass.broken=true;
    return room;
  });
  shop.row=[shop,...shop.neighbours];
  function doors(open){for(const room of shop.row)room.glass.broken=open}
  shop.shoulders=[[-47,-5.25,2.16,1.45],[-39.7,-16.2,1.45,1.26],[-33.3,-25.37,1.13,1.13],[-24.88,-32.26,1.57,1.6]];
  for(const [x,z,w,d] of shop.shoulders){
    const b=shaped(x,z,2*w,2*d,PLAZA+12,'swimSupplies',(X,Z)=>((X-x)/w)**2+((Z-z)/d)**2<1);
    b.camera=true;
  }
  const openings={boutique:(x,z)=>shop.row.some(r=>r.v(x,z)<1.65&&Math.abs(r.u(x,z))<r.w/2-.04),south:(x,z)=>Math.abs(x)<7&&z>40,west:(x,z)=>x< -40&&Math.abs(z-1)<4,
    east:(x,z)=>x>40&&z>20&&z<30,
    wave:(x,z)=>x>0&&Math.atan2(z-CZ,x)>=angles[0]&&Math.atan2(z-CZ,x)<=angles.at(-1)};
  let bermYields=null;  // v0.95: set once the Canopy fan stairs exist; the plateau floor takes over there
  const wallX=-16,joinZ=CZ-Math.sqrt(R*R-wallX*wallX);
  const berm=shaped(CX,CZ,2*R+12,2*R+12,20,'berm',(x,z)=>{
    if(inWall(x,z))return true;
    if(bermYields&&bermYields(x,z))return false;
    const s=hubSdf(x,z);
    return s>=0&&s<4&&x>=bay.back&&!inTunnel(x,z)&&!(z< -22&&x>wallX&&x<39)&&!Object.values(openings).some(f=>f(x,z));
  });
  // Pool floors. The runout is flat; the wave pool shelves up to a walk-in beach.
  const pool=(o,kind)=>shaped(o.cx,o.cz,o.w??2*o.r,o.d??2*o.r,PLAZA,kind,(x,z)=>poolContains(o,x,z),PLAZA+8);
  const runoutFloor=pool(pools.runout,'runoutFloor');runoutFloor.h=4;runoutFloor.thickness=12;
  {
    // One shared floor profile for collision, swimming/wading and the view (v0.44, Joel's side sketch):
    // a flat deep basin under the exit (first third), a distinct smooth ramp, a near-level waist-deep
    // wading shelf, then a short eased rise to the dry rim. Tuned against the measured skim (17.33 units
    // past the lip in 1.96 s; feet ease from the surface to float depth 7.32 and never go lower): the
    // shelf starts 14.5 past the lip, once the skim is below about 7 u/s with 0.5 clearance, and stays at
    // or under float depth until the skim has settled, so the skim never touches the floor and the
    // rider stands up on the shelf a step after it ends. Distances are measured from the lip.
    const o=pools.runout,rim=o.cx+o.w/2,float=PLAZA-.1-.58;
    const P={basin:5.5,ramp:14.5,shelf:rim-2-o.lip,rim:rim-o.lip,shelfStart:float-.1,settle:17.4};
    P.shelfSlope=(float-P.shelfStart)/(P.settle-P.ramp);P.shelfEnd=P.shelfStart+P.shelfSlope*(P.shelf-P.ramp);
    const smooth=t=>t*t*(3-2*t);
    o.rim=rim;o.profile=P;
    o.floorAt=x=>{
      const u=x-o.lip;
      if(u<=P.basin)return o.deep;
      if(u<=P.ramp)return o.deep+(P.shelfStart-o.deep)*smooth((u-P.basin)/(P.ramp-P.basin));
      if(u<=P.shelf)return P.shelfStart+P.shelfSlope*(u-P.ramp);
      if(u<P.rim)return P.shelfEnd+(PLAZA-P.shelfEnd)*(1-Math.cos(Math.PI*(u-P.shelf)/(P.rim-P.shelf)))/2;
      return PLAZA;
    };
    runoutFloor.topAt=(X,Z)=>o.floorAt(X-origin);
  }
  const waveFloor=pool(pools.wave,'waveFloor');
  {
    const o=pools.wave;
    // v0.82: the water and bed sit o.drop below the hub paving: a real step down on the deep and side
    // approach. The bed is flat (deepFloor) under the head, then one even slope up to the paving at the
    // shore, so the walk-in beach is a gentle wet-to-dry slope (floor meets the surface at o.waterU).
    o.drop=1.6;o.surface=PLAZA-o.drop;o.deepFloor=2.6;
    o.depth=(x,z)=>o.deepFloor+(PLAZA-o.deepFloor)*clamp((o.deepTo-o.along(x,z))/(o.deepTo-o.shore));
    o.waterU=o.deepTo-(o.deepTo-o.shore)*(o.surface-o.deepFloor)/(PLAZA-o.deepFloor);
    waveFloor.topAt=(X,Z)=>o.depth(X-origin,Z);
  }
  // The walk-in beach is the continuous exit from the wave pool.
  {
    const o=pools.wave;
    // v0.84 safety rails along the poolside lip of the deep sections: north bank x 26..41 and south bank from
    // x 43 to where the water meets the rear wall. Solid (1.5 high, no climb) on the
    // paving side, offset .35 from the water edge; both ends open so nothing behind them is fenced off.
    o.rails=[];
    const run=(keep)=>{
      const cx0=o.cx,cz0=o.cz,pts=[];
      o.poly.forEach(([x,z])=>{if(keep(x,z)){const l=Math.hypot(x-cx0,z-cz0);pts.push([x+(x-cx0)/l*.35,z+(z-cz0)/l*.35])}});
      if(pts.length<2)return;pts.sort((a,b)=>a[0]-b[0]);
      const segs=pts.slice(1).map((q,i)=>[pts[i],q]);
      const dist=(x,z)=>Math.min(...segs.map(([a,b])=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz));return hyp(x-a[0]-dx*t,z-a[1]-dz*t)}));
      const xs=pts.map(q=>q[0]),zs2=pts.map(q=>q[1]),x0=Math.min(...xs)-1,x1=Math.max(...xs)+1,z0=Math.min(...zs2)-1,z1=Math.max(...zs2)+1;
      const rail=shaped((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,PLAZA+1.5,'bridgeRail',(x,z)=>x>=x0&&x<=x1&&z>=z0&&z<=z1&&dist(x,z)<.16,1.6);
      rail.noClimb=true;o.rails.push({pts,rail});return rail;
    };
    run((x,z)=>z<-17&&x>=26&&x<=41);
    run((x,z)=>z>6&&x>=43&&x<=50);
  }
  const path=crest.map(at=>at(-.36)),[fx,fz]=path[6];
  const waterfall={x:fx,z:fz,w:path.slice(1).reduce((l,[x,z],i)=>l+hyp(x-path[i][0],z-path[i][1]),0),
    top:20,anchor:{x:wallLine[6][0],y:20,z:wallLine[6][1]},lip:20.4,path,wall:wallLine,impact:crest.map(at=>at(-1.5))};
  pools.wave.waterfall=waterfall;
  // Surfaces 0.1 below the paving: the same hop-out as full gap water onto the plaza.
  const water2=(o,kind)=>({x:origin+o.cx,z:o.cz,w:o.w??2*o.r,d:o.d??2*o.r,h:4,surface:o.surface??PLAZA-.1,kind,contains:(X,Z)=>poolContains(o,X-origin,Z)});
  const runout=water2(pools.runout,'runout'),wave=water2(pools.wave,'wave');
  runout.floorAt=(X,Z)=>pools.runout.floorAt(X-origin);
  // v0.74: the wave pool's zero-entry shore uses the runout's shelving-floor walk-out (no step, no hop).
  wave.floorAt=(X,Z)=>pools.wave.depth(X-origin,Z);
  // v0.75 waves: a few soft parallel crests run from the straight deep head toward the shore on one
  // shared clock (the game's water clock), fading in off the head wall and dying out on the beach.
  // Game (shoreward drift) and view (crests, foam, rings) both read these, so they always agree.
  {
    const o=pools.wave,W=o.waves={speed:2.38,spacing:6.8,start:o.head-.6,end:o.waterU+.3,width:1.5};
    // v0.86: the hub waves, shore wash and waterfall only run once the cleared Canopy river is full and spilling; before
    // that the pool is swimmable flat water. o.gate.canopy is set when Canopy Court is built.
    o.gate={canopy:null};W.on=()=>o.gate.canopy?.open===true&&o.gate.canopy.fill>=1;
    W.count=Math.ceil((W.start-W.end)/W.spacing);
    W.length=W.spacing*W.count;
    // Longitudinal coordinate of crest k at time t, and its strength (0 at the head and at the shore, 1 between).
    W.crest=(k,t)=>{const u=((W.speed*t+k*W.spacing)%W.length+W.length)%W.length,x=W.start-u;
      const s=x<W.end?0:Math.min(1,(W.start-x)/2.2)*Math.min(1,(x-W.end)/3);return [x,s]};
    // Longitudinal taper for offshore height, drift and colour.
    W.amp=x=>{const q=clamp((W.start-x)/(W.start-W.end));return .12+.88*(1-q)**1.4};
    // U decreases toward shore. Sample the asymmetric wave in pool space, at
    // the displaced hull rather than at its mooring. The view passes a scratch
    // record to collect aeration and the wash front without per-vertex garbage.
    const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
    const sideCos=Math.cos(o.angle),sideSin=Math.sin(o.angle);
    W.cross=(u,z)=>(z+7.5+(u-60)*sideSin)/sideCos;
    W.bend=(v,t)=>.39*Math.sin(.34*v+.83*t)+.14*Math.sin(.66*v-.62*t);
    W.sample=(u,v,t,amount,margin,out)=>{
      const delta=u-W.start+W.speed*t+W.bend(v,t);
      const d=delta-W.spacing*Math.round(delta/W.spacing);
      const crest=u-d,beach=crest-W.end;
      const steep=ease((9-beach)/6),breaks=steep*ease((6-beach)/3);
      // Narrow the leading face, pitch its lip out over the foot, then
      // dissipate into a broad bore on the last three metres of the ramp.
      const collapse=ease((3.7-beach)/3.8);
      const width=d<0?1.93-.86*steep+.46*collapse:2.76;
      const peak=.5+.5*Math.cos(Math.PI*clamp(Math.abs(d)/width));
      const lip=Math.max(0,1-((d+.39)/.74)**2);
      const envelope=ease((W.start-crest)/2.65)*ease((beach+1.4)/2.5);
      let lift=(.82+1.66*W.amp(crest))*(1-.64*collapse)*envelope*
        (peak+.32*lip*lip*breaks*(1-collapse))*(1+.044*Math.sin(.68*v+t));
      // Tuck tall swells into the coping along both side walls.
      lift-=Math.max(0,lift-1.43)*(1-ease(margin/2.3));
      if(out){
        out.d=d;out.breaks=breaks;out.collapse=collapse;out.envelope=envelope;
        out.peak=peak;out.steep=steep;
      }
      return lift*amount;
    };
    W.rise=(u,t,z)=>{
      if(!W.on())return 0;
      const v=z===undefined?0:W.cross(u,z);
      return W.sample(u,v,t,1,Math.min(v-o.edge(u,1),o.edge(u,2)-v));
    };
    // Rings sample the same two triangles as the surface, including the
    // diagonals where the pool changes width. Wakes can read the rendered
    // heights directly. Gameplay needs no renderer or previous frame.
    W.runUp=4.6;W.upShare=.38;W.columns=32;
    const first=o.waterU-W.runUp-1.6;
    const cuts=new Set([first,o.waterU,o.head,...o.sections.map(q=>q[0]).filter(u=>u>first)]);
    // More samples only where the crest pitches forward.
    for(let u=first;u<o.head;u+=(u>o.waterU&&u<o.waterU+9 ? .19 : .32))cuts.add(u);
    W.rows=[...cuts].sort((a,b)=>a-b).map((u,i)=>{
      const lo=o.edge(u,1),hi=o.edge(u,2);
      const floorY=o.deepFloor+(PLAZA-o.deepFloor)*clamp((o.deepTo-u)/(o.deepTo-o.shore));
      return {u,lo,hi,floorY,amp:W.amp(u),base:i*(W.columns+1),
        z0:o.point(u,lo)[1],dz:sideCos*(hi-lo)/W.columns};
    });
    function level(row,j,t,mesh){
      if(mesh)return mesh.getY(row.base+j);
      const v=row.lo+(row.hi-row.lo)*j/W.columns;
      return o.surface+W.sample(row.u,v,t,1,Math.min(v-row.lo,row.hi-v));
    }
    W.contact=(x,z,t,mesh)=>{
      if(!mesh&&!W.on())return o.surface;
      const u=o.along(x,z),rows=W.rows;
      let low=0,high=rows.length-1;
      while(high-low>1){
        const mid=(low+high)>>1;
        if(rows[mid].u<=u)low=mid;else high=mid;
      }
      const a=rows[low],b=rows[high],f=clamp((u-a.u)/(b.u-a.u));
      const offset=z-(a.z0+(b.z0-a.z0)*f),step=a.dz+(b.dz-a.dz)*f;
      const j=Math.max(0,Math.min(W.columns-1,Math.floor(offset/step)));
      const d=offset-j*step-f*b.dz,lo=level(a,j,t,mesh),hi=level(b,j+1,t,mesh);
      if(d<0)return lo*(1-f)+hi*f+(level(b,j,t,mesh)-hi)*Math.min(f,-d/b.dz);
      return lo*(1-f)+hi*f+(level(a,j+1,t,mesh)-lo)*Math.min(1-f,d/a.dz);
    };
    // All full-size yellow rings have the same model pivot, 0.25 below
    // the water. The smaller passenger torus has its origin at the centre.
    W.hullY=(x,z,t)=>W.contact(x,z,t)-.25;
    // v0.83 shoreline wash. Every arriving crest hands off to a thin sheet that runs UP the real beach ramp
    // (the wetted edge leaves the waterline at o.waterU and climbs toward the shore), peaks, then drains back
    // DOWN to the waterline before the next crest. Phase 0 is a crest reaching W.end. The edge never goes
    // within 4 of the paving (u shore), so dry paving is never wetted. Game and view share this.

    W.phase=t=>(((W.speed*t-(W.start-W.end))/W.spacing)%1+1)%1;
    W.runFrac=p=>p<W.upShare?Math.sin(p/W.upShare*Math.PI/2):Math.pow((1-p)/(1-W.upShare),1.7);
    W.edge=t=>o.waterU-W.runUp*W.runFrac(W.phase(t));
    // Gentle push along the flow axis (shoreward +): up the ramp, then a softer pull back, only inside the wet band.
    W.pushAt=(u,t)=>{if(!W.on())return 0;const p=W.phase(t),e=W.edge(t);
      if(u>o.waterU+.5||u<e-.2)return 0;
      const v=p<W.upShare?Math.cos(p/W.upShare*Math.PI/2):-.55*Math.sin(Math.PI*(p-W.upShare)/(1-W.upShare));
      return .9*v*Math.min(1,(o.waterU+.5-u)/1.2)};
    // How much crest is passing at a longitudinal coordinate (0..1).
    W.influence=(x,t)=>{if(!W.on())return 0;let v=0;for(let k=0;k<W.count;k++){const [cx,s]=W.crest(k,t),d=(x-cx)/W.width;if(Math.abs(d)<1)v=Math.max(v,s*(.5+.5*Math.cos(Math.PI*d)))}return v};
    // Shoreward drift for a swimmer (world units/s along waveDir): a mild base plus the passing crest,
    // capped well under swim speed (4.5) so control stays responsive.
    W.cap=1.25;
    // Wading push for a grounded player standing in the wash (not floating, not on the paving).
    wave.wash=(X,Z,t)=>{const x=X-origin;if(!poolContains(o,x,Z))return null;const v=W.pushAt(o.along(x,Z),t);
      return v?{x:o.waveDir[0]*v,z:o.waveDir[1]*v}:null};
    wave.drift=(X,Z,t)=>{const x=X-origin;if(!W.on()||!poolContains(o,x,Z))return null;const u=o.along(x,Z),v=Math.min(W.cap,.35+.9*W.influence(u,t)*(.4+.6*W.amp(u)));return {x:o.waveDir[0]*v,z:o.waveDir[1]*v}};
    // Inflatable rings: anchors inside the basin; each surges a little with the passing wave and
    // wanders slowly. Keep the original .62 navigation probe independent of shell width.
    W.rings=[[34,-4,0xff7aa8],[37,8,0xffd84a],[35,-13,0x2fd49c],[45,-3,0xf16d45],[53,-8,0x3fa9f5],[60,-5,0xffd84a]].map(([x,z,c],i)=>({x,z,color:c,seed:i*1.7}));
    W.ringR=.62;
    W.ringAt=(i,t)=>{const r=W.rings[i],sway=Math.sin(t*.37+r.seed),ru=o.along(r.x,r.z),surge=W.influence(ru,t)*(.4+.6*W.amp(ru));
      let x=r.x+o.waveDir[0]*.55*surge+.35*Math.sin(t*.23+r.seed*2),z=r.z+o.waveDir[1]*.55*surge+.45*sway;
      const ok=(x,z)=>[[0,0],[W.ringR,0],[-W.ringR,0],[0,W.ringR],[0,-W.ringR]].every(([a,b])=>poolContains(o,x+a,z+b));
      if(!ok(x,z)){x=r.x;z=r.z}
      return {x,z,y:W.contact(x,z,t)+.05,tilt:.2*surge}};
  }
  // Open central fountain: a low round rim the controller steps onto, so the direct
  // route across the plaza is a straight line.
  const fountain=bed(CX,CZ,7,7,PLAZA+.8,'fountain',1.2);fountain.radius=3.5;
  // Arrival from the south, with the flume channel alongside behind a low parapet.
  const arrival=bed(0,74,14,44,PLAZA,'entry');
  bed(-7.6,66,1.2,28,9.2,'parapet');bed(-11,66,5.6,28,PLAZA,'channel');
  bed(-16,66,4.4,30,21,'wall');const tutorial=typeof tutorialTerrain==='function'&&typeof tutorialArena==='function'?tutorialTerrain({origin,bed}):null;
  if(!tutorial)bed(10,74,6,46,21,'wall');
  else{
    // Fold around the east toe. Keep the existing ticket lane and rear stop.
    bed(10,67.5,6,33,21,'wall');
    bed(10,95,6,2,21,'wall');
    bed(10,89,6,10,21,'wall',5);
    bed(23.5,89,33,10,8,'entry');
    bed(35,104,10,20,8,'entry');
    for(const dims of [[26.5,83,27,2],[41,93,2,22],[21.5,95,17,2],[29,104,2,20],[34,115,12,2]])
      bed(...dims,30,'wall');
  }
  // Continue only the guest lane. The flume channel still terminates here.
  bed(-12.5,82,11,4,23,'wall');bed(-10,90,6,12,21,'wall');bed(0,98,26,4,23,'wall');
  // Kids' movement corner near the arrival, off the direct route: low stepping stones
  // (round, so walking onto them steps up), a tiny slide into a splash pad. No gate.
  const kids={pad:{cx:-17,cz:38,r:4}};
  kids.stones=[[-11,30,8.4],[-13.5,27.5,8.8],[-17,26.5,9.2],[-20.5,28,8.8],[-23,31,8.4]].map(([x,z,h])=>{
    const s=bed(x,z,2.4,2.4,h,'stone',h-PLAZA+1);s.radius=1.2;return s;
  });
  kids.tower=bed(-24,36,3,3,9.6,'kidsTower',2.6);kids.tower.radius=1.5;
  kids.slide=bed(-20.5,37.5,4.6,2,9.6,'kidsSlide',2.6);
  kids.slide.topAt=(X,Z)=>PLAZA+1.6*clamp((-(X-origin)-18.2)/4.6);
  // Reserved footprints (placeholders only): stalls, mini rides,
  // scenery, robot NPC circulation, and the elevator foot plus bridge line to Canopy.
  const reserves=[
    {kind:'stalls',x:-24,z:-8,r:5,label:'STALLS'},
    {kind:'ride',x:24,z:40,r:4,label:'MINI RIDE'},
    {kind:'scenery',x:-30,z:30,r:4,label:'SCENERY'}
    // v0.73: the elevator is built (tucked against the east rim), so it is no longer a reserved pocket.
  ];
  // game.js lands on the first platform that matches, so the round step-up pieces
  // must come before the plaza paving in the list.
  for(const b of [fountain,kids.tower,...kids.stones,kids.slide]){platforms.splice(platforms.indexOf(b),1);platforms.unshift(b)}
  // v0.73: the high Canopy span is gone, so the plaza no longer marks its line.
  const bridge=[];
  const npcLoop={r:43};
  // The round plaza fills the old chord. Water occupies only the exposed channel.

  const floor=bed((33+wallX)/2,(bankEdge-22)/2,33-wallX,-22-bankEdge,0,'gap');
  const bank=bed(0,(bankEdge+backEdge)/2,66,bankEdge-backEdge,BANK,'bank');
  // The plaza berm runs to the channel. Only the exposed water edge needs a retaining wall.
  const westWall=bed(wallX-1,(joinZ+bankEdge)/2,2,joinZ-bankEdge,13.5,'wall');
  const wallZ=(backEdge-22)/2,wallDepth=-22-backEdge;
  bed(-36,(bankEdge+backEdge)/2,6,bankEdge-backEdge,30,'wall');
  // v0.85: the east wall (x 33..39) carries the future gated exit passage at z -44 (y 20 floor): the wall is
  // split there, the passage floor and the locked door are built with the Canopy interior below.
  // v0.96 wall cutback (Joel's blue floor-level line): from where the catwalk's west rail meets the brown wall (35, -22)
  // the face runs north, then curves back east to rejoin the straight face (x 39) at z -33.6, well short of the shortcut
  // portal. Full-height cut (both wall pieces), so the face is one curved brown surface; the wall west of it stays solid.
  const WALLCUT=(()=>{
    const ctl=[[35.05,-21.9],[35.05,-22.5],[35.05,-23.4],[35.1,-24.2],[35.25,-24.9],[35.45,-25.6],[35.95,-26.4],[36.5,-27.5],[37.1,-28.8],[37.7,-30.1],[38.25,-31.2],[38.7,-32.3],[38.95,-33.1],[39,-33.6]];
    const pts=[];for(let i=0;i<ctl.length-1;i++)for(let k=0;k<4;k++){const t=k/4,P=j=>ctl[Math.max(0,Math.min(ctl.length-1,j))],p0=P(i-1),p1=P(i),p2=P(i+1),p3=P(i+2);
      pts.push([0,1].map(j=>.5*(2*p1[j]+(-p0[j]+p2[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t*t+(-p0[j]+3*p1[j]-3*p2[j]+p3[j])*t*t*t)))}pts.push(ctl.at(-1));
    const x=z=>{if(z>=pts[0][1])return pts[0][0];for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];if(z<=a[1]&&z>=b[1])return a[0]+(b[0]-a[0])*(a[1]-z)/(a[1]-b[1])}return 39};
    return {pts,x,z0:-21.9,z1:-33.6,wedge:(lx,z)=>z<=-21.9&&z>=-33.6&&lx>x(z)&&lx<39.05};
  })();
  const eastWall=bed(36,wallZ,6,wallDepth,21.5,'wall');
  eastWall.contains=(X,Z)=>Math.abs(X-origin-36)<=3&&Math.abs(Z-wallZ)<=wallDepth/2&&Math.abs(Z+44)>1.5&&!WALLCUT.wedge(X-origin,Z);
  eastWall.cut=WALLCUT;
  const mouths=[bed(-48,1,4,8,PLAZA,'mouth')];
  // The gate stays on the plaza. Keep the entire Works in one room-local frame.
  const site={dx:14,dz:34,point(x,y,z){return [x+this.dx,y,z+this.dz]}};
  // v0.87: Filter Works (room, reserve, pipes, staff, checkpoints: everything in the site frame) moved south
  // (v0.88 trims dz 56 → 34) to clear the larger Canopy Court and wave-pool recess. The hub mouth, shutter and first leg are
  // unchanged; the corridor then turns south (x 54..64.5) to the hall's west edge.
  const hallEdge=51+site.dx,hallZ=9+site.dz,mouthZ=25,leg={x0:54,x1:64.5};
  const corridor={
    north:bed((46+hallEdge)/2,19.5,hallEdge-46,1,PLAZA+12,'bermWall'),
    court:bed((42+leg.x1)/2,mouthZ,leg.x1-42,10,PLAZA,'mouth'),
    leg:bed((leg.x0+hallEdge+.6)/2,(30+hallZ+5)/2,hallEdge+.6-leg.x0,hallZ+5-30,PLAZA,'mouth'),  // runs under the hall edge: no seam
    south:bed((42.5+leg.x0)/2,30.5,leg.x0-42.5,1,PLAZA+12,'wall'),
    east:bed(hallEdge,(19.5+hallZ-5)/2,1,hallZ-5-19.5,PLAZA+12,'wall'),
    west:bed(leg.x0-.5,(30.5+hallZ+5.5)/2,1,hallZ+5.5-30.5,PLAZA+12,'wall'),
    end:bed((leg.x0+hallEdge)/2,hallZ+5.5,hallEdge-leg.x0,1,PLAZA+12,'wall'),
    entrance:{x:origin+44.5,z:mouthZ,h:PLAZA,name:'Filter Works entrance'},leg,mouthZ
  };
  const shutters=[bed(47,25,1,10,PLAZA+8,'shutter')];
  const recess={rim,path:shaped(53,0,31,40,PLAZA,'hub',(x,z)=>inRecess(x,z)&&!inCircle(x,z)&&!inPool(x,z))};
  recess.walls=rim.slice(1).map(([x1,z1],i)=>{
    const [x0,z0]=rim[i],dx=x1-x0,dz=z1-z0,len=hyp(dx,dz);
    const wall=shaped((x0+x1)/2,(z0+z1)/2,Math.abs(dx)+1.2,Math.abs(dz)+1.2,20,'recessWall',(x,z)=>{
      const t=clamp(((x-x0)*dx+(z-z0)*dz)/(len*len));
      return hyp(x-x0-t*dx,z-z0-t*dz)<.55;
    },12);
    return Object.assign(wall,{len,angle:Math.atan2(dx,dz),camera:true});
  });
  // The public court and the trail meet at plaza level. Keep the old save
  // trigger local to the centre, independent of the much larger floor.
  // The southern dock is beyond a full chained sprint/hover from either
  // parked car. The save still lands on the dismount, below the launches.
  const dockZ=0,dockX=-140,launchY=28.66;
  const palm={
    path:bed(-56,1,18,8,PLAZA,'path'),
    link:bed(-69,1,8,8,PLAZA,'path'),
    deck:{x:origin-70,z:-27,w:20,d:20,h:PLAZA},
    // Retain the planted shop return, just the thickness of its backing.
    returnWall:bed(-49.4,-19,.8,22,24,'rock'),
    pad:bed(dockX+4,dockZ+11,3.8,3,launchY,'slidepad',.4)
  };
  // A ride owns one hull. Dropped hulls belong to the local scene, not
  // saved progression. Keep them across the entire pool and both aprons.
  // Visual tube radii relative to the original 1.976-wide dispatch shell.
  // The route and boarding envelopes are independent of these dimensions.
  palm.ringScale=kid=>kid?.70:.83;
  palm.raft=null;
  palm.waveHull=(p,t)=>wave.contains(p.x,p.z)?pools.wave.waves.hullY(p.x-origin,p.z,t):null;
  palm.leaveRaft=(p,wet)=>{
    const raft=palm.raft;
    if(!raft?.mounted)return;
    const pool=wet||runout.contains(p.x,p.z)&&p.y<runout.surface?d.waterAt(p):null;
    raft.mounted=false;
    raft.x=p.x;raft.z=p.z;raft.face=p.face;
    raft.y=pool?Math.max(pool.surface-.16,pool.floorAt?.(p.x,p.z)??-Infinity):p.y-.06;
    raft.afloat=!!pool;
    raft.settle=Math.max(0,p.y+.28-.36*raft.seat-raft.y);
  };
  palm.updateRaft=(p,dt,seated)=>{
    const raft=palm.raft;
    if(!raft)return;
    if(raft.mounted){
      raft.seat+=(Number(seated)-raft.seat)*(1-Math.exp(-12*dt));
      return;
    }
    raft.settle=Math.max(0,raft.settle-dt*2.6);
    const far=Math.hypot(p.x-raft.x,p.z-raft.z)>36;
    const onApron=Math.abs(p.x-runout.x)<runout.w/2+9&&Math.abs(p.z-runout.z)<runout.d/2+9;
    if(far&&!onApron)palm.raft=null;
  };
  // The north-west edge follows the intake, then opens out toward
  // the one-way drop. Keep the landing at the foot of the lift wall
  // outside the paved outline so a short step off it is still safe.
  const court=palm.court={outline:[[-96,-64],[-85,-65.5],[-49,-65.5],[-49,-3],
    [-83,-3],[-83,-20],[-94,-20],[-94,-45],[-96,-55]]};
  court.floor=shaped(-72.5,-34.25,47,62.5,PLAZA,'palm',(x,z)=>inPoly(court.outline,x,z));
  court.apron=bed(-98,-59.5,4,9,PLAZA,'trail');
  // Finite retaining runs only at open drops. Ends lap into solid banks.
  // The new stone returns also guard jumps from the parasols.
  const screenRise=13.6;
  court.guards=[[-100,-64,-96,-64],[-96,-64,-85,-65.5],[-85,-65.5,-49,-65.5],
    [-49,-65.5,-49,-29.95],
    [-100,-55,-96,-55],[-96,-55,-94,-45]].map(([x,z,X,Z])=>{
    const dx=X-x,dz=Z-z,len=hyp(dx,dz);
    const wall=shaped((x+X)/2,(z+Z)/2,Math.abs(dx)+.8,Math.abs(dz)+.8,PLAZA+screenRise,'fence',(u,v)=>{
      const t=clamp(((u-x)*dx+(v-z)*dz)/(len*len));
      return hyp(u-x-dx*t,v-z-dz*t)<.37;
    },screenRise);
    return Object.assign(wall,{len,angle:Math.atan2(dx,dz),camera:true});
  });
  // Palm terrace. Leave the one-way landing and the entire east-west aisle
  // in front of the counters open. Fixtures don't participate in ride routing.
  const fixture=b=>Object.assign(b,{courtFixture:true});
  court.shops=fixture(bed(-71.5,-63.93,43.6,3.14,PLAZA+13.6,'rock'));
  // Courtyard kit dimensions above paving, also used by the fallback.
  // Only the two pots and the projecting display case step out of the row.
  const kit=court.kit={pots:[-86.2,-56.8],potZ:-61.65,potR:.546,potH:.89,
    caseW:2.85,caseZ:-62.25,caseD:.22,caseH:1.88,
    seat:1.372,seatH:.532,seatL:2.18,seatD:.482,tableR:.98,tableH:.84,
    shadeR:1.803,shadeH:3.19};
  for(const x of kit.pots)fixture(shaped(x,kit.potZ,2*kit.potR,2*kit.potR,PLAZA+kit.potH,'picnic',
    (u,v)=>hyp(u-x,v-kit.potZ)<kit.potR));
  fixture(bed(-71.5,kit.caseZ,kit.caseW,kit.caseD,PLAZA+kit.caseH,'picnic'));
  court.tables=[[-80,-34,0xffb318],[-59,-34,0x14bab8],[-62.7,-20,0xf65737]];
  for(const [x,z] of court.tables){
    const disc=(r,y,t)=>fixture(shaped(x,z,r*2,r*2,PLAZA+y,'picnic',
      (u,v)=>hyp(u-x,v-z)<r,t));
    disc(kit.tableR,kit.tableH,kit.tableH);
    disc(.11,kit.shadeH,kit.shadeH-kit.tableH);
    for(const sign of [-1,1]){
      fixture(bed(x+sign*kit.seat,z,kit.seatD,kit.seatL,PLAZA+kit.seatH,'picnic'));
      fixture(bed(x,z+sign*kit.seat,kit.seatL,kit.seatD,PLAZA+kit.seatH,'picnic'));
    }
    const shade=disc(kit.shadeR,kit.shadeH,.15);
    shade.flight=true;
    shade.topAt=(u,v)=>{
      const r=hyp(u-origin-x,v-z);
      return shade.h-r*(.18+.145*r);
    };
  }
  // While the slide is dry a frame covers its start pad.
  palm.gate=bed(dockX,dockZ+11,12,3,launchY+3.5,'gate',3.5);
  // v0.412 transient reopening. Only a fresh Pump 1 press starts it; saves, resets and fill settles never replay it.
  // While active the launch and stair colliders stay shut, the gate art eases open (k) and dispatch waits.
  palm.clear={active:false,age:0,dur:1.6,
    get k(){const u=this.active?Math.min(1,this.age/this.dur):palm.gate.broken?1:0;return u*u*(3-2*u)},
    start(){this.active=true;this.age=0},
    cancel(){this.active=false;this.age=0},
    tick(dt){if(this.active&&(this.age+=dt)>=this.dur){this.active=false;palm.lockGates?.()}}};
  // The old lower deck remains safe for older checkpoints. The pump is upstairs.
  // Bounds stay ordered west to east. Flow runs from the high-X intake toward the west.
  const west=-130,intake=-100,flatStart=intake-6.5,lip=west+4,span=intake-west,mid=(west+intake)/2;
  // Keep the approach and both cable terminals fixed. Take the extra
  // width from the far apron so the raft lanes have room for guard rails.
  const pitch=3.4,nearZ=-27,farZ=nearZ-3*pitch,centerZ=(nearZ+farZ)/2;
  const hillside={
    trail:bed(-86.5,1,27,8,PLAZA,'trail'),
    slope:bed(-104,-8,8,26,12,'trail'),
    // Start side: a broad meadow wing with the patrol and the cable reel, and the near bank.
    meadow:bed(-116,-16,16,10,12,'meadow'),
    near:bed(mid,-24,span,6,12,'meadow'),
    far:bed(mid,(farZ-45)/2,span,45+farZ,12,'meadow'),
    terrace:bed(-112,-57,24,16,22,'terrace'),
    // The short-cable bay shares its west jamb with the staff grille.
    // Close the rear return against the high intake wall, clear of the crossing.
    rock:bed(-95.5,-31.5,3,27,22.5,'rock'),
    nookReturn:bed(-88.5,-19,11,2,22.5,'rock'),
    nookBack:bed(-98.5,-19.5,3,3,22.5,'rock'),
    // Cap the former gully pocket behind the nook at bank height.
    nookApron:bed(-98.5,-24,3,6,12,'trail'),
    rockWest:bed(-99.5,-12,1,12,20,'rock'),
    rockEast:bed(-85.5,-12.5,5,11,13.5,'rock'),
    // Service floor remains independent of the public paving.
    gully:bed(-91.5,-10.5,17,15,PLAZA,'trail'),
    // Service chute bed (v0.31: deeper under the flat crossing) and the grates at each end:
    // the intake the rafts rise from and the run-off they leave by. The grates stand 6
    // above the rafts, past the 5.04 jump chain, so nobody walks along them to skip it.
    chuteBed:bed(mid,centerZ,span,3*pitch,6.5,'chuteBed'),
    grates:[bed(intake+1.7,centerZ,3.4,3*pitch,18,'grate'),bed(west-1.7,centerZ,3.4,3*pitch,18,'grate')],
    // v0.31 raft-only outlet: a heavy housing over the chute's west end whose underside
    // sits 0.35 above the rafts. Joelbot's body is 1 tall walking, sliding or diving, so
    // its face stops him while the raft slips through beneath.
    housing:bed(west+2,centerZ,4,3*pitch,18,'housing',18-12.35),
    // Railings along both banks beside the roller feed and the outlet, low enough to hop.
    railings:[[(intake+flatStart)/2,6.5],[west+2,4]].flatMap(([x,w])=>[nearZ+.15,farZ-.15].map(z=>bed(x,z,w,.3,13,'railing',1)))
  };
  // Level threshold behind the descending grille, then sixteen treads.
  const flight=hillside.slope;
  // East cheek only. Heights and setbacks from the original z=-7 face.
  // The ground wall stays intact. Thin upper collision courses follow
  // the same section as the continuous rock skin around the covered bend.
  const relief=hillside.nookRelief=[[13.5,0],[14,.16],[14.4,.52],[14.8,.94],[15.2,1.29],[15.6,1.56],
    [16,1.74],[16.5,1.98],[17,2.04],[17.6,2],[18.2,1.87],[18.8,1.61],[19.4,1.23],[20,1.1]];
  for(let i=1;i<relief.length;i++){
    const [y,r]=relief[i],[lo,prev]=relief[i-1],cut=(prev+r)/2;
    bed(-85.5,-12.5-cut/2,5,11-cut,y,'rock',y-lo).nookCourse=true;
  }
  flight.footZ=-10;flight.headZ=-20.4;
  flight.topAt=(x,z)=>PLAZA+4*clamp((flight.footZ-z)/(flight.footZ-flight.headZ));
  // Invisible ceiling where the trail passes under the slide, so a jump can't reach it.
  hillside.underSlide=bed(-77,1,4,8,12.6,'ceiling',2.2);hillside.underSlide.riverPart=true;hillside.underSlide.base=10.4;
  // The lift rises from the far bank's south edge to the terrace once the cable is plugged in.
  const lift=bed(-112,-47,4,4,12,'lift',1);Object.assign(lift,{low:12,high:22,goal:12,dwell:0,idle:0,armed:true});
  hillside.lift=lift;
  // Guest meadow now extends to the bank. The L returns to the closed
  // staff gate, leaving the reel and its entire approach on the dry side.
  const staff={open:false,returnX:-111,bankZ:-13.6};
  const guestWing=(x,z)=>x<staff.returnX&&z>staff.bankZ;
  // The moving leaf covers only the stair. The guest-side return and
  // the service wall close off the sides even when the leaf is raised.
  const stair=hillside.slope,gateZ=-6.2;
  staff.shoulder=bed(-109.5,gateZ-.65,3,1.7,19,'fence');
  // Fill the exposed corner between the divider and the new flat landing.
  hillside.stairCheek=bed(-109,-9.35,2,3.3,12,'meadow');
  // The raised grille remains a solid ceiling. Only the unlock bit is saved.
  const panelHeight=6.4;
  staff.gate=bed(stair.x-origin,gateZ,stair.w,.4,PLAZA+panelHeight,'staffGate',panelHeight);
  staff.gate.riverPart=true;
  staff.liftDistance=5.75;
  // A fixed cable guard behind the upper guides closes the jump route
  // from the higher public landing without extending the moving grille.
  const header=PLAZA+panelHeight+staff.liftDistance+.6;
  staff.guard=bed(stair.x-origin,gateZ-.24,stair.w,.08,header,'fence',header-staff.gate.h);
  Object.assign(staff.guard,{riverPart:true,base:staff.gate.h});
  function positionGrille(t){
    staff.travel=t;
    const b=staff.gate;
    b.base=PLAZA+staff.liftDistance*t*t*(3-2*t);
    b.h=b.base+b.thickness;
  }
  positionGrille(0);
  staff.walls=[
    bed((staff.returnX-130.4)/2,staff.bankZ,staff.returnX+130.4,.4,19,'fence'),
    bed(staff.returnX,(staff.bankZ-6.2)/2,.4,-6-staff.bankZ,19,'fence'),
    bed(-130.2,(staff.bankZ-21.2)/2,.4,21.6+staff.bankZ,18,'fence'),
    bed(-150.2,-13.7,.4,15.4,18,'fence'),   // staff meadow's open west edge
    bed(-140.2,-21.2,20.4,.4,18,'fence'),   // and its open north edge to the near bank
    bed(-130.2,-24,.4,6,18,'fence'),        // near bank's west end, to the outlet grate
    bed(-100.2,-47,.4,4,22.5,'fence'),      // far terrace corner to the rock's line (above a ledge chain)
    bed(-98.7,-45.2,3.4,.4,22.5,'fence')    // to the rock's north-west corner
  ];
  // Guest steps up from the trail where the v0.46 hoarding stood (8 to 12 over 6, z -6..5).
  staff.steps=bed(-111,-.5,6,11,12,'guestSteps');
  // Level for 0.3 at each end so it meets the trail and the meadow flush (collision edges reach
  // 0.16 past a footprint; a ramp starting right at the edge would read as a wall).
  staff.steps.topAt=(X,Z)=>PLAZA+4*clamp((-108.3-(X-origin))/5.4);
  // Red: switchback stair tower up to the slide entrance beside the pad. Thin flights and landings
  // (walkable, with headroom under each), wire-fenced all round to 18, entered by a gate at the
  // bottom that stays shut (CLOSED) until the slide is running.
  {
    const E=[-131.4,-128.6],W=[-134,-131.4],th=.4;
    // Each flight has a 0.3 level step at both ends, flush with the ground or landing it meets: an
    // edge reaches 0.16 past its footprint in collision, so a slope starting right at it reads as a
    // wall going up and drops Joelbot through the flight going down.
    const flight=(xs,z0,z1,y0,y1)=>{
      const b=bed((xs[0]+xs[1])/2,(z0+z1)/2,xs[1]-xs[0],z1-z0,Math.max(y0,y1),'stairs',th);
      b.topAt=(X,Z)=>y0+(y1-y0)*clamp((Z-z0-.3)/(z1-z0-.6));b.flight=true;return b;
    };
    staff.stairs=[
      flight(E,1,6.5,12,15.33),
      bed(-131.3,7.75,5.4,2.5,15.33,'stairs',th),
      flight(W,1,6.5,18.67,15.33),
      bed(-131.3,-.3,5.4,2.6,18.67,'stairs',th),
      flight(E,1,6.5,18.67,22),
      bed(-131.3,7.75,5.4,2.5,22,'stairs',th)
    ];
    // The gondola joins this turn. No guest decks below the launches.
    staff.dockTurn=staff.stairs[5];
    staff.turn=bed(-131.3,-.2,5.4,2.4,25.33,'stairs',th);
    staff.stairs.push(flight(W,1,6.5,staff.turn.h,22),staff.turn);
    const dryY=launchY;
    staff.stationDeck=bed(-140,5.1,12,8.2,dryY,'stairs',th);
    staff.trays=[-144,-140,-136].map(x=>bed(x,11,4,3.6,dryY,'stairs',th));
    staff.stairs.push(flight(E,1,6.5,staff.turn.h,dryY),
      bed(-131.3,7.85,5.4,2.7,dryY,'stairs',th),staff.stationDeck,...staff.trays);
    // Only neighbouring switchback flights can overlap at a player's shoulder.
    const flights=staff.stairs.filter(b=>b.flight);
    for(let i=1;i<flights.length;i++)flights[i-1].nextFlight=flights[i];
    // One extra stair flight of screen. The top remains below the
    // gondola dismount so walking across the third turn stays flush.
    const screenTop=18+(staff.stairs[1].h-12);
    staff.tower=[
      bed(-131.3,-3.2,6.2,.4,screenTop,'wireFence'),   // north
      bed(-128.4,6.9,.4,11.8,screenTop,'wireFence'),   // east, beside flight A and the landings
      bed(-131.1,12.6,6.2,.4,screenTop,'wireFence'),   // south
      bed(-134.2,4.6,.4,16,screenTop,'wireFence')      // west, under the pump deck's edge
    ];
    staff.stairGate=bed(-128.4,-1,.4,4,screenTop,'stairGate');
  }
  // One footprint for the pickets and their solid spans. The upper return
  // ends in the tower screen. The teal flume rides over the full-height line (v0.247).
  const spanFence=(x,z,X,Z,base,height)=>{
    const b=bed((x+X)/2,(z+Z)/2,Math.abs(X-x)+.18,Math.abs(Z-z)+.18,
      base+height,'fence',height);
    return {x,z,X,Z,base,top:b.h};
  };
  hillside.lawnFence=[
    spanFence(-128.4,7.36,-110.28,7.36,12,2.62),
    spanFence(-110.28,7.36,-110.28,5.14,12,2.62),
    spanFence(-110.28,5.14,-53,5.14,8,3.55),
    spanFence(-53,5.14,-53,7.2,8,3.55)
  ];
  // Purple: the service nook's short cable (its own supply, separate from the raft cable) and the
  // switch it powers. Plugging in only powers the switch; using the powered switch opens the gate.
  const nookX=-93.5;
  staff.reel={x:origin+nookX+3.6,y:PLAZA,z:-10.8};
  staff.socket={x:origin+nookX-3.6,y:PLAZA,z:-16.6};
  staff.switch={x:origin+nookX-.2,y:PLAZA,z:-16.9,reject:0};
  // A solid base for the rocker housing, as slide-park.js gives its rockers.
  {const b=bed(staff.switch.x-origin,staff.switch.z,1.94,1.94,PLAZA+2.42,'rocker',2.42);b.radius=.97;staff.rocker=b}
  staff.nook={x:origin+nookX,z:-12};
  // Chute (v0.31, ride-maintenance layout): rafts rise out of the east intake up an incline
  // of big metal rollers, float west through a flat, deeper transfer section (the only
  // crossing, bank to bank) and slip out under the low outlet housing. Three lanes run at
  // different speeds; the water itself runs faster. Rafts are only platforms on the flat.
  const chute={x0:west,x1:intake,z0:farZ,z1:nearZ,pitch,top:12,surface:11.55,span:span+3,
    feed:{x0:flatStart,x1:intake,low:7,high:10.6},flat:{x0:lip,x1:flatStart},outlet:{x0:west,x1:lip,clear:12.35},
    lanes:[{z:centerZ+pitch,v:-1.6,flow:-4.4},{z:centerZ,v:-1.1,flow:-3.6},{z:centerZ-pitch,v:-1.8,flow:-4.8}],rafts:[],clock:0};
  // The cover slopes down towards the water, opposite the roller bed.
  // The metal deck is walkable from the open end. Only the bank sides have rails.
  chute.coverAt=x=>13.05+1.15*clamp((x-flatStart)/(intake-flatStart));
  const cover=chute.cover=bed((intake+flatStart)/2,centerZ,intake-flatStart,
    nearZ-farZ,chute.coverAt(intake),'rollerCover',chute.coverAt(intake)-chute.surface);
  cover.topAt=X=>chute.coverAt(X-origin);
  for(const r of hillside.railings)if(r.x-origin>flatStart){
    r.extraRail=.85;
    r.topAt=X=>cover.topAt(X)+r.extraRail;
    r.h=r.topAt(origin+intake);r.thickness=r.h-chute.top;
  }
  chute.dividers=[-1,1].map(side=>bed((flatStart+lip)/2,
    centerZ+side*pitch/2,flatStart-lip,.15,12.22,'railing',1.55));
  // Height of a raft's underside on the incline (the roller line).
  chute.ramp=x=>{const f=chute.feed;return f.low+(f.high-f.low)*clamp((f.x1-x)/(f.x1-f.x0))};
  chute.tilt=-Math.atan2(chute.feed.high-chute.feed.low,chute.feed.x1-chute.feed.x0);
  const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
  // The mesh pivots at deck height. Offset the sloping deck so its
  // underside stays tangent to the rollers, then round both ends of the
  // path. Integrating the eased slope keeps pitch and rise in sync.
  const slope=-Math.tan(chute.tilt),rollerRadius=.42;
  const roundedRamp=(x,width)=>{
    const t=clamp(x/width+.5);
    return x>=width/2?x:width*t*t*t*(1-t/2);
  };
  chute.lanes.forEach((lane,i)=>{
    // Keep the wait between rafts short even on the wider transfer stretch.
    for(const phase of [0,.25,.5,.75]){
      const raft=bed(0,lane.z,2.8,2.8,chute.top,'raft',1.4);
      raft.radius=raft.w/2;
      raft.lead=(raft.thickness+rollerRadius)*Math.tan(-chute.tilt/2);
      raft.heave=raft.heaveSpeed=0;raft.loaded=false;
      // Apply the impact immediately, even if a rebound leaves the raft
      // before the next support tick. Avoid a second ordinary landing kick.
      raft.pound=()=>{raft.heaveSpeed=-6.6;raft.loaded=true};
      raft.lane=lane;raft.phase=(phase+i*.31)%1;chute.rafts.push(raft);
    }
  });
  chute.place=(dt=0,rider=null)=>chute.rafts.forEach(r=>{
    const u=(r.phase*chute.span-r.lane.v*chute.clock)%chute.span,local=chute.x1+1.5-u,f=chute.feed;
    r.x=origin+local;
    // Fade out vertical motion over the hull radius where the rollers
    // or outlet constrain the raft. The horizontal lane clock never changes.
    const width=1.2*r.radius,foot=f.x1-local+r.lead,crest=f.x0-local+r.lead;
    const afloat=crest-width/2;
    // Start damping early enough for the leading handles to clear the lintel.
    const free=ease(Math.min(afloat/(r.radius+r.lead-width/2),(local-lip)/(r.radius+.5)));
    const load=r===rider;
    if(!free)r.heave=r.heaveSpeed=0;
    else{
      // One downward impulse at touchdown. Removing the weight lets
      // the same damped spring overshoot and settle back at water level.
      if(load&&!r.loaded)r.heaveSpeed-=1.5;
      const rest=load?-.15:0;
      r.heaveSpeed+=((rest-r.heave)*135-10*r.heaveSpeed)*dt;
      r.heave+=r.heaveSpeed*dt;
    }
    r.loaded=load;
    const wave=.175*Math.sin(chute.clock*3.2+r.phase*2*Math.PI);
    r.previousH=r.h;
    if(afloat<0){
      r.h=f.low+r.thickness+slope*(roundedRamp(foot,width)-roundedRamp(crest,width));
      r.tilt=-Math.atan(slope*(ease(foot/width+.5)-ease(crest/width+.5)));
    }else{
      r.h=chute.top+free*(wave+r.heave);
      r.tilt=0;
    }
    // Standable only once it is wholly off the rollers, and until it is under the housing.
    r.broken=local>flatStart-r.radius||local<lip-r.w/2-.16;
  });
  chute.place();
  hillside.chute=chute;
  // Upper pond. Keep the clear water lane along the west wall for swimming
  // out, and a dry line of short jumps home with the battery.
  const pondStart=-65,depth=49,center=pondStart-depth/2;
  const dry=[
    [-110.5,-67.8],[-112.5,-70.4],[-114,-73],
    [-114,-78.3,3.5],
    [-113.5,-83.6],[-111,-86],[-109,-88.7],
    [-109,-94.2,3.8],
    [-110.5,-99.55],[-112.5,-102.3],
    [-113,-107.8,3.7]
  ].map(([x,z,radius=1.08])=>{
    const island=radius>2;
    return {x:origin+x,z,radius,w:2*radius,d:2*radius,h:22,thickness:island?3.5:1.6,
      kind:island?'isle':'stone',noClimb:true,demo:true};
  });
  const reeds={
    floor:bed(-112,center,24,depth,18.5,'poolFloor'),
    walls:[bed(-124.6,center-5,1.2,depth-10,28,'reeds'),
      bed(-124.6,pondStart-5,1.2,10,25.5,'reeds'),bed(-99.4,center,1.2,depth,28,'reeds'),
      bed(-112,pondStart-depth-.6,26.4,1.2,28,'reeds')],
    route:dry,stones:dry.filter(s=>s.kind==='stone'),islands:dry.filter(s=>s.kind==='isle'),isle:dry.at(-1)
  };
  platforms.unshift(...dry);
  reeds.water={x:origin-112,z:center,w:24,d:depth,surface:21.9,h:18.5,
    contains:(x,z)=>Math.abs(x-(origin-112))<=12&&Math.abs(z-center)<=depth/2&&!dry.some(s=>Math.hypot(x-s.x,z-s.z)<s.radius)};
  reeds.pedestal={x:reeds.isle.x,y:22,z:reeds.isle.z-.4};
  // The first guard patrols the approach. Two reinforcements land on the
  // other islands. Both leave a walkable line on the west side of the pad.
  const chuteWave=reeds.encounter=patrolEntrance(
    {x:origin-108,y:23.5,z:pondStart-depth+1.5},
    [{home:reeds.islands[0],range:1.7,dx:-1.25,phase:0},
     {home:reeds.isle,range:1.05,dx:1.96,phase:.5,delay:.55,duration:.85},
     {home:reeds.islands[1],range:1.7,dx:1.14,phase:1,delay:1.22,duration:1.4}],
    ()=>parkSave.save(),{rearmOnPickup:true}
  );
  hillside.reeds=reeds;
  // A short gondola dismount over the meadow joins the third turn.
  // Leave the reel at the open west edge and the patrol and trail clear below.
  // Low ground under the extended span leads back to the meadow. No
  // intermediate rooftops between the chute and the pump.
  hillside.grove=bed((dockX-10-114)/2,(dockZ+17-11)/2,-114-dockX+10,dockZ+28,12,'meadow');
  // v0.47: the 4-wide strip beside the guest steps, either side of them.
  hillside.guestReturns=[bed(-112,-8.5,4,5,12,'meadow'),bed(-112,11,4,12,12,'meadow')];
  bed((dockX-10-124)/2,-16,-124-dockX+10,10,12,'meadow');
  const overlook=bed(-136.5,4.5,5,9,22,'stairs',.4);
  staff.stairs.push(overlook);
  Object.assign(overlook,{riverPart:true,base:21});

  const car=bed(-117.5,-46,5,6,22,'gondola',.5);
  Object.assign(car,{oneWay:true,goal:car.z,dwell:0,idle:0,armed:true});
  const station={seat:{x:origin-121.5,y:22,z:-53},pad:{x:car.x,z:-51,w:5,d:4,h:22},
    car,overlook,start:car.z,end:overlook.z-overlook.d/2-car.d/2,
    startX:car.x,endX:overlook.x,duration:4.5,rampTime:1.15};
  hillside.station=station;
  // A forgiving patrol on the broad meadow wing: no hunting. After a defeat it is back once
  // the player has left the area (game.js revives patrols more than 24 away).
  hillside.sentry={home:hillside.meadow,range:3.2,phase:.4,dx:2,lane:0};
  const works={site,hall:bed(58+site.dx,hallZ,14,10,PLAZA,'works'),shutter:shutters[0],entrance:corridor.entrance};
  bed(0,backEdge-3,78,6,32,'wall');
  const water={x:floor.x,z:floor.z,w:floor.w,d:floor.d,h:0,surface:0,kind:'gapWater',
    contains:(X,z)=>X-origin>wallX&&X-origin<=33&&z>=bankEdge&&z< -22&&!inCircle(X-origin,z)};
  // Pump 1 is the real Palm River pump; pump 2 (v0.58) is in Canopy Court and must be primed first.
  const valves=[{x:origin+dockX-4,y:launchY,z:dockZ+4,n:1,name:'Pump 1 · Palm River'},{x:origin+137,y:8,z:-76,n:2,name:'Pump 2 · Canopy Court'}];
  // Pump 1's feed: over the hill, down the gap's west wall, out of a spout.
  const feed={spout:{x:wallX+.1,y:9,z:-57}};
  // Keep the last span tangent to the long axis of the splashdown pool.
  const route=[[dockX+4,palm.pad.z,launchY+.12],[-136,13.5,28.38],[-134,16,26.3],[-130,19,23.25],[-126,dockZ+24,20.8],
    [-121,31,20],[-105,34,19],[-94,25,17.8],
    [-90,10,16.7],[-93,-2,16.1],[-85,-6,16],
    [-79,-5,14.35],[-77,1,13.1],[-75,8,12.5],[-69,12.6,11.4],
    [-60,14,10.4],[-56,14,9.55],[-51,14,8.65],[-48,14,8.04],[-46,14,runout.surface+.05]];
  const slide={...shortFlumePath(route.map(([x,z,y])=>[x+origin,z,y])),
    short:true,widthScale:.72,shellColor:0x009688,waterColor:0x42e2e3,
    speed:15,skimTime:1.95,ready:()=>d.pumps>=1,
    get ride(){return d.sliding?.course===this?d.sliding.s/this.length:0}};
  // Blue crosses both lower runs high, then drops round the north bank.
  // Seafoam sweeps south and straightens on the outer bay tangent.
  const lines=[
    [[-144,11,28.78],[-144,16,28.3],[-146,26,27.5],[-146,39,26.8],[-137,48,26.2],
     [-122,49,25.7],[-112,42,25.25],[-109,31,24.8],[-106,22,24.2],[-99,16,23],
     [-90,12,22],[-84,7,20],[-78,6,18],[-72,8,15],[-66,9.8,11.55],[-63,10.45,10.73],[-60,10.9,10.4]],
    [[-140,11,28.78],[-140,16,27.2],[-138,25,23.4],[-131,34,19.8],[-119,40,17.8],
     [-107,41,16.3],[-97,36,15.2],[-93,28,14.3],[-85,22,13.3],[-77,23,12.3],
     [-69,21,11.5],[-66,18.2,11.02],[-63,17.2,10.71],[-60,17.1,10.4]]
  ];
  palm.leads=staff.trays.slice(0,2).map((tray,i)=>{
    const z=bay.lanes[i*2],points=lines[i].concat([[-56,z,9.55],[-51,z,8.65],[-48,z,8.04],[-46,z,runout.surface+.05]]);
    return {...shortFlumePath(points.map(([x,z,y])=>[x+origin,z,y]),undefined,{track:192,arc:768}),
      short:true,widthScale:.60,waterColor:i?0x86f6dc:0x55cdff,shellColor:i?0x39cc96:0x267de2,
      speed:slide.speed,skimTime:slide.skimTime,ready:slide.ready,tray,
      get ride(){return d.sliding?.course===this?d.sliding.s/this.length:0}};
  });
  palm.courses=[...palm.leads,slide];
  for(const c of palm.courses){
    // The last 14 metres run side by side. Ease the chase camera into
    // the bore before entry and wait for the eye to clear the far lip.
    const start=17/c.length,end=1-14.22/c.length;
    c.cover={start,end};
    c.camAt=u=>{
      const blend=ease(clamp(Math.min((u-start)*c.length+8,(end-u)*c.length+9)/5));
      const back=.029*c.length;
      return {back:back+(2.85-back)*blend,up:2.26-.79*blend};
    };
  }
  // Flume corridor reserved in the blockout (no ride yet). Local points, tube radius 1.75.
  // Lit tunnel → under the Palm River path → over the Palm slide → round outside the berm
  // → alongside the arrival path. The over-crossing toward Canopy stays reserved.
  const flume={radius:1.75,
    tunnel:{x:-55,y:19.5,z:-8},
    under:[[-55,21,-20],[-55,19.5,-8],[-55,16.5,0],[-57,15.5,10],[-58,14.8,28],[-46,14,48],[-28,13.2,62]],
    posts:[[-55,-4.6],[-57.5,6],[-58,20],[-52,40],[-36,57]],
    alongside:[[-28,13.2,62],[-14,12.4,62.5],[-11,12,68],[-11,11.6,76],[-10,11.2,84]]};
  // The alongside run is in a closed channel, so it gets collision. Sample its centreline.
  const curve=pts=>{
    const out=[];
    for(let i=0;i<pts.length-1;i++)for(let t=0;t<1;t+=.125){
      const [a,b]=[pts[i],pts[i+1]];out.push(a.map((v,k)=>v+(b[k]-v)*t));
    }
    out.push(pts[pts.length-1]);return out;
  };
  flume.samples={under:curve(flume.under),alongside:curve(flume.alongside)};
  for(const [x,y,z] of flume.samples.alongside)if(z>53&&z<80)bed(x,z,3.4,2.2,y+flume.radius,'flume',3.4);

  const d={shop,greybox:true,land:true,origin,entryLane:arrival,bay,bayPaving,staff,platforms,westWall,eastWall,bankEdge,water,runout,wave,pools,berm,fountain,kids,reserves,bridge,npcLoop,openings,
    round:{x:CX,z:CZ,r:R,seam:SEAM},valves,flume,bank,plaza,floor,mouths,shutters,corridor,recess,
    palm,works,feed,slide,transit:null,sliding:null,washing:null,zapping:null,zap:0,hillside,sentries:[hillside.sentry,...chuteWave.guards],
    levels:LEVELS,heights:{plaza:PLAZA,bank:BANK},posts:[],tokens:[],count:0,total:0,
    pumps:0,level:0,notice:0,message:'',reject:0};
  // The cable reel, outlet and rope reuse slide-park.js's attachSupply: the reel is its
  // powered bank (installed from the start), so E takes the cable straight away.
  // attachSupply reads park.bank once; d.bank stays the gap's far-bank platform.
  // v0.47: beside the chute, straight across the flat crossing from the lift outlet (same 0.65 slack).
  const reel={x:origin-116.5,y:12,z:-23.4};
  const outlet={x:origin-116.5,y:12,z:-43.4};
  const cableLength=Math.hypot(outlet.x-reel.x,outlet.z-reel.z)+.65;
  // v0.374: one substantial rounded service pillar on the meadow wing is the representative
  // cable blocker. It stands off the reel-to-outlet line, the crossing and the patrol's lane,
  // so the crossing's range is unchanged; looping the cable round it costs real length.
  // A charged chain can reach the six-metre post. Its cap sheds the player without renewing jumps.
  const pillar=d.cablePillar={x:origin-121.5,y:12,z:-17.5,r:.9,base:12,height:6};
  shaped(-121.5,-17.5,2,2,pillar.base+pillar.height,'cablePillar',(X,Z)=>Math.hypot(X+121.5,Z+17.5)<pillar.r+.16,pillar.height+8);
  Object.assign(d,{cableFloor:12,cableLength,cablePosts:[],cableBlockers:[{x:pillar.x,z:pillar.z,r:pillar.r}],reel,bank:reel,outlet,
    installed:true,connected:false,rope:[],carrying:null,transfer:null,queuePlug:false,taut:false});
  d.battery={x:reel.x,y:12,z:reel.z};
  // The raft cable's plug is d's only while no other supply has lent Joelbot's hands.
  d.ownsPlug=()=>d.carrying==='plug'&&!d.plugFrom;
  // Its plug rests on the reel's bank beside the chute; the crossing water and the rafts
  // are never somewhere it can lie (see cableDry below, set once the chute exists).
  d.restAt={x:reel.x+1.35,z:reel.z-1.7,yaw:Math.PI*.82};
  attachSupply(d);
  d.bank=bank;
  const supplyInteract=d.interact;
  // The gondola battery reuses attachSupply's battery path through a second supply: its
  // own pedestal battery and seat, but the hands are Joelbot's, so carrying and transfer
  // are shared with d (one thing held at a time, one pickup/seat animation, which the
  // cable supply's updateSupply plays).
  const cell=d.cell=Object.create(d,{
    carrying:{get:()=>d.carrying,set:v=>{d.carrying=v}},
    transfer:{get:()=>d.transfer,set:v=>{d.transfer=v}},
    queuePlug:{get:()=>d.queuePlug,set:v=>{d.queuePlug=v}},
    notice:{get:()=>d.notice,set:v=>{d.notice=v}},
    message:{get:()=>d.message,set:v=>{d.message=v}}
  });
  // The gondola battery has no lead of its own.
  Object.assign(cell,{noCable:true,sharedHands:true,ownsPlug:()=>false});
  Object.assign(cell,{cableFloor:22,cableLength:4,cablePosts:[],cableBlockers:[],bank:station.seat,outlet:station.seat,
    battery:{...reeds.pedestal},installed:false,connected:false,rope:[],slack:4,taut:false,
    // A dropped battery stays where Joelbot stands; game.js only allows E on the ground.
    district:{drop:p=>({x:p.x,y:p.y,z:p.z})}});
  attachSupply(cell);
  let lastBatteryIsland=null;
  function batteryHome(){Object.assign(cell.battery,reeds.pedestal);d.toss=null}
  // The service nook's short cable reuses attachSupply a third time with its own reel, socket,
  // length, rope and plugged-in state. Only the hands (what Joelbot carries) and the on-screen
  // message are shared with d; d.plugFrom says which cable a held plug belongs to.
  const service=d.service=Object.create(d,{
    carrying:{get:()=>d.plugFrom==='staff'?d.carrying:null,set:v=>{d.carrying=v;d.plugFrom=v==='plug'?'staff':null}},
    // One pair of hands: the plug-in animation plays through d's transfer.
    transfer:{get:()=>d.transfer,set:v=>{d.transfer=v}},
    notice:{get:()=>d.notice,set:v=>{d.notice=v}},
    message:{get:()=>d.message,set:v=>{d.message=v}}
  });
  // Both terminals face out of the nook's back wall (+z), as the v0.252 floor pose drew them;
  // the plug rests on the floor where that pose put it, now as the cable's real end.
  Object.assign(service,{cableFloor:PLAZA,cableLength:Math.hypot(staff.socket.x-staff.reel.x,staff.socket.z-staff.reel.z)+1.4,cablePosts:[],cableBlockers:[],
    bank:staff.reel,outlet:staff.socket,battery:{...staff.reel},installed:true,connected:false,rope:[],slack:0,taut:false,queuePlug:false,
    land:true,progress:[1],sharedHands:true,bankYaw:0,outletYaw:0,ownsPlug:()=>d.carrying==='plug'&&d.plugFrom==='staff',
    restAt:{x:staff.reel.x-1.9,z:staff.reel.z+1.2,yaw:Math.PI/2+.25},
    onSeat(){d.notice=3;d.message='Switch powered · Spin it to open the staff gate';parkSave.save()}});
  attachSupply(service);
  d.plugFrom=null;
  function staffOpen(announce){
    staff.open=true;positionGrille(announce?0:1);
    if(announce){d.notice=3;d.message='Staff gate open · Backstage route to the meadow';globalThis.sound?.('heart');parkSave.save()}
  }
  function staffReset(){
    staff.open=false;positionGrille(0);
    Object.assign(service,{connected:false,rope:[],taut:false});
    if(d.plugFrom==='staff'){d.carrying=null;d.plugFrom=null}
  }
  // The switch is slide-park.js's power rocker: spin into it. Dead (no short cable plugged in) it
  // shakes yellow and says why; powered, the spin switches it on and opens the gate.
  function spinSwitch(p){
    const sw=staff.switch;
    if(Math.hypot(p.x-sw.x,p.z-sw.z)>2.35||Math.abs(p.y-sw.y)>1.2||d.carrying)return false;
    if(staff.open)return true;
    if(!service.connected){
      if(!sw.reject){sw.reject=.46;d.notice=2.5;d.message='Switch is dead · Plug the short cable into its socket';globalThis.sound?.('rail')}
      return true;
    }
    staffOpen(true);return true;
  }
  // E in the nook: the switch, the held short-cable plug, or taking the plug from its reel.
  function serviceInteract(p){
    if(d.carrying==='plug'&&d.plugFrom==='staff'){
      service.interact(p);
      return true;
    }
    if(d.carrying)return false;
    if(service.canTake(p)){
      service.interact(p);
      if(d.carrying==='plug'){d.notice=2.2;d.message='Short cable · Plug it into the switch socket'}
      return true;
    }
    return false;
  }
  let stop='entry',available=true;
  const spawns={canopy:{x:origin+54,y:21.5,z:-43},coolant:{x:origin+133+site.dx,y:20,z:-10+site.dz},works:{x:works.hall.x,y:8,z:works.hall.z},entry:{x:origin,y:PLAZA,z:74},hub:{x:origin,y:PLAZA,z:20},palm:{x:origin-70,y:PLAZA,z:-24},meadow:{x:origin-106,y:12,z:-25},outlet:{x:origin-108,y:12,z:-40},overlook:{x:station.endX,y:22,z:dockZ+3},terrace:{x:origin-112,y:22,z:-60},bank:{x:origin,y:BANK,z:bankEdge-6}};
  // Test starts seed the same state as a played checkpoint. Keep the real
  // checkpoint in memory as well, including when browser storage is disabled.
  let savedRun=null,testing=null;
  const connected={cable:true},seated={...connected,gondola:true};
  const pumped={...seated,pumps:1},trip={...pumped,repairs:{mask:63}};
  const restored={...pumped,repairs:{mask:63,cleared:true,online:true}};
  // [recovery stop, progress, optional local position, camera yaw]
  const starts={
    orange:['entry',{},[-33,40.56,-102.25],Math.PI/2],entrance:['entry',{}],plaza:['hub',{}],
    staff:['hub',{},[-87,8,1]],rafts:['meadow',{},[-116.5,12,-21.6]],
    lift:['outlet',connected,null,.52],pond:['terrace',connected],
    gondola:['terrace',seated,[-117.5,22,-52],Math.PI],
    pump:['overlook',seated,[-144,launchY,6.5],0],
    slide:['overlook',pumped,[-136,launchY,6],Math.PI],
    works:['works',pumped,null,-Math.PI/2],
    climb:['works',trip,site.point(134,8,15)],gallery:['coolant',trip,site.point(133,20,-10),Math.PI/2],
    // v0.414: the guard start sits past the crawler breach (milestone 2), beside the burst guard-room door.
    guard:['coolant',{...pumped,repairs:{mask:63,breach:true}},site.point(77,20,-11),Math.PI/2],
    control:['coolant',{...pumped,repairs:{mask:63,cleared:true}},site.point(62,20,0),-Math.PI/2],
    powered:['hub',restored,[16.5,8,41.8],Math.atan2(-3.05,-6.3)],
    canopy:['canopy',restored,null,Math.PI],
    floats:['hub',{...restored,pumps:2},[5,8,SEAM+6]],bank:['bank',{...restored,pumps:2}]
  };
  d.inPlaza=p=>inHub(p.x-origin,p.z)||inRecess(p.x-origin,p.z);
  d.aboard=(p,b)=>(b.contains?b.contains(p.x,p.z):b.radius?Math.hypot(p.x-b.x,p.z-b.z)<b.radius+.16:Math.abs(p.x-b.x)<b.w/2+.16&&Math.abs(p.z-b.z)<b.d/2+.16)&&
    Math.abs(p.y-(b.topAt?b.topAt(p.x,p.z):b.h))<.012&&p.vy===0;
  pumpGallery(d,bed);
  // Flush wall exits use the same ladder movement as Works. A swim jump
  // peaks below the bank lip. Only the plaza rungs reach the dry floor.
  d.plazaReturn={x:origin,z:SEAM,rungOffset:-.12,nx:0,nz:-1,half:1,y0:0,y1:PLAZA};
  d.bankClimb={x:origin+8,z:bankEdge+.14,rungOffset:.26,nx:0,nz:1,half:1,y0:6.85,y1:BANK};
  d.ladders.push(d.plazaReturn,d.bankClimb);
  // The shutter still requires stage-one water to reach its threshold.
  Object.defineProperty(d,'turbineOn',{get:()=>d.pumps>=1&&d.level>=LEVELS[1]-.01});
  // One writer for both launch and stair colliders; a live clearance keeps them shut until it finishes.
  palm.lockGates=()=>{
    palm.gate.broken=d.pumps<1||palm.clear.active?undefined:true;
    if(staff.stairGate)staff.stairGate.broken=palm.gate.broken;
  };
  function settle(level){
    d.level=level;water.surface=level;
    palm.lockGates();
    works.shutter.broken=d.turbineOn?true:undefined;
  }
  // Keep the intermediate Works level until Pump 2.
  d.target=()=>d.pumps===1&&works.online?(works.shot>3.25?LEVELS[1]:3.75):LEVELS[d.pumps];
  function snapshot(){return JSON.stringify({stop,tutorial:stop==='entry'&&yard?.mask!=null?{mask:yard.mask,entered:yard.entered}:undefined,openingComplete:openingComplete||undefined,plazaDefeats:evac.mask??(d.opening?.playing?0:undefined),canyonGate:d.canyon.open,canyonVisited:d.canyon.visited,repairs:works.snapshot(),pumps:d.pumps,cable:d.connected,gondola:cell.installed,pond:chuteWave.snapshot(),staffCable:service.connected,staffGate:staff.open,canopy:{open:canopy.open,mask:canopy.mask,intros:canopy.intros||undefined}})}
  // Allocate once, alongside the map's other real combat actors. The home
  // rectangle bounds pursuit only. It is not another floor or collider.
  // Absence of a mask means legacy progress or a practice start. A zero
  // mask is the interrupted opening, never an automatic crowd unlock.
  const evac=d.evac={
    mask:null,exit:0,age:null,
    get pending(){return this.mask!=null&&this.mask!==63},
    get offline(){return this.mask!=null},
    restore(mask){
      this.mask=Number.isInteger(mask)&&mask>=0&&mask<=63?mask:null;
      this.age=null;this.exit=0;doors(!this.pending);
    },
    defeated(bit){
      if(!this.pending||(this.mask&bit))return;
      this.mask|=bit;
      if(!this.pending){
        this.age=0;this.exit=3.8;d.message='Plaza clear · Guests are coming back';d.notice=3;
      }
      parkSave.save();
    }
  };
  const homeRing={x:origin,y:8,h:8,z:46.71,w:12,d:13};
  d.starters=[[-1.95,-3.38],[1.95,-3.38],[-4,0],[4,0],[-2.68,3.12],[2.68,3.12]].map(([dx,lane],i)=>({
    home:homeRing,dx,lane,kind:['basic','spring','basic','helmet','spring','basic'][i],bit:1<<i,onDefeat:()=>evac.defeated(1<<i),starter:true,hunts:true,range:.35,phase:0,
    dead:true,defeatedAt:-100,delay:[0,1.6,3.3,5,6.7,8.4][i]
  }));
  d.sentries.push(...d.starters);
  d.tutorial=tutorial;
  const yard=tutorial&&(tutorial.arenaControl=tutorialArena(d,tutorial));
  if(yard){
    Object.defineProperty(tutorial.gate,'broken',{get:()=>yard.clear});
    d.tokens=tutorial.coins.map(c=>({...c,park:true,tutorial:true}));
    d.total=d.tokens.length;
  }
  let freshEntry=false,openingComplete=false;
  const parkSave=d.parkSave={
    get testing(){return testing},
    finishOpening(){
      if(testing||openingComplete)return;
      openingComplete=true;evac.restore(0);
      if(stop==='entry')stop='hub';
      this.save();
    },
    skip(id){
      if(!Object.hasOwn(starts,id))return;
      if(!testing)savedRun=snapshot();
      const retry=id==='orange'&&testing==='orange';
      const retryOpen=retry&&d.canyon.open,retrySeen=retry&&d.canyon.visited;
      testing=id;
      const [stop,state]=starts[id];
      this.load(JSON.stringify({stop,pumps:0,canyonGate:retryOpen,canyonVisited:retrySeen,...state}));
    },
    resumeSave(){
      if(!testing)return;
      testing=null;this.load(savedRun);savedRun=null;
    },
    load(raw){
      if(raw===undefined)try{raw=localStorage.getItem(key)}catch{available=false;return}
      lastBatteryIsland=null;
      freshEntry=raw==null&&!testing;yard?.restore(freshEntry?0:null);openingComplete=false;evac.restore(null);
      chuteWave.restore();
      d.canyon.restore(false);works.restore();stop='entry';d.pumps=0;unplug();cell.installed=false;batteryHome();staffReset();canopyReset();
      // Earlier selector checkpoints stored a bare string.
      if(raw==='hub'||raw==='entry')stop=raw;
      else{
        let s;try{s=JSON.parse(raw)}catch{s=null}
        if(s&&spawns[s.stop]&&[0,1,2].includes(s.pumps)&&!(s.stop==='bank'&&s.pumps<2)){
          evac.restore(s.plazaDefeats);openingComplete=s.openingComplete===true||evac.offline;stop=s.stop;d.pumps=s.pumps;palm.clear.cancel();d.canyon.restore(s.canyonGate,s.canyonVisited);
          if(!testing&&!openingComplete&&stop==='entry'&&!d.pumps&&!s.cable&&!s.staffGate&&!s.gondola)
            yard?.restore(s.tutorial?.mask,s.tutorial?.entered);
          if(d.pumps)works.restore(s.repairs);
          else{
            // A pre-Palm save can also record the original pump layout.
            if(Number.isInteger(s.repairs?.mask))works.restore({mask:s.repairs.mask});
            if(stop==='works')stop='hub';
          }
          if(stop==='coolant'&&!works.tripped)stop=d.pumps?'works':'hub';
          // v0.28 saves stored a fitted battery; it powered the same lift the cable powers now.
          if(s.cable===true||s.battery===true){d.connected=true;d.restoreCable()}
          // The gondola battery sits above the cable-powered lift, so it needs the cable too.
          if(d.connected&&s.gondola===true)cell.installed=true;
          chuteWave.restore(s.pond,cell.installed);
          // The terrace and the outlet bank are only reachable by the powered route.
          if(stop==='overlook'&&!cell.installed)stop=d.connected?'terrace':'meadow';
          if((stop==='terrace'||stop==='outlet')&&!d.connected)stop='meadow';
          // v0.46 staff gate. Saves from before it that are already backstage or further (a
          // backstage checkpoint, a pump, the lift cable or the battery) get it open, so nobody is
          // locked out of progress they made; earlier saves meet the service-nook puzzle.
          const beyond=['meadow','outlet','terrace','overlook','bank'].includes(stop)||d.pumps>0||d.connected||cell.installed;
          if(s.staffCable===true||beyond)service.connected=true;
          if(s.staffGate===true||beyond)staffOpen(false);
          // v0.58 Canopy Court: only reachable once Filter Works is restored. A Pump 2 save (the old
          // plaza test valve, or the real one) has Canopy done: sluice open, basin full.
          if(stop==='canopy'&&!works.online)stop='hub';
          const saved=s.canopy?.mask;
          restoreOutlets(d.pumps>=2||s.canopy?.open===true?7:Number.isInteger(saved)&&saved>=0&&saved<=7?saved:0,s.canopy?.intros);
        }
      }
      settle(d.target());canopySettle();
    },
    save(){if(testing)return;try{localStorage.setItem(key,snapshot())}catch{available=false}},
    mark(id){if(stop!==id){stop=id;this.save()}},
    tick(p){
      if(p.vy!==0)return;
      if(stop!=='hub'&&p.y===PLAZA&&d.inPlaza(p))this.mark('hub');
      if(d.aboard(p,palm.deck))this.mark('palm');
      if(staff.open&&((d.aboard(p,hillside.meadow)&&!guestWing(p.x-origin,p.z))||d.aboard(p,hillside.near)))this.mark('meadow');
      if(d.connected&&d.aboard(p,hillside.far))this.mark('outlet');
      if(d.connected&&d.aboard(p,hillside.terrace))this.mark('terrace');
      if(cell.installed&&(d.aboard(p,overlook)||d.aboard(p,staff.stationDeck)))this.mark('overlook');
      if(works.tripped&&d.aboard(p,works.deck))this.mark('coolant');
      if(d.turbineOn&&d.aboard(p,works.hall))this.mark('works');
      if(d.pumps===2&&d.aboard(p,bank))this.mark('bank');
      if(works.online&&d.aboard(p,canopy.deck))this.mark('canopy');
    },
    get stop(){return stop},
    get label(){return {canopy:'Canopy Court',coolant:'Coolant gallery',works:'Filter Works',entry:'Greybox entrance',hub:'Greybox plaza',palm:'Greybox Palm River',meadow:'Greybox chute meadow',outlet:'Greybox chute far bank',overlook:'Greybox pump deck',terrace:'Greybox upper terrace',bank:'Greybox far bank'}[stop]+(available?'':' · Session only')}
  };
  // A cable in hand or lying loose is never saved: a reset or reload reels it back to its
  // resting plug, and a half-finished plug-in is cancelled. A seated cable stays plugged.
  function unplug(){
    // A checkpoint can put a wrapped lead away without another solver tick.
    Object.assign(d,{connected:false,rope:[],wraps:[],loose:null,lastDry:null,slack:cableLength,
      carrying:null,transfer:null,queuePlug:false,taut:false});
  }
  function reelIn(){
    if(d.plugFrom==='staff'){d.carrying=null;d.plugFrom=null}
    if(!service.connected)service.rope=[];
    if(d.carrying==='battery'||d.toss)batteryHome();
    if(!d.connected)unplug();else{d.carrying=d.transfer=null}
  }
  function parkLift(){
    car.x=stop==='overlook'?station.endX:station.startX;
    car.z=car.goal=stop==='overlook'?station.end:station.start;
    car.elapsed=car.dwell=car.idle=0;car.armed=true;car.passenger=false;
    lift.h=lift.goal=lift.low;lift.dwell=lift.idle=0;lift.armed=true}
  d.clear=()=>{yard?.restore(0);d.count=0;for(const c of d.tokens)c.taken=false;evac.restore(null);freshEntry=true;openingComplete=false;palm.raft=null;palm.clear.cancel();palm.queue.reset();d.canyon.restore(false);canopyReset();chuteWave.restore();works.restore();stop='entry';d.pumps=0;unplug();cell.installed=false;batteryHome();staffReset();d.notice=d.zap=0;d.sliding=d.washing=d.zapping=d.transit=null;settle(0);parkLift();parkSave.save()};
  d.placeTestStart=p=>{
    const [,,position,yaw=0]=starts[testing];
    if(position){const [x,y,z]=position;Object.assign(p,{x:origin+x,y,z})}
    return yaw;
  };
  d.reset=function(p,active){
    d.canyon.resetLocation();
    evac.restore(evac.mask);
    lastBatteryIsland=null;
    palm.raft=null;palm.clear.cancel();palm.queue.reset();palm.dispatch?.reset();works.release();chuteWave.settle();
    this.active=active;d.pumps=Math.min(d.pumps,2);settle(d.target());d.notice=d.zap=d.shutterFlash=0;d.sliding=d.washing=d.zapping=d.transit=null;reelIn();parkLift();
    d.opening=null;
    if(active){
      Object.assign(p,spawns[stop]);
      if(yard?.active&&stop==='entry'){
        yard.reset();
        Object.assign(p,yard.entered?{x:origin+79,y:8,z:109}:tutorial.spawn);
      }else if((freshEntry||yard?.clear)&&!openingComplete&&!testing&&stop==='entry'){
        p.z=86;
        d.opening={armed:true,age:0,weight:0};
      }
      freshEntry=false;
    }
  };
  // Pumps fill in order. Pump 2 before pump 1 is refused with a readable message.
  d.pump=n=>{
    if(n<=d.pumps)return false;
    if(n===1&&(!d.connected||!cell.installed)){
      d.notice=2;d.message=d.connected?'Power the gondola with the reed battery':'Connect the lift cable first';return false;
    }
    if(n===2&&d.pumps<1){d.reject=1.2;d.notice=2;d.message='Pump 1 at Palm River first';return false}
    if(n===2&&canopy.fill<1){d.reject=1.2;d.notice=2.4;d.message=canopy.open?'Pump 2 priming · Wait for the river to fill':'Pump 2 dry · Clear the culvert jam in Canopy Court';return false}
    d.pumps=n;d.notice=3;
    d.message=n===1?'Pump 1 on · Slide running · Gap part-filling':'Pump 2 on · Gap filling · West shortcut to the water';
    if(n===1){palm.clear.start();palm.queue?.stage()}
    palm.lockGates();
    globalThis.sound?.('heart');parkSave.save();return true;
  };
  function useValve(p){
    const v=valves.find(v=>Math.hypot(p.x-v.x,p.z-v.z)<2.4&&Math.abs(p.y-v.y)<1.2);
    if(v)d.pump(v.n);
  }
  const near=(p,o,r)=>Math.hypot(p.x-o.x,p.z-o.z)<r&&Math.abs(p.y-o.y)<1.2;
  // E: the shared supply first (take the cable, plug it in, or let it reel back), then
  // the pump valves.
  d.interact=p=>{
    if(d.toss||works.shot)return;
    if(works.interact(p)||serviceInteract(p))return;
    // The gondola battery first: seat or set it down while held, or pick it up.
    if(d.carrying==='battery'||!cell.installed&&!d.carrying&&Math.hypot(p.x-cell.battery.x,p.z-cell.battery.z)<1.96&&Math.abs(p.y-cell.battery.y)<.55){
      const seated=cell.installed,wasCarryingBattery=d.carrying==='battery';
      cell.interact(p);
      if(!wasCarryingBattery&&d.carrying==='battery'&&chuteWave.release())globalThis.sound?.('rail');
      if(cell.installed&&!seated){d.notice=3;d.message='Battery seated · Gondola powered';parkSave.save()}
      return;
    }
    const was=[d.carrying,d.connected,d.notice,d.transfer];
    supplyInteract(p);
    if(d.carrying===was[0]&&d.connected===was[1]&&d.notice===was[2]&&d.transfer===was[3])useValve(p);
  };
  // Power and the save wait for the pins to seat at the end of the plug-in animation.
  d.onSeat=()=>{d.notice=3;d.message='Cable plugged in · Lift powered';parkSave.save()};
  d.spin=p=>{if(!d.canyon.spin(p)&&!works.spin(p)&&!spinSwitch(p))useValve(p)};
  {
    const raftLimit=d.limitCable;
    d.limitCable=(p,dt)=>works.held?works.held.limitCable(p,dt):d.plugFrom==='staff'?service.limitCable(p,dt):raftLimit(p,dt);
  }
  const inside=(w,p)=>(w.contains?w.contains(p.x,p.z):Math.abs(p.x-w.x)<=w.w/2&&Math.abs(p.z-w.z)<=w.d/2)&&p.y>=w.h-.001;
  const mix=(a,b,t)=>a+(b-a)*t;
  const ch=hillside.chute;
  const crossingWater={
    x:origin+(ch.flat.x0+ch.flat.x1)/2,z:(ch.z0+ch.z1)/2,
    w:ch.flat.x1-ch.flat.x0,d:ch.z1-ch.z0,h:hillside.chuteBed.h,surface:ch.surface
  };
  d.waterAt=p=>tutorial?.pools.find(b=>b.contains(p.x,p.z))??(water.surface>.05&&inside(water,p)?water:inside(runout,p)?runout:inside(wave,p)?wave:inside(reeds.water,p)?reeds.water:inside(crossingWater,p)?crossingWater:null);
  // v0.374: reeling a dropped lead from partway along it needs a clear reach at hand height,
  // so nothing solid (a wall, a fence, a terminal) stands between Joelbot and that point.
  d.cableReach=(p,q)=>{
    const y=p.y+.5,pad=Math.hypot(q.x-p.x,q.z-p.z)+.5;
    const near=platforms.filter(b=>!b.broken&&b.h>y&&b.h-b.thickness<y&&
      Math.abs(b.x-p.x)<(b.w||0)/2+pad&&Math.abs(b.z-p.z)<(b.d||0)/2+pad);
    for(let i=1;i<=8;i++){
      const x=p.x+(q.x-p.x)*i/8,z=p.z+(q.z-p.z)*i/8;
      if(near.some(b=>b.contains?b.contains(x,z):b.radius?Math.hypot(x-b.x,z-b.z)<b.radius:Math.abs(x-b.x)<b.w/2&&Math.abs(z-b.z)<b.d/2))return false;
    }
    return true;
  };
  // The raft cable can only lie on the banks: never on the crossing water or a raft over it.
  d.cableDry=q=>!(Math.abs(q.x-crossingWater.x)<=crossingWater.w/2+.35&&Math.abs(q.z-crossingWater.z)<=crossingWater.d/2+.35);
  function cableInWater(p){
    return d.carrying==='plug'&&!d.plugFrom&&inside(crossingWater,p)&&
      p.y<ch.surface&&!ch.rafts.some(r=>r.loaded&&!r.broken&&d.aboard(p,r));
  }
  function wash(p,dt){
    if(!d.washing){
      d.washing={x:p.x,y:p.y,z:p.z,t:0,water:crossingWater};
      // The plug pulls back to the last bank Joelbot carried it on; the rescue is unchanged.
      d.dropCable(p,true);d.transfer=null;d.taut=false;
      d.notice=2.3;d.message='Zap! Cable dropped back on the bank';
      globalThis.sound?.('splash');
    }
    const w=d.washing,previous=w.t;
    w.t+=dt;
    ch.clock+=dt;ch.place(dt);
    if(previous<.18&&w.t>=.18)globalThis.sound?.('slam');
    const u=clamp((w.t-.18)/.72);
    p.x=mix(w.x,reel.x,ease(u));p.z=mix(w.z,reel.z-1.45,ease(u));
    p.y=mix(w.y,ch.top,u)+2.55*4*u*(1-u);
    if(u===1)d.washing=null;
    return 'rescue';
  }
  // Measure distance to the edge, then aim far enough inside to land safely.
  const inReeds=p=>reeds.water.contains(p.x,p.z)&&p.y<reeds.water.surface+.05;
  function closestDry(p){
    const terrace=hillside.terrace,edge=terrace.z-terrace.d/2;
    const x=Math.max(terrace.x-terrace.w/2+1,Math.min(terrace.x+terrace.w/2-1,p.x));
    let best={x,z:edge+1.15},gap=Math.hypot(x-p.x,edge-p.z);
    for(const s of dry){
      const dx=p.x-s.x,dz=p.z-s.z,dist=Math.hypot(dx,dz);
      if(dist-s.radius>=gap)continue;
      const k=(s.radius-1)/Math.max(.01,dist);
      best={x:s.x+k*dx,z:s.z+k*dz};gap=dist-s.radius;
    }
    return best;
  }
  function tossBattery(dt){
    const t=d.toss;if(!t)return;
    t.age+=dt;
    const b=cell.battery,h=t.target,low=reeds.water.surface-.77;
    if(t.age<.18){
      b.y=mix(t.y,low,ease(t.age/.18));b.x=t.x;b.z=t.z;
    }else if(t.age<.52){
      b.x=t.x+.105*Math.sin(t.age*104);b.z=t.z+.08*Math.sin(t.age*86);
      b.y=low+.07*Math.sin(t.age*96);
    }else{
      const u=clamp((t.age-.52)/.82);
      b.x=mix(t.x,h.x,ease(u));b.z=mix(t.z,h.z,ease(u));
      b.y=mix(low,h.y,u)+4.7*4*u*(1-u);
      if(u===1){Object.assign(b,h);d.toss=null}
    }
    d.zap=ease((t.age-.1)/.1)*ease((.82-t.age)/.36);
  }
  function zap(p,dt){
    if(!d.zapping){
      d.zapping={t:0,x:p.x,y:p.y,z:p.z,to:closestDry(p)};
      const island=lastBatteryIsland;
      const target=!island||island===reeds.isle?reeds.pedestal:{x:island.x,y:island.h,z:island.z};
      d.toss={x:p.x,y:p.y+.32,z:p.z,age:0,target};
      d.carrying=d.transfer=null;d.notice=2.3;d.message='Zap! Battery returning · Keep it dry';
      globalThis.sound?.('splash');
    }
    const z=d.zapping;
    if(z.t<.18&&z.t+dt>=.18)globalThis.sound?.('slam');
    z.t+=dt;tossBattery(dt);
    const u=clamp((z.t-.18)/.72);
    p.x=mix(z.x,z.to.x,ease(u));p.z=mix(z.z,z.to.z,ease(u));
    p.y=mix(z.y,hillside.terrace.h,u)+2.55*4*u*(1-u);
    if(u===1)d.zapping=null;
    return 'rescue';
  }
  // Horizontal lift. Board from a grounded stance. The cabin stays
  // at arrival until the passenger leaves. An empty cabin can be called from either bank.
  // Integrate near-constant acceleration, rounding off the first and
  // last 20% so there is no sudden kick at departure or cruise speed.
  // Units are seconds at cruise speed. Mirror the ramp for braking.
  function cabinDistance(t,ramp){
    if(t>=ramp)return t-ramp/2;
    const edge=.20*ramp,accel=1/(ramp-edge);
    const u=Math.min(t,ramp-t);
    const d=u<edge?accel*u*u*u/(6*edge):accel*(u*(u-edge)/2+edge*edge/6);
    return t<=ramp/2?d:t-ramp/2+d;
  }
  function moveCabin(p,dt){
    if(!cell.installed||!d.connected)return;
    const {start,end,duration,rampTime}=station;
    const far=d.aboard(p,hillside.terrace),home=d.aboard(p,overlook);
    const aboard=d.aboard(p,car)&&!far&&!home;
    if(aboard){car.idle=0;car.dwell+=dt}
    else{car.dwell=0;car.idle+=dt;if(car.idle>.25&&car.z===car.goal)car.armed=true}
    if(car.z===car.goal){
      car.elapsed=0;
      if(aboard&&car.armed&&car.dwell>.65){
        car.goal=car.z===start?end:start;car.armed=false;globalThis.sound?.('rail');
      }else if(!aboard&&car.idle>2){
        if(far)car.goal=start;
        if(home)car.goal=end;
      }
    }
    const before=car.z,beforeX=car.x;
    if(before!==car.goal){
      car.elapsed=Math.min(duration,car.elapsed+dt);
      const t=Math.min(car.elapsed,duration-car.elapsed);
      const fraction=cabinDistance(t,rampTime)/(duration-rampTime);
      const from=car.goal===end?start:end;
      car.z=car.elapsed<=duration/2?from+(car.goal-from)*fraction:car.goal+(from-car.goal)*fraction;
      car.x=station.startX+(station.endX-station.startX)*(car.z-start)/(end-start);
    }
    // Preserve takeoff momentum over the car, never steer a fall back onto it.
    car.passenger=aboard||(car.passenger&&p.y>car.h&&Math.abs(p.x-beforeX)<car.w/2&&Math.abs(p.z-before)<car.d/2);
    if(car.passenger){p.x+=car.x-beforeX;p.z+=car.z-before}
  }
  // Summit Slide. The two open legs meet C at its actual terminal
  // sections. All coordinates below are local to Splash Heights.
  const bowl=summitBowl(origin);
  const LA=[],LB=[];
  {
    const A=(x,z,y,t)=>LA.push([x,z,y,t]),B=(x,z,y,t)=>LB.push([x,z,y,t]);
    // Leg A. Summit deck west into a double helix (two descending turns east of Battery Pond).
    A(-36.5,-102.25,40.75,'o');A(-44,-101.8,40.9,'o');A(-52,-100.2,40.3,'o');
    for(let k=0;k<=17;k++){const f=k/17,a=(-90-765*f)*Math.PI/180;A(-62+7.5*Math.cos(a),-92+7.5*Math.sin(a),39.4-15.9*f,'o')}
    // Down into the reed-pool block: a lit tunnel under Battery Pond's floor and the gondola terrace, out of the west face.
    A(-74,-91,21,'o');A(-84,-85,17.5,'o');A(-94,-80.5,14,'t');A(-103,-76,12.3,'t');A(-111,-70,12.2,'t');A(-117,-62,12.4,'t');A(-123,-54,12.8,'t');
    // Netted swing west, the long loop round Pump 1, then a low tube under the teal slide.
    A(-130,-47,13.2,'n');A(-140,-43,13.3,'n');A(-151,-36,13.2,'o');A(-157,-23,13.1,'o');A(-158.5,-6,13,'o');
    A(-158,9,12.9,'u');A(-148,20,12.9,'u');A(-136,24.5,12.9,'u');A(-126,23,13,'u');A(-117,17.5,13.4,'b');
    // Jet climb over the teal slide's return leg and the hub's west wall.
    A(-109,11,15.6,'b');A(-101,4,19.4,'b');A(-93,-3,22.4,'b');A(-85,-9,24.8,'b');A(-76,-14,26.4,'b');A(-66,-18.5,29,'b');
    // Long descending arc under the final flyover. Ease into the
    // tangent without a level shelf or a last-minute drop at the rim.
    A(-57,-21.5,31.2,'o');A(-46,-24,33.2,'o');A(-36,-28,34.2,'o');
    const inlet=bowl.inlet,exit=bowl.exit;
    // Stay high past the crest, then descend through the portal. The
    // inlet slope also has a Z component on the tilted mount.
    const ix=inlet.x-origin,run=ix+36;
    const tangent=bowl.feedGrade;
    const startSlope=-.46;
    for(const x of [-29,-24,-19,-14,-10,-7,-4,ix-1.5,ix]){
      const t=(x+36)/run;
      const z=-28+(inlet.z+28)*t*t*(3-2*t)
        +run*t*(1-t)*(startSlope*(1-t)-tangent.z*t);
      const y=34.2+t**3*((inlet.y-34.2)*(4-3*t)+run*tangent.y*(t-1));
      A(x,z,y,'o');
    }
    // One broad valley. Carry the tube grade into the open trough,
    // putting the low point over the pool beyond the guest path.
    const lowAt=9.5;
    let distance=0,bx=exit.x-origin,bz=exit.z;
    function valley(x,z,tag='o'){
      distance+=Math.hypot(x-bx,z-bz);
      bx=x;bz=z;
      const up=Math.max(0,distance-22);
      B(x,z,exit.y+bowl.exitGrade*distance*(1-distance/(2*lowAt))+.012*up*up,tag);
    }
    valley(bx,bz);
    for(const step of [1.55,3.1]){
      valley(exit.x-origin+step*Math.sin(bowl.exitFace),exit.z+step*Math.cos(bowl.exitFace));
    }
    valley(28.58,-19.1);valley(29.84,-17.11);valley(31.6,-15.2);
    valley(34,-13.5);valley(36.7,-12.1);valley(39.4,-11.08);
    // Start turning under the bridge. Carry the climb around the bend
    // and move the second jet run up the rising side of the new crest.
    valley(42,-10.4,'b');valley(44.9,-9.93,'b');valley(47.5,-9.94,'b');
    B(50.7,-10.52,16.12,'b');B(54.5,-12.05,20.12,'b');
    B(58,-14.9,25.55,'b');B(60.85,-19.5,31.55,'o');
    B(62.7,-25,37.35,'o');B(63.5,-31,42.95,'b');B(63,-38,48.45,'b');
    B(60.5,-45,53.15,'b');B(56,-51,56.05,'b');B(49,-56,57,'o');
    // Sweep continuously from the crest to the launch. Allow the
    // descent to unwind before the kick without a sideways dogleg.
    B(41,-57.6,55.35,'o');B(33.5,-55.95,51.72,'o');B(26.7,-52.35,47.12,'o');
    B(20.7,-47.45,41.5,'o');B(15.8,-41.6,35.18,'o');B(12.35,-34.7,28.84,'o');
    B(10.65,-26.75,23.35,'o');B(10.15,-18,19.25,'o');B(9.6,-9,16.4,'o');
    B(8,-2,15,'o');
    B(5,3.4,15.4,'b');B(2.8,5.7,16.2,'b');B(.5,7.6,17.4,'b');
  }
  const orangeLeg=(CP,leg)=>{
    let len=0;for(let i=1;i<CP.length;i++)len+=Math.hypot(CP[i][0]-CP[i-1][0],CP[i][1]-CP[i-1][1],CP[i][2]-CP[i-1][2]);
    const n=CP.length-1,o={...shortFlumePath(CP.map(([x,z,y])=>[origin+x,z,y]),undefined,{arc:n*Math.ceil(len*4/n),track:Math.ceil(len*1.5)}),
      short:true,orange:true,shellColor:0xff7919,ready:()=>!evac.offline||canopy.hydro.wheel.speed>.002,leg,get ride(){return d.sliding?.orange&&d.sliding.leg===leg?d.sliding.s/this.length:0}};
    // Spans [s0,s1,tag] from the control tags.
    const spans=[];for(let i=0;i<n;){let j=i;while(j<n&&CP[j][3]===CP[i][3])j++;spans.push([o.sAtControl(i),o.sAtControl(j),CP[i][3]]);i=j}
    o.spans=spans;o.tagAt=s=>{for(const [a,b,t] of spans)if(s>=a&&s<=b)return t;return 'o'};
    // Camera inside tubes: a shorter, lower boom so it stays in the bore (eased over 4 units at the ends).
    const enclosed=spans.filter(([,,t])=>t==='t'||t==='u');
    // Positive yaw bends toward the positive profile offset, so lift
    // the opposite rail. Average over several metres to ease into turns.
    // Keep the round bores, the two bowl seams and the launch tip level.
    const {track,length}=o,step=length/(track.length-1),sample=o.path;
    const ease=x=>{const t=clamp(x);return t*t*(3-2*t)};
    const banks=track.map((q,i)=>{
      const s=i*step;
      let weight=ease((s-(leg==='b'?9.5:1))/6)*ease((length-s-(leg==='a'?13.5:3))/6);
      for(const [a,b] of enclosed)weight*=ease(Math.max(a-s,s-b)/5);
      const a=track[Math.max(0,i-9)],b=track[Math.min(track.length-1,i+9)];
      const turn=Math.atan2(b.x-q.x,b.z-q.z)-Math.atan2(q.x-a.x,q.z-a.z);
      return -.86*weight*Math.tanh(3.5*Math.sin(turn));
    });
    // Palm River. The two marked limits are measured from the Summit
    // launch, just inside the first hoop and partway up the jet climb.
    if(spans.some(([,,tag])=>tag==='u')){
      const begin=281.45,finish=337.5;
      const ramp=x=>{const t=clamp(x);return t*t*t*(10+t*(6*t-15))};
      // Integrate a smoothstep rate over each end fifth. Both rate
      // and acceleration vanish at the level ends and the 40° crown.
      const shoulder=x=>{
        const t=clamp(x),u=5*Math.min(t,1-t);
        if(u>=1)return (t-.1)/.8;
        const f=.25*u*u*u*(1-.5*u);
        return t>.5 ? 1-f : f;
      };
      o.rollAt=s=>-40*Math.PI/180*shoulder((s-begin)/(308.75-begin))*shoulder((finish-s)/(finish-312.55));
      for(let i=0;i<track.length;i++){
        const roll=o.rollAt(i*step);
        if(roll)track[i].roll=roll;
      }
      // Settle the rider before the bank and release after the climb eases out.
      o.brace=s=>ramp((s-begin+5)/5)*ramp((finish+4-s)/4);
      // Rigid rotation keeps the floor, water and rim spacing constant.
      o.section=(p,x,h)=>{
        // Retain the jet climb's existing crossfall even for infinitesimal roll.
        h+=.26*x*p.bank;
        const c=Math.cos(p.roll),sn=Math.sin(p.roll),side=x*c-h*sn;
        return [p.x+side*Math.cos(p.face),p.y+x*sn+h*c,p.z-side*Math.sin(p.face)];
      };
    }
    // Use the same interpolated crossfall for the mesh, seat and water.
    for(let i=0;i<track.length;i++)track[i].bank=banks[i];
    o.path=u=>{
      const q=sample(u),k=clamp(u)*(track.length-1),i=Math.min(track.length-2,Math.floor(k));
      if(o.rollAt)q.roll=o.rollAt(k*step);
      q.bank=banks[i]+(banks[i+1]-banks[i])*(k-i);
      return q;
    };
    o.camAt=u=>{const s=u*o.length;let w=0;for(const [a,b] of enclosed)w=Math.max(w,Math.min(1,(s-a+4)/4,(b-s+4)/4));w=Math.max(0,w);return {back:4-1.4*w,up:2.26-1.2*w}};
    // Low tube spans beside paths are solid outside, so nobody walks into the trough (the top is the tube's crown).
    o.shells=enclosed.filter(([a,b,t])=>t==='u').map(([a,b])=>{
      const pts=[];
      for(let s=a;s<=b;s+=1){
        const q=o.path(s/o.length);
        if(q.roll){const [x,,z]=o.section(q,0,.8);q.x=x;q.z=z}
        pts.push(q);
      }
      let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,hi=-1e9,lo=1e9;for(const q of pts){x0=Math.min(x0,q.x-origin);x1=Math.max(x1,q.x-origin);z0=Math.min(z0,q.z);z1=Math.max(z1,q.z);hi=Math.max(hi,q.y);lo=Math.min(lo,q.y)}
      const sh=shaped((x0+x1)/2,(z0+z1)/2,x1-x0+6,z1-z0+6,hi+3.4,'orangeShell',(x,z)=>pts.some(q=>Math.hypot(q.x-origin-x,q.z-z)<2.5),hi+3.4-lo+2);
      sh.orangeShell=true;return sh});
    return o;
  };
  const orange=d.orange=orangeLeg(LA,'a');orange.next=orangeLeg(LB,'b');
  {
    const c=bowl.course,contour=[],height=c.base+6.76;
    const append=(u,v,y=c.floor(u,v)-.10,a=Math.atan2(u,v))=>contour.push([u,v,y,a]);
    const end=c.cu-.18;
    for(let i=0;i<=48;i++){
      const a=i*Math.PI/48,v=c.tangentRadius-(c.rim-c.tangentRadius)*Math.cos(a);
      append(end-1.45*Math.sin(a)**2,v,c.floor(end,c.inner)-.10+2.05*Math.sin(a),-.762+.23*i/48);
    }
    for(let i=1;i<=22;i++)append(end*(1-i/22),c.rim,c.base+3.34,-.532*(1-i/22));
    for(let i=1;i<=112;i++){
      const a=(2*Math.PI+c.cut)*i/112;
      append(c.rim*Math.sin(a),c.rim*Math.cos(a));
    }
    const start=Math.atan2(c.rim*Math.cos(c.cut)-c.cv,c.rim*Math.sin(c.cut)-c.cu);
    for(let i=1;i<=12;i++){
      const a=start+(Math.PI/2-start)*i/12;
      append(c.cu+c.turn*Math.cos(a),c.cv+c.turn*Math.sin(a),undefined,c.cut+(-.78-c.cut)*i/12);
    }
    // Net from the actual return, sleeve and circular lip to one curved crown.
    // The non-circular inlet fans into its own sector before meeting the cap.
    const roof=[],uv=[],faces=[],rings=16,n=contour.length;
    const add=(u,v,h,e)=>{
      roof.push(bowl.world(c.point(u,v,h)));
      uv.push(u*e,v*e);
    };
    for(let j=0;j<rings;j++){
      const t=j*Math.PI/(2*rings),r=c.rim*Math.cos(t);
      const f=Math.min(1,(c.rim-r)/3.2),blend=f*(2-f);
      for(let i=0;i<n;i++){
        const [x,z,h,a]=contour[i];
        const u=r*Math.sin(a),v=r*Math.cos(a);
        // Pull the extra fabric back into the circle at the shoulder.
        const du=(x-c.rim*Math.sin(a))*(1-blend),dv=(z-c.rim*Math.cos(a))*(1-blend);
        const rise=Math.sin(t)*Math.sqrt(1+Math.cos(t)**2*.71);
        add(u+du,v+dv,height-(height-h)*(1-rise),1+.15*(1-Math.sin(t))**2);
        const k=j*n+i,l=j*n+(i+1)%n;
        if(j<rings-1)faces.push(k,l,k+n,l,l+n,k+n);
        else faces.push(k,l,n*rings);
      }
    }
    add(0,0,height,1);
    // Index projected triangles once. A tilted shoulder can overhang its
    // attachment, so a falling player meets the uppermost intersection.
    const bins=new Map(),cell=(x,z)=>Math.floor(x)*128+Math.floor(z);
    let peak=-Infinity;
    for(let i=0;i<faces.length;i+=3){
      const a=roof[faces[i]],b=roof[faces[i+1]],p=roof[faces[i+2]];
      peak=Math.max(peak,a.y,b.y,p.y);
      const det=(b.x-a.x)*(p.z-a.z)-(b.z-a.z)*(p.x-a.x);
      if(Math.abs(det)<1e-9)continue;
      for(let x=Math.floor(Math.min(a.x,b.x,p.x));x<=Math.max(a.x,b.x,p.x);x++)
        for(let z=Math.floor(Math.min(a.z,b.z,p.z));z<=Math.max(a.z,b.z,p.z);z++){
          const key=cell(x,z);
          if(!bins.has(key))bins.set(key,[]);
          bins.get(key).push(i);
        }
    }
    const level=(x,z)=>{
      if(Math.abs(x-bowl.x)>15||Math.abs(z-bowl.z)>15)return -Infinity;
      const list=bins.get(cell(x,z));
      let y=-Infinity;
      if(list)for(const i of list){
        const a=roof[faces[i]],b=roof[faces[i+1]],p=roof[faces[i+2]];
        const dx=x-a.x,dz=z-a.z,bx=b.x-a.x,bz=b.z-a.z,px=p.x-a.x,pz=p.z-a.z;
        const det=bx*pz-bz*px,s=(dx*pz-dz*px)/det,t=(dz*bx-dx*bz)/det;
        if(s>=-1e-7&&t>=-1e-7&&s+t<=1.0000001)y=Math.max(y,a.y+s*(b.y-a.y)+t*(p.y-a.y));
      }
      return y;
    };
    const guard=bed(bowl.x-origin,bowl.z,32,32,peak,'bowlGuard',.08);
    Object.assign(guard,{oneWay:true,orangeShell:true,topAt:level,contains:(x,z)=>Number.isFinite(level(x,z))});
    bowl.guard={contour,height,roof,guard,faces,uv,rings};

  }
  {
    // Speed along a leg (u/s) follows the slope, drag and boost jets.
    const G=14,MU=.8,K=.0035,JET=14,VMIN=9,VMAX=37;
    orange.tune={G,MU,K,JET,VMIN,VMAX};
    // Feather pressure at the two ends of each existing jet run.
    orange.pressure=(P,s)=>{
      for(const [a,b,tag] of P.spans)if(tag==='b'&&s>=a&&s<=b){
        const t=clamp(Math.min(s-a,b-s)/Math.min(3,(b-a)*.23));
        return t*t*(3-2*t);
      }
      return 0;
    };
    orange.accel=(P,s,v)=>{const q0=P.path(Math.max(0,s-.5)/P.length),q1=P.path(Math.min(P.length,s+.5)/P.length);
      const dy=(q1.y-q0.y)/Math.max(.01,Math.hypot(q1.x-q0.x,q1.y-q0.y,q1.z-q0.z));
      const down=clamp(-dy/.25);
      const drive=-(G+6*down*down*(3-2*down))*dy+JET*orange.pressure(P,s);
      const accel=drive-MU-K*v*v;
      return accel>0?accel*clamp((VMAX-v)/3):accel};
    orange.clampV=v=>Math.max(VMIN,Math.min(VMAX,v));
    orange.bowl=bowl;
    orange.bowlInlet=true;
    orange.bowlCut=Math.round((1-13/orange.length)*(orange.track.length-1));
    orange.next.bowlFloor=bowl;
    orange.next.bowlCut=Math.round(9/orange.next.length*(orange.next.track.length-1));
    orange.next.outletCamera=()=>bowl.after(d.sliding.s,orange.next);
    // The launch lip fires the rider south-west onto the Canyon pad centre: elevation from the lip's tangent (at least
    // 28 degrees), speed solved with the game's own air gravity (softened apex, firmer fall).
    const B=orange.next,a=B.path(1-2/B.length),b=B.path(1),hx=b.x-a.x,hz=b.z-a.z,hl=Math.hypot(hx,hz);
    const pad={x:origin-58,z:63,y:9.5},el=Math.max(28*Math.PI/180,Math.atan2(b.y-a.y,hl));
    const fly=(v)=>{const sm=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};let y=b.y,vy=v*Math.sin(el),t=0;const dt=1/120;
      while(t<8){const apex=1-sm(Math.abs(vy)/2.3),falling=sm(-vy/6);vy-=21*(1-.34*apex+.28*falling)*dt;y+=vy*dt;t+=dt;if(vy<0&&y<=pad.y)break}return {d:v*Math.cos(el)*t,t}};
    const dist=Math.hypot(pad.x-b.x,pad.z-b.z);let lo=5,hi=80;for(let k=0;k<50;k++){const m=(lo+hi)/2;if(fly(m).d<dist)lo=m;else hi=m}
    const v=(lo+hi)/2,dx=(pad.x-b.x)/dist,dz=(pad.z-b.z)/dist;
    orange.launch={vx:v*Math.cos(el)*dx,vy:v*Math.sin(el),vz:v*Math.cos(el)*dz,t:fly(v).t,aim:Math.acos(Math.max(-1,Math.min(1,(hx*dx+hz*dz)/hl)))};
    orange.current=()=>{const r=d.sliding;return !r?.orange?null:r.leg==='a'?orange:r.leg==='b'?orange.next:bowl};
  }
  // Sun Wheel upper station. Two open steel flights, with one shared
  // turning platform. The final landing meets the original flume invert.
  {
    const flight=(z,y,dir)=>{
      const b=bed(-25.75,z,9.5,3.2,y+7.33,'stairs',.4);
      b.topAt=X=>y+7.33*clamp(.5+dir*(X-origin+25.75)/9.06);
      b.flight=true;b.summitFlight=true;b.dir=dir;return b;
    };
    const f1=flight(-92,25.9,1),land=bed(-19.1,-95,3.8,9.2,f1.h,'terrace',.42);
    const f2=flight(-98,land.h,-1),deck=bed(-34.25,-100.7,7.5,8.6,40.56,'terrace',.48);
    orange.summit={f1,land,f2,deck,start:[-36.5,-102.25]};
    // Tested before the terrace under them, so the flights (not the terrace) carry a climbing walker.
    for(const b of [deck,f2,land,f1]){platforms.splice(platforms.indexOf(b),1);platforms.unshift(b)}
  }
  orange.pad=bed(-58,63,25,25,9.5,'landing');
  canyonGateway(d,bed,shaped,CZ,inPoly);
  // Trail-level turf meets the upper meadow toe and stops inside the Canyon ridge.
  const lawnEdge=[[-164,12],[-150,12],[-150,17],[-110,17],[-110,5],[-52,5],[-52,26],[-49,26],
    ...d.canyon.north.slice(0,12).reverse().map(([x,z])=>[x,z])];
  hillside.lawn=shaped(-107,31,116,52,PLAZA,'meadow',(x,z)=>inPoly(lawnEdge,x,z),10);
  hillside.lawn.outline=lawnEdge;
  d.conduit=(p,dt,axis=0)=>{
    const transport=works.transport(p,dt);
    if(transport)return transport;
    if(d.zapping||!d.sliding&&!d.washing&&d.active&&d.carrying==='battery'&&inReeds(p))return zap(p,dt);

    if(d.washing||!d.sliding&&d.active&&cableInWater(p))return wash(p,dt);
    if(!d.sliding){
      const S0=orange.summit.start,summit=d.active&&orange.ready()&&d.aboard(p,orange.summit.deck)&&Math.hypot(p.x-origin-S0[0],p.z-S0[1])<2;
      let course;
      if(!summit){
        if(!d.active||!slide.ready())return false;
        // Walking still waits for a boat. Catch a descending jump just
        // above the tray, before ground resolution zeroes vertical speed.
        const landing=p.vy<0&&p.y>=launchY&&p.y<=launchY+.55;
        const lane=staff.trays.findIndex(t=>Math.abs(p.x-t.x)<1.86&&
          (landing?p.z>=t.z-t.d/2&&p.z<=t.z+3:p.z>=t.z-1.5&&d.aboard(p,t)));
        if(lane<0)return false;
        const bare=landing&&palm.queue.canJumpIn(lane,p.z);
        if(landing&&!bare)return false;
        if(!bare&&!palm.queue.available(lane)){
          p.z=staff.trays[lane].z-1.5;p.vz=Math.min(0,p.vz);return false;
        }
        course=palm.courses[lane];palm.queue.playerLaunch(lane);
        palm.raft=bare?null:{mounted:true,seat:1};
      }
      // The original plunge owns demo.ride. Palm exposes its own ride to the same camera.
      globalThis.sound?.('skim');
      if(course)palm.run=course;
      d.sliding={course,orange:summit,leg:summit?"a":null,v:6,lane:0,s:0,x:p.x,y:p.y,z:p.z};d.transit={slide:true,arrived:true,spill:true,age:5};
    }
    const r=d.sliding,course=r.orange?(r.leg==='b'?orange.next:orange):r.course;
    if(r.orange&&(r.leg==='bowl'||r.leg==='throat')){
      bowl.advance(p,dt,r,axis,orange,orange.next);
      return true;
    }else if(r.orange){
      const accel=orange.accel(course,r.s,r.v);
      // Bring the gravity run into the C current over the last 32 units.
      const remaining=course.length-r.s;
      let v=orange.clampV(r.v+accel*dt);
      if(r.leg==='a'&&remaining<32){
        r.approachV??=v;
        const t=clamp(remaining/32);
        v=12+(r.approachV-12)*t*t*(3-2*t);
      }
      r.v=v;
      r.s=Math.min(course.length,r.s+v*dt);
    }else r.s=Math.min(course.length,r.s+course.speed*(.42+.58*clamp(r.s/22))*dt);
    const at=course.path(r.s/course.length);
    // Ease from the actual point of contact to the middle of the trough.
    // A jump from the waiting line can land past the centre of the
    // launch tray. Ease out the extra offset without moving backwards.
    const entryLength=r.course&&!palm.raft?Math.max(3,2*(r.z-course.track[0].z)):3;
    const blend=r.leg==='b'?1:clamp(r.s/entryLength);
    const entry=1-blend*blend*(3-2*blend);
    const start=course.track[0];
    p.x=at.x+(r.x-start.x)*entry;p.y=at.y+(r.y-start.y)*entry;p.z=at.z+(r.z-start.z)*entry;
    if(r.orange){
      r.lane+=(Math.max(-1,Math.min(1,axis))-r.lane)*(1-Math.exp(-8*dt));
      const cut=course.bowlCut*course.length/(course.track.length-1);
      const inlet=r.leg==='a';
      const t=inlet?clamp((r.s-cut)/(course.length-cut)):clamp(1-r.s/cut);
      const weight=t*t*(3-2*t);
      const offset=-r.lane*blend*1.1;
      if(inlet&&weight>0){
        Object.assign(p,bowl.entrySeat(at,-r.lane,weight));
      }else if(at.roll){
        [p.x,p.y,p.z]=course.section(at,offset,0);
      }else{
        const steer=offset*(1-weight);
        p.x+=Math.cos(at.face)*steer;p.z-=Math.sin(at.face)*steer;
        p.y+=steer*.26*at.bank;
      }
    }
    p.face=at.face;
    if(r.orange&&r.leg==='a'&&r.s>=course.length){
      bowl.begin(r,orange,orange.next);
      return true;
    }
    if(r.s>=course.length){d.sliding=d.transit=null;return r.orange?'orangeLaunch':'skim'}
    return true;
  };
  d.liftLock=()=>true;
  d.advance=(p,dt,_steering,grounded=false)=>{
    if(d.active&&grounded&&!cell.installed){
      const island=reeds.islands.find(s=>Math.hypot(p.x-s.x,p.z-s.z)<s.radius&&d.aboard(p,s));
      if(island)lastBatteryIsland=island;
    }
    if(evac.age!=null)evac.age+=dt;
    if(evac.exit>0){
      evac.exit=Math.max(0,evac.exit-dt);
      if(evac.exit<3.35)doors(true);
    }
    d.canyon.advance(dt);
    palm.clear.tick(dt);
    d.notice=Math.max(0,d.notice-dt);d.reject=Math.max(0,d.reject-dt);d.shutterFlash=Math.max(0,(d.shutterFlash||0)-dt);
    const goal=d.target(),wasOn=d.turbineOn;
    if(d.level!==goal){
      const rate=dt*(works.shot ? .38 : 1.6);
      settle(d.level<goal?Math.min(goal,d.level+rate):Math.max(goal,d.level-rate));
    }
    if(!wasOn&&d.turbineOn){
      d.notice=3;d.message='Gap filled to mark · Filter Works open (east)';globalThis.sound?.('heart');
      d.shutterFlash=3.2;  // v0.249: one-shot beacon flash for the live unlock only; restores never set it
    }
    if(d.turbineOn){
      works.advance(p,dt);
      if(works.moveLine(p,dt)==='crush')return 'crush';
    }
    chuteWave.tick(dt);
    tossBattery(dt);
    d.updateSupply(p,dt);
    if(service.connected)service.updateSupply(p,dt);
    if(staff.open&&staff.travel<1)positionGrille(Math.min(1,staff.travel+dt/1.85));
    staff.switch.reject=Math.max(0,staff.switch.reject-dt);
    // Rafts drift in their lanes; a rider moves with the raft under them.
    const raft=ch.rafts.find(r=>!r.broken&&d.aboard(p,r)),before=raft?.x;
    ch.clock+=dt;ch.place(dt,raft);
    // The outlet housing stops a rider at its face: the raft slips on beneath it and out
    // from under him. A raft that just wrapped carries no one.
    if(raft){
      const step=raft.x-before,next=p.x+step-origin;
      if(!raft.broken)p.y=raft.h;
      if(Math.abs(step)<1&&next<ch.flat.x1-.4&&next>ch.outlet.x1+.5)p.x+=step;
    }
    moveCabin(p,dt);
    // Lift: powered, it travels to the other end half a second after someone steps on.
    // A rider must step off before it will travel again; left at the top for two seconds,
    // it comes home to the meadow. Riders are carried.
    // The lift shares a thin seam with the meadow and terrace; a player on the terrace
    // edge is not a rider, so it can't be pulled down with the lift.
    const riding=d.aboard(p,lift)&&!(p.y>=hillside.terrace.h-.01&&d.aboard(p,hillside.terrace));
    runLift(lift,p,dt,d.connected,riding);
    // v0.58 hub lift: the same routine, powered once Filter Works is back online.
    // Recall the empty cabin on the return walk. A rider still controls departure.
    const atTop=d.aboard(p,canopy.terrace)&&Math.hypot(p.x-lift2.x,p.z-lift2.z)<14;
    if(works.online&&atTop){lift2.goal=lift2.high;lift2.idle=0}
    runLift(lift2,p,dt,works.online,!atTop&&d.aboard(p,lift2),8);
    canopyTick(p,dt);
  };
  // Powered lifts: a rider standing still for half a second sends it to the other end; it won't
  // travel again until the rider steps off; left empty at the top it comes home. Riders are carried.
  function runLift(L,p,dt,powered,riding,speed=3.2){
    if(!powered)return;
    if(riding){L.dwell+=dt;L.idle=0}else{L.dwell=0;L.idle+=dt;L.armed=true}
    if(L.h===L.goal){
      if(riding&&L.armed&&L.dwell>.5){L.goal=L.h<=L.low?L.high:L.low;L.armed=false}
      else if(!riding&&L.h>=L.high&&L.idle>2)L.goal=L.low;
    }
    const next=L.goal>L.h?Math.min(L.goal,L.h+dt*speed):Math.max(L.goal,L.h-dt*speed);
    if(next!==L.h){L.h=next;if(riding)p.y=L.h}
  }
  d.objective=p=>{
    if(yard?.active&&p.z>=98){
      const x=p.x-origin;
      if(p.z>=123&&x>116){
        if(p.y<7.95)return ['Space · Jump out to retry',null];
        if(x>175)return ['WASD · Move and look around · Follow the coins',null];
        if(x>168.2)return ['Space · Jump across',null];
        if(x>151.8)return ['Space again in midair · Double jump',null];
        if(x>131)return ['Double jump + Shift · Or use the stepping stones',null];
      }
      if(x>102&&p.z>113)return [p.z>119?'Ctrl · Dive under the mesh':'Space · Swim up and jump out',null];
      if(d.notice)return [d.message,yard.target];
      return [yard.entered?'Clear the yard · '+yard.guards.filter(e=>!e.cleared).length+' left':'F · Spin to attack',yard.target];
    }
    if(yard?.clear&&p.z>81&&p.x>origin+6)return ['Follow the bend to Splash Heights',{x:origin+(p.z>96?35:0),y:8,z:89}];
    if(evac.pending&&d.inPlaza(p)&&Math.hypot(p.x-origin,p.z-46.71)<30){
      const left=d.starters.filter(e=>!(evac.mask&e.bit));
      return ['Protect the guests · '+left.length+(left.length===1?' robot':' robots')+' left by the entrance',homeRing];
    }
    const ladder=works.ladder;
    if(ladder.enabled&&Math.abs(p.z-ladder.z)<1.5&&p.x>ladder.x-3&&p.x<ladder.x+5&&p.y<=20.1)
      return [p.y>=20?'West ladder · Walk out to descend':'Ladder · Push toward wall to climb · Jump to release',ladder];
    if(shop.near(p))return ['E · Change outfit',null];
    if(shop.inside(p,4.6,0)&&p.y<13)
      return ['Swim Supplies · Changing room',shop.target];
    if(d.notice)return [d.message,null];
    {
      // v0.58 Canopy Court and its lift and bridge.
      const C=canopy,lx=p.x-origin;
      if(d.aboard(p,C.lift)){
        if(!works.online)return ['Hub lift · No power · Restore Filter Works',works.entrance];
        if(!C.lift.armed&&C.lift.h===C.lift.goal)return [C.lift.h===C.lift.high?'Step onto the Canopy terrace':'Step off into Basin Plaza',null];
        return ['Hub lift · Stand still to ride',null];
      }
      if(p.y>19.5&&[C.terrace,...C.bridges].some(b=>d.aboard(p,b)))return d.pumps>=2?
        ['Follow the terrace to the hub lift',C.lift]:['Canopy terrace · Up the broad apron to Canopy Court',C.deck];
      if(C.geom.onPlateau(lx,p.z)&&p.y>18){
        const entry=C.deck,junction={x:origin+C.junction[0],z:C.junction[1]};
        if(d.pumps>=2)return ['Pump 2 on · West shortcut to the water',C.exit.door];
        if(C.fill>=1)return [Math.hypot(p.x-valves[1].x,p.z-valves[1].z)<2.4?'Spin · Pump 2':'River full · Cross the west arch to the island pavilion and spin Pump 2',valves[1]];
        if(C.open)return ['Culvert cleared · The river is filling…',C.culvert];
        if(C.outlets){
          const left=C.outlets.filter(o=>!(o.bit&C.mask));
          const dist=o=>Math.hypot(p.x-o.x,p.z-o.z);
          const next=left.sort((a,b)=>dist(a)-dist(b))[0];
          return ['Culverts '+(3-left.length)+'/3 · '+next.name+' · Spin the landed bombs back',next.station.boss];
        }
        // v0.87: both walking routes (A outer bank, B island) meet at the north junction; the guards hold the culvert.
        const left=C.guards.filter(e=>!e.cleared);
        if(!left.length)return ['Culvert clearing…',C.culvert];
        if(left.length===3&&d.aboard(p,C.deck))return ['Canopy Court · The river is dry · Bank path or island bridges to the north junction',junction];
        if(Math.hypot(p.x-junction.x,p.z-junction.z)>16&&p.y>C.levels.ground-.5)return ['Canopy Court · Head for the north junction and the choked culvert',junction];
        return ['PLACEHOLDER · Clear the culvert guards ('+(3-left.length)+'/3) · Shared by both routes',C.culvert];
      }
    }
    if(d.sliding?.orange)return [d.sliding.leg==='bowl'||d.sliding.leg==='throat'?'The Bowl · Steer left for a wider line':'Summit Slide · Steer left or right',null];
    const gateway=d.canyon.objective(p);if(gateway)return gateway;
    if(d.sliding)return ['Palm River · Splashdown ahead',null];
    if(d.pumps&&Math.abs(p.y-launchY)<.6&&p.z>8&&p.z<13){
      const i=staff.trays.findIndex(t=>Math.abs(p.x-t.x)<1.95);
      if(i>=0&&palm.clear.active)return ['Palm Slide gates opening · One moment',null];
      if(i>=0&&palm.queue.canJumpIn(i))return ['Jump in without a raft or wait for green',null];
      if(i>=0&&!palm.queue.available(i))return ['Please wait for green or choose another slide',null];
    }
    const W=canopy.hydro.wheel;
    if(d.aboard(p,d.orange.summit.deck))return ['Summit · Walk into the orange slide',null];
    const S=d.orange.summit;
    if(d.aboard(p,S.f1))return ['Summit · Continue to the landing',S.land];
    if(d.aboard(p,S.land)||d.aboard(p,S.f2))return ['Summit · Turn back up the second flight',S.deck];
    if(d.aboard(p,W.ridge))return ['Summit · Take the steel stairs',{x:origin-31,y:W.ridge.h,z:S.f1.z}];
    if(W.decks.some(b=>!b.broken&&d.aboard(p,b)))return p.y>W.land.y-.7&&p.y<W.land.y+3&&p.x<origin-9?
      ['Jump left onto the striped terrace',W.land]:['Sun Wheel · Ride up to the striped terrace',W.land];
    if(d.aboard(p,bank))return canopy.fill>=1?['Far bank · Board the Sun Wheel at the arrow',W.board]:
      ['Wheel needs Canopy water · Return to the plaza ladder',d.plazaReturn];
    if(water.contains(p.x,p.z)&&p.y<=BANK+.5){
      if(d.level>=LEVELS[2]-.01&&p.z<SEAM-2)
        return ['Swim to the far bank ladder · Push toward the rungs',d.bankClimb];
      return [d.level>.05?'Return to the plaza ladder · Swim toward the rungs':'Walk to the plaza ladder · Push toward the rungs',d.plazaReturn];
    }
    const local=p.x-origin;
    // The new dry path reaches past the hall's west edge, still on the plaza side.
    const inApproach=p.x>works.shutter.x&&p.y<19&&(Math.abs(p.z-mouthZ)<5&&local<leg.x1||local>=leg.x0&&local<hallEdge&&p.z>=mouthZ&&p.z<hallZ+5);
    if(inApproach||local>=hallEdge&&p.y<19.5&&p.z>-1&&!inRecess(local,p.z))return works.hint(p);
    if(inside(runout,p)&&p.y<PLAZA-.2)return [p.y>6.5?'Wade up the shallows to the plaza':'Swim to the shallows · Wade out or hop out',null];
    if(inside(wave,p)&&p.y<wave.surface-.3)return ['Wave pool · Swim to the beach or hop out',null];
    // Lower Palm River ascent, west of the short path.
    const H=hillside,onRaft=ch.rafts.some(r=>!r.broken&&d.aboard(p,r));
    if(d.washing)return ['Zap! Cable dropped back on the bank',null];
    if(d.aboard(p,car)&&!d.aboard(p,overlook)&&!d.aboard(p,H.terrace)){
      if(!cell.installed)return ['Gondola needs a battery · Return to the terrace',station.pad];
      if(car.z!==car.goal)return ['Gondola · Cross above the rafts',null];
      if(!car.armed)return car.z===station.end?['Step off toward Pump 1',valves[0]]:['Step off onto the terrace',station.pad];
      return ['Gondola · Stand to ride',null];
    }
    if(onRaft&&p.x-origin<ch.flat.x0+3.5)return ['Low clearance ahead · Hop off the raft',null];
    if(d.carrying==='battery'){
      if(Math.hypot(p.x-station.seat.x,p.z-station.seat.z)<2.6&&p.y>21.5)return ['E · Seat the battery',station.seat];
      return [(reeds.water.contains(p.x,p.z)||p.z< -65?'Keep it dry · Stones back to the terrace':'Carry the battery to the gondola')+' · Single jump while carrying',station.seat];
    }
    if(p.y>17&&p.z< -64.6&&local< -99){
      if(cell.installed)return ['Gondola powered · Back to the terrace',station.pad];
      if(Math.hypot(p.x-cell.battery.x,p.z-cell.battery.z)<1.96&&Math.abs(p.y-cell.battery.y)<.55)return ['E · Pick up the battery',cell.battery];
      return [p.y<21.9?'Reed pool · Swim or hop to the battery':'Reed pool · Hop the stones to the battery',cell.battery];
    }
    if(d.transfer?.kind==='insert'&&d.plugFrom!=='pump')return [d.plugFrom==='staff'?'Plugging in the short cable…':'Plugging in…',null];
    if(d.transfer?.kind==='reel')return ['Reeling in the cable…',null];
    // A plug set down away from its reel: point back to where it lies.
    for(const [s,short] of [[d,false],[service,true]]){
      const cue=!d.carrying&&s.cableCue(p);
      if(cue&&Math.hypot(p.x-cue[1].x,p.z-cue[1].z)<(short?9:24)&&Math.abs(p.y-cue[1].y)<4)return short?[cue[0].replace(/cable$/,'short cable'),cue[1]]:cue;
    }
    if(d.carrying==='plug'&&d.plugFrom!=='staff'){
      if(Math.hypot(p.x-d.outlet.x,p.z-d.outlet.z)<1.85)return ['E · Plug in the cable',d.outlet];
      if(d.taut)return d.wraps.length?['Cable caught round the pillar · Go back round it',pillar]:['Cable taut · Not that way',d.outlet];
      return [(onRaft?'Raft to raft · Lift outlet on the far bank':'Carry the cable across the flat section')+' · Single jump while carrying',d.outlet];
    }
    if(d.aboard(p,lift))return d.connected?['Lift · Hold still to ride',null]:['Lift needs power · Bring the cable across',d.reel];
    if(d.aboard(p,staff.turn)||d.aboard(p,staff.dockTurn)||d.aboard(p,overlook))return ['Palm River · Up the stairs to the launch deck',staff.stationDeck];
    if(d.aboard(p,overlook)||local< -108&&p.y>=22&&p.z>dockZ-1){
      return d.pumps?['Slide running · Ride back to the plaza',palm.pad]:['Palm River · Spin the pump',valves[0]];
    }
    if(local< -96&&p.y>21.5){
      if(cell.installed)return car.z===station.start?['Gondola powered · Step aboard',car]:['Gondola returning · Wait at the edge',station.pad];
      if(Math.hypot(p.x-cell.battery.x,p.z-cell.battery.z)<1.96)return ['E · Pick up the battery',cell.battery];
      return [cell.battery.z< -64?'Gondola needs a battery · Reed pool to the south':'Gondola needs a battery · Bring it back',cell.battery];
    }
    // Guest meadow (south of the dividing wall): the slide stairs and, before them, the staff route.
    if(local< -108&&(p.z>-6||guestWing(local,p.z))&&p.y>11.9&&p.y<18){
      if(d.pumps>=1)return ['Palm Slide stairs open · Up to the slide',staff.stairGate];
      return staff.open?['Slide stairs closed · Staff route up the steps',H.slope]:['Slide stairs closed · Staff Only route via the service nook',staff.nook];
    }
    if(d.aboard(p,H.grove))return ['Back to the rafts · Return to checkpoint to retry',H.meadow];
    if(local< -98&&p.y>11.9&&p.y<12.5&&p.z< -10){
      if(d.connected)return [p.z<ch.z0?'Lift powered · Ride up':'Lift powered · Cross the chute to the lift',lift];
      if(Math.hypot(p.x-d.reel.x,p.z-d.reel.z)<2.75)return ['E · Take the cable',d.reel];
      return [onRaft||p.z<ch.z1?'Bring the cable from the reel':'Service chute · Take the cable from the reel',d.reel];
    }
    if(d.carrying==='plug'&&d.plugFrom==='staff'){
      if(Math.hypot(p.x-staff.socket.x,p.z-staff.socket.z)<1.85)return ['E · Plug in the short cable',staff.socket];
      return [(service.taut?'Short cable taut · ':'')+'Plug it into the switch socket',staff.socket];
    }
    if(!staff.open&&local< -73&&p.y<12.5&&!d.aboard(p,palm.deck)&&!(p.z<ch.z0)){
      if(Math.hypot(p.x-staff.switch.x,p.z-staff.switch.z)<2.35)return service.connected?['Spin · Switch on the staff gate',staff.switch]:['Switch is dead · Power it from the reel',staff.reel];
      if(service.connected)return ['Switch powered · Spin it to open the staff gate',staff.switch];
      if(Math.abs(local-nookX)<5.5&&p.z< -8.5)return Math.hypot(p.x-staff.reel.x,p.z-staff.reel.z)<2.75?['E · Take the short cable',staff.reel]:['Service nook · Take the short cable',staff.reel];
      return ['Staff Only · Power the gate from the service nook',staff.nook];
    }
    if(local< -73&&p.y<12.5&&!d.aboard(p,palm.deck)&&!(p.z<ch.z0))return ['Palm River trail · Follow the hillside',p.z>-3?H.slope:H.meadow];
    if(d.aboard(p,court.floor)||d.aboard(p,court.apron)||local< -50&&p.y>11.9){
      return ['Palm River · Follow the trail west',{x:origin-69,z:1}];
    }
    if(d.pumps===0)return ['Dry gap · Pump 1 is west at Palm River',local< -50?H.slope:{x:origin-48,z:1}];
    if(d.pumps===1){
      if(!d.turbineOn)return ['Gap filling…',null];
      if(works.online)return ['Hub lift powered · Ride up to Canopy Court',canopy.lift];
      return ['Part full · Filter Works open (east)',corridor.entrance];
    }
    return ['Swim across the gap to the Sun Wheel ladder',d.bankClimb];
  };
  function idle(){}
  Object.assign(d,{press:idle,landedInWater:idle});
  d.constrain=(p,startZ,dt)=>{if(d.active)d.limitCable(p,dt)};
  // Canopy Court: prime Pump 2 and retrace the tower ramp to the same hub lift.
  // The future arena reserve east of x 150 stays closed.
  const canopy=d.canopy={open:false,fill:0,bridges:[],rails:[]};
  pools.wave.gate.canopy=canopy;
  // v0.73 (Joel's 05:52 low-walkway brief): the powered lift is tucked against the east rim and rises
  // only to the terrace (20, the berm top), landing flush in a notch in it.
  const lift2=canopy.lift=bed(19.55,48.1,5,5,PLAZA,'hubLift',1);
  Object.assign(lift2,{low:PLAZA,high:PLAZA+12,goal:PLAZA,dwell:0,idle:0,armed:true});
  // Sloped bridge strip from a to b (local [x,z]) at heights h0..h1, level for 0.8 at each end.
  function strip(a,b,half,h0,h1,kind,bump=0){
    const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L;
    const along=(x,z)=>(x-a[0])*ux+(z-a[1])*uz,across=(x,z)=>-(x-a[0])*uz+(z-a[1])*ux;
    const x0=Math.min(a[0],b[0])-half-1,x1=Math.max(a[0],b[0])+half+1,z0=Math.min(a[1],b[1])-half-1,z1=Math.max(a[1],b[1])+half+1;
    const deck=shaped((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,Math.max(h0,h1)+bump,kind,(x,z)=>{const u=along(x,z);return u>=0&&u<=L&&Math.abs(across(x,z))<half},.6);
    // Level for 0.8 at each end: flat before any neighbour's 0.16 collision edge starts.
    deck.topAt=(X,Z)=>{const t=clamp((along(X-origin,Z)-.8)/(L-1.6));return h0+(h1-h0)*t+bump*Math.sin(Math.PI*t)};
    for(const side of [-1,1]){
      const rail=shaped((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,Math.max(h0,h1)+bump+1.2,'bridgeRail',(x,z)=>{const u=along(x,z),v=across(x,z)*side;return u>=.8&&u<=L-.8&&v>=half&&v<half+.25},Math.abs(h0-h1)+bump+1.6);
      // Solid only over the rail's own height band along the slope, so nothing below is walled off.
      rail.topAt=(X,Z)=>deck.topAt(X,Z)+1.2;rail.noClimb=true;canopy.rails.push(rail);
    }
    Object.assign(deck,{a,b,half,h0,h1,L});return deck;
  }
  // Terrace at y20 from lift to bridge. Its one-unit slab leaves the
  // Works approach open below. The lip and lift notch stay in place.
  const T0=-27,T1=66,deg=Math.PI/180,polar=(x,z)=>[Math.hypot(x-CX,z-CZ),Math.atan2(z-CZ,x-CX)/deg];
  const inLift=(x,z,m=0)=>Math.abs(x-lift2.x+origin)<2.5+m&&Math.abs(z-lift2.z)<2.5+m;
  const sector=(r0,r1,a0,a1)=>(x,z)=>{const [r,a]=polar(x,z);return r>=r0&&r<=r1&&a>=a0&&a<=a1};
  const box=[14,-18,68,77],bw=box[2]-box[0],bd=box[3]-box[1],bx=(box[0]+box[2])/2,bz=(box[1]+box[3])/2;
  // The market spans the low Works corridor. Keep the water span narrow,
  // then follow the bend in the hall with a second, deeper shop court.
  const marketStart=14,marketRadius=64,backStart=29,backRadius=71;
  const onMarket=sector(52,marketRadius,marketStart,backStart);
  const onTerrace=sector(44.5,52,T0,T1),onBack=sector(52,backRadius,backStart,T1);
  // v0.74 ORANGE: a round landing bulges out over the plaza at the lift (same height, lift unchanged).
  const landing=canopy.landing={x:CX+41.5*Math.cos(58*deg),z:CZ+41.5*Math.sin(58*deg),r:6.5};
  const inLanding=(x,z,m=0)=>Math.hypot(x-landing.x,z-landing.z)<=landing.r+m;
  canopy.terrace=shaped(bx,bz,bw,bd,PLAZA+12,'terrace',(x,z)=>(onTerrace(x,z)||onMarket(x,z)||onBack(x,z)||inLanding(x,z))&&!inLift(x,z),1);
  Object.assign(canopy.terrace,{r0:44.5,r1:52,marketStart,marketRadius,backStart,backRadius,a0:T0,a1:T1,lip:48,cx:CX,cz:CZ});
  const lipRail=sector(44.5,44.75,T0,T1);
  // Retain the lift and deck height. Open the outside edge above the water.
  const railSpan=canopy.span={start:T0,end:marketStart};
  const outerRail=sector(51.75,52,railSpan.start,railSpan.end);
  const landingRail=(x,z)=>{const d=Math.hypot(x-landing.x,z-landing.z);return d>=landing.r-.25&&d<=landing.r&&Math.hypot(x-CX,z-CZ)<44.6};
  canopy.terraceRail=shaped(bx,bz,bw,bd,PLAZA+13.2,'bridgeRail',(x,z)=>(outerRail(x,z)||lipRail(x,z)&&!inLanding(x,z,-.05)||landingRail(x,z))&&!inLift(x,z,.3),1.4);
  canopy.terraceRail.noClimb=true;canopy.rails.push(canopy.terraceRail);
  // Share the wall sectors with the renderer, including the two radial returns.
  function terraceWall(r0,r1,a0,a1,base=20){
    const wall=shaped(bx,bz,bw,bd,28,'terraceWall',sector(r0,r1,a0,a1),28-base);
    return Object.assign(wall,{r0,r1,a0,a1,base,camera:true});
  }
  canopy.upperWall=terraceWall(marketRadius,marketRadius+1,marketStart,backStart);
  canopy.endCap=terraceWall(48,backRadius+1,T1,T1+4,8);
  canopy.wallsAbove=[terraceWall(52,marketRadius+1,marketStart,marketStart+1),
    canopy.upperWall,terraceWall(marketRadius,backRadius+1,backStart,backStart+1),
    terraceWall(backRadius,backRadius+1,backStart,T1),canopy.endCap];
  // Shop-local +z faces the fountain. The walkable porch, counter and
  // doorway use the same rotated rectangles as the timberwork.
  canopy.market=[];
  function frontage(kind,r,a){
    const c=Math.cos(a*deg),n=Math.sin(a*deg),x=CX+r*c,z=CZ+r*n;
    const site={kind,x,z,yaw:-Math.PI/2-a*deg,parts:[]};
    canopy.market.push(site);
    function solid(type,u,v,w,d,lo,hi){
      const px=x-u*n-v*c,pz=z+u*c-v*n;
      const b=shaped(px,pz,w*n+d*c,w*c+d*n,20+hi,'market',
        (X,Z)=>Math.abs((Z-pz)*c-(X-px)*n)<=w/2&&Math.abs((X-px)*c+(Z-pz)*n)<=d/2,hi-lo);
      b.camera=hi>2;b.base=20+lo;b.riverPart=lo>0;
      site.parts.push({type,u,v,w,d,lo,hi});
    }
    if(kind==='garden'){solid('grove',0,0,2.72,2.72,0,1.1);return}
    if(kind==='shade'){
      for(const u of [-5.06,5.06])solid('grove',u,1.22,2.72,2.72,0,1.1);
      solid('shade',0,-.65,11,4.5,4.1,4.48);
      for(const u of [-4.9,0,4.9])solid('pole',u,-2,.25,.25,0,4.2);
      for(const u of [-2.45,2.45])solid('bench',u,-1.25,4.2,1.32,0,.64);
      return;
    }
    solid('back',0,-4.68,14,1.26,0,7.6);
    solid('roof',0,-2.12,14.5,6.1,5.35,7.6);
    solid('awning',0,1.06,13.8,2.16,4.27,5.35);
    for(const side of [-1,1]){
      solid('side',side*6.6,-2.23,.82,5,0,7.6);
      solid('planter',side*6.5,1.25,1.66,1.82,0,1.04);
      if(kind==='swim')solid('display',side*4.5,-.45,3.55,1.25,0,5.35);
    }
    if(kind==='treats')solid('counter',0,-.08,12.4,1.46,0,1.38);
  }
  frontage('shade',61,21.6);
  frontage('treats',65.9,37.6);
  frontage('swim',65.9,54.6);
  frontage('garden',66,46.1);
  // v0.87 (Canopy Court V2): the high ramp and the tower are gone. The terrace flat opens north onto a broad graded
  // apron (20 at the flat, 21.6 at the entry deck) that is part of the court landform. Lift and terrace unchanged.
  // v0.95 shortcut stairs (Joel's 16:00 same-camera top-down trace): a short fan flight at the catwalk mouth beside the
  // foot of the brown wall. Five nested riser curves around (38.9, -19.85): each leaves the wall nearly level and sweeps
  // east and DOWN to the hedge line (z -20), the upper ones reaching farther east (wall z -22.55..-26.73, hedge x
  // 44.15..47.84; fitted to the strokes, rms 0.12). Four treads of 0.3, the plaza (21.5) beyond the top riser.
  const FAN=(()=>{
    const cx=38.9,cz=-19.85,hedge=-19.98,A=s=>5.273+.917*s,B=s=>2.697+1.045*s,ex=s=>1.752+.471*s;
    const val=(s,x,z)=>{const e=ex(s);return Math.pow(Math.max(0,x-cx)/A(s),e)+Math.pow(Math.max(0,cz-z)/B(s),e)};
    // Stair parameter: the riser curve through (x, z); 0 = first riser, 4 = top riser.
    const at=(x,z)=>{let lo=-1.5,hi=7;if(val(lo,x,z)<1)return lo;if(val(hi,x,z)>=1)return hi;for(let k=0;k<26;k++){const m=(lo+hi)/2;if(val(m,x,z)<1)hi=m;else lo=m}return hi};
    const riser=(s,x0=WALLCUT.x(cz-B(s))-.15)=>{const out=[],a=A(s),b=B(s),e=ex(s);
      for(let k=0;k<=48;k++){const t=k/48*Math.PI/2,x=cx+a*Math.pow(Math.sin(t),2/e),z=cz-b*Math.pow(Math.cos(t),2/e);
        if(z>hedge){out.push([cx+a*Math.pow(1-Math.pow((cz-hedge)/b,e),1/e),hedge]);break}out.push([x,z])}
      out[0]=[x0,out[0][1]];return out};
    // Collision ramp: level to s -0.1 (catwalk overlap; bilinear sampling stays under the 0.05 step), feet within 0.1 of the treads.
    return {cx,cz,hedge,N:4,at,riser,height:s=>20+1.5*Math.min(1,Math.max(0,(s+.1)/4.6)),top:i=>20+.3*(i+1)};
  })();
  bermYields=(x,z)=>x>38.9&&x<50&&z<-19.6&&z>-28&&FAN.at(x,z)>-.8;
  const join=r=>[CX+r*Math.cos(T0*deg),CZ+r*Math.sin(T0*deg)];
  // Collision ends at s -0.5, where the stair ramp is still level (game.js treats a floor >0.05 above the feet as a wall);
  // the drawn slab reaches the first visible riser (s 0).
  const outline=[join(44.5),[35,-22],...FAN.riser(-.5).filter(q=>q[0]<=43.8),[44,-20.05],join(52)];
  const flat=shaped(41,-19,13,15,20,'hubBridge',(x,z)=>inPoly(outline,x,z),1);
  flat.outline=outline;flat.renderOutline=[join(44.5),[35,-22],...FAN.riser(0).filter(q=>q[0]<=44),[44,-20.05],join(52)];flat.guards=[];
  // Low guards on the two exposed sides (the plaza side and the pool recess side). The court and wall back the rest.
  for(const i of [0,outline.length-2]){
    const a=outline[i],b=outline[i+1],dx=b[0]-a[0],dz=b[1]-a[1],len=hyp(dx,dz);
    const rail=shaped((a[0]+b[0])/2,(a[1]+b[1])/2,Math.abs(dx)+.4,Math.abs(dz)+.4,21.2,'bridgeRail',(x,z)=>{
      const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(len*len));
      return hyp(x-a[0]-dx*t,z-a[1]-dz*t)<.15;
    },1.4);
    canopy.rails.push(rail);flat.guards.push([a,b]);
  }
  canopy.bridges=[flat];
  // Follow the original over-pool span to its wall landing, then up the bank.
  const rimPoint=a=>[CX+48.5*Math.cos(a*deg),CZ+48.5*Math.sin(a*deg)];
  canopy.approach=[rimPoint(20),rimPoint(5),rimPoint(-8),[44.56,-10.24],[43,-14],[41,-21],[42,-28],[48,-36],[54,-43]];
  // ======== v0.87 CANOPY COURT V2 (implementation brief v2 + top-down route plan v2, approved 15 Dec 12:41) ========
  // The whole irregular court is brought to the FIXED hub fall crest (FALL.top 20, lip 20.4). The loop's south-west
  // bend runs straight past the crest: a low curved ring grate on the upstream side of a short apron lets the
  // restored water cross and fall, while rings and the swimming current stay on the loop. No tower, high approach
  // ramp, detached spillway, flume or trough. Routes: A outer west/north bank and B west arch → island pavilion →
  // north arch meet at the north junction before the shared culvert approach; C is the long east return past the
  // optional lagoon (9) and its plaza (10). Filter Works and its reserve moved south (site.dz) to make room.
  const FALL=pools.wave.waterfall;
  const LV=canopy.levels={lip:FALL.top,ground:21.4,bed:18.9,water:20.7,sheen:18.98,apron:19.9,deck:21.5,lagoonBed:18.9,shelf:5.5};
  const smoothT=t=>t*t*(3-2*t);
  // v0.93 shortcut landing (approved 15:25 north-landing image). Stairs: six arc-shaped treads about catwalk width
  // (x 39..44.8) rising 1.5 from the catwalk end (z -25). Each riser is the same quarter-ellipse, swept north
  // toward the plaza side, so the flight turns gently from the catwalk into the plaza. Collision is a ramp on the
  // treads' mid-line. Plaza: one flat organic outline at the deck height, flush with the wall and the raised sill,
  // its rear running north past the shortcut door before narrowing into trail A; a lobe east to the timber bridge.
  // Plaza: one flat outline at the deck height. From the top riser it follows Joel's outer contour east inside the hedge,
  // north along the bank to a square end at the timber bridge entrance (full bridge width, see join), then the v0.94
  // east side, broad north landing into trail A, hedge and wall.
  const LAND=canopy.landing2=(()=>{
    const h=LV.deck,top=FAN.riser(4),J={x0:55.6,x1:57.05,z0:-33.32,z1:-28.68};
    const south=spline([[...top.at(-1),0],[50.2,-19.98,0],[51.4,-20.4,0],[52.8,-21.3,0],[54.2,-22.7,0],[55.3,-24.5,0],[55.85,-26.5,0],[55.85,J.z1,0]],false,8);
    const rim=spline([[55.85,J.z0,0],[54.6,-35.3,0],[53.9,-38.4,0],[54.6,-42,0],[55.8,-45.6,0],[56.2,-49.6,0],[55.6,-54,0],[54.6,-58.5,0],[53.4,-62.5,0],[52.8,-66,0],[52.4,-69.4,0],[52.1,-71.7,0],[48.7,-71.5,0],
      [45.8,-70.3,0],[42.6,-69.5,0],[40.4,-67.3,0],[39.6,-63,0],[39.6,-52,0],[39.6,-48.7,0],[38.6,-47.8,0],[38.6,-40,0],[38.6,-34.3,0]],false,8);
    const face=WALLCUT.pts.slice().reverse().filter(q=>q[1]<top[0][1]-.05&&q[1]>-34.3).map(q=>[q[0]-.15,q[1]]);  // v0.96: along the cut face
    const outline=[...top,...south.slice(1).map(q=>[q[0],q[1]]),...rim.map(q=>[q[0],q[1]]),...face];
    return {h,N:FAN.N,riser:FAN.riser,stairS:FAN.at,top:FAN.top,outline,join:J,
      inStair:(x,z)=>{if(x<34.5||x>50||z>-19.3||z<-28)return false;const s=FAN.at(x,z);return s>=-.8&&s<4.5},
      inPlaza:(x,z)=>x>34.5&&x<57&&z<-19.5&&z>-75&&inPoly(outline,x,z),
      edge:(x,z)=>{const n=nearest(outline,true,x,z);return n.d}};
  })();
  // Catmull-Rom centrelines; the third value is the flat half-width of the bed, eased between control points.
  function spline(pts,closed,per=10){
    const out=[],n=pts.length,P=i=>closed?pts[(i+n)%n]:pts[Math.max(0,Math.min(n-1,i))];
    for(let i=0;i<(closed?n:n-1);i++)for(let k=0;k<per;k++){
      const t=k/per,p0=P(i-1),p1=P(i),p2=P(i+1),p3=P(i+2);
      const cr=j=>.5*(2*p1[j]+(-p0[j]+p2[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t*t+(-p0[j]+3*p1[j]-3*p2[j]+p3[j])*t*t*t);
      out.push([cr(0),cr(1),p1[2]+(p2[2]-p1[2])*smoothT(t)]);
    }
    if(!closed)out.push(pts[n-1].slice());
    return out;
  }
  // Nearest point on a polyline. Bounding-box rejection plus a warm start from the previous query (the grid is
  // sampled in order) keeps the one-off height-grid build fast.
  function nearest(line,closed,x,z){
    const n=line.length,segs=closed?n:n-1;let bd=1e18,bi=0,bt=0;
    const test=i=>{const a=line[i],b=line[(i+1)%n],ax=a[0],az=a[1],dx=b[0]-ax,dz=b[1]-az,l2=dx*dx+dz*dz;if(!l2)return;
      let t=((x-ax)*dx+(z-az)*dz)/l2;t=t<0?0:t>1?1:t;const px=ax+dx*t-x,pz=az+dz*t-z,d2=px*px+pz*pz;if(d2<bd){bd=d2;bi=i;bt=t}};
    if(line._h!==undefined)test(line._h);
    for(let i=0;i<segs;i++){const a=line[i],b=line[(i+1)%n];
      const ex=x<Math.min(a[0],b[0])?Math.min(a[0],b[0])-x:x>Math.max(a[0],b[0])?x-Math.max(a[0],b[0]):0,ez=z<Math.min(a[1],b[1])?Math.min(a[1],b[1])-z:z>Math.max(a[1],b[1])?z-Math.max(a[1],b[1]):0;
      if(ex*ex+ez*ez<bd)test(i)}
    line._h=bi;const a=line[bi],b=line[(bi+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
    return {d:Math.sqrt(bd),f:a[2]+(b[2]-a[2])*bt,tx:(b[0]-a[0])/l,tz:(b[1]-a[1])/l,i:bi,t:bt};
  }
  // Loop control points (local x, z, flat bed half-width). Flow runs in list order (clockwise from above): north up
  // the west reach from the crest bend, east along the north, down the long east S-bend, west along the south and
  // back past the grate. About 1.7x the v0.86 loop, the extra length to the east.
  const LOOP_PTS=[[75,-10,3.5],[67,-26,3.1],[68,-40,2.4],[70,-54,2.4],[64,-70,2.6],[69,-88,2.4],[80,-102,2.6],
    [93,-107,2.4],[106,-101,2.6],[118,-96,3],[131,-99,2.4],[146,-105,2.4],[161,-106,2.6],
    [172,-98,2.4],[166,-84,2.4],[154,-72,2.6],[158,-58,2.4],[172,-52,2.4],[177,-38,2.6],[166,-27,2.4],
    [150,-31,2.6],[136,-43,2.4],[120,-34,2.4],[104,-20,2.6],[86,-7,2.6]];
  const LOOP=spline(LOOP_PTS,true),LPER=10;
  // Source: from the culvert basin at the north rim, south into the loop's north reach.
  const SRC=spline([[118,-126,4.2],[118,-119,4.2],[118,-110,2.6],[118,-100,3]],false,8);
  // Optional east lagoon: a smaller inlet off the east bend, a calm basin, a downstream outlet back into the loop.
  const INL=spline([[171,-92,1.5],[180,-86,1.5],[190,-79,1.5],[199,-72,1.5]],false,8);
  const OUT=spline([[202,-50,1.5],[193,-46,1.5],[184,-43,1.5],[176,-41,1.5]],false,8);
  // Closed contours use the same spline as the river. The west bank bows
  // around the peninsula between the two existing bridge crossings.
  const contour=pts=>spline(pts.map(([x,z])=>[x,z,0]),true,6);
  const LAG={x:208,z:-62,shore:contour([[192,-78],[201,-86],[214,-85],[222,-78],
    [222,-65],[224,-53],[221,-44],[211,-39],[201,-39],[193,-42],[192,-50],
    [195,-58],[194,-67]])};
  const plazaEdge=contour([[186,-36],[191,-39],[201,-38.5],[211,-38.5],[221,-43],
    [225,-41],[224,-35],[218,-30],[208,-29],[197,-30],[187,-28]]);
  const chairs=[[191,-31],[199,-32],[212,-32],[219,-35]];
  const lineLen=(a,closed)=>a.reduce((s,p,i)=>i===a.length-1&&!closed?s:s+Math.hypot(a[(i+1)%a.length][0]-p[0],a[(i+1)%a.length][1]-p[1]),0);
  const loopLen=lineLen(LOOP,true);
  // Plateau outline (scalloped, backed ground). Edge kinds: rim (tall planting), rail (low railed hedge facing the
  // hub and Works side), lip (the fall crest: open), open (the terrace flat / brown wall back it).
  const PLY=[[44,-19.55,'rail'],[53,-19.55,'rail'],...wallLine.map(([x,z])=>[x,z,'lip']),
    [69,3.6,'rail'],
    [72,3.5,'rail'],[84,4,'rail'],[96,0,'rail'],[108,-6,'rail'],[122,-10,'rail'],[138,-12,'rail'],[154,-10,'rail'],[170,-8,'rail'],[186,-10,'rail'],
    [204,-8,'rail'],[220,-12,'rim'],[227,-28,'rim'],[229,-48,'rim'],[229,-66,'rim'],[226,-82,'rim'],[216,-92,'rim'],[198,-96,'rim'],[188,-104,'rim'],
    [184,-118,'rim'],[176,-130,'rim'],[162,-134,'rim'],[128,-134,'rim'],[126,-128,'rim'],[110,-128,'rim'],[108,-134,'rim'],[70,-134,'rim'],
    [52,-132,'rim'],[47,-126,'rim'],[47,-86,'rim'],[38.9,-86,'rim'],[38.9,-48,'open'],[38.9,-33.8,'open'],...WALLCUT.pts.slice().reverse().filter(q=>q[1]<-21.75).map(q=>[q[0]-.15,q[1],'open']),...FAN.riser(-.8).filter(q=>q[0]<43.5).map(q=>[q[0],q[1],'open']),[43.5,-19.85,'open']];
  const PLP=PLY.map(q=>[q[0],q[1]]);
  const PL={x0:Math.min(...PLP.map(q=>q[0])),x1:Math.max(...PLP.map(q=>q[0])),z0:Math.min(...PLP.map(q=>q[1])),z1:Math.max(...PLP.map(q=>q[1])),poly:PLY};
  const onPlateau=(x,z)=>x>=PL.x0&&x<=PL.x1&&z>=PL.z0&&z<=PL.z1&&inPoly(PLP,x,z);
  // Ring grate: low curved bars on the upstream side of the apron, seated into the bank at both ends. Between it
  // and the fall wall the apron floor is cut to 19.9 so the restored water reaches the lip across its full width.
  const GRATE=crest.map(at=>at(2.6));
  const APRON=[...GRATE,...crest.map(at=>at(-.45)).reverse()];
  const feedEdge=crest.map(at=>at(7.5));
  const throat=[...GRATE,...feedEdge.reverse()];
  // Gold pads (walkable decks baked into the landform; collision is the ground) and the lagoon plaza.
  const PADS=[
    {id:'entry',x0:49,x1:59,z0:-50,z1:-36,h:LV.deck,blend:4},        // 2 · widened entry / split landing
    {id:'pavilion',x0:98,x1:108,z0:-76,z1:-68,h:23.4,blend:5},        // 4 · island pavilion, Pump 2
    {id:'junction',x0:94,x1:106,z0:-125,z1:-117,h:LV.ground+.2,blend:4}, // north junction (A + B) before the culvert
    {id:'cove',x0:150,x1:158,z0:-50,z1:-44,h:LV.ground+.2,blend:3},   // 8 · east cove deck
    {id:'plaza',x0:185,x1:225,z0:-43,z1:-27,h:LV.deck,blend:2,outline:plazaEdge,chairs}        // 10 · lagoon plaza
  ];
  const prof=(d,f)=>d<=f?LV.bed:d<f+LV.shelf?LV.bed+(LV.ground-LV.bed)*(d-f)/LV.shelf:LV.ground;
  // Pre-sampled 0.5 grid (bilinear height, nearest-cell channel/flow) so collision stays cheap.
  const GR={x0:PL.x0-.5,z0:PL.z0-.5,s:.5};GR.nx=Math.round((PL.x1-PL.x0+1)/GR.s)+1;GR.nz=Math.round((PL.z1-PL.z0+1)/GR.s)+1;
  // terrain is flat lawn/knoll anyway), keeping the nearest segment, its parameter and the bed half-width.
  const FAR={d:1e9,f:0,tx:0,tz:1,i:0,t:0};
  function field(line,closed,R=20){
    const N=GR.nx*GR.nz,d2=new Float32Array(N).fill(1e18),si=new Int32Array(N).fill(-1),st=new Float32Array(N),n=line.length;
    for(let i=0;i<(closed?n:n-1);i++){const a=line[i],b=line[(i+1)%n],ax=a[0],az=a[1],dx=b[0]-ax,dz=b[1]-az,l2=dx*dx+dz*dz;if(!l2)continue;
      const i0=Math.max(0,Math.floor((Math.min(ax,b[0])-R-GR.x0)/GR.s)),i1=Math.min(GR.nx-1,Math.ceil((Math.max(ax,b[0])+R-GR.x0)/GR.s));
      const j0=Math.max(0,Math.floor((Math.min(az,b[1])-R-GR.z0)/GR.s)),j1=Math.min(GR.nz-1,Math.ceil((Math.max(az,b[1])+R-GR.z0)/GR.s));
      for(let j=j0;j<=j1;j++){const z=GR.z0+j*GR.s;for(let k=i0;k<=i1;k++){const x=GR.x0+k*GR.s;let t=((x-ax)*dx+(z-az)*dz)/l2;t=t<0?0:t>1?1:t;
        const px=ax+dx*t-x,pz=az+dz*t-z,q=px*px+pz*pz,c=j*GR.nx+k;if(q<d2[c]){d2[c]=q;si[c]=i;st[c]=t}}}}
    return c=>{const i=si[c];if(i<0)return FAR;const a=line[i],b=line[(i+1)%n],t=st[c],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
      return {d:Math.sqrt(d2[c]),f:a[2]+(b[2]-a[2])*t,tx:(b[0]-a[0])/l,tz:(b[1]-a[1])/l,i,t}};
  }
  const fL=field(LOOP,true),fS=field(SRC,false),fI=field(INL,false,12),fO=field(OUT,false,12);
  const shoreDistance=field(LAG.shore,true,6),deckDistance=field(plazaEdge,true,4);
  const landDistance=field(LAND.outline,true,5);
  function lagoonEdge(x,z,c){
    if(x<185||x>231||z< -93||z> -34)return 1e9;
    const dist=Math.min(6,shoreDistance(c).d);
    return inPoly(LAG.shore,x,z)?-dist:dist;
  }
  // Keep the original 19.7 shelf and full-water contour, including the
  // gridded bank samples. Ease down to river depth only inside that shelf.
  function lagProf(inset){
    const shelf=19.7;
    return LV.ground+(shelf-LV.ground)*smoothT(clamp(inset/3.3))
      +(LV.lagoonBed-shelf)*smoothT(clamp((inset-2.8)/3.2));
  }
  // South-west entry zone: the terrace flat (20) rises east to the entry deck (21.6), blended into the bank.
  const entryH=x=>20+(LV.deck-20)*smoothT(clamp((x-44)/7));
  function terrainExact(x,z,c){
    const L=fL(c),S=fS(c),I=fI(c),Q=fO(c),eG=lagoonEdge(x,z,c);
    const eL=L.d-(L.f+LV.shelf),eS=S.d-(S.f+LV.shelf),eI=I.d-(I.f+LV.shelf),eQ=Q.d-(Q.f+LV.shelf);
    const e=Math.min(eL,eS,eI,eQ,eG);
    let h,chan=0,flow=L;
    if(e<0){
      h=Math.min(prof(L.d,L.f),prof(S.d,S.f),prof(I.d,I.f),prof(Q.d,Q.f),lagProf(-eG));
      if(e===eL)chan=1;else if(e===eS){chan=2;flow=S}else if(e===eG)chan=5;else if(e===eI){chan=6;flow=I}else{chan=7;flow=Q}
    }else{const island=inPoly(LOOP,x,z);h=LV.ground+(island?2.6*smoothT(clamp((e-1)/10)):1.1*smoothT(clamp((e-1)/9)))}
    if(e>=0&&x<58&&z>-58){const w=clamp((z+58)/8)*clamp((58-x)/6);if(w>0)h+=(entryH(x)-h)*w}
    for(const p of PADS){const ox=Math.max(p.x0-x,0,x-p.x1),oz=Math.max(p.z0-z,0,z-p.z1),dist=p.outline?(ox>3||oz>3?Infinity:inPoly(p.outline,x,z)?0:deckDistance(c).d):Math.hypot(ox,oz);
      const w=1-clamp(dist/p.blend);if(w>0&&e>=0)h+=(p.h-h)*smoothT(w)}
    // v0.93 shortcut plaza and stairs: flat at the deck height inside the outline and 1.2 beyond it, easing back to
    // the landform over 3 (raises the old dip north of the door, trims the knoll). Not over water (e>=0), not under
    // the timber bridge foot; the fan stairs override it.
    if(e>=0&&x>34.5&&x<62&&z<-19.3&&z>-80){
      const dd=LAND.inPlaza(x,z)?0:landDistance(c).d;
      let w=1-clamp((dd-1.2)/3);
      if(w>0){
        if(x>55.6&&z>-35.5&&z<-26.5)w*=clamp((57.2-x)/1.6);
        h+=(LAND.h-h)*smoothT(w);
      }
      if(LAND.inStair(x,z))h=FAN.height(FAN.at(x,z));
    }
    // The apron between the ring grate and the fall wall is cut to its own floor so the river spills across it.
    if(x>50&&x<78&&z>-30&&inPoly(throat,x,z)){h=Math.min(h,LV.apron-.2);chan=1}
    if(inPoly(APRON,x,z)){h=LV.apron;chan=4;flow={tx:-1,tz:0}}
    if(x>71&&x<96&&z>-43&&z<-10){
      const w=clamp((x-71)/4)*clamp((96-x)/7)*clamp((z+43)/8)*clamp((-10-z)/5);
      h-=Math.max(0,h-22.6)*smoothT(w);
    }
    return {h,chan,tx:flow.tx,tz:flow.tz};
  }
  GR.h=new Float32Array(GR.nx*GR.nz);GR.c=new Int8Array(GR.nx*GR.nz);GR.tx=new Float32Array(GR.nx*GR.nz);GR.tz=new Float32Array(GR.nx*GR.nz);
  for(let j=0;j<GR.nz;j++)for(let i=0;i<GR.nx;i++){const k=j*GR.nx+i,r=terrainExact(GR.x0+i*GR.s,GR.z0+j*GR.s,k);GR.h[k]=r.h;GR.c[k]=r.chan;GR.tx[k]=r.tx;GR.tz[k]=r.tz}
  const cellOf=(x,z)=>{const i=Math.max(0,Math.min(GR.nx-1,Math.round((x-GR.x0)/GR.s))),j=Math.max(0,Math.min(GR.nz-1,Math.round((z-GR.z0)/GR.s)));return j*GR.nx+i};
  const groundAt=(x,z)=>{
    const fx=Math.max(0,Math.min(GR.nx-1.001,(x-GR.x0)/GR.s)),fz=Math.max(0,Math.min(GR.nz-1.001,(z-GR.z0)/GR.s)),i=fx|0,j=fz|0,u=fx-i,v=fz-j,k=j*GR.nx+i,H=GR.h;
    return (H[k]*(1-u)+H[k+1]*u)*(1-v)+(H[k+GR.nx]*(1-u)+H[k+GR.nx+1]*u)*v;
  };
  const WET=[0,1,1,0,1,1,1,1];  // 1 loop, 2 source, 4 apron, 5 lagoon, 6 inlet, 7 outlet
  // Physical water once restored: loop, source, apron, lagoon and its branches (all at one surface).
  const wet=(x,z)=>onPlateau(x,z)&&WET[GR.c[cellOf(x,z)]]===1&&groundAt(x,z)<LV.water-.02;
  canopy.terrainAt=(X,Z)=>groundAt(X-origin,Z);
  canopy.geom={loop:LOOP,loopPts:LOOP_PTS,src:SRC,inlet:INL,outlet:OUT,lagoon:LAG,grate:GRATE,apron:APRON,loopLen,plateau:PL,grid:GR,levels:LV,pads:PADS,onPlateau,
    channelAt:(x,z)=>GR.c[cellOf(x,z)],groundAt,wet};
  let maxGround=0;for(const v of GR.h)maxGround=Math.max(maxGround,v);
  canopy.floor=shaped((PL.x0+PL.x1)/2,(PL.z0+PL.z1)/2,PL.x1-PL.x0,PL.z1-PL.z0,maxGround+.01,'canopyFloor',onPlateau,maxGround+8.01);
  canopy.floor.topAt=(X,Z)=>groundAt(X-origin,Z);
  // Entry deck (2, checkpoint and split landing): a widened gold pad over the flattened ground.
  const E=PADS[0];
  canopy.deck=shaped((E.x0+E.x1)/2,(E.z0+E.z1)/2,E.x1-E.x0,E.z1-E.z0,LV.deck,'canopyDeck',(x,z)=>x>=E.x0&&x<=E.x1&&z>=E.z0&&z<=E.z1,.6);
  canopy.deck.topAt=(X,Z)=>groundAt(X-origin,Z);
  // ---- Spans: decks follow max(profile, ground) so every landing joins the bank within the slope tolerance.
  // Arched bridges are chunked so the slab and rails only block the band they really occupy (swimmers pass under).
  function walkway(pts,o={}){
    const half=o.half??1.6,bump=o.bump??0,kind=o.kind??'canopyBridge',deck=o.deck??21.75,rails=o.rails??true;
    const P=pts.map((q,i)=>[q[0],q[1],q[2]??(i===0||i===pts.length-1?groundAt(q[0],q[1])-.02:deck)]);
    const segs=[],pieces=[];
    // Rails stop short of each corner by the turn geometry so they never cross the neighbouring deck.
    const dirOf=i=>{const a=P[i],b=P[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/l,(b[1]-a[1])/l]};
    const trimAt=(i,j)=>{const [ax,az]=dirOf(i),[bx,bz]=dirOf(j),turn=Math.acos(Math.max(-1,Math.min(1,ax*bx+az*bz)));return Math.min(3,half*Math.tan(Math.min(1.4,turn/2))+.35)};
    for(let s=0;s<P.length-1;s++){
      const a=P[s],b=P[s+1],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L;
      const along=(x,z)=>(x-a[0])*ux+(z-a[1])*uz,across=(x,z)=>-(x-a[0])*uz+(z-a[1])*ux;
      const profile=u=>{const t=clamp((u-.8)/(L-1.6));return a[2]+(b[2]-a[2])*t+bump*Math.sin(Math.PI*t)};
      const top=(x,z)=>Math.max(profile(along(x,z)),groundAt(x,z));
      const seg={a,b,L,ux,uz,half,bump,profile,along,across,top,r0:Math.max(.8,s>0?trimAt(s-1,s):0),r1:Math.min(L-.8,s<P.length-2?L-trimAt(s,s+1):L)};segs.push(seg);
      const n=bump>.3?Math.ceil(L/1.6):1;
      for(let c=0;c<n;c++){
        const u0=L*c/n,u1=L*(c+1)/n;let hi=-1e9,lo=1e9;
        for(let q=0;q<=8;q++){const u=u0+(u1-u0)*q/8,pr=profile(u);for(const v of [-half,0,half]){const t=Math.max(pr,groundAt(a[0]+ux*u-uz*v,a[1]+uz*u+ux*v));hi=Math.max(hi,t)}lo=Math.min(lo,pr)}
        const box=(u0,u1,v0,v1)=>{const xs=[],zs=[];for(const u of [u0,u1])for(const v of [v0,v1]){xs.push(a[0]+ux*u-uz*v);zs.push(a[1]+uz*u+ux*v)}
          return [(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...zs)+Math.max(...zs))/2,Math.max(...xs)-Math.min(...xs)+.2,Math.max(...zs)-Math.min(...zs)+.2]};
        const [cx,cz,w,dd]=box(u0,u1,-half,half);
        const piece=shaped(cx,cz,w,dd,hi+.01,kind,(x,z)=>{const u=along(x,z);return u>=u0&&u<=u1&&Math.abs(across(x,z))<half},hi+.01-(lo-.6));
        piece.topAt=(X,Z)=>top(X-origin,Z);pieces.push(piece);
        if(!rails)continue;
        for(const side of [-1,1]){
          const r0=Math.max(u0,.8,s>0?trimAt(s-1,s):0),r1=Math.min(u1,L-.8,s<P.length-2?L-trimAt(s,s+1):L);if(r1<=r0)continue;
          const [rx,rz,rw,rd]=box(r0,r1,side*half,side*(half+.25));
          const rail=shaped(rx,rz,rw,rd,hi+1.21,'bridgeRail',(x,z)=>{const u=along(x,z),v=across(x,z)*side;return u>=r0&&u<=r1&&v>=half&&v<half+.25},hi+1.21-(lo-.4));
          rail.topAt=(X,Z)=>top(X-origin,Z)+1.2;rail.noClimb=true;canopy.rails.push(rail);pieces.push(rail);
        }
      }
      // Joint pad (no rail gap leaves a wedge open at a bend) at every interior corner.
      if(s>0){const pad=shaped(a[0],a[1],2*half+.4,2*half+.4,a[2]+.001,kind,(x,z)=>Math.hypot(x-a[0],z-a[1])<half+.15,.6);const sA=segs[s-1],sB=segs[s],on=(sg,x,z)=>sg.profile(Math.max(0,Math.min(sg.L,sg.along(x,z))));
        pad.topAt=(X,Z)=>{const x=X-origin;return Math.max(groundAt(x,Z),Math.min(on(sA,x,Z),on(sB,x,Z)))};pieces.push(pad)}
    }
    const sp={pts:P,segs,pieces,half,bump,kind,a:P[0].slice(0,2),b:P.at(-1).slice(0,2),
      topAt:(X,Z)=>{const x=X-origin;for(const s of segs){const u=s.along(x,Z);if(u>=0&&u<=s.L&&Math.abs(s.across(x,Z))<half)return s.top(x,Z)}return groundAt(x,Z)}};
    sp.L=segs.reduce((s,q)=>s+q.L,0);sp.h0=P[0][2];sp.h1=P.at(-1)[2];
    return sp;
  }
  // Crossing perpendicular to a channel polyline at point i: each end marches out to the first dry bank.
  const crossAt=(line,i,bump,half=1.7)=>{const a=line[i],b=line[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l;
    const dry=(s,r)=>groundAt(a[0]+nx*s*r,a[1]+nz*s*r)>=LV.ground-.02;
    const end=s=>{let r=a[2]+2;while(r<30&&!(dry(s,r)&&dry(s,r+1)))r+=.25;return [a[0]+nx*s*(r+.9),a[1]+nz*s*(r+.9)]};
    return walkway([end(1),end(-1)],{bump,half})};
  // A post-supported crescent projects over the southwest river bank.
  const edge=contour([[75,-35],[84,-35],[89,-29],[90,-20],[86,-15],[79,-16],[74,-21],[73,-28]]);
  const pier=canopy.pier=shaped(81,-25,20,24,22.6,'canopyPlank',(x,z)=>inPoly(edge,x,z),.44);
  pier.outline=edge;pier.topAt=()=>pier.h;
  canopy.spans={
    // Curved (Japanese-style) arched footbridges over the river. west = 3 (B), north = 5 (B), east = C.
    west:walkway([[57,-31],[76,-29,pier.h]],{bump:2.4,half:2.2}),north:crossAt(LOOP,74,2),east:crossAt(LOOP,165,2.1),
    // Short low footbridges over the little branches and the culvert source (C).
    inlet:crossAt(INL,12,.9,1.5),outlet:crossAt(OUT,12,.9,1.5),
    // Over the culvert source just south of the boss clearance (east-west, between the source banks).
    source:(()=>{const z=-111.5,dry=x=>groundAt(x,z)>=LV.ground-.02;let a=118,b=118;while(a>100&&!(dry(a)&&dry(a-1)))a-=.25;while(b<136&&!(dry(b)&&dry(b+1)))b+=.25;
      return walkway([[b+.9,z],[a-.9,z]],{bump:1.2,half:1.5})})()
  };
  // Optional upper walk above the dry north-bank trail. Both ends return
  // to route C. The existing water arch is farther west and lower down.
  const ridge=canopy.ridge={
    x0:160.5,x1:169.6,half:2.65,
    centre:x=>-123.15+(x-163)/13,
    soffit:v=>24.9+1.65*Math.sqrt(Math.max(0,1-(v/2.65)**2)),
  };
  const ridgeWalk=canopy.spans.ridge=walkway([
    [142.7,-125.7],[157,-128.4,27.7],[168.7,-126.4,27.7],[175.7,-125.9,27.7],[182.5,-115.7],
  ],{half:1.55});
  ridge.walk=ridgeWalk;
  ridge.shell=[];
  const ridgeBlock=(v0,v1,bottom,top)=>{
    const z=(ridge.centre(ridge.x0)+ridge.centre(ridge.x1)+v0+v1)/2;
    const solid=shaped((ridge.x0+ridge.x1)/2,z,ridge.x1-ridge.x0+.2,v1-v0+1,top,'riverStone',
      (x,z)=>x>=ridge.x0&&x<=ridge.x1&&z-ridge.centre(x)>=v0&&z-ridge.centre(x)<=v1,top-bottom);
    ridge.shell.push(solid);
  };
  ridgeBlock(-5.8,-ridge.half,19.8,26.95);
  ridgeBlock(ridge.half,5.6,19.8,26.95);
  for(let i=0;i<14;i++){
    const a=-ridge.half+2*ridge.half*i/14,b=-ridge.half+2*ridge.half*(i+1)/14;
    ridgeBlock(a,b,Math.min(ridge.soffit(a),ridge.soffit(b)),26.95);
  }
  const allPieces=Object.values(canopy.spans).flatMap(s=>s.pieces);
  // Which end of a span is nearer a point.
  const ends=(sp,x,z)=>{const [a,b]=[sp.a,sp.b];return Math.hypot(a[0]-x,a[1]-z)<Math.hypot(b[0]-x,b[1]-z)?[a,b]:[b,a]};
  const padC=id=>{const p=PADS.find(q=>q.id===id);return [(p.x0+p.x1)/2,(p.z0+p.z1)/2]};
  // ---- Walking routes (local [x,z] waypoints on dry ground or span decks; shared by the view and the tests).
  {const S=canopy.spans,[w0,w1]=ends(S.west,54,-43),[n0,n1]=ends(S.north,103,-72),[e0,e1]=ends(S.east,154,-47),
     [o0,o1]=ends(S.outlet,182,-60),[i0,i1]=ends(S.inlet,182,-62),[s0,s1]=ends(S.source,130,-118);
   canopy.routes={
     A:[padC('entry'),[52,-54],[50,-70],[52,-88],[54,-104],[60,-116],[74,-122],[88,-122],padC('junction')],
     B:[padC('entry'),[54,-34],w0,w1,[81,-29],[82,-35],[83,-42],[86,-60],padC('pavilion'),[101,n0[1]+4],n0,n1,padC('junction')],
     C:[padC('pavilion'),[120,-62],[140,-52],padC('cove'),e0,e1,[178,-64],i0,i1,[184,-106],[176,-122],[150,-124],[132,-120],s0,s1,[106,-112],padC('junction')],
     plaza:[[178,-60],o0,o1,padC('plaza')]};
   canopy.junction=padC('junction');canopy.culvertApproach=[112,-119]}
  // Sightline screens (solid planting / rock piles) on land, clear of every route.
  const screen=(x,z,w,dd,ht,kind='canopyHedge')=>{const g=groundAt(x,z),b=bed(x,z,w,dd,g+ht,kind,g+ht+8);b.ground=g;return b};
  canopy.hedges=[screen(43,-96,3,9,2.6),screen(66,-128,9,3,2.6,'canopyRock'),screen(126,-82,8,3,2.4),screen(92,-36,3,7,2.4,'canopyRock'),
    screen(188,-92,3,7,2.4),screen(140,-128,8,3,2.4,'canopyRock'),screen(226.5,-56,2,8,2.6)];
  // Solid cores on the dry shoulders only; leave the river bed and ring lane open below the lintel.
  canopy.outcrop=[bed(144,-114,6,4.6,28.4,'riverStone'),bed(148,-96,6,4.6,28.4,'riverStone'),
    bed(146,-105,5,15,30,'riverStone',3.4)];
  // ---- Ring grate: low curved permeable bars (1.5 over the restored water), seated into both banks.
  const grateNear=(x,z)=>{let best=1e9;for(let i=0;i<GRATE.length-1;i++){const a=GRATE[i],b=GRATE[i+1],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz));best=Math.min(best,hyp(x-a[0]-dx*t,z-a[1]-dz*t))}return best};
  canopy.grate=shaped(63,-10,26,33,LV.water+1.5,'canopyGrate',(x,z)=>grateNear(x,z)<.22,LV.water+1.5-LV.apron+.6);
  canopy.grate.noClimb=true;canopy.grate.pts=GRATE;canopy.grate.bar=.32;canopy.rails.push(canopy.grate);
  // Return the grate ends to the retaining face so swimmers cannot slip round a post.
  for(const i of [0,GRATE.length-1]){
    const a=GRATE[i],b=wallLine[i];
    const end=shaped(a[0],a[1],5,5,canopy.grate.h,'canopyGrate',(x,z)=>{
      const dx=b[0]-a[0],dz=b[1]-a[1],u=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz));
      return hyp(x-a[0]-u*dx,z-a[1]-u*dz)<.22;
    },4);
    canopy.rails.push(end);
  }
  // North source and the two downstream encounters.
  canopy.culvert={x:origin+118,z:-126.6,y:LV.bed,r:3.2,jam:0};
  // v0.97 Sun Wheel intake (local coords). A small pipe (r 1.0, about a third of the culvert's 3.2) takes lazy-river water
  // at the west bank of the north-west reach (z -105), runs buried under the knoll, crosses the closed slot behind the
  // court rim and passes through the brown wall. On the far-bank side it pours down onto a small turbine in a pit inside
  // a closed turbine house, which drives the Sun Wheel by a shaft. Nothing is switched: the flow follows the river surface
  // over the intake lip (dry: none; the cleared fill raises it), the turbine eases up behind it, the wheel behind that.
  // Not a passage: the house, stub and shaft are solid; the pipe is out of reach inside the bank, slot and wall.
  {
    const H=canopy.hydro={r:1,lip:19.9,z:-105,q:0,
      intake:{x:76.2,y:20.55},bank:70,rim:47,wallE:39,wallW:33,outlet:{x:32.9,y:20.2},
      pit:{x0:27.6,x1:33,z0:-107.8,z1:-102.2,floor:BANK-4.2},
      house:{x0:26.6,x1:33,z0:-108.6,z1:-101.4,top:23.4},
      turbine:{x:30.4,y:BANK-2.4,r:1.5,spin:0,speed:0},
      wheel:{x:.8,z:bankEdge-31.9,y:BANK+15.58,r:15.5,yaw:.39,period:2.3,cars:12,turn:0,angle:0,speed:0}};
    const W=H.wheel,toW=(lx,lz)=>[W.x+lx*Math.cos(W.yaw)+lz*Math.sin(W.yaw),W.z-lx*Math.sin(W.yaw)+lz*Math.cos(W.yaw)];
    // The station sits 0.08 above grade so a waiting passenger can step on.
    // Level car decks share the wheel's coordinate frame. The bottom
    // station faces the plaza; the first high pause on the west meets land.
    W.toWorld=toW;
    const [bx,bz]=toW(0,3.02);
    W.board={x:origin+bx,z:bz,y:BANK};
    W.decks=Array.from({length:W.cars},(_,car)=>{
      const b=Object.assign(bed(bx,bz,5.4,4.8,BANK,'wheelCar',.87),{car,hydro:true,oneWay:true,broken:true});
      b.contains=(x,z)=>{
        const dx=x-b.x,dz=z-b.z,c=Math.cos(W.yaw),s=Math.sin(W.yaw);
        return Math.abs(c*dx-s*dz)<2.78&&Math.abs(s*dx+c*dz)<2.48;
      };
      return b;
    });
    W.ridge=bed(-24.85,-93.5,16.3,51,BANK+16.4,'hill');
    W.land={x:origin-18.5,z:toW(-W.r,3.02)[1],y:W.ridge.h};
    W.rails=[];
    function rail(x,z,w,depth,y){
      const b=bed(x,z,w,depth,y+1.08,'ridgeRail',1.08);b.hydro=true;W.rails.push(b);
    }
    // Leave the striped dismount zone clear of fencing.
    // Protect the short west return where the channel floor ends.
    rail(-24.6,-64.5,16.8,.15,BANK);
    rail(-24.85,-68.2,16.3,.14,W.ridge.h);
    for(const [a,b] of [[-119,W.land.z-5],[W.land.z+5,-68.2]])
      rail(-16.88,(a+b)/2,.14,b-a,W.ridge.h);
    const S=orange.summit;
    for(const f of [S.f1,S.f2])for(const side of [-1,1]){
      // Short sloped guard spans use the same grade as the walking surface.
      for(let j=0;j<10;j++){
        const x=-30.5+.95*(j+.5);
        rail(x,f.z+side*1.58,.95,.1,f.topAt(origin+x));
        const r=W.rails.at(-1);r.thickness=1.5;r.h+=.37;r.topAt=X=>f.topAt(X)+1.08;
      }
    }
    rail(-17.27,-95,.14,9.2,S.land.h);
    rail(-20.94,-95,.12,2.8,S.land.h);
    for(const z of [-90.46,-99.54])rail(-19.1,z,3.8,.12,S.land.h);
    for(const z of [-96.46,-104.94])rail(-34.25,z,7.5,.12,S.deck.h);
    rail(-30.56,-102.3,.12,5.4,S.deck.h);
    rail(-37.94,-97.97,.12,3.14,S.deck.h);
    W.gardens=[[-10,-74],[16,-77]].map(([x,z])=>{
      const b=bed(x,z,5.56,2.56,BANK+.91,'wheelPlanter',.91);
      b.hydro=true;return b;
    });
    W.feet=[toW(-7,-.08),toW(7,-.08)];W.gear=toW(0,-1.3);H.shaft=[[30.4,H.house.z0],W.gear];
    const solid=b=>Object.assign(b,{hydro:true,noClimb:true});
    H.stub=solid(bed((H.bank+H.intake.x)/2,H.z,H.intake.x-H.bank+.4,2.2,H.intake.y+1,'canopyPipe',2.6));
    H.houseBox=solid(bed((H.house.x0+H.house.x1)/2,(H.house.z0+H.house.z1)/2,H.house.x1-H.house.x0,H.house.z1-H.house.z0,H.house.top,'sunHouse',H.house.top-BANK+.5));
    const [a,b]=H.shaft,sx=b[0]-a[0],sz=b[1]-a[1],L2=sx*sx+sz*sz;
    H.shaftBox=solid(shaped((a[0]+b[0])/2,(a[1]+b[1])/2,Math.abs(sx)+1,Math.abs(sz)+1,BANK+.75,'sunShaft',(x,z)=>{const t=clamp(((x-a[0])*sx+(z-a[1])*sz)/L2);return Math.hypot(x-a[0]-sx*t,z-a[1]-sz*t)<.4},1.25));
    H.feet=[...W.feet,W.gear].map(([x,z],i)=>solid(bed(x,z,i<2?1:1.6,i<2?1:1.6,BANK+(i<2?1.6:1.4),'sunFoot',2)));
  }
  canopy.boss={x:origin+118,z:-121,r:6.5};  // clearance reserved for the later Canopy boss (the culvert basin)
  canopy.worksReserve={x0:74,x1:150,z0:site.dz+34,z1:site.dz+59};  // Filter Works' 76 × 25 future boss space, on the south side to keep the north strip clear
  const home=(x,z,w,dd)=>({x:origin+x,z,w,d:dd,h:LV.bed});
  canopy.beats=[{x:origin+LOOP[15][0],z:LOOP[15][1],name:'west reach'},{x:origin+canopy.junction[0],z:canopy.junction[1],name:'north junction'},
    {x:origin+canopy.culvertApproach[0],z:canopy.culvertApproach[1],name:'culvert approach'},{x:origin+118,z:-119,name:'culvert'}];
  // World positions at the three bank faces. Forward points into the open river.
  if(globalThis.createBoss){
    // Extend from the mouth back into the solid rim. Keep the attacks,
    // clearance checks, colliders and the built shell in one local frame.
    const tidalYaw=-.96;
    canopy.outlets=[
      Object.assign(canopy.culvert,{name:'Timber',yaw:0,setback:5.6,reach:8.6}),
      {name:'Tidal',x:origin+219+2.4*Math.sin(tidalYaw),z:-80+2.4*Math.cos(tidalYaw),y:LV.lagoonBed,
        yaw:tidalYaw,setback:4.8,reach:11,depth:10,half:4.32},
      {name:'Stone',x:origin+161.75,z:-19.1,y:LV.bed,yaw:Math.PI-.16,setback:7.5,reach:7.5,depth:11,half:3.94}
    ];
    for(const [i,o] of canopy.outlets.entries()){
      o.bit=1<<i;o.jam=0;
      const sn=Math.sin(o.yaw),cs=Math.cos(o.yaw),x=o.x+sn*o.setback,z=o.z+cs*o.setback;
      const point=(u,v)=>({x:x+u*cs+v*sn,z:z-u*sn+v*cs});
      const side=p=>(p.x-x)*cs-(p.z-z)*sn,forward=p=>(p.x-x)*sn+(p.z-z)*cs;
      const bed=(a,b)=>groundAt(a-origin,b);
      if(i){
        const {depth,half}=o,mid=(.65-depth)/2,len=depth+.65,w=2*half;
        const contains=(a,b)=>{
          const u=a+origin-o.x,v=b-o.z,f=u*sn+v*cs;
          return Math.abs(u*cs-v*sn)<half&&f> -depth&&f<.65;
        };
        o.headwall=shaped(o.x-origin+sn*mid,o.z+cs*mid,
          w*Math.abs(cs)+len*Math.abs(sn),w*Math.abs(sn)+len*Math.abs(cs),
          28.205,'culvertHeadwall',contains,10);
      }
      const site={point,yaw:o.yaw,bed,floor:(a,b)=>canopy.fill?Math.max(bed(a,b),canopy.river.surface):bed(a,b),
        // Surviving bay bots wade once the river refills (boss.js keeps them above it).
        water:(a,b)=>canopy.fill>0&&canopy.river?.contains(a,b)?canopy.river.surface:null,
        near:p=>forward(p)>1&&forward(p)<o.reach+3&&Math.abs(side(p))<6&&p.y<LV.ground+.35,
        aim:(p,dir)=>point(Math.max(-2.6,Math.min(2.6,side(p)+dir*2.8)),Math.max(5.5,Math.min(o.reach,forward(p))))};
      // Only the carrier looks farther up the channel. Its guards, close
      // sweep and bomb rules keep the original pad. A seen clip is required
      // even if a dash or a spawn places the player inside the old pad.
      const range=[17.8,19.5,16.5][i],wide=[9,10,11][i];
      let screens;
      site.notice=p=>{
        if(i<2&&!(canopy.intros&o.bit))return false;
        const v=forward(p),u=side(p);
        if(v<=1||v>=range||Math.abs(u)>=wide||p.y>=LV.ground+.35||p.y<LV.lagoonBed-.35)return false;
        const x1=p.x-origin;
        if(!site.near(p)&&!wet(x1,p.z))return false;
        // Cache only nearby solids. Their broken flags and top surfaces
        // remain live across bridge destruction and save restoration.
        screens??=platforms.filter(b=>b.kind!=='canopyFloor'&&!b.oneWay&&
          Math.abs(b.x-x)<b.w/2+22&&Math.abs(b.z-z)<b.d/2+22&&b.h>o.y+.45);
        const n=Math.ceil(Math.hypot(u,v)/.32),eye=bed(x,z)+3.95;
        for(let j=1;j<=n;j++){
          const f=j/n,px=x+(p.x-x)*f,pz=z+(p.z-z)*f,py=eye+(p.y+.61-eye)*f;
          if(bed(px,pz)>py)return false;
          for(const b of screens){
            if(b.broken||Math.abs(b.x-px)>b.w/2+.16||Math.abs(b.z-pz)>b.d/2+.16)continue;
            const top=b.topAt?b.topAt(px,pz):b.h;
            if(py>=top||py<b.h-(b.thickness||1.6))continue;
            if(b.contains?b.contains(px,pz):b.radius?Math.hypot(px-b.x,pz-b.z)<b.radius:true)return false;
          }
        }
        return true;
      };
      o.station=createBoss({x,z,h:bed(x,z),d:9.2,w:12},[],site);
      d.sentries.push(...o.station.units);  // three persistent bay slots per outlet, registered once
    }
    // A seen bit belongs to the strike, not to a clear. Legacy cleared
    // saves keep their intact crossing. Neither clip is a combat state.
    canopy.entrance=(p,dt,moving)=>{
      if(!canopy.intro){
        if(!moving||!works.online||p.y>LV.deck+2.2||((canopy.mask|canopy.intros)&3)===3)return false;
        for(let i=0;i<2;i++){
          const o=canopy.outlets[i],st=o.station,b=st.boss;
          if((canopy.intros|canopy.mask)&o.bit||!st.active||b.hits||b.released||b.sweepCool>0||b.state!=='idle'||st.wave.on||st.bombs.length)continue;
          const dx=p.x-b.x,dz=p.z-b.z,bridge=i===0;
          const ahead=dx*Math.sin(o.yaw)+dz*Math.cos(o.yaw);
          if(ahead<0||Math.hypot(dx,dz)>(bridge?16.3:17))continue;
          // A jumping arrival can already be standing on the bridge.
          // Never take a supporting deck away during a camera lock.
          if(bridge&&canopy.spans.source.pieces.some(q=>q.contains(p.x,p.z)))continue;
          canopy.intro={o,bridge,t:0,hit:bridge?1.48:1.6,end:bridge?3.18:3.78};
          break;
        }
        if(!canopy.intro)return false;
      }
      const cut=canopy.intro,{o,hit,bridge}=cut;
      cut.t+=dt;
      if(cut.t>=hit&&cut.t-dt<hit){
        markEntrances(canopy.intros|o.bit);
        parkSave.save();
        globalThis.sound?.('slam');
      }
      if(!bridge&&cut.t>=2.32&&cut.t-dt<2.32)globalThis.sound?.('spin');
      if(cut.t>=cut.end){
        o.station.boss.stateT=0;
        canopy.intro=null;
      }
      return true;
    };
    canopy.fight=(dt,env)=>{
      if(!works.online||!dt)return;
      for(const o of canopy.outlets){
        const st=o.station,b=st.boss;
        // A committed bay wave finishes rolling out even after the boss is retired.
        if(!st.active){st.tickUnits(dt);continue}
        if(b.state==='idle'&&Math.hypot(env.player.x-b.x,env.player.z-b.z)>22&&!st.wave.on)continue;
        st.update(dt,env);
        if(b.stage==='wreck'&&!(canopy.mask&o.bit)){
          // Boss cleanup only: bots already out survive the culvert opening (reset/exit still clears them).
          st.retire();o.jam=.001;canopy.mask|=o.bit;canopy.open=canopy.mask===7;
          d.notice=3;d.message=o.name+' outlet flowing · '+clears()+'/3';parkSave.save();
        }
      }
    };
  }else{
  // Legacy stripped builds without the combat script.
  canopy.guards=[{home:home(115.5,-117,3,4),range:1.6,phase:0,dx:0,lane:0},{home:home(120.5,-115.5,3,3),range:1.4,phase:1,kind:'spring',dx:0,lane:0},
    {home:home(118,-121.5,7,6),range:1.8,phase:.5,hunts:true,dx:0,lane:0}];
  canopy.encounter=patrolEntrance({x:origin+118,y:LV.bed,z:-126},canopy.guards,()=>parkSave.save());
  canopy.encounter.shared='All three culvert guards (shared by routes A and B) must be down for the clear';
  d.sentries.push(...canopy.guards);
  }
  // Log jam in the source bed below the culvert (visible with the pipe's jam); the flood washes it out.
  canopy.debris=[bed(118,-104.5,5.4,1.3,LV.bed+1.05,'canopyLog',1.5),bed(116.5,-102.6,3,1.2,LV.bed+.7,'canopyLog',1.2)];
  // A few separated low puddles on the exposed bed before the clear (view only: no water object, no current).
  canopy.puddles=[[2,.5,1.6],[5,.4,1.3],[9,.6,1.8],[14,.3,1.4],[18,.7,1.5],[22,.4,1.3]].map(([s,t,r])=>{const k=Math.round((s+t)*LPER)%LOOP.length;return {x:LOOP[k][0]+.6,z:LOOP[k][1]-.4,r}});
  // River water object: physically present only once the jam is cleared (fill > 0); rises from the dry bed.
  canopy.river=canopy.basin={x:origin+(PL.x0+PL.x1)/2,z:(PL.z0+PL.z1)/2,w:PL.x1-PL.x0,d:PL.z1-PL.z0,h:LV.bed-.4,surface:LV.sheen,kind:'canopyBasin',contains:(X,Z)=>wet(X-origin,Z),floorAt:(X,Z)=>groundAt(X-origin,Z)};
  // Current: the loop and source for swimmers and waders; a gentle .35 into the inlet, .6 down the outlet back to the
  // loop (nothing gets stranded); the lagoon and apron are calm.
  canopy.flow=(X,Z,y)=>{
    if(canopy.fill<=0)return null;const x=X-origin;if(!wet(x,Z)||y>canopy.river.surface+.05||canopy.fill<1&&groundAt(x,Z)>=canopy.river.surface)return null;
    const k=cellOf(x,Z),ch=GR.c[k];if(ch===4||ch===5)return null;
    const v=(ch===6?.35:ch===7?.6:y<canopy.river.surface-.5?.9:.7)*canopy.fill;return {x:GR.tx[k]*v,z:GR.tz[k]*v};
  };
  // Edges: tall planted rims (bank + 7) on the back edges, a low railed hedge (1.3, no climb) on the hub and Works
  // sides so the raised river reads from below. The fall crest stays open; the flat and brown wall back the rest.
  const RIM=LV.ground+7,edgeNear=(a,b,x,z)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz));return hyp(x-a[0]-dx*t,z-a[1]-dz*t)};
  canopy.rim=[];canopy.edgeRails=[];
  PLY.forEach((q,i)=>{const r=PLY[(i+1)%PLY.length],a=[q[0],q[1]],b=[r[0],r[1]],kind=q[2];if(kind==='lip'||kind==='open')return;
    if(Math.abs(a[1]+128)<.1&&Math.abs(b[1]+128)<.1)return; // culvert headwall (drawn and solid in the view's wall below)
    const cx=(a[0]+b[0])/2,cz=(a[1]+b[1])/2,w=Math.abs(b[0]-a[0])+.6,dd=Math.abs(b[1]-a[1])+.6;
    // The low timber railing remains visible in front of the planted cliffs.
    // Give those rocks a continuous no-climb face up to their crown.
    const bluff=Math.min(a[0],b[0])>=(kind==='rim'?188:69);
    if(bluff)shaped(cx,cz,w+.6,dd+.6,31,'canopyRim',(x,z)=>edgeNear(a,b,x,z)<.55,15);
    if(kind==='rim'){
      // The two high rock piles at z -128 give a charged jump enough
      // altitude to clear the old crown. Raise just the backing runs.
      const high=Math.max(a[1],b[1])<=-132&&[66,140].some(x=>edgeNear(a,b,x,-128)<14);
      const crown=high?32:RIM;
      const piece=shaped(cx,cz,w,dd,crown,'canopyRim',(x,z)=>edgeNear(a,b,x,z)<.3,crown-10);
      Object.assign(piece,{a,b});canopy.rim.push(piece);return;
    }
    let lo=1e9,hi=-1e9;for(let t=0;t<=1;t+=.05){const g=groundAt(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);lo=Math.min(lo,g);hi=Math.max(hi,g)}
    const piece=shaped(cx,cz,w,dd,hi+1.3,'bridgeRail',(x,z)=>edgeNear(a,b,x,z)<.22,hi+1.3-lo+2);
    piece.topAt=(X,Z)=>groundAt(X-origin,Z)+1.3;Object.assign(piece,{a,b,lowRim:true,noClimb:true});canopy.rails.push(piece);canopy.edgeRails.push(piece)});
  // The raised walk puts the old rim within a chain jump. Extend the
  // continuous cliff above only the rim segments reachable from this walk.
  const ridgeBack=[[146,-134],[162,-134],[176,-130],[184,-118],[188,-104]];
  for(let i=1;i<ridgeBack.length;i++){
    const a=ridgeBack[i],b=ridgeBack[i-1],crown=i===4?34:35.2;
    const cliff=shaped((a[0]+b[0])/2,(a[1]+b[1])/2,Math.abs(b[0]-a[0])+1,
      Math.abs(b[1]-a[1])+1,crown,'canopyRim',
      (x,z)=>edgeNear(a,b,x,z)<.52,crown-20.5);
    canopy.rim.push(Object.assign(cliff,{a,b,ridgeBack:true}));
  }
  // Culvert headwall: the north rim notch behind the pipe.
  canopy.rim.push(Object.assign(bed(118,-128.2,16,.6,RIM,'canopyRim',RIM-10),{a:[110,-128],b:[126,-128]}));
  // The brown wall's lower top (24) is within a jump of the low west walk: keep it out of reach north of the passage.
  canopy.rim.push(Object.assign(bed(39.4,-67,.4,38,RIM,'canopyRim',RIM-14),{a:[39.2,-86],b:[39.2,-48]}));
  canopy.southRail=canopy.edgeRails[0];
  // The fixed west passage meets the descending branch only at full pressure.
  const westLeafHeight=4.64;
  canopy.exit={trail:{a:[44,-44],b:[39.5,-44],half:1.5,h0:LV.deck,h1:LV.deck,L:4.5,topAt:()=>LV.deck},
    floor:bed(36,-44,6,3,LV.deck,'landing',28),
    door:bed(34.32,-44,.22,3,LV.deck+westLeafHeight,'returnGate',westLeafHeight),
    label:'WEST SHORTCUT'};
  canopy.exit.door.exitDoor=true;
  // Follow the cliff coping, independent of the stair cut on the other side of the ledge.
  {
    const west=canopy.exit, jamb=west.door, face=jamb.x-origin;
    west.height=7.85;
    const post=z=>[face+.62*clamp((z+36)/14)**2,z,LV.deck];
    west.pickets=[[-48.3,-45.67].map(post),[-42.33,-39.45,-36.6,-33.7,-30.8,-27.9,-25,-22].map(post)];
    // Close the return inside the sandstone. Only the short pedestrian leaf moves.
    bed((face+39.4)/2,-48.22,39.4-face,.44,LV.deck+west.height,'canopyRim',west.height);
    west.header=bed(face,jamb.z,jamb.w,jamb.d,LV.deck+west.height,'fence',west.height-jamb.thickness);
    Object.assign(west.header,{base:jamb.h,riverPart:true});
    for(const run of west.pickets)for(let i=1;i<run.length;i++){
      const a=run[i-1],b=run[i],dx=b[0]-a[0],dz=b[1]-a[1],len2=dx*dx+dz*dz;
      const panel=shaped((a[0]+b[0])/2,(a[1]+b[1])/2,Math.abs(dx)+.6,dz+.6,a[2]+west.height,'fence',
        (x,z)=>{if(z<a[1]-.3||z>b[1]+.3)return false;
          const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/len2);
          return (x-a[0]-dx*t)**2+(z-a[1]-dz*t)**2<.29**2},a[2]-b[2]+west.height+.2);
      panel.topAt=(_,z)=>panel.h+(b[2]-a[2])*clamp((z-a[1])/dz);
    }
    west.pivot=[face,LV.deck,jamb.z-jamb.d/2];
    west.parked=bed(face+jamb.d/2,west.pivot[2],jamb.d,.18,jamb.h,'fence',jamb.thickness);
    west.parked.broken=true;
  }
  canopy.rails.forEach(r=>r.noClimb=true);
  // The shortcut door opens on the durable Canopy clear above the gap water.

  // Pump 2 stands on the island pavilion pad (4).
  {const [px,pz]=padC('pavilion');Object.assign(valves[1],{x:origin+px,y:groundAt(px,pz),z:pz});canopy.pavilion={x:origin+px,z:pz,w:10,d:8,h:valves[1].y}}
  // First-match order: spans, grate, debris and screens are tested before the landform beneath them.
  for(const b of [...canopy.outcrop,...ridge.shell,...canopy.hedges,canopy.grate,...canopy.debris,...allPieces,pier].reverse()){platforms.splice(platforms.indexOf(b),1);platforms.unshift(b)}
  const stages=[0,.10,.27,1]; // first two below swim depth even on the lowest bed
  function clears(){return (canopy.mask&1)+((canopy.mask>>1)&1)+((canopy.mask>>2)&1)}
  function resetFights(active){
    canopy.intro=null;
    for(const o of canopy.outlets||[]){
      if(active&&!(canopy.mask&o.bit))o.station.start(o.name.toLowerCase());
      else o.station.stop();
    }
  }
  function markEntrances(bits){
    canopy.intros=Number.isInteger(bits)&&bits>=0&&bits<=3?bits:0;
    for(const b of canopy.spans.source.pieces)b.broken=!!(canopy.intros&1);
  }
  function restoreOutlets(mask,bits){
    markEntrances(bits);
    canopy.mask=mask;canopy.open=mask===7;canopy.fill=stages[clears()];
    if(canopy.outlets){
      for(const o of canopy.outlets)o.jam=mask&o.bit?1:0;
      resetFights(d.active);
    }else{canopy.culvert.jam=+canopy.open;canopy.encounter.restore(null,canopy.open)}
  }
  function canopyReset(){canopy.waveEpoch=(canopy.waveEpoch||0)+1;restoreOutlets(0);hydroReset();canopySettle()}
  function hydroReset(){const H=canopy.hydro;H.q=0;for(const b of H.wheel.decks)b.broken=true;Object.assign(H.turbine,{spin:0,speed:0});Object.assign(H.wheel,{turn:0,angle:0,speed:0})}
  // River surface over the intake lip -> pipe flow -> turbine (eases up) -> wheel (starts once the turbine is going).
  function rideWheel(W,p){
    // The demo wheel's low-station scoop and passenger delta, rotated into XZ.
    const live=W.speed>.002;
    let carried=false;
    for(const b of W.decks){
      const a=W.angle+b.car*2*Math.PI/W.cars;
      const [x,z]=W.toWorld(W.r*Math.sin(a),3.02),h=W.y-W.r*Math.cos(a);
      const dx=x+origin-b.x,dz=z-b.z;
      const riding=live&&!b.broken&&!carried&&d.aboard(p,b);
      b.previousH=b.h;b.x=x+origin;b.z=z;b.h=h;b.broken=!live;
      const scoop=live&&!carried&&h<BANK+.21&&d.aboard(p,bank)&&b.contains(p.x,p.z)&&
        Math.hypot(p.x-W.board.x,p.z-W.board.z)<1.9&&Math.abs(b.x-W.board.x)<.38;
      if(riding||scoop){
        if(riding){
          p.x+=dx;p.z+=dz;
          // During the first quarter-turn, settle a stationary passenger
          // toward the open left edge. Walking or jumping always overrides.
          if(h> BANK+1 && h<W.land.y-2 && x<W.x && Math.hypot(p.vx,p.vz)<.15){
            const [tx,tz]=W.toWorld(W.r*Math.sin(a)-1.86,3.02);
            p.x+=(origin+tx-p.x)*.024;p.z+=(tz-p.z)*.024;
          }
        }
        p.y=h;carried=true;
      }
    }
  }
  function hydroTick(p,dt){
    const H=canopy.hydro,Tb=H.turbine,W=H.wheel;H.q=canopy.fill>=1?clamp((canopy.river.surface-H.lip)/.6):0;
    Tb.speed+=(H.q-Tb.speed)*Math.min(1,dt/1.4);if(Tb.speed<.002&&!H.q)Tb.speed=0;Tb.spin+=dt*Tb.speed*3.2;
    const drive=Tb.speed>.8?Tb.speed:0;W.speed+=(drive-W.speed)*Math.min(1,dt/2.6);if(W.speed<.002&&!drive)W.speed=0;
    // The original Sun Wheel motion (lands.js): slow through each car position, never stopping while driven.
    const pitch=2*Math.PI/W.cars;W.turn=(W.turn+dt/W.period*W.speed)%W.cars;W.angle=-pitch*(W.turn-.87*Math.sin(2*Math.PI*W.turn)/(2*Math.PI));
    rideWheel(W,p);
  }
  function canopySettle(){
    const B=canopy.river;B.surface=LV.sheen+(LV.water-LV.sheen)*canopy.fill;
    if(canopy.open&&canopy.guards?.some(e=>!e.cleared))canopy.encounter.restore(null,true);
    for(const b of canopy.debris)b.broken=(canopy.mask&1)?true:undefined;
    canopy.exit.door.broken=canopy.fill===1?true:undefined;
    canopy.exit.parked.broken=!canopy.exit.door.broken;
  }
  function canopyTick(p,dt){
    if(canopy.encounter){
      canopy.encounter.tick(dt);
      if(!canopy.open&&canopy.guards.every(e=>e.cleared)){
        canopy.mask=7;canopy.open=true;canopy.culvert.jam=.001;parkSave.save();
      }
    }
    const outlets=canopy.outlets||[canopy.culvert];
    for(const o of outlets)if(o.jam>0&&o.jam<1)o.jam=Math.min(1,o.jam+dt/1.6);
    const target=stages[clears()];
    if(canopy.fill<target&&!outlets.some(o=>o.jam>0&&o.jam<.6)){
      canopy.fill=Math.min(target,canopy.fill+dt/(target===1?7:15));
      if(canopy.fill===1){d.notice=3.2;d.message='River full · It spills to the hub waterfall · Pump 2 is ready';globalThis.sound?.('heart');parkSave.save()}
    }
    canopySettle();
    hydroTick(p,dt);
  }
  {
    const baseWater=d.waterAt,inBasin=p=>canopy.fill>0&&(canopy.fill===1||groundAt(p.x-origin,p.z)<canopy.river.surface)&&canopy.river.contains(p.x,p.z)&&p.y>=canopy.river.h-.001;
    d.waterAt=p=>inBasin(p)?canopy.river:baseWater(p);
  }
  {
    const baseReset=d.reset;
    d.reset=function(p,active){baseReset.call(this,p,active);resetFights(active);canopySettle();lift2.h=lift2.goal=lift2.low;lift2.dwell=lift2.idle=0;lift2.armed=true};
  }
  // v0.98 crowd: visual-only NPCs (no platforms, triggers, pickups or saves). Every agent follows a fixed route as a
  // function of time, so its position is continuous at any update rate or detail level; crowd.js draws near rigs and far
  // instances. Routes are checked against the real collision in tests/crowd.cjs (floor underfoot, nothing at body height,
  // no water). Staff appear only with their zone's real completion flag; guests never enter staff-only rooms.
  {
    const hyp2=Math.hypot;
    function route(pts,o={}){
      const loop=o.loop!==false,y=o.y??PLAZA,pause=new Map(o.pause||[]),order=loop?[...pts.keys(),0]:[...pts.keys(),...[...pts.keys()].reverse().slice(1)];
      return {pts,y,loop,pause,order,len:order.slice(1).reduce((l,k,i)=>l+hyp2(pts[k][0]-pts[order[i]][0],pts[k][1]-pts[order[i]][1]),0)};
    }
    // Timeline for one agent: walk each leg at its speed, wait at pause nodes (facing given or onward).
    function timeline(R,speed){
      const ev=[];let T=0;
      for(let i=0;i<R.order.length-1;i++){
        const k=R.order[i],a=R.pts[k],b=R.pts[R.order[i+1]],w=R.pause.get(k);
        if(w&&!(R.loop&&i===0&&false)){ev.push({t:T,d:w[0],x:a[0],z:a[1],h:w[1]});T+=w[0]}
        const l=hyp2(b[0]-a[0],b[1]-a[1]);if(l>1e-6){ev.push({t:T,d:l/speed,a,b,l,h:Math.atan2(b[0]-a[0],b[1]-a[1])});T+=l/speed}
      }
      return {ev,T};
    }
    let dist=0;
    function agent(o){
      const R=o.route,TL=R?timeline(R,(o.speed||1.2)*1.12):null,y=o.y??R?.y??PLAZA;
      const A={role:o.role||'guest',zone:o.zone||'hub',accent:o.accent,dress:o.dress||null,clip:!!o.clip,seated:!!o.seated,shown:o.shown||(()=>true),y,
        roaming:!!TL,period:TL?TL.T:1,offset:o.offset||0,
        pose(t){
          if(!TL)return {x:o.at[0],y,z:o.at[1],h:o.face||0,v:0,s:0};
          let u=((t+A.offset*TL.T)%TL.T+TL.T)%TL.T,lo=0,hi=TL.ev.length-1;
          while(lo<hi){const m=(lo+hi+1)>>1;if(TL.ev[m].t<=u)lo=m;else hi=m-1}
          const e=TL.ev[lo],f=(u-e.t)/e.d;
          if(!e.a){const prev=TL.ev[(lo-1+TL.ev.length)%TL.ev.length];return {x:e.x,y,z:e.z,h:e.h??prev.h,v:0,s:0}}
          // Integrate a short linear acceleration at stops, preserving exact
          // leg endpoints and a common circuit period for each group.
          const ramp=Math.min(.22,.26/e.d);
          const start=TL.ev[(lo+TL.ev.length-1)%TL.ev.length].a?0:ramp;
          const end=TL.ev[(lo+1)%TL.ev.length].a?0:ramp;
          const norm=1-(start+end)/2;
          const u0=f<start?f*f/(2*start):f>1-end?norm-(1-f)**2/(2*end):f-start/2;
          const progress=u0/norm,l=e.l;
          const x=e.a[0]+(e.b[0]-e.a[0])*progress,z=e.a[1]+(e.b[1]-e.a[1])*progress;
          // Return to the shared waiting point before changing lanes.
          const side=R.loop?0:.45*smoothT(clamp(Math.min(start?progress*l:2,end?(1-progress)*l:2)/1.4));
          return {x:x+side*(e.b[1]-e.a[1])/l,y,z:z-side*(e.b[0]-e.a[0])/l,h:e.h,v:1,s:progress*l};
        }};
      return A;
    }
    const accents=[0x147fae,0xb464cf,0xe2563a,0x2fb38a,0xf2a33a,0x3a6fd8,0xd94f8a,0x8a6be0,0x2aa9c9,0xe07a2a,0x5bbf4a,0xc9473f];
    const pick=i=>accents[i%accents.length];
    const hub=[
      // [route, guests, speed] (local x, z on the plaza at PLAZA)
      [route([[8.5,8],[6,14],[0,16.5],[-6,14],[-8.5,8],[-6,2],[0,-.5],[6,2]],{pause:[[2,[4,Math.PI]],[6,[3,0]]]}),4,1.05],
      [route([[-6,30],[-14,24],[-22,24.5],[-34,24.6],[-44,24.4],[-45,27],[-38,32],[-30,41],[-18,45],[-8,41]],{pause:[[8,[5,Math.PI]],[3,[4,Math.PI]]]}),5,1.2],
      [route([[-10,-30],[-26,-25],[-38,-14],[-44,-2],[-36,3],[-22,-4],[-10,-12],[-4,-22]],{pause:[[3,[4,-Math.PI/2]]]}),4,1.15],
      [route([[10,-24],[9,-10],[9,2],[12,18],[22,23],[36,24],[41,28],[36,38],[24,36],[12,30]],{pause:[[2,[5,Math.PI/2]],[5,[3,Math.PI/2]]]}),5,1.25],
      [route([[-25,45],[-14,47.5],[0,43],[14,47.5],[25,45]],{loop:false,pause:[[0,[3,0]],[4,[3,0]]]}),4,1.1]
    ];
    const agents=[];
    hub.forEach(([R,n,sp],ri)=>{for(let i=0;i<n;i++)agents.push(agent({route:R,speed:sp,offset:i/n,accent:pick(agents.length+ri)}))});  // one speed per route keeps the spacing
    for(const [x,z,h] of [[12.5,-6,Math.PI/2],[12.8,1,Math.PI/2],[-30,19.3,Math.PI]])agents.push(agent({at:[x,z],face:h,accent:pick(agents.length)}));
    // Filter Works staff: 10 here plus the 2 already on the coolant deck (staff-crew.js) = 12 once Filter Works is restored.
    const sx=works.site.dx,sz=works.site.dz,online=()=>!!works.online,eng=(o)=>agents.push(agent({role:'engineer',zone:'works',dress:'engineer',accent:0xdde62a,shown:online,...o}));
    const floor=route([[84,44.5],[138,44.5],[138,57],[84,57]],{pause:[[1,[3,0]],[3,[3,Math.PI]]]});
    eng({route:floor,speed:1,offset:0,clip:true});eng({route:floor,speed:1.05,offset:.33});eng({route:floor,speed:.95,offset:.66,clip:true});
    eng({at:[101,47.6],face:0});eng({at:[125,41.3],face:Math.PI,clip:true});
    const deck=route([[92,23.5],[150,23.5]],{y:20,loop:false,pause:[[0,[4,Math.PI/2]],[1,[4,-Math.PI/2]]]});
    eng({route:deck,y:20,speed:1,offset:0,clip:true});eng({route:deck,y:20,speed:.9,offset:.5});
    const control=route([[80,30.2],[80,36]],{y:20,loop:false,pause:[[0,[5,Math.PI]],[1,[5,0]]]});
    eng({route:control,y:20,speed:.8,clip:true});eng({at:[72.5,35.6],y:20,face:-Math.PI/2});eng({at:[74,30.2],y:20,face:Math.PI});
    // --- Milestone 2 (v0.99) ---
    // Phase sequences: walk legs on [x,z,y] points (y follows real stairs/steps), waits, and custom timed poses
    // (the slide ride, floating). One timeline per sequence; agents on it are spaced by period/n.
    function sequence(phases){
      const ev=[];let T=0;
      for(const ph of phases){
        if(ph.walk){const P=ph.walk,sp=ph.speed||1.25;for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],l=hyp2(b[0]-a[0],b[1]-a[1],b[2]-a[2]);if(l<1e-6)continue;
          ev.push({t:T,d:l/sp,a,b,l,h:Math.atan2(b[0]-a[0],b[1]-a[1]),seated:!!ph.seated,sp});T+=l/sp}}
        else if(ph.wait){ev.push({t:T,d:ph.wait,x:ph.at[0],z:ph.at[1],y:ph.at[2],h:ph.face,seated:!!ph.seated});T+=ph.wait}
        else if(ph.timed){ev.push({t:T,d:ph.d,fn:ph.timed,seated:!!ph.seated});T+=ph.d}
      }
      return {ev,T};
    }
    function seqAgent(o){
      const TL=o.seq,A={role:'guest',zone:o.zone,accent:o.accent,dress:null,clip:false,seated:false,shown:o.shown,y:o.y||PLAZA,period:TL.T,offset:o.offset||0,
        pose(t){
          const u=((t+A.offset*TL.T)%TL.T+TL.T)%TL.T;let lo=0,hi=TL.ev.length-1;
          while(lo<hi){const m=(lo+hi+1)>>1;if(TL.ev[m].t<=u)lo=m;else hi=m-1}
          const e=TL.ev[lo],f=(u-e.t)/e.d;let q;
          if(e.fn)q=e.fn(f);
          else if(e.a)q={x:e.a[0]+(e.b[0]-e.a[0])*f,z:e.a[1]+(e.b[1]-e.a[1])*f,y:e.a[2]+(e.b[2]-e.a[2])*f,h:e.h,v:e.seated?0:1,s:(e.t+f*e.d)*e.sp};
          else{const prev=TL.ev[(lo-1+TL.ev.length)%TL.ev.length];q={x:e.x,y:e.y,z:e.z,h:e.h??prev.h??0,v:0,s:0}}
          q.seated??=e.seated;return q;
        }};
      return A;
    }
    // Lazy river: rings follow the loop's own centreline (the grate keeps that loop off the fall apron), only once the
    // river has refilled. The view draws the rings from the same function, so riders and rings never part.
    {
      const L=canopy.geom.loop,Ln=canopy.geom.loopLen,N=10;
      canopy.ringAt=(i,t)=>{const u=((i/N+t*.6/Ln)%1+1)%1,k=u*L.length,i0=Math.floor(k)%L.length,i1=(i0+1)%L.length,f=k-Math.floor(k);
        const x=L[i0][0]+(L[i1][0]-L[i0][0])*f+Math.sin(t*.4+i)*.8,z=L[i0][1]+(L[i1][1]-L[i0][1])*f+Math.cos(t*.3+i)*.8;
        return {x,z,y:canopy.river.surface,h:Math.atan2(L[i1][0]-L[i0][0],L[i1][1]-L[i0][1])}};
      canopy.ringCount=N;const full=()=>canopy.fill>=1;
      // v0.421: some of the ten river slots carry a loose pair or trio instead of a solo rider. Each group stays centred on
      // its slot (the free tubes between slots keep their spacing) and shares one drift, with uneven 2.4-2.8 m spacing and a
      // little lateral stagger; members breathe apart slightly so the group never reads as a rigid pack. [slot, along m, side m]
      const GU=[[0,0,0],[1,-1.25,.22],[1,1.35,-.2],[2,0,0],[3,-2.6,.2],[3,0,-.25],[3,2.4,.12],[4,0,0],[5,-1.4,-.22],[5,1.3,.25],
        [6,0,0],[7,0,0],[8,-2.5,-.18],[8,.1,.25],[8,2.7,-.12],[9,0,0]];
      canopy.guestCount=GU.length;
      const along=(u,m)=>{u=((u+m/Ln)%1+1)%1;const k=u*L.length,i0=Math.floor(k)%L.length,i1=(i0+1)%L.length,f=k-Math.floor(k);
        return [L[i0][0]+(L[i1][0]-L[i0][0])*f,L[i0][1]+(L[i1][1]-L[i0][1])*f]};
      canopy.guestAt=(j,t)=>{const [g,off,side]=GU[j],u=g/N+t*.6/Ln,c=along(u,0),a=along(u,-4),b=along(u,4);
        // Formation frame from a smoothed ±4 m chord, so the spacing holds through the bends and nobody jumps.
        const tl=Math.hypot(b[0]-a[0],b[1]-a[1])||1,tx=(b[0]-a[0])/tl,tz=(b[1]-a[1])/tl,w=GU.some((q,m)=>m!==j&&q[0]===g)?.55:.8;
        const m=off+.15*Math.sin(t*.37+j*1.7);
        const x=c[0]+tx*m+tz*side+Math.sin(t*.4+g)*w,z=c[1]+tz*m-tx*side+Math.cos(t*.3+g)*w;
        return {x,z,y:canopy.river.surface,h:Math.atan2(tx,tz),group:g}};
      for(let i=0;i<GU.length;i++)agents.push(Object.assign(agent({at:[0,0],accent:pick(agents.length+3)}),{zone:'canopy',ringIndex:i,seated:true,shown:full,period:Ln/.6,
        pose(t){const r=canopy.guestAt(i,t);return {x:r.x,y:r.y-.06,z:r.z,h:r.h,v:0,s:0,seated:true}}}));
      // Lagoon plaza loungers (existing boardwalk spots), seated facing the lagoon.
      const P=PADS.find(p=>p.id==='plaza');
      [[0,-.7],[0,.7],[1,0],[2,-.7],[2,.7],[3,0]].forEach(([c,dx])=>{const [x,z]=P.chairs[c];agents.push(Object.assign(agent({at:[x+dx,z],face:Math.PI,accent:pick(agents.length+5)}),{zone:'canopy',seated:true,shown:full,y:P.h+.5,
        pose(){return {x:x+dx,y:P.h+.5,z,h:Math.PI,v:0,s:0,seated:true}}}))});
      // v0.421 post-clear cohort: four guests stroll the flat lagoon plaza (the player's own pad), in front of and behind
      // the loungers with a pause at the water's edge. Only once all three outlets are clear, the river has refilled (like the riders), and no outlet boss
      // or intro is still live, so a partial or in-progress Canopy never shows them. Visual only: no collision or route ownership.
      const calm=()=>canopy.open&&canopy.fill>=1&&!canopy.intro&&!(canopy.outlets||[]).some(o=>o.station?.active);
      canopy.walkersShown=calm;
      const stroll=route([[189,-36.4],[197,-37],[206,-36.8],[214,-36.2],[216.5,-30.4],[208,-29.7],[199.5,-29.9],[190,-29.8]],{y:P.h,pause:[[1,[4,Math.PI]],[5,[3,0]]]});
      [0,.27,.5,.78].forEach((o,i)=>agents.push(agent({route:stroll,y:P.h,speed:[1,1.08,.96,1.04][i],offset:o,zone:'canopy',shown:calm,accent:pick(agents.length+7)})));
    }
    // One return walk and FIFO, with a separate travel profile per lane.
    {
      // A round trip takes up to 203.4 seconds. Keep a full circuit at 9.3 s per start.
      const N=22,top=launchY,slots=[[-140,5],[-140,6.3],[-140,7.6]],ease=u=>smoothT(clamp(u));
      const rides=palm.courses.map(course=>{
        // Ease off the pad, then follow the same arc and terminal speed as the player.
        const ride=[];
        let rideT=0;
        for(let dist=0;dist<course.length;){
          ride.push([rideT,dist]);
          const speed=course.speed*(.42+.58*clamp(dist/22))*ease((rideT+1/120)/.38);
          const dt=Math.min(1/60,(course.length-dist)/speed);
          rideT+=dt;dist+=speed*dt;
          if(course.length-dist<1e-7)break;
        }
        ride.push([rideT,course.length]);
        const distanceAt=f=>{
          const t=f*rideT,i=Math.min(ride.length-2,Math.floor(t*60)),a=ride[i],b=ride[i+1];
          return a[1]+(b[1]-a[1])*(t-a[0])/(b[0]-a[0]);
        };
        const rideAt=f=>{
          const t=f*rideT,p=course.path(distanceAt(f)/course.length);
          return {x:p.x-origin,y:p.y+.12,z:p.z,h:p.face,v:0,s:0,bank:p.bank,seat:1,cheer:ease(t/.6)};
        };
        return {duration:rideT,pose:rideAt,distanceAt};
      });
      const pool=pools.runout,surf=runout.surface,skimT=1.4,pace=1.9,walk=1.3;
      // Integral of the player's smoothstep deceleration, with space for a stroke before the shelf.
      const travel=(u,d,a,b)=>d*(a*u+(b-a)*u*u*u*(1-.5*u));
      const glide=travel(1,skimT,slide.speed,pace),stand=pool.profile.settle;
      const strokeT=(stand-glide)/pace,blendT=1,blendEnd=stand+travel(1,blendT,pace,walk);
      const poolT=skimT+strokeT+blendT+(-24.3-pool.lip-blendEnd)/walk;
      const splashdown=(f,lane)=>{
        const t=f*poolT,u=t/skimT,w=t-skimT-strokeT;
        const dist=u<1?travel(u,skimT,slide.speed,pace):w<0?stand+pace*w:
          w<blendT?stand+travel(w/blendT,blendT,pace,walk):blendEnd+(w-blendT)*walk;
        const x=pool.lip+dist,roll=ease((u-.45)/.55),rise=ease((w+.45)/1.15);
        const y=surf+.17-.18*ease(u*4)-.11*roll;
        const z=14+(palm.courses[lane].track.at(-1).z-14)*(1-ease((t-skimT)/(poolT-skimT)));
        return {x,y:y+(pool.floorAt(x)-y)*rise,z,h:Math.PI/2,v:rise,s:(t-poolT)*walk,
          seated:roll<.5,seat:1-roll,cheer:1-ease(u*1.65),stroke:roll*(1-rise),splash:t};
      };
      // Dry return on the south apron. Pass behind the sign, then
      // turn onto the rollers. Leave by the outside of the carrying lane.
      const belt={z:20.2,start:-38,end:-51.8,hood:-49,height:PLAZA+.14,halfWidth:1.02,speed:3.3,
        onDrums(x,z){
          const local=x-origin;
          return local<=this.start&&local>this.hood&&Math.abs(z-this.z)<=this.halfWidth;
        }};
      // Only rafts fit under the hood, even at full shutter travel.
      belt.housing=bed((belt.hood+belt.end)/2,belt.z,belt.hood-belt.end,2.62,
        belt.height+1.32,'returnHood',1.46);
      belt.housing.contains=(x,z)=>x-origin>belt.end-.32&&x-origin<belt.hood+.44&&Math.abs(z-belt.z)<1.55;
      const pickup=[-23,14,PLAZA],unload=[belt.start+.5,belt.z,PLAZA];
      const carryPath=[pickup,[-23,19,PLAZA],[-25,21.65,PLAZA],[-35.65,21.65,PLAZA],[-36.35,belt.z,PLAZA],unload];
      const back=[unload,[-37.5,23,PLAZA],[-22,23,PLAZA],[-20.7,20,PLAZA],[-22,7,PLAZA],[-30,5.5,PLAZA],[-42,2,PLAZA],[-50,1,PLAZA],[-72,1,PLAZA],[-99,1,PLAZA],[-107.6,0,PLAZA],[-108.3,0,PLAZA],
        [-113.7,0,PLAZA+4],[-115,0,PLAZA+4],[-126,-1,PLAZA+4],[-130,-1,PLAZA+4],[-130,1.3,PLAZA+4],[-130,6.2,15.33],[-130.4,7.6,15.33],[-132.7,7.6,15.33],
        [-132.7,6.2,15.33],[-132.7,1.3,18.67],[-132.4,-.3,18.67],[-130,-.3,18.67],[-130,1.3,18.67],[-130,6.2,22],[-130,7.7,22],[-132.7,7.7,22],[-132.7,6.2,22],
        [-132.7,1.3,25.33],[-132.7,-.3,25.33],[-130,-.3,25.33],[-130,1.3,25.33],[-130,6.2,top],[-130,7.7,top],
        [-135,7.7,top],[-135,5,top],...slots.map(([x,z])=>[x,z,top])];
      const delivery=sequence([{walk:[[-24.3,14,PLAZA],pickup],speed:walk},
        {wait:.95,at:pickup,face:0},{walk:carryPath,speed:1.75}]);
      const dropAt=delivery.T,rollAt=dropAt+.72,land=belt.start-1.1;
      const hiddenAt=rollAt+(land-(belt.hood-1.18))/belt.speed,returnEnd=hiddenAt+.48;
      const route=sequence([{walk:back,speed:walk}]);
      for(const ev of route.ev)ev.t+=dropAt+1;
      route.ev.unshift(...delivery.ev,{t:dropAt,d:1,x:unload[0],z:belt.z,y:PLAZA,h:-Math.PI/2});
      route.T+=dropAt+1;
      const walker=seqAgent({seq:route});
      // v0.412 reopening: the stair-only stretch of this same route (foot of the public stairs to the top landing)
      // lets a fresh Pump 1 crowd run up from low positions instead of appearing on the deck.
      // v0.416: a brisker climb (guests 2.8x, lifeguards 3.4x the walk).
      const isPt=(q,x,y,z)=>q[0]===x&&q[1]===y&&q[2]===z,RUSH=2.8,GUARD_RUSH=3.4;
      const stairFoot=route.ev.find(e=>e.a&&isPt(e.a,-130,1.3,PLAZA+4)).t;
      // Route time where the last flight reaches the top deck (stair top).
      const stairTop=(e=>e.t+e.d)(route.ev.find(e=>e.b&&isPt(e.b,-130,6.2,top)));
      const stairPts=back.slice(back.findIndex(q=>isPt(q,-130,1.3,PLAZA+4)),back.findIndex(q=>isPt(q,-130,7.7,top))+1).concat([[-135,7.7,top]]);
      // A one-off walk up the same stairs and landings to a post (lifeguards). Returns real seconds at run pace.
      function guardRoute(x,z,rush=GUARD_RUSH){
        const pts=[...stairPts,[x,z,top]],seq=sequence([{walk:pts,speed:walk}]),who=seqAgent({seq,shown:()=>true,zone:'palm'});
        // Real seconds from the stair foot to the first point on the top deck.
        const k=pts.findIndex(q=>q[2]===top),top0=seq.ev.filter((e,i)=>i<k).reduce((t,e)=>t+e.d,0)/rush;
        return {T:seq.T/rush,top:top0,pose:t=>who.pose(Math.min(t*rush,seq.T-1e-4))};
      }
      // Boat origin is just below the seat. One pose shared by guest
      // animation and the mesh passed from dispatch to the pool.
      function raftAt(a,q){
        if(a.phase==='ride')return [q.x,q.y-.2,q.z,q.h];
        if(a.phase==='pool')return [q.x,Math.max(surf-.16,q.y-.25+.52*q.v),q.z,q.h];
        if(a.phase!=='walk'||!a.ticket||a.walk>=returnEnd)return null;
        const t=a.walk;
        if(t<rollAt){
          // Move the hollow ring clear of the helmet before shifting it.
          // Work from its tube centre (.36 above pivot), in the same
          // eased heading as the carrier, even on the last two corners.
          const size=a.kid?.83:1,drag=q.style==='drag',hat=q.style==='hat';
          const up=ease((t-.86)/.56),out=ease((t-1.32)/.6),down=ease((t-1.67)/.63);
          const u=clamp((t-dropAt)/(rollAt-dropAt)),send=ease(u);
          const sweep=drag?ease((t-dropAt+2.4)/1.42):1;
          const angle=-1.94*(1-sweep)*out;
          // Keep the handle at the hand as the outer diameter changes.
          const radius=hat?0:(.25*size+.98*palm.ringScale(a.kid))*out;
          const h=q.h+angle,dx=Math.sin(h),dz=Math.cos(h);
          const lift=1.32*size+.26;
          const rest=hat?1.34*size:drag?.36+(.55*size-.36)*sweep:.55*size;
          const y=.63+(lift-.63)*up+(rest-lift)*down;
          const pitch=drag? .14*down*(1-sweep)*(1-send):0;
          const arc=hat?.78*Math.sin(Math.PI*u):.14*Math.sin(Math.PI*u);
          const r=radius-.36*Math.sin(pitch),forward=hat?ease((u-.1)/.69):send;
          return [q.x+dx*r+(land-q.x-dx*r)*forward,
            PLAZA+y+(belt.height-.08+.36-PLAZA-y)*send+arc-.36*Math.cos(pitch),
            q.z+dz*r+(belt.z-q.z-dz*r)*forward,h+Math.PI/2,0,pitch];
        }
        return [land-belt.speed*(Math.min(t,hiddenAt)-rollAt),belt.height-.08,belt.z,0];
      }
      const open=()=>slide.ready()&&!!staff.stairGate?.broken;
      const reopening=()=>palm.clear.active&&d.pumps>=1;
      const guests=[],line=[],riders=[null,null,null],freeAt=[0,0,0];
      // Stagger launch AND splashdown. The last swimmer can be on the
      // shallow shelf while the next is at the lip. Reserve a full runout
      // for a player, whose route after landing is not predictable.
      const boardTime=3,minGap=6.3,exitGap=6;
      let now=0,turn=0,boarding=null,next=0,nextExit=0,serial=0,stageAge=null;
      function resetQueue(){
        now=turn=next=nextExit=serial=0;boarding=null;stageAge=null;
        riders.fill(null);freeAt.fill(0);line.length=0;
        guests.forEach((a,i)=>{
          a.phase='walk';a.lane=-1;a.age=0;a.ticket=0;a.moving=false;a.hold=a.rush=false;
          a.walk=route.T-(i<3?i:(2+(i-2)*(route.T-2)/(N-2)));
          line.push(a);
        });
      }
      // Fresh Pump 1 only (v0.416): the whole crowd is there at once. The first four riders are already on
      // real treads and landings of the stairs (the lead reaches the top in about two seconds); everyone else
      // waits as a close group on the landing at the stair foot, each on a distinct point of the real route,
      // and feeds up behind them at a brisk pace. Nobody appears on the deck or one by one.
      const LEAD=4,LEAD_GAP=.85,GROUP_GAP=.68;
      function stage(){
        stageAge=0;
        line.forEach((a,k)=>{
          a.hold=false;a.rush=true;a.moving=false;
          a.walk=k<LEAD?stairTop-RUSH*(2+k*LEAD_GAP):stairFoot-.35-(k-LEAD)*GROUP_GAP;
        });
      }
      function release(){
        let prev=null;
        for(const a of line){
          if(a.hold){if(prev&&prev.walk<stairFoot+1)return;a.hold=false}
          prev=a;
        }
      }
      function pose(a){
        if(a.phase==='walk'){
          const q=walker.pose(Math.min(a.walk,route.T-.00001));
          if(!a.moving)q.v=0;
          if(a.ticket&&a.walk<rollAt){
            // Stable for one lease, rotating across trips and ages.
            const style=(a.ticket*5+3)%13;
            q.style=style===0?'hat':style<6?'drag':'front';
            q.carry=ease((a.walk-1.32)/.85);
            q.h=Math.PI/2*(1-ease((a.walk-.76)/.59));
            for(const e of delivery.ev){
              if(e.t<=1.95||e.t>a.walk+.39)continue;
              q.h+=(e.h-q.h)*ease((a.walk-e.t+.39)/.78);
            }
            q.hoist=ease((a.walk-.82)/.49)*(1-ease((a.walk-1.35)/.58));
            q.pull=q.style==='drag'?q.carry*(1-ease((a.walk-dropAt+2.4)/1.42)):0;
            q.hat=q.style==='hat'?q.carry:0;
            q.reach=ease((a.walk-.8)/.33)*(1-ease((a.walk-dropAt)/.6));
            q.toss=ease((a.walk-dropAt)/.3)*(1-ease((a.walk-dropAt-.3)/.42));
          }
          return q;
        }
        const i=a.lane,t=a.age;
        if(a.phase==='board'){
          const x=staff.trays[i].x-origin,dx=x+140;
          const lateral=dx?1.28:0,u=clamp((t-lateral)/(boardTime-lateral));
          return {x:dx?-140+dx*ease(t/lateral):x,y:top+.12*ease(u),z:7.6+3.4*ease(u),
            h:t<lateral?Math.sign(dx)*Math.PI/2:0,v:1-ease(u),s:t*1.7,seat:ease((u-.65)/.35)};
        }
        if(a.phase==='pool')return splashdown(t/poolT,i);
        const q=rides[i].pose(t/rides[i].duration);q.seated=true;return q;
      }
      function available(i){
        const state=palm.dispatch?.lanes[i];
        return !palm.clear.active&&(!state||state.stock)&&freeAt[i]<=now&&boarding?.lane!==i;
      }
      // Guards use dispatch headway, not the player's more permissive
      // launch check. The guest currently being invited through gets a go.
      function guestClear(i){
        return !riders[i]&&available(i)&&now+boardTime+rides[i].duration>=nextExit&&d.sliding?.course!==palm.courses[i];
      }
      function tick(dt,p){
        const live=open();
        if(dt<=0||!(live||reopening()))return;
        if(stageAge!==null){
          stageAge+=dt;release();
          if(stageAge>40&&!line.some(a=>a.hold||a.rush))stageAge=null;
        }
        if(live)now+=dt;
        for(const a of guests){
          if(a.phase==='walk')continue;
          const i=a.lane;
          a.age+=dt;
          if(a.phase==='board'&&a.age>=boardTime){
            a.age-=boardTime;a.phase='ride';a.ticket=++serial;a.launch=now;freeAt[i]=now+4;
            riders[i]=a;boarding=null;next=now+minGap;
            nextExit=now+rides[i].duration+exitGap;
          }else if(a.phase==='ride'&&a.age>=rides[i].duration){
            a.age-=rides[i].duration;a.phase='pool';riders[i]=null;
          }else if(a.phase==='pool'&&a.age>=poolT){
            a.phase='walk';a.walk=0;a.age=0;line.push(a);
          }
        }
        let limit=route.T,ahead=false;
        for(const a of line){
          if(a.hold)break;
          // Never step backwards: a staged group closer than the normal spacing simply waits until it opens up.
          const old=a.walk;a.walk=Math.max(old,Math.min(old+dt*(a.rush?RUSH:1),limit));a.moving=a.walk>old;
          // Slow to the normal pace only once packed behind a leader who has settled too.
          if(a.rush&&!ahead&&a.walk>=limit-1e-6)a.rush=false;
          ahead=a.rush;limit=a.walk-(a.rush?GROUP_GAP*.9:1);
        }
        if(!live||boarding||now<next||!line.length||line[0].walk<route.T-.00001)return;
        for(let k=0;k<3;k++){
          const i=(turn+k)%3,t=staff.trays[i],course=palm.courses[i];
          if(!guestClear(i))continue;
          if(Math.abs(p.x-t.x)<2.25&&p.z>4.5&&p.z<14&&Math.abs(p.y-top)<3)continue;
          if(Math.abs(p.x-origin-pool.lip)<5&&Math.abs(p.z-course.track.at(-1).z)<2)continue;
          boarding=line.shift();boarding.phase='board';boarding.age=0;boarding.lane=i;turn=(i+1)%3;
          break;
        }
      }
      for(let i=0;i<N;i++){
        const a={id:i,role:'guest',zone:'palm',kid:i%4===2,accent:pick(agents.length+7),offset:(i%12)/12,shown:()=>!a.hold&&(open()||reopening()),
          pose(){return pose(a)}};
        agents.push(a);guests.push(a);
      }
      canopy.slideLoop=palm.queue={guests,line,slots,top,belt,raftAt,dropAt,rollAt,hiddenAt,returnEnd,rides,poolT,minGap,exitGap,riders,tick,reset:resetQueue,stage,guardRoute,
        get stageAge(){return stageAge},get boarding(){return boarding},get time(){return now},available,
        canJumpIn(i,z=staff.trays[i].z){
          // A guest can still be riding further down the flume. Wait only
          // for their hull to clear the launch, not for the replacement.
          if(palm.clear.active||palm.dispatch?.lanes[i]?.stock!==false||boarding?.lane===i)return false;
          if(!riders[i])return true;
          const rider=riders[i].pose(),tray=staff.trays[i];
          return rider.z>Math.max(z,tray.z)+2.2||Math.abs(rider.x+origin-tray.x)>3||rider.y<tray.h-3;
        },
        signal(i){return open()&&(boarding?boarding.lane===i:now>=next&&guestClear(i))},
        playerLaunch(i){freeAt[i]=now+4;next=Math.max(next,now+minGap);nextExit=Math.max(nextExit,now+rides[i].duration+poolT)}};
      resetQueue();
    }
    // --- v1.00 wave-pool guests: 9 on the dry deck while the pool is flat. When its real waves start (Canopy refilled and
    // spilling), 8 notice at staggered times, walk round to the open west beach, wade down the zero-entry ramp on its real
    // floor, then swim: 4 take the existing pool rings (bobbing and drifting with the waves), 4 swim loops that ride the
    // wave surface. One stays on the deck. Activation is tracked per load: a save that loads with the waves already
    // running shows the established crowd; a live start shows the walk-in. Nobody appears in the water on activation.
    {
      const o=pools.wave,W=o.waves,deeper=[-o.waveDir[0],-o.waveDir[1]],WT={onAt:null,seenOff:false,epoch:-1};
      const wave=t=>{if(WT.epoch!==canopy.waveEpoch){WT.epoch=canopy.waveEpoch;WT.onAt=null;WT.seenOff=false}
        if(!W.on()){WT.onAt=null;WT.seenOff=true;return null}if(WT.onAt===null)WT.onAt=WT.seenOff?t:-1e9;return t-WT.onAt};
      const surfAt=(x,z,t)=>W.contact(x,z,t),swimY=(x,z,t)=>Math.max(surfAt(x,z,t)-.28,o.depth(x,z)+.05);
      const lerpPose=(a,b,f)=>({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,z:a.z+(b.z-a.z)*f});
      // Entry across the middle of the open zero-entry beach (the pool floor meets the paving there; nearer the rounded
      // corners the edge is already a step down). Find the axis point at u 19 and fan the entries across the beach.
      let C0=[o.cx,o.cz];for(let k=0;k<60;k++){const u=o.along(C0[0],C0[1]);C0=[C0[0]+o.waveDir[0]*(u-19),C0[1]+o.waveDir[1]*(u-19)]}
      const side=[o.waveDir[1],-o.waveDir[0]],beach=k=>[C0[0]+side[0]*k*1.3,C0[1]+side[1]*k*1.3],seatsBeach=new Map();
      const south=(x,z,k)=>[[x,z],[x,17.6],[16.6,17.6],[16,15],[15.2,10.4],[13.6,6],beach(k)],north=(x,z,k)=>[[x,z],[x,-19.6],[14.6,-18],[13.6,-10.2],[12.6,-5],beach(k)];
      // [spot, face, seated, delay, path to the beach edge, fate: ring index | swim loop [cx,cz,r,speed] | null (stays)]
      const group=[
        [[20,19],Math.PI,true,2.0,south,{ring:1}],[[24.5,19.5],Math.PI,false,3.2,south,{loop:[36,2,3.5,.45]}],
        [[29,19.5],Math.PI,true,0,south,null],[[33,19],Math.PI,false,4.5,south,{ring:0}],
        [[18,-21.5],0,true,1.2,north,{ring:2}],[[22.5,-22],0,false,5.5,north,{loop:[38.5,-9,3,-.5]}],
        [[27,-22.5],0,true,6.8,north,{ring:3}],[[31,-21.5],0,false,3.8,north,{loop:[42,4,3,.4]}],
        [[14.5,-3],Math.PI/2,false,.8,(x,z,k)=>[[x,z],beach(k)],{loop:[31.5,-6,2.5,-.55]}]];
      const lane=[1,-1,0,2,-2,-1,-3,1,0];  // beach entry lane per guest (spread across the ramp)
      // One excursion slot at a time. Solve against the same bent crest as
      // W.sample, so pausing, camera culling and frame skips cannot desync it.
      const swimmers=group.filter(row=>row[5]?.loop);
      const easePool=f=>{f=clamp(f);return f*f*(3-2*f)};
      function shoreCircuit(row,target){
        const index=swimmers.indexOf(row),v=-1.4+index*.45;
        const facing=Math.atan2(...o.waveDir);
        const startU=37.5,landU=28,lip=o.point(19,v);
        // The south rail starts at x=43. Stay on the 8 m apron and
        // launch from the open coping, with room for the seated guests.
        const way=[o.point(landU,v),lip,[20.6,13],[21.4,16.4],[23,17.55],[38,17.55],[39.5,17.15],[40,16.25]];
        let length=0,slotStart,catchAt,landAt,from;
        const path=way.slice(1).map(([x,z],i)=>{
          const [a,b]=way[i],dx=x-a,dz=z-b,l=hyp2(dx,dz);
          length+=l;return {a,b,dx,dz,l,end:length,h:Math.atan2(dx,dz)};
        });
        const lane=[[37.9,9.65],[39.6,8.35],[39.6,5.5]];
        const speed=2.65,air=.94,water=[37.7,11.6];
        const solve=(t,u)=>{for(let i=0;i<5;i++)t+=(W.start-W.speed*t-W.bend(v,t)-u)/W.speed;return t};
        const swim=(t,x,z,h,stage)=>({x,z,y:swimY(x,z,t),h,stage,swim:true,v:0,s:0});
        return t=>{
          const epoch=WT.onAt<0?8:WT.onAt+64,slot=Math.floor((t-epoch)/52);
          if(slot<0||slot%swimmers.length!==index)return;
          const start=epoch+slot*52;
          if(slotStart!==start){
            slotStart=start;from=target(start);
            const ready=start+6;
            const offset=W.spacing*Math.ceil((startU-W.start+W.speed*ready+W.bend(v,ready))/W.spacing);
            catchAt=solve(ready,startU-offset);
            landAt=solve(catchAt,landU-offset);
          }
          if(t<catchAt){
            // The inner swimmer rounds the shore side of the pink ring.
            const f=(t-start)/(catchAt-start),g=1-f,[a,b]=o.point(startU,v);
            const X=index===3?29.6:a+1.8,Z=index===3?1.8:b-.7;
            const h=Math.atan2(g*(X-from.x)+f*(a-X),g*(Z-from.z)+f*(b-Z));
            return swim(t,g*g*from.x+2*g*f*X+f*f*a,g*g*from.z+2*g*f*Z+f*f*b,h,'turn');
          }
          if(t<landAt){
            const u=startU-W.speed*(t-catchAt)+W.bend(v,catchAt)-W.bend(v,t);
            const [x,z]=o.point(u,v),floor=o.depth(x,z),p=swim(t,x,z,facing,'surf');
            p.paddle=easePool((u-landU)/3.2);p.ride=p.paddle*easePool((t-catchAt)*2);
            p.y=floor+(p.y-floor)*p.paddle;p.v=1-p.paddle;p.s=u*-1;p.wade=true;
            return p;
          }
          const s=(t-landAt)*speed;
          if(s<length){
            const l=path.find(l=>l.end>s),f=1-(l.end-s)/l.l,x=l.a+f*l.dx,z=l.b+f*l.dz;
            return {x,z,y:s<path[0].end?o.depth(x,z):PLAZA,s,v:1,h:l.h,wade:s<path[0].end,stage:s<path[0].end?'wade':'run'};
          }
          const j=(s-length)/speed,fly=j/air;
          if(j<air){
            const [a,b]=way.at(-1),x=a+(water[0]-a)*fly,z=b+(water[1]-b)*fly;
            const end=swimY(...water,t+air-j);
            return {x,z,y:PLAZA+3.9*fly+(end-PLAZA-3.9)*fly*fly,h:Math.atan2(water[0]-a,water[1]-b),
              leap:Math.sin(Math.PI*fly),paddle:easePool((fly-.64)/.36),stage:'jump',s,v:0};
          }
          const duration=[9,13,9,12][index],f=(j-air)/duration;
          if(f>=1)return;
          // Cut between the spare at (41,11) and the occupied ring at
          // (37,8), then intercept this guest’s own orbit at its future phase.
          const goal=target(t+duration-(j-air));
          const phase=Math.min(3,Math.floor((j-air)/1.25));
          const [x,z]=phase?lane[phase-1]:water;
          const [a,b]=phase===3?[goal.x,goal.z]:lane[phase];
          const u=(j-air-phase*1.25)/(phase===3?duration-3.75:1.25);
          if(index===3&&phase===3){
            const g=1-u;
            return swim(t,g*g*x+2*g*u*29+u*u*a,g*g*z+2*g*u*2+u*u*b,
              Math.atan2(g*(29-x)+u*(a-29),g*(2-z)+u*(b-2)),'return');
          }
          return swim(t,x+(a-x)*u,z+(b-z)*u,Math.atan2(a-x,b-z),'return');
        };
      }
      group.forEach(([spot,face,seated,delay,path,fate],gi)=>{
        const walkPts=path(spot[0],spot[1],lane[gi]),E=walkPts.at(-1),wadeL=33-o.along(E[0],E[1]),R=[E[0]+deeper[0]*wadeL,E[1]+deeper[1]*wadeL];  // ramp down to u 33 (~.4 deep)
        const legs=[];let T=delay+(seated?.8:0);
        for(let i=0;i<walkPts.length-1;i++){const a=walkPts[i],b=walkPts[i+1],l=hyp2(b[0]-a[0],b[1]-a[1]);if(l>1e-6){legs.push({t:T,d:l/1.25,a,b,wade:false});T+=l/1.25}}
        legs.push({t:T,d:wadeL/1.05,a:E,b:R,wade:true});T+=wadeL/1.05;
        const target=t=>fate.ring!==undefined?(r=>({x:r.x,y:r.y-.06,z:r.z,ring:true}))(W.ringAt(fate.ring,t)):
          (([cx,cz,rr,w])=>{const a=w*t+gi,x=cx+rr*Math.cos(a),z=cz+rr*Math.sin(a);return {x,y:swimY(x,z,t),z,h:Math.atan2(-Math.sin(a)*w,Math.cos(a)*w)}})(fate.loop);
        const circuit=fate?.loop&&shoreCircuit(group[gi],target);
        const atSpot={x:spot[0],y:PLAZA,z:spot[1],h:face,v:0,s:0,seated};
        agents.push(Object.assign(agent({at:spot,face,accent:pick(agents.length+9-(palm.queue.guests.length-12))}),{zone:'hub',wavePool:true,ringIndex:fate?.ring,fate:fate?(fate.ring!==undefined?'ring':'swim'):'deck',seatedAtStart:seated,
          pose(t){
            const e=fate?wave(t):null;if(e===null||!fate)return atSpot;
            if(e<delay)return atSpot;                                    // notices the waves
            if(e<delay+(seated?.8:0))return {...atSpot,seated:false};    // stands up
            for(const L of legs)if(e<L.t+L.d){const f=(e-L.t)/L.d,x=L.a[0]+(L.b[0]-L.a[0])*f,z=L.a[1]+(L.b[1]-L.a[1])*f;
              return {x,z,y:L.wade&&poolContains(o,x,z)?Math.min(PLAZA,o.depth(x,z)):PLAZA,h:Math.atan2(L.b[0]-L.a[0],L.b[1]-L.a[1]),v:1,s:(L.t+f*L.d)*1.2,wade:L.wade}}
            // Swim from the end of the ramp (from the wading feet, easing up to the surface) onto the moving target, then stay with it.
            const end={x:R[0],y:Math.min(PLAZA,o.depth(R[0],R[1])),z:R[1]},q=target(t),dd=hyp2(q.x-end.x,q.z-end.z),Ts=Math.max(2,dd/1.5),f=Math.min(1,(e-T)/Ts);
            if(circuit&&f===1){
              const excursion=circuit(t);
              if(excursion)return excursion;
            }
            const p=lerpPose(end,q,f*f*(3-2*f));
            return {x:p.x,y:p.y,z:p.z,h:f<1?Math.atan2(q.x-end.x,q.z-end.z):(q.h??Math.atan2(-o.waveDir[0],-o.waveDir[1])),v:0,s:0,seated:!!q.ring&&f>=1,swim:!q.ring||f<1};
          }}));
      });
      canopy.wavePool={tracker:WT,count:group.length};
    }
    // Rejoin at each guest's existing route origin. Each circuit resumes
    // on a common clock to retain the spacing of its regular walkers.
    const rows=[
      [5,6,7,8,4,18,19,20,21,24,11,1],
      [2,3,12,0,34,35,15,16,17,25,26,10],
      [9,27,13,14,22,23,28,29,30,31,32,33]
    ];
    const front=[[0xbd60db,0x139dbe,0xf19736],[null,0x68c550,null],[0xed5873,null,0x4283da]];
    const south=[[-29,2],[-22,7],[-21,21]],aisle=[[-26,-15],[-18,-14]],beach=[...aisle,[-18,6],[-11.8,12],[1,14.8],[13,16],[17,17]];
    const north=[[-20,-21],[-10,-19],[9,-18]];
    const waypoints=[
      [...aisle,[-7,-5],[8,0]], [[-24,3],[-17,12],[-9,14]], [...aisle,[-18,4]], [...aisle,[-14,-7]],
      [...south,[-20,22],[-8,24]], south, south, [...south,[-28,34]], [...south,[-28,34],[-24,42]],
      [[-21,-25]], [], [], aisle, [[-15,-22]], [...north,[9,-3]],
      beach, [...beach,[18,25]], [...aisle,[-4,-6],[7,0],[7,9]], [...south,[-28,34]],
      [...south,[-20,22],[-8,24],[-6,40]], [...south,[-20,22],[-8,24],[7,41]],
      [...south,[-20,22],[-8,24],[-6,40]], north,north,south,beach,beach,[...north,[10,9],[17,17]],
      [...north,[10,-6],[12,10],[17,17]], north,north,north,north,north,
      [...aisle,[-19,3],[-7,4]], [...aisle,[-18,5]]
    ];
    evac.bindGuest=(a,index)=>{
      const k=rows.findIndex(row=>row.includes(index)),slot=rows[k].indexOf(index);
      const room=shop.row[k],col=slot%3-1,row=Math.floor(slot/3);
      const normal=a.pose,shown=a.shown;
      if(front[k][slot])a.accent=front[k][slot];
      const start=room.point(col*1.05,-.85-row*.81);
      // Three independent release rhythms. A head start for the next
      // group in a neighbouring doorway keeps the plaza from marching in rows.
      const leave=[
        [2.52, 0.93, 1.91, 4.52, 3.44, 4.12, 5.68, 5.82, 6.99, 7.02, 7.46, 8.41],
        [1.28, 0.65, 2.32, 3.04, 4.49, 6.11, 5.15, 5.34, 6.67, 7.44, 8.38, 8.66],
        [1.53, 2.11, 0.88, 2.82, 3.65, 4.43, 5.23, 6.14, 6.75, 7.71, 8.22, 8.86]
      ][k][slot];
      const rhythm=(index*17+7)%29/29;
      a.gait={phase:index*2.4,stride:.87+.26*rhythm,look:.67+.21*(index%5)};
      // Small periodic pace changes keep each walker's original circuit
      // time and spacing, without accumulating long-term phase drift.
      const stroll=!a.wavePool&&a.period>1?t=>normal(t+.17*Math.sin(6*Math.PI*t/a.period)*Math.cos(a.gait.phase+t*.39)):normal;
      const join=index===34?28:index<4?24:index<9?29:index<13?18:index<18?34:index<22?36:34;
      const target=normal(0);
      const points=[start,room.point(col*1.05,2.35),room.point(col*(2.25+.85*rhythm)+.36*Math.sin(index),3.7+1.15*rhythm),
        ...waypoints[index].map(([x,z],j)=>[x+(j?.44:.97)*Math.cos(index*2.4),z+(j?.33:.7)*Math.sin(index*2.4)]),[target.x,target.z]];
      let length=0;
      const legs=points.slice(1).map(([x,z],j)=>{
        const [u,v]=points[j],dx=x-u,dz=z-v,l=Math.hypot(dx,dz);
        length+=l;
        return {u,v,dx,dz,l,end:length,h:Math.atan2(dx,dz)};
      });
      const pause=index%3===0?.23+rhythm*.41:0;
      // Matched to each path so faster groups clear the shared turns.
      const pace=[2.55, 3.45, 3.09, 3.81, 3.27, 2.73, 3.63, 3.09, 3.09, 3.45, 2.91, 3.81, 3.27, 2.73, 3.63, 3.45, 2.55, 3.45, 2.91, 2.91, 3.45, 3.09, 3.63, 3.09, 2.55, 3.45, 2.91, 3.81, 3.27, 2.73, 2.55, 3.09, 2.55, 2.55, 3.63, 3.27][index];
      const speed=Math.max(pace,length/(join-leave-pause));
      const glance=legs[1].end/speed;
      a.shelter={room:k,slot,leave,join};
      a.shown=()=>!evac.pending&&shown();
      a.pose=t=>{
        if(!evac.pending&&evac.age==null)return stroll(t);
        const elapsed=evac.age??0;
        if(elapsed>=join)return stroll(a.wavePool?t:elapsed-join);
        // Wave guests return to dry seats first, then sync with the real ring clock.
        if(a.wavePool&&evac.age!=null){
          const tracker=canopy.wavePool.tracker;
          tracker.epoch=canopy.waveEpoch;tracker.seenOff=true;tracker.onAt=null;
        }
        const age=elapsed-leave,wait=Math.max(0,Math.min(pause,age-glance));
        const travel=Math.max(0,age-wait)*speed;
        const turn=wait>0&&wait<pause?Math.sin(Math.PI*wait/pause)*(col||1):0;
        if(travel>=length)return target.v?{...target,v:0}:target;
        const l=legs.find(q=>q.end>travel),u=1-(l.end-travel)/l.l;
        return {x:l.u+u*l.dx,z:l.v+u*l.dz,y:PLAZA,h:l.h+.38*turn,v:travel&&!turn?1:0,s:travel,look:.48*turn};
      };
    };
    agents.filter(a=>a.zone==='hub').forEach(evac.bindGuest);
    d.crowd={agents,route,agent,zones:{works:{x0:68,x1:180,z0:10,z1:66,roof:34}},staffCount:()=>agents.filter(a=>a.role==='engineer'&&a.shown()).length+(works.online?2:0)};
  }
  restoreOutlets(0);settle(0);canopySettle();
  return d;
}

// The level supplies the mouth, patrol routes and entrance timings. Allocate
// each enemy once so reloads and retries cannot add a second wave.
function patrolEntrance(mouth,guards,save,{rearmOnPickup=false}={}){
  const relaunch=new Map();
  let released=false,clock=0;
  const entrance={mouth,guards,
    get released(){return released},
    get age(){return clock},
    snapshot(){return {released,cleared:guards.map(e=>!!e.cleared)}},
    restore(state,complete=false){
      released=complete||state?.released===true;
      guards.forEach((e,i)=>{e.cleared=state?.cleared?.[i]===true||(!state&&complete)});
      this.settle();
    },
    settle(){
      clock=released?Infinity:0;
      relaunch.clear();
      for(const e of guards){
        e.dead=e.cleared||!!e.delay&&!released;
        e.defeatedAt=-Infinity;e.entering=false;e.safeUntil=0;
        e.launchX=e.launchZ=0;
      }
    },
    release(){
      if(!released){released=true;clock=0;save();return true}
      if(!rearmOnPickup)return false;
      let queued=false;
      for(const e of guards){
        if(!e.delay||!e.dead||!e.cleared)continue;
        e.cleared=false;
        relaunch.set(e,0);
        queued=true;
      }
      if(queued)save();
      return queued;
    },
    tick(dt){
      if(!released)return;
      if(Number.isFinite(clock))clock+=dt;
      for(const [e,age] of relaunch)relaunch.set(e,age+dt);
      for(const e of guards){
        const age=relaunch.get(e)??clock;
        if(!e.delay||e.cleared||!e.dead||!Number.isFinite(age)||age<e.delay)continue;
        if(relaunch.has(e))e.stun=e.brace=e.laugh=e.alert=e.launchX=e.launchZ=0;
        e.dead=false;e.entering=true;e.path=e.phase;e.travel=0;e.generation=(e.generation||0)+1;
        globalThis.sound?.('jet');
      }
    },
    // The patrol is already posed at its first step. Blend it out of the
    // chute to that exact spot, then let normal movement take over.
    progress(e){return Math.min(1,((relaunch.get(e)??clock)-e.delay)/e.duration)},
    launch(e){
      const u=this.progress(e);
      e.x=mouth.x+(e.x-mouth.x)*u;
      e.z=mouth.z+(e.z-mouth.z)*u;
      e.y=mouth.y+(e.y-mouth.y)*u+12*u*(1-u);
      e.heading=Math.atan2(e.home.x-mouth.x,e.home.z-mouth.z);
      if(u===1){relaunch.delete(e);e.entering=false;e.generation++;return true}
      return false;
    }
  };
  for(const e of guards){
    e.entrance=entrance;
    e.onDefeat=()=>{e.cleared=true;save()};
  }
  entrance.restore();
  return entrance;
}


// Pump gallery. Solids are authored in room space. Supply anchors, enemies
// and the controller use the same site offset plus the map origin.
function pumpGallery(d,bed){
  const w=d.works,{dx,dz}=w.site,O=d.origin+dx;
  const block=(x,z,width,depth,h,kind='pumpWall',base=0)=>bed(x+dx,z+dz,width,depth,h,kind,h-base);
  const notice=(message,sfx='heart')=>{
    d.message=message;d.notice=2.6;globalThis.sound?.(sfx);
  };
  const glass=(...args)=>block(...args,31,'pumpGlass',20);
  const gate=(...args)=>block(...args,31,'pumpGate',20);
  // Hall, pump floor, retaining plinth and upper maintenance gallery.
  block(58,1,14,6,19.5);block(58,17,14,6,25);
  block(104,9,78,10,8,'works');
  block(104,22,78,16,8,'works');block(104,-1,78,10,8,'works');
  block(104,31,82,2,33);
  block(104,-23,82,2,33);block(59,-23,12,2,33);
  // West faces -X into the dry entrance leg. Keep the wall below the sill.
  block(54,-9,2,26,20);
  block(54,-12,2,20,32,'pumpWall',20);
  block(54,3.5,2,1,32,'pumpWall',20);
  block(54,.5,2,5,32,'pumpWall',25);
  block(51.75,.5,2.5,5,20,'pumpDeck',19.5);
  w.window=block(54,.5,2,5,25,'serviceGlass',20);
  Object.assign(block(64.6,-1,20.5,11.7,31.23,'ceiling',30.77),{base:30.77,riverPart:true});
  block(64,22,2,16,29);block(64,1,2,6,19.5);
  w.deck=block(99,-14,88,16,20,'pumpDeck');
  // A low continuous handrail on the pump side only. Neither the guard
  // doorway nor the clear run from the transfer drain crosses this lip.
  w.coolantRail=block(108.75,-6.29,68.5,.23,21.23,'coolantRail',20);
  block(69.5,-1,9,10,20,'pumpDeck');
  block(60,-1,10,10,20,'pumpDeck');
  // A glass-walled control cabin looks down the line. Its south door
  // opens over the original entry hall for a short one-way drop.
  glass(74,-1,1,10);glass(69,4,10,1);glass(56,4,2,1);
  // Retain the original return unlock. Its glazed door opens only on approach
  // from the control room and stays clear until the player leaves the sill.
  glass(62.75,4,2.5,1);
  w.exit={x:O+59.25,z:dz+4,h:20};
  w.door=block(59.25,4,4.5,1,25,'serviceGlass',20);
  block(59.25,4,4.5,1,31,'serviceGlass',25);
  block(69.5,-6,10,1,31);block(57,-6,4,1,31);
  w.control=gate(61.75,-6,5.5,1);
  block(74,-18,1,8,31);block(74,-7,1,2,31);
  w.arena=gate(74,-11,1,6);
  w.tank=block(80,-17.5,7,7,28,'tank');
  w.switch=block(70,-2,2.6,1.65,23.5,'rocker',20);
  w.switch.reject=0;
  pressureLine(w,d,block);
  const ladder=w.ladder={x:O+50.5,z:dz+.5,nx:-1,nz:0,half:.85,y0:8,y1:20,lip:1.35,enabled:false};
  d.ladders.push(ladder);
  const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
  let deployment=0;
  function deploy(t){
    deployment=t;
    w.panel=smooth(t/.72);
    w.drop=smooth((t-.5)/1.55);
    w.window.broken=w.panel===1;
    ladder.enabled=w.drop===1;
  }
  w.guard={home:{x:O+64,z:dz-15,h:20,w:12,d:10},phase:.4,range:3,hunts:true};
  d.sentries.push(w.guard);
  worksBreach(w,d,block);
  w.units=Array.from({length:6},(_,i)=>{
    const x=87+8*i;
    block(x,0,4.6,7,10.75,'motor',8);
    block(x,-3.5,2,2,19.9,'feedTube',8);
    block(x,-18,5,6,24,'cooler',20);
    const bank={x:O+x,y:8,z:dz+15},outlet={x:O+x,y:8,z:dz+5.4};
    for(const a of [bank,outlet])block(x,a.z-dz,1.54,1.32,9.18,'terminal',8);
    // The reel faces down the bay to its outlet; the outlet faces back up it.
    const unit={x,id:i+1,bank,outlet,cableLength:11,cableFloor:8,cablePosts:[],cableBlockers:[],cableReach:(p,q)=>d.cableReach(p,q),
      battery:{...bank},installed:true,land:true,rope:[],sharedHands:true,stillCable:true,
      get carrying(){return w.held===unit?d.carrying:null},
      set carrying(value){w.held=value?unit:null;d.carrying=value;d.plugFrom=value?'pump':null},
      // One pair of hands: the plug-in animation plays through d's transfer.
      get transfer(){return d.transfer},set transfer(value){d.transfer=value},
      get waterAt(){return d.waterAt},
      set message(value){d.message=value},set notice(value){d.notice=value},
      onSeat(){
        if(count()===6){
          w.tripped=true;w.fault=1.45;
          notice('Overload! Coolant empty · Ride the pistons','overload');
        }else notice('Pump '+unit.id+' online · '+count()+' / 6');
        sync();d.parkSave.save();
      }};
    attachSupply(unit);
    return unit;
  });
  const count=()=>w.units.filter(u=>u.connected).length;
  function sync(){
    // v0.414: the guard-room door no longer opens on the overload. The crawler bursts it (works-chase.js).
    w.arena.broken=w.tripped&&w.breach.doorOpen?true:undefined;
    w.control.broken=w.cleared;w.exit.broken=w.online&&!w.shot;
    // v0.415: once the crawler has broken out of the guard room there is no separate guard to fight.
    w.guard.cleared=w.cleared||w.breach.done;if(w.guard.cleared)w.guard.dead=true;
    for(const u of w.units)u.running=u.connected&&(!w.tripped||w.online);
  }
  w.release=()=>{
    // Held or set down, an unplugged lead goes back to its resting plug.
    if(w.held)w.held.carrying=null;
    for(const u of w.units)if(!u.connected){u.rope=[];u.loose=null}
    deploy(w.online?3:0);w.door.open=0;w.door.broken=false;w.breach.settle();
    w.resetLine();w.shot=w.fault=0;w.fill=w.online?1:0;sync();
  };
  w.snapshot=()=>({mask:w.units.reduce((m,u,i)=>m|(Number(u.connected)<<i),0),cleared:w.cleared,online:w.online,breach:w.breach.done||undefined,frozen:w.breach.frozen||undefined});
  w.restore=save=>{
    // Only a fresh hall starts with 1, 3 and 6 seated. A saved mask
    // describes every socket, including the ones left unplugged.
    const explicit=Number.isInteger(save?.mask);
    const legacy=!explicit&&save?.pressure&&save.fuse;
    const mask=explicit?save.mask:legacy?63:37;
    for(const [i,u] of w.units.entries()){
      u.connected=!!(mask&(1<<i));u.rope=[];u.taut=false;
      if(u.connected)u.restoreCable();
    }
    w.tripped=count()===6;
    w.cleared=w.tripped&&(!!legacy||save?.cleared===true);
    w.online=w.cleared&&(!!legacy||save?.online===true);
    // A legacy save that already cleared the guard also has the breach behind it (milestone 2 bridge).
    w.breach.done=w.tripped&&(save?.breach===true||w.cleared);
    // Only a real v0.415 finale is a frozen statue. Legacy cleared/online records stay solved with the
    // crawler dormant in the arena (they never fought it), and never replay the fight.
    w.breach.frozen=w.breach.done&&save?.frozen===true;
    w.switch.reject=0;w.release();
  };
  w.restore();
  // E: the shared supply plugs in (seat and save in unit.onSeat), sets a held lead down
  // (off the hall floor it pulls back to the last floor Joelbot carried it over), or picks
  // up a resting or dropped plug.
  w.interact=p=>{
    if(!d.turbineOn||w.tripped||d.carrying&&!w.held)return false;
    if(d.transfer?.kind==='insert'&&w.units.includes(d.transfer.owner))return true;
    // An end or reel beats a point partway along another lead (grabGap), so no stealing.
    const u=w.held||w.units.filter(a=>!a.connected&&a.canTake(p)).sort((a,b)=>a.grabGap(p)-b.grabGap(p))[0];
    if(!u)return false;
    u.interact(p);
    return true;
  };
  w.guard.onDefeat=()=>{
    if(!w.tripped||!d.turbineOn)return;
    w.cleared=true;sync();d.parkSave.save();notice('Control room unlocked');
  };
  w.spin=p=>{
    if(w.chase?.spin(p))return true;
    if(Math.abs(p.y-20)>1.5||Math.hypot(p.x-w.switch.x,p.z-w.switch.z)>3.1)return false;
    if(!w.cleared||!d.turbineOn){w.switch.reject=.46;return true}
    if(!w.online){
      w.online=true;w.shot=5.6;w.fill=0;
      d.notice=0;d.parkSave.save();globalThis.sound?.('boost');
    }
    return true;
  };
  w.advance=(p,dt)=>{
    if(w.online){
      // Reveal the west sash as control returns from the basin shot.
      if(!ladder.enabled&&w.shot<.12)deploy(deployment+dt);
      const near=w.exit.broken&&Math.abs(p.x-w.exit.x)<3.2&&p.y>18&&Math.abs(p.z-w.exit.z)<3.5&&(p.z<w.exit.z||w.door.open>0);
      w.door.open=Math.max(0,Math.min(1,w.door.open+dt*(near?4:-2)));
      w.door.broken=w.door.open===1;
    }
    w.fault=Math.max(0,w.fault-dt);w.switch.reject=Math.max(0,w.switch.reject-dt);
    if(w.shot>0){
      w.shot=Math.max(0,w.shot-dt);w.fill=Math.min(1,(5.6-w.shot)/1.65);
      if(w.fill===1&&!w.units[0].running){sync();globalThis.sound?.('boost')}
      if(!w.shot){sync();notice('West ladder deployed · Green exit to Basin Plaza')}
    }
  };
  w.hint=p=>{
    if(!d.turbineOn)return ['Restore Palm River first',w.shutter];
    if(w.online)return [p.y>17?'Pumps running · Green exit':'Return to Basin Plaza',p.y>17?w.exit:p.x>w.hall.x+7?w.hall:w.entrance];
    if(d.transfer?.kind==='insert'&&w.units.includes(d.transfer.owner))return ['Plugging in pump '+d.transfer.owner.id+'…',null];
    if(d.transfer?.kind==='reel'&&w.units.includes(d.transfer.owner))return ['Reeling in cable '+d.transfer.owner.id+'…',null];
    if(w.held)return ['E · Connect pump '+w.held.id,w.held.outlet];
    if(!w.tripped){
      // A lead set down away from its reel: point back to where it lies.
      for(const u of w.units){
        const cue=!d.carrying&&u.cableCue(p);
        if(cue)return [cue[0].replace(/the cable$/,'cable '+u.id).replace(/cable$/,'cable '+u.id),cue[1]];
      }
      const nearest=w.units.filter(u=>!u.connected).sort((a,b)=>Math.abs(p.x-a.bank.x)-Math.abs(p.x-b.bank.x))[0];
      return ['Filter Works · '+count()+' / 6 · E to take cable '+nearest.id,nearest.bank];
    }
    if(w.pipe)return ['Transfer pipe · Drain to the coolant gallery',w.drain];
    if(p.z-dz> -6&&p.x>O+130){
      if(!d.aboard(p,w.mouth)&&p.y<8.2)return ['Board piston 1 when it lowers',w.pistons[0]];
      if(p.y<10)return ['Ride the first piston up',w.pistons[0]];
      if(p.x<O+146)return ['Jump across the piston heads',w.runway];
      if(p.x>O+159.3&&p.y>27)return ['Run the ledge between the slams · Hop onto the IN branch',w.mouth];
      if(p.x>O+159.3&&p.y>24)return ['Climb the ladder · Push toward it',d.ladders[0]];
      if(p.z-dz<=16.4&&p.y<15)return [w.warning?'Press closing · Stand clear':'Cross on green',w.runway];
      if(p.y>19.5)return ['Ride piston 4 up · Step onto the wall landing',w.landing];
      return ['Ride piston 3 up · Hop across to piston 4',w.pistons[2]];
    }
    if(p.y<19)return ['Coolant offline · Ride the pistons',w.pistons[0]];
    const chaseHint=w.chase?.hint?.(p);if(chaseHint)return chaseHint;
    if(!w.breach.done&&!w.breach.doorOpen)return ['Follow the coolant catwalk to the guard room',w.arena];
    if(w.breach.done&&!w.cleared)return p.x>O+145?['Lure a marked claw slam onto the coolant port',null]:['Into the arena · the crawler is waiting',w.arena413?.gateBlock];
    if(p.x>O+74)return ['Back along the catwalk to the control room',w.control];
    return w.cleared?['Spin the coolant switch',w.switch]:['Clear the guard to unlock control',w.guard.home];
  };
}

// Maintenance line. The low and high dwells leave time to board and
// dismount. The striped heads close quickly after a lit warning.
// v0.414 Filter Works breach and catwalk chase, milestone 2 (sim side). The guard-room door, the hinged
// rail-edge grating, the transfer pipe's OUT end cap, the arena gate and its torn frame are plain state and
// colliders here; works-chase.js owns the crawler, timing and scripted control. Only `done` is saved
// (repairs.breach), at the moment the crawler enters the arena: the clean bridge to milestone 3.
function worksBreach(w,d,block){
  const B=w.breach={done:false,doorOpen:false,lock:false,capOff:false,gateOpen:false,torn:false,panels:[],deployed:0,frozen:false};
  // v0.415 milestone 3: the arena fight's coolant bay sits on its own pad frame (works-chase.js): across
  // centre z-20, bay end at x174.6, slam stop x161.95. The frozen hull's colliders match chase.js frozenTop.
  const F=B.finale={ZC:-20,botZ:174.6,stopZ:174.6-12.65};
  const {dx:sdx,dz:sdz}=w.site,O0=d.origin+sdx;
  B.hull=[block(F.stopZ+.09,F.ZC,5.15,5.76,23.06,'frozenHull',20),block(F.stopZ+1.255,F.ZC,2.19,2.5,24.37,'frozenHull',23.06)];
  for(const b of B.hull){b.arenaPart=true;b.broken=true;b.noClimb=false}
  // Two regular arrivals from the hatches in the back wall, released when the fight starts. Their
  // patrols stay on the north strip, clear of the gate line, the coolant bay and each other.
  const arrive=(x,z,w2,d2)=>({x:O0+x,z:z+sdz,w:w2,d:d2,h:20});
  B.arrivals=[{home:arrive(154.6,-27.6,5,3),range:1.6,phase:0,dx:0,lane:0,delay:2.2,duration:1},
    {home:arrive(166.2,-27.8,4,2.6),range:1.4,phase:.6,dx:0,lane:0,delay:8,duration:1,hunts:true}];
  B.hatches=[[160.4,-32.2]];
  B.encounter=patrolEntrance({x:O0+160.4,y:20,z:sdz-31.4},B.arrivals,()=>{});
  B.arrivals[1].entrance=B.encounter;
  d.sentries.push(...B.arrivals);
  // Six top-hinged panels between the roof trusses along the open pump-side edge (rail z-6.29), plus one
  // grate that rises from a deck slot under the pipe crossing, where nothing can swing (x138.6..143).
  const bays=[[74.9,79.6,30.2],[80.45,91.55,30.2],[92.45,103.55,30.2],[104.45,115.55,30.2],[116.45,127.55,30.2],[128.45,138.5,30.2]];
  for(const [x0,x1,hinge] of bays){
    const b=block((x0+x1)/2,-6.29,x1-x0,.26,hinge,'grate',20);
    b.arenaPart=true;b.broken=true;B.panels.push(Object.assign(b,{x0,x1,hinge,kind2:'hinged',t:0}));
  }
  {const x0=138.5,x1=143,b=block((x0+x1)/2,-6.29,x1-x0,.26,28.2,'grate',20);b.arenaPart=true;b.broken=true;
    B.panels.push(Object.assign(b,{x0,x1,hinge:28.2,kind2:'riser',t:0}));}
  // Panel t: 0 stowed .. 1 down. Collision only once a panel is fully down (Joelbot is held then).
  B.setPanel=(b,t)=>{b.t=t;b.broken=t<1?true:undefined};
  B.settle=()=>{
    // Restore or reset: everything snaps to the saved phase. Pending saves never keep partial breach state.
    const done=B.done;
    B.doorOpen=done;B.capOff=done;B.gateOpen=done;B.torn=done;B.lock=false;
    if(!done)B.frozen=false;
    for(const b of B.hull)b.broken=B.frozen?undefined:true;
    // Arrivals only exist during a live fight; a finished or legacy room has none.
    B.encounter.restore(null,true);
    // The guard sentry came out with the crawler: once the breach has happened there is no duplicate guard.
    w.guard.dead=w.cleared||done;
    for(const b of B.panels)B.setPanel(b,done?1:0);
    const A=w.arena413;
    if(A){A.gateBlock.broken=done?true:undefined;for(const b of A.tear.pieces)b.broken=done?true:undefined}
    w.arena.broken=w.tripped&&B.doorOpen?true:undefined;
    w.chase?.reset?.();
  };
  B.openGate=()=>{B.gateOpen=true;w.arena413.gateBlock.broken=true};
  B.tearFrame=()=>{B.torn=true;for(const b of w.arena413.tear.pieces)b.broken=true};
  B.finish=()=>{
    B.done=true;B.lock=false;w.guard.dead=true;d.parkSave.save();
  };
  // v0.415: the real completion. Frozen by its own burst coolant: control unlocks (the old guard step).
  B.freeze=()=>{
    B.frozen=true;for(const b of B.hull)b.broken=undefined;
    w.cleared=true;w.guard.dead=true;w.control.broken=true;w.guard.cleared=true;
    d.parkSave.save();
  };
  B.startArrivals=()=>{B.encounter.restore(null,false);B.encounter.release()};
  // The live chase, when the browser (or a test) has loaded works-chase.js. Never created in other maps.
  w.chaseTick=(dt,env)=>{
    if(!w.tripped&&!B.done)return;
    w.chase??=globalThis.createWorksChase?.(d,w);
    w.chase?.tick(dt,env);
    B.encounter.tick(dt);
  };
  return B;
}
// v0.413 Filter Works boss arena, milestone 1: layout blockout only (no chase, tear, enemies or finale).
// Room space (works-local). Joel's marked footprint, registered against the v411 atlas:
// outer X143.94..176.73, Z-33.84..-6.17; clear interior X145.45..175.23, Z-32.33..-7.67.
// It reuses the gallery east wall (x143..145) and the pressure bay's north (z-8..-6) and east walls,
// so the transfer pipe, its intake, riser, drain and every route stay exactly where they were.
// The old full-height east wall is split around a Joelbot-sized gate that stays shut (no save state).
function worksArena(w,d,block){
  const A={outer:[143.94,176.73,-33.84,-6.17],inner:[145.45,175.23,-32.33,-7.67],floor:20,roof:33,parts:[]};
  const part=b=>{b.arenaPart=true;A.parts.push(b);return b};
  // Gate aperture: north of the transfer drain (z -16.5..-9.5) and clear of the coolers.
  const G=A.gate={z:-18.4,width:2.4,height:3.2,x:144};
  const g0=G.z-G.width/2,g1=G.z+G.width/2;
  // Same solid volume as the old block(144,-15,2,14,33) while the gate is shut. v0.414: the pieces the
  // crawler tears away (frame cheeks z-21.6..-14.6 and the lintel up to y26.6) are separate so the torn
  // opening is a real collision change, never a pop of the whole wall.
  const T0=A.tear={z0:-21.6,z1:-14.6,top:26.6,pieces:[]},tear=b=>{b.arenaPart=true;T0.pieces.push(b);return b};
  block(144,(-22+T0.z0)/2,2,T0.z0+22,33);
  block(144,(T0.z0+g0)/2,2,g0-T0.z0,20);tear(block(144,(T0.z0+g0)/2,2,g0-T0.z0,T0.top,'pumpWall',20));block(144,(T0.z0+g0)/2,2,g0-T0.z0,33,'pumpWall',T0.top);
  block(144,(g1+T0.z1)/2,2,T0.z1-g1,20);tear(block(144,(g1+T0.z1)/2,2,T0.z1-g1,T0.top,'pumpWall',20));block(144,(g1+T0.z1)/2,2,T0.z1-g1,33,'pumpWall',T0.top);
  block(144,(T0.z1-8)/2,2,-8-T0.z1,33);
  block(144,G.z,2,G.width,20);
  tear(block(144,G.z,2,G.width,T0.top,'pumpWall',A.floor+G.height));
  block(144,G.z,2,G.width,33,'pumpWall',T0.top);
  w.bossGate=A.gateBlock=part(block(144,G.z,.5,G.width,A.floor+G.height,'bossGate',A.floor));
  const [X0,X1,Z0,Z1]=A.outer,[x0,x1,z0]=A.inner;
  // Floor slab level with the gallery deck; it meets the old walls on the west and south.
  A.deck=part(block((145+x1)/2,(z0-8)/2,x1-145,-8-z0,A.floor,'arenaFloor'));
  // New shell: north and east walls, the stub west of the gallery's north wall corner, and the
  // short south return east of the bay. Generic exterior finish (pumpWall), lined inside by the view.
  block((X0+x0)/2,(Z0-22)/2,x0-X0,Z0<-22?-22-Z0:0,33);
  block((X0+X1)/2,(Z0+z0)/2,X1-X0,z0-Z0,33);
  block((x1+X1)/2,(Z0+Z1)/2,X1-x1,Z1-Z0,33);
  block((165+x1)/2,(-8+Z1)/2,x1-165,Z1+8,33);
  // Glazed roof: a ceiling over the whole room so no jump, glide or camera leaves through the top.
  A.ceiling=part(block((X0+X1)/2,(Z0+Z1)/2,X1-X0,Z1-Z0,A.roof+.6,'arenaRoof',A.roof));
  // The gallery's x=152 roof truss already spans this footprint; its post now stands in the room.
  part(block(152,-21.8,.62,.62,32,'arenaColumn',A.floor));
  // Serviceable side elements along the back (north) wall and the east wall, out of the fighting floor.
  A.units=[[151,-30.6],[169,-30.6]].map(([x,z])=>part(block(x,z,5.2,3.3,24.2,'arenaUnit',A.floor)));
  A.planters=[[147.6,-30.9,3.2,2],[173.4,-30.4,2.4,3],[173.4,-12.2,2.4,3.4]].map(([x,z,wd,dp])=>part(block(x,z,wd,dp,21.05,'arenaPlanter',A.floor)));
  // Upper maintenance catwalk on brackets (north and east), well above the floor.
  A.catwalks=[part(block((x0+x1)/2,z0+.9,x1-x0,1.8,27.6,'arenaCatwalk',27.35)),
    part(block(x1-.9,(z0-8)/2-.9,1.8,-8-z0-1.8,27.6,'arenaCatwalk',27.35))];
  // Fighting floor: the broad dry box the view paints in yellow.
  // Kept clear of the existing x=152 truss post.
  A.ring=[154.4,171.6,-28.4,-11.6];
  // View-only bounds for the follow camera (world space), the lined inner faces and the roof.
  const ox=d.origin+w.site.dx,oz=w.site.dz;
  A.camera={x0:ox+145,x1:ox+x1,z0:oz+z0,z1:oz-8,y0:A.floor-.5,y1:A.roof};
  w.arena413=A;
  return A;
}
function pressureLine(w,d,block){
  const {dx,dz}=w.site,O=d.origin+dx;
  block(153,12,20,36,8,'works');
  block(153,31,20,2,33);block(164,12,2,40,33);
  block(153,-7,20,2,33);worksArena(w,d,block);
  const piston=(x,z,lo,hi,delay)=>{
    const b=block(x,z,5.6,5.6,lo,'piston',8);
    return Object.assign(b,{lo,hi,delay,previousH:lo});
  };
  // v0.57 route (Joel's flip): pistons 1 and 2 up on the north side, onto the press runway's north
  // end, south through the jaws, pistons 3 and 4 up at the south end onto a landing in the back
  // (east) wall, a short ladder to the inset ledge above, north along it past slamming rams, and
  // a hop onto the pipe's IN branch. Piston 4 is low while piston 3 is high (a 1.5 step across);
  // its low top (20) is 5.4 over the runway, past the 5.04 chain. A grounded crank drives it.
  w.pistons=[piston(134,8,8.65,11.8,0),piston(141,8,11.4,14.6,2.5),piston(150,25.5,14.55,18.5,1),piston(156.5,25.5,20,24.5,4.3)];
  w.crank=block(156.5,19.4,2.4,6.4,14,'crank',8);
  // Back-wall inset: a thick lower wall whose top is the ledge, the wall above set back. A landing
  // at piston 4's top height at the south end, a 3-high ladder up to the ledge (27.5).
  w.landing=block(161.25,26.45,3.5,6.9,24.5,'pumpWall');
  w.ledge=block(161.25,11.5,3.5,23,27.5,'pumpWall');
  d.ladders=[{x:O+161.25,z:dz+23,nx:0,nz:1,half:.8,y0:24.5,y1:27.5}];
  // Rams slam down onto the ledge in turn, each lit amber before it drops. Run between them.
  w.rams=[18.5,11.5,4.5].map((z,i)=>Object.assign(block(161.25,z,3.5,3,33.5,'ram',31.5),{lo:27.5,hi:31.5,offset:i*1.1,warn:false}));
  const runway=w.runway=block(150,14.5,6,16,14.6,'pumpWalk',8);
  for(const x of [139,161])block(x,14,3.9,4.8,18.8,'pressBase',8);
  w.jaws=[-1,1].map(side=>Object.assign(block(150+side*6,14,6,3.8,18.6,'press',14.6),{side}));
  // Transfer pipe (Joel's 21:21 sketch): a water-filled trunk comes out of the bay's east wall and
  // runs west past a short TOP-mounted IN branch; Joelbot drops in there. The trunk rises, crosses
  // over the gallery edge and elbows down into an OUT nozzle above a grated drain on the deck.
  // The horizontal trunk and the riser are solid; the IN rim is a landing ring like the old inlet.
  w.trunk=block(152,-2.5,22,2.6,24.2,'pipeRun',21.6);
  w.riser=block(140,-2.5,2.6,2.6,31.3,'pipeRun',21.6);
  w.mouth=block(157.5,-2.5,4.4,4.4,26,'intake',24.2);
  {const b=w.mouth,radius=b.w/2;b.contains=(x,z)=>Math.hypot(x-b.x,z-b.z)<radius+.15}
  // The drain sits flush in the gallery deck under the nozzle; the deck stays solid under its grate.
  w.drain={x:O+140,y:20,z:dz-13,w:7,d:7};
  // One route for the ride and the view, sampled like the slide (lands.js shortFlumePath).
  w.route=[[157.5,-2.5,26.6],[157.5,-2.5,22.9],[153,-2.5,22.9],[146,-2.5,22.9],[141.6,-2.5,23.6],[140.2,-2.5,26.6],
    [140,-3.8,29.4],[140,-7,30],[140,-10.4,29.4],[140,-12.6,27.2],[140,-13,25.2]];
  w.flow=shortFlumePath(w.route.map(([x,z,y])=>[x+O,z+dz,y]));
  const ease=t=>t*t*(3-2*t);
  const stroke=t=>t<1.1?0:t<3.1?ease((t-1.1)/2):t<4.65?1:t<5?1-((t-4.65)/.35)**2:0;
  w.resetLine=()=>{
    w.clock=0;w.pipe=null;w.warning=false;
    for(const b of w.pistons){b.h=b.previousH=b.lo;b.thickness=b.h-8;b.warn=false}
    for(const b of w.jaws)b.x=runway.x+b.side*6;
    for(const b of w.rams){b.h=b.hi+b.thickness;b.warn=false}
  };
  w.moveLine=(p,dt)=>{
    if(!w.tripped)return;
    w.clock+=dt;
    for(const b of w.pistons){
      const rider=d.aboard(p,b),t=(w.clock+5-b.delay)%5;
      b.previousH=b.h;b.warn=t>=4&&t<4.65;
      b.h=b.lo+(b.hi-b.lo)*stroke(t);b.thickness=b.h-8;
      if(rider)p.y=b.h;
      if(b.h===b.lo&&b.previousH>b.lo&&Math.hypot(p.x-b.x,p.z-b.z)<10)globalThis.sound?.('slam');
    }
    for(const b of w.rams){
      const t=(w.clock+b.offset)%3.4,ease2=u=>u*u*(3-2*u);
      const bottom=t<1.9?b.hi:t<2.4?b.hi+.12*Math.sin((t-1.9)*40):t<2.55?b.hi-(b.hi-b.lo)*((t-2.4)/.15)**2:t<2.9?b.lo:b.lo+(b.hi-b.lo)*ease2((t-2.9)/.5);
      b.warn=t>=1.9&&t<2.55;
      const before=b.h-b.thickness,riding=d.aboard(p,b);b.h=bottom+b.thickness;if(riding)p.y=b.h;
      if(bottom<before&&Math.abs(p.x-b.x)<b.w/2+.16&&Math.abs(p.z-b.z)<b.d/2+.16&&p.y>=b.lo-.05&&p.y<bottom+.05&&p.y+1.6>bottom){
        w.crushAt={x:b.x,y:b.lo,z:b.z+b.d/2+1.6};return 'crush';
      }
      if(bottom===b.lo&&before>b.lo&&Math.hypot(p.x-b.x,p.z-b.z)<12)globalThis.sound?.('slam');
    }
    const t=w.clock%4,old=w.jaws[1].x-runway.x-3;
    w.warning=t>=2.35&&t<3.05;
    const gap=t<3.05?3:t<3.35?3*(1-((t-3.05)/.3)**2):t<3.6?0:3*ease((t-3.6)/.4);
    const x=p.x-runway.x,z=p.z-dz-14;
    if(old>0&&!gap&&Math.hypot(x,z)<14)globalThis.sound?.('slam');
    for(const b of w.jaws){
      const riding=d.aboard(p,b),next=runway.x+b.side*(gap+3);
      if(riding)p.x+=next-b.x;
      b.x=next;
    }
    if(Math.abs(z)<2.06&&p.y>=runway.h-.01&&p.y<18.6&&Math.abs(x)<=old+.17&&gap<old){
      if(gap<.32){w.crushAt={x:runway.x,y:runway.h,z:dz+8.2};return 'crush'}
      p.x=runway.x+Math.sign(x)*Math.min(Math.abs(x),gap-.17);
    }
  };
  // Ride the pipe's route at the water's pace, easing in from the point of contact, and leave the
  // OUT nozzle falling straight down onto the drain grate ('pour').
  w.transport=(p,dt)=>{
    const m=w.mouth;
    if(!w.pipe){
      if(!w.tripped||d.carrying||p.vy>0||p.y<m.h-.01||p.y>m.h+.1||Math.hypot(p.x-m.x,p.z-m.z)>1.9)return false;
      w.pipe={age:0,x:p.x,y:p.y,z:p.z};globalThis.sound?.('splash');
    }
    const r=w.pipe,duration=2.4,t=r.age=Math.min(duration,r.age+dt);
    const u=ease(t/duration),at=w.flow.path(u),blend=ease(Math.min(1,t/.3));
    p.x=at.x+(r.x-w.flow.track[0].x)*(1-blend);p.z=at.z+(r.z-w.flow.track[0].z)*(1-blend);p.y=at.y+(r.y-w.flow.track[0].y)*(1-blend);
    p.face=at.face;
    if(t>=duration){w.pipe=null;return 'pour'}
    return 'pipe';
  };
}

// Canyon Passage landing. u runs from the plaza centre out to the pad,
// v across the opening. The renderer uses the same frame and hinge angle.
function canyonGateway(d,bed,shaped,hubZ,inPoly){
  const O=d.origin,pad=d.orange.pad,D=Math.hypot(pad.x-O,pad.z-hubZ);
  const nx=(pad.x-O)/D,nz=(pad.z-hubZ)/D;
  const along=(x,z)=>x*nx+(z-hubZ)*nz,across=(x,z)=>x*nz-(z-hubZ)*nx;
  const point=(u,v=0)=>[nx*u+nz*v,hubZ+nz*u-nx*v];
  const half=5.5,hinge=48,base=8,roof=20;
  const gate=d.canyon={hubZ,nx,nz,point,along,across,half,hinge,base,roof,open:false,angle:0,walls:[],rails:[]};
  const height=u=>base+(pad.h-base)*Math.max(0,Math.min(1,(u-53)/8));
  const cut=(x,z)=>along(x,z)>44&&Math.abs(across(x,z))<half+.8;
  d.openings.canyon=cut;
  const block=(u,v,w,l,top,inside,depth)=>{
    const [x,z]=point(u,v);
    const b=shaped(x,z,w*nz-l*nx,l*nz-w*nx,top,'canyon',(a,b)=>inside(along(a,b),across(a,b)),depth);
    b.camera=true;return b;
  };
  const path=gate.path=block(58,0,13,26,pad.h,(u,v)=>u>=45&&u<=71&&Math.abs(v)<6.4);
  path.topAt=(X,z)=>height(along(X-O,z));gate.height=height;
  // Retain only the gate jambs and the incline to the 9.5 m contour.
  // The fan starts where that incline levels out, with no inner pad walls.
  for(const side of [-1,1]){
    const start=46.5,end=61.35,v=side*(half+1.8);
    gate.walls.push({side,start,end,v});
    block((start+end)/2,v,3.6,end-start,roof,(u,w)=>u>=start&&u<=end&&Math.abs(w-v)<1.88);
  }
  const north=gate.north=[
    [-165,38,19],[-155,46,17],[-144,54,18],[-127,57,21],[-116,54,20],
    [-107,49,23],[-99,46,22],[-88,40,21],[-79,33,24],[-66,30,22],
    [-57,28,20],[-49,30,21],[-43,34,21],[...point(53,-7.8),20]
  ];
  // The southern return dies into the ticket mountain. Only the collision
  // follows its existing mine face; no second wall in front of the tram.
  const outer=gate.outer=[[-39,88,22],[-47,93,20],[-59,92,19],[-74,84,21],
    [-88,71,20],[-99,60,23],[-102,52,22],north[6]];
  const toe=[[...point(61,7.3),20],[-34,60,22],[-37,66,28],[-42,73,30],[-43,81,30],outer[0]];
  const fan=gate.fan=[...north.slice(6),point(61,-7.3),...toe,...outer.slice(1,-1)];
  // The original pad remains the launch and save target. A shaped slab
  // extends its support without changing the pad's centre or dimensions.
  gate.ground=shaped(-68,60,76,72,pad.h,'canyon',(x,z)=>inPoly(fan,x,z));
  function border(line,r){
    for(let i=1;i<line.length;i++){
      const [x,z,h]=line[i-1],[X,Z,H]=line[i],dx=X-x,dz=Z-z,l=dx*dx+dz*dz;
      const b=shaped((x+X)/2,(z+Z)/2,Math.abs(dx)+2*r,Math.abs(dz)+2*r,Math.max(h,H),'canyon',(a,c)=>{
        if(a<Math.min(x,X)-r||a>Math.max(x,X)+r||c<Math.min(z,Z)-r||c>Math.max(z,Z)+r)return false;
        const f=Math.max(0,Math.min(1,((a-x)*dx+(c-z)*dz)/l));
        return (a-x-f*dx)**2+(c-z-f*dz)**2<=r*r;
      });
      b.camera=true;
    }
  }
  border(north,1.94);border(outer,1.94);border(toe,1);
  const header=block(hinge,0,13,2,roof,(u,v)=>Math.abs(u-hinge)<1&&Math.abs(v)<6.5,4);
  header.base=16;header.riverPart=true;
  // Thin moving slabs, not a second static blocker. Door leaves swing
  // outwards from the hub and park against the passage walls.
  for(const side of [-1,1])block(hinge+half/2,side*half/2,half+1,half+1,16,(u,v)=>{
    const a=half-side*v,b=u-hinge,c=Math.cos(gate.angle),s=Math.sin(gate.angle);
    const t=a*c+b*s;
    return t>=-.35&&t<half+.28&&Math.abs(b*c-a*s)<.52;
  });
  const sw=gate.switch={x:pad.x-6,z:pad.z+1,y:pad.h};
  bed(sw.x-O,sw.z,1.6,2.4,pad.h+2.8,'rocker',2.8);
  // Opening the leaves and hearing the arrival cue are independent. Only
  // older saves lack the visit bit. Their far-side switch proves a visit.
  gate.resetLocation=()=>{gate.inside=false;d.arrival=0;d.banner=null};
  gate.restore=(value,seen)=>{
    gate.open=value===true;gate.progress=gate.open?1:0;gate.angle=gate.progress*Math.PI/2;
    gate.visited=seen===undefined?gate.open:seen===true;
    gate.resetLocation();
  };
  gate.locate=p=>{
    // Latch the last grounded region through jumps. The short dead band
    // straddles the diagonal hinge, not the objective's approach radius.
    const x=p.x-O,u=along(x,p.z),v=across(x,p.z);
    gate.inside=d.aboard(p,pad)||d.aboard(p,gate.ground)||
      (u>hinge+(gate.inside?-.7:.7)&&Math.abs(v)<half&&d.aboard(p,path));
    if(!gate.inside||gate.visited)return;
    gate.visited=true;d.banner='canyon';d.arrival=4;
    globalThis.sound?.('frontier');
    d.parkSave.save(); // sandbox saves are suppressed by the existing guard
  };
  gate.restore(false);
  gate.advance=dt=>{
    if(!gate.open||gate.progress>=1)return;
    const t=gate.progress=Math.min(1,gate.progress+dt/1.55);
    gate.angle=t*t*(3-2*t)*Math.PI/2;
  };
  gate.spin=p=>{
    if(d.carrying||Math.abs(p.y-sw.y)>1.3||Math.hypot(p.x-sw.x,p.z-sw.z)>2.65)return false;
    if(!gate.open){
      gate.open=true;d.notice=3;d.message='Canyon Passage open · Walk back to Basin Plaza';
      globalThis.sound?.('heart');d.parkSave.save();
    }
    return true;
  };
  gate.objective=p=>{
    const u=along(p.x-O,p.z),v=across(p.x-O,p.z);
    if(d.aboard(p,pad)||d.aboard(p,gate.ground)||u>49&&u<71&&Math.abs(v)<half&&p.y<15)
      return gate.open?['Canyon Passage · Return to Basin Plaza',{x:O+nx*39,z:hubZ+nz*39}]:
        ['Canyon Passage · Spin the red switch to open the gate',sw];
    if(!gate.open&&u>35&&u<49&&Math.abs(v)<8&&p.y<15)
      return ['Canyon Passage locked · Ride the Summit Slide to the other side',null];
    return null;
  };
}

// Rigid mount for the spiral bowl. Its local XZ plane, approach and
// collector all pitch together towards the park entrance. Only the tube
// below the collector changes course to pass under the promenade.
function summitBowl(origin){
  const x=origin+21.15,z=-33.65,y=17.6;
  const yaw=2.03-Math.PI/2, pitch=.405;
  const ca=Math.cos(yaw),sa=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const saturate=t=>Math.min(1,Math.max(0,t));
  const ease=t=>{t=saturate(t);return t*t*(3-2*t)};
  const mix=(a,b,t)=>a+(b-a)*t;
  function outlet(mouth,base){
    // Integrate a single turn with a gradual onset and release of
    // curvature. Prescribe elevation in the park frame: blending heights
    // in the pitched bowl used to turn the descent into a dip and rise.
    const length=22.5,radius=3.55,turn=2.56,ramp=1.6;
    const integral=d=>d<=0?0:d<ramp?d*d/(2*ramp):d-ramp*.5;
    const startY=y-mouth.drop*cp-mouth.x*sa*sp;
    const endY=11.49,grade=-.192,drop=startY-endY+grade*length;
    const exponent=7.45,slope=sp*ca;
    const points=[],step=length/90;
    let u=mouth.x,v=mouth.z;
    for(let i=1;i<=90;i++){
      const d=i*step,t=d/length,mid=d-.5*step-.25;
      const heading=(integral(mid)-integral(mid-radius*turn))/radius;
      u+=step*Math.sin(heading);
      v-=step*Math.cos(heading);
      const level=endY+grade*(d-length)+(1-t)**exponent*
        (drop+(drop*exponent+(slope-grade)*length)*t);
      points.push({x:u,z:v,y:base+(level-y+sp*(u*sa+v*ca))/cp});
    }
    return points;
  }
  const feedSlope=.425;
  const rig=createBowlRide({outlet,feedSlope,feedRise:3}),course=rig.courses[0];
  rig.active=true;
  function world(p){
    const depth=p.x*sa+p.z*ca,h=p.y-course.base;
    return {x:x+p.x*ca-p.z*sa,y:y+h*cp-depth*sp,z:z+h*sp+depth*cp};
  }
  function local(p){
    const dx=p.x-x,dy=p.y-y,dz=p.z-z,depth=dz*cp-dy*sp;
    return {x:dx*ca+depth*sa,y:course.base+dy*cp+dz*sp,z:depth*ca-dx*sa};
  }
  const inlet=world(course.path(0)),exit=world(course.path(1));
  const beforeExit=world(course.path(1-.25/course.route.length));
  const exitFace=Math.atan2(exit.x-beforeExit.x,exit.z-beforeExit.z);
  const worldFace=face=>Math.atan2(ca*Math.sin(face)-sa*Math.cos(face),
    cp*(sa*Math.sin(face)+ca*Math.cos(face)));
  const pose=(p,target)=>Object.assign(target,world(p),{face:worldFace(p.face)});
  const camera=cam=>{
    const a=world({x:cam.ex,y:cam.ey,z:cam.ez}),b=world({x:cam.lx,y:cam.ly,z:cam.lz});
    return {ex:a.x,ey:a.y,ez:a.z,lx:b.x,ly:b.y,lz:b.z};
  };
  // Blend complete station offsets into the ordinary trough. Pitch moves
  // the shoulders fore/aft as well as vertically at the two joins.
  const station=(leg,q,edge,offset,weight)=>{
    const join=leg==='a'?inlet:exit;
    return {
      x:q.x+mix(Math.cos(q.face)*offset,edge.x-join.x,weight),
      z:q.z+mix(-Math.sin(q.face)*offset,edge.z-join.z,weight),
      y:q.y+mix(.26*q.bank*offset,edge.y-join.y,weight)
    };
  };
  const bowl={x,y,z,pitch,R:course.rim,course,rig,world,local,station,inlet,exit,exitFace,
    leg:'bowl',ride:.5,path(){return {bank:0}},view(){return this.cam}};
  bowl.feedGrade={y:-cp*feedSlope,z:-sp*feedSlope};
  bowl.exitGrade=(exit.y-beforeExit.y)/Math.hypot(exit.x-beforeExit.x,exit.z-beforeExit.z);
  bowl.entryPoint=offset=>{
    const v=course.tangentRadius+offset;
    return world(course.point(-22,v,course.floor(-22,v)));
  };
  // Keep the same fractional station on both sections of the loft.
  // A straight interpolation between two different fractions cuts under
  // the expanding high wall at full left lean.
  bowl.entrySeat=(at,lean,w)=>{
    const half=course.rim-course.tangentRadius;
    const f=lean*mix(1.1/1.96,.84/half,w);
    return station('a',at,bowl.entryPoint(f*half),1.96*f,w);
  };
  bowl.follow=(r,approach,tail)=>{
    const track=r.line?.route||course.route,s=r.distance,left=track.length-s;
    const cam=camera(course.view());
    if(s<4){
      const q=approach.path(1+(s-4)/approach.length),t=ease(s/4);
      cam.ex=q.x;
      cam.ez=q.z+(cam.ez-inlet.z)*t;
      cam.ey=q.y+mix(2.26,cam.ey-inlet.y,t);
      cam.ly+=.22*(1-t);
      cam.lx-=.2*(1-t);
    }
    if(left<1.6){
      const a=tail.path((1.6-left)/tail.length);
      cam.lx=a.x;cam.ly=a.y+.55;cam.lz=a.z+.58*sp;
    }
    return cam;
  };
  bowl.begin=(r,approach,tail)=>{
    rig.ride={course,distance:0,offset:-r.lane*.84};
    r.leg='bowl';r.laps=0;r.entryV=r.v;
    r.cam=bowl.cam=bowl.follow(rig.ride,approach,tail);
  };
  const rider={};
  bowl.advance=(p,dt,r,axis,approach,tail)=>{
    const ride=rig.ride;
    const prev=ride.distance;
    rig.advance(rider,dt,axis);
    pose(rider,p);
    const line=ride.line||course;
    r.v=(ride.distance-prev)/dt;
    if(r.leg==='bowl'&&ride.distance>course.highLine.start){
      const [u,v]=course.coordinates(rider.x,rider.z);
      const turn=Math.atan2(u,v);
      r.laps+=Math.atan2(Math.sin(turn-(r.lastTurn||0)),Math.cos(turn-(r.lastTurn||0)))/(2*Math.PI);
      r.lastTurn=turn;
    }
    if(ride.distance>=line.throat&&r.leg==='bowl'){
      r.leg='throat';r.bowlLaps=r.laps;
    }
    if(rig.ride){
      r.cam=bowl.cam=bowl.follow(ride,approach,tail);
    }else{
      Object.assign(r,{leg:'b',s:0,v:9,lane:0,cam:null});
      bowl.cam=null;
    }
  };
  bowl.after=(s,tail)=>{
    const t=ease(s/6),back=mix(2.55,4,t),track=course.route;
    const q=s<back?world(track.path(1+(s-back)/track.length)):tail.path((s-back)/tail.length);
    const ahead=tail.path((s+mix(1.6,1.4,t))/tail.length);
    return {ex:q.x,ey:q.y+mix(1.22*cp,2.26,t),ez:q.z+1.22*sp*(1-t),
      lx:ahead.x,ly:ahead.y+mix(.55,.78,t),lz:ahead.z+.58*sp*(1-t)};
  };
  return bowl;
}
