'use strict';
// Splash Heights (Greybox) v2 · Basin Plaza crossing and Palm River slice.
// Seed coordinates are local (north is -z). The shell sits clear of both existing maps.
// Two pumps fill the gap in two stages. Stage one is visibly
// part-full. Skilled early visitors can return, but only the river drives the wheel.
function createGreybox(canClaimRemotely=()=>false){
  const key='joelbot.greybox-v2.splash.v1',origin=320;
  const platforms=[];
  const clamp=t=>Math.max(0,Math.min(1,t));
  function bed(x,z,w,d,h,kind,thickness=h+8){
    const b={x:x+origin,z,w,d,h,kind,thickness,noClimb:true,demo:true};
    platforms.push(b);return b;
  }
  // The high shortcut descends from the Canopy sill to the far deck.
  const PLAZA=8,BANK=PLAZA+1.5;
  const LEVELS=[0,2.9,7.9],worksLevel=3.75; // Gap water surface over the dry floor (0)
  // Round helpers. game.js's inBounds honours b.contains(x,z) for any platform, so the
  // plaza paving and pool edges follow their rendered footprints.
  const hyp=Math.hypot;
  function shaped(x,z,w,d,h,kind,contains,thickness){
    const b=bed(x,z,w,d,h,kind,thickness);b.contains=(X,Z)=>contains(X-origin,Z);return b;
  }
  // Only source-proven finite circles, oriented rectangles and capsules use this helper.
  // Their exact contains predicate is enclosed by the declared rectangle.
  function boundedShape(...args){const b=shaped(...args);b.footprintBox='authored-bounds';return b}
  function boundedTerrainShape(...args){const b=shaped(...args);b.footprintBox='authored-terrain-bounds';return b}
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
      // The two banks share the identical bracket; do not bisect the same cuts twice.
      if(!(u>cuts[0]&&u<cuts.at(-1)))return false;
      let i=0,j=cuts.length-1;
      while(j-i>1){const k=(i+j)>>1;if(u<cuts[k])j=k;else i=k}
      const a=sections[i],b=sections[j],du=u-cuts[i],span=cuts[j]-cuts[i];
      return v>a[1]+(b[1]-a[1])*du/span&&v<a[2]+(b[2]-a[2])*du/span;
    }
    return {cx:(box.x0+box.x1)/2,cz:(box.z0+box.z1)/2,w:box.x1-box.x0,d:box.z1-box.z0,
      back,poly,angle,along,point,sections,edge,contains,shore,deepTo,head:cuts.at(-1),waveDir:[-c,s]};
  }
  const inPoly=(poly,x,z)=>{let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,zi]=poly[i],[xj,zj]=poly[j];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)inside=!inside}return inside};
  // Immutable authored outlines only: a horizontal ray can intersect
  // only edges containing the query Z within their vertical interval.
  // Keep the original comparison and winding parity; no geometric approximation.
  function polygonBands(poly,step=2){
    const lo=Math.floor(Math.min(...poly.map(q=>q[1]))/step),hi=Math.floor(Math.max(...poly.map(q=>q[1]))/step);
    const bins=Array.from({length:hi-lo+1},()=>[]);
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const a=poly[i],b=poly[j];
      if(a[1]===b[1])continue;
      const first=Math.floor(Math.min(a[1],b[1])/step)-lo,last=Math.floor(Math.max(a[1],b[1])/step)-lo;
      for(let k=first;k<=last;k++)bins[k].push([a[0],a[1],b[0],b[1]]);
    }
    return (x,z)=>{const edges=bins[Math.floor(z/step)-lo];if(!edges)return false;let inside=false;
      for(const [xi,zi,xj,zj] of edges)if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)inside=!inside;
      return inside;};
  }
  const poolContains=(o,x,z)=>o.contains?o.contains(x,z):o.r?circle(x,z,o.cx,o.cz,o.r):
    Math.abs(x-o.cx)<o.w/2&&Math.abs(z-o.cz)<o.d/2;
  // The authored pool table has these two fixed entries, in this order.
  const inPool=(x,z)=>poolContains(pools.runout,x,z)||poolContains(pools.wave,x,z);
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
  const plaza=boundedTerrainShape(CX,CZ,2*R,2*R,PLAZA,'hub',(x,z)=>inCircle(x,z)&&!inPool(x,z));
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
    const b=boundedShape(x,z,ss*w+sc*d,sc*w+ss*d,h,'swimSupplies',(X,Z)=>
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
      const b=boundedShape(X,Z,s*width+c*depth,c*width+s*depth,PLAZA+top,'swimSupplies',
        (px,pz)=>Math.abs(room.u(px,pz)-u)<=width/2&&Math.abs(room.v(px,pz)-v)<=depth/2,top-base);
      b.camera=top>0;
      if(base>0){b.base=PLAZA+base;b.riverPart=true}
      return b;
    }
    block(0,-3,w,6.4,-8,0);
    block(0,-3,w,6.4,4.55,height);
    // Keep the counter's rear wall whole. The middle of Souvenirs rolls up.
    if(i)room.shutter=block(0,-5.95,4,.5,0,4.55);
    else block(0,-5.95,w,.5,0,4.55);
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
    const b=boundedShape(x,z,2*w,2*d,PLAZA+12,'swimSupplies',(X,Z)=>((X-x)/w)**2+((Z-z)/d)**2<1);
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
      const rail=boundedTerrainShape((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,PLAZA+1.5,'bridgeRail',(x,z)=>x>=x0&&x<=x1&&z>=z0&&z<=z1&&dist(x,z)<.16,1.6);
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
    const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
    const sideCos=Math.cos(o.angle),sideSin=Math.sin(o.angle);
    W.cross=(u,z)=>(z+7.5+(u-60)*sideSin)/sideCos;
    W.bend=(v,t)=>.39*Math.sin(.34*v+.83*t)+.14*Math.sin(.66*v-.62*t);
    // Presentation may request the offshore path. Verify the actual crest
    // before skipping saturated easing; gameplay never passes the flag.
    W.sample=(u,v,t,amount,margin,out,offshore=false)=>{
      const bend=W.bend(v,t),delta=u-W.start+W.speed*t+bend;
      const d=delta-W.spacing*Math.round(delta/W.spacing);
      const crest=u-d,beach=crest-W.end,deep=offshore&&beach>=9;
      const steep=deep?0:ease((9-beach)/6),breaks=deep?0:steep*ease((6-beach)/3);
      // Narrow the leading face, pitch its lip out over the foot, then
      // dissipate into a broad bore on the last three metres of the ramp.
      const collapse=deep?0:ease((3.7-beach)/3.8);
      const width=d<0?(deep?1.93:1.93-.86*steep+.46*collapse):2.76;
      const q=Math.abs(d)/width,peak=q>=1?0:q===0?1:.5+.5*Math.cos(Math.PI*clamp(q));
      const lip=deep?0:Math.max(0,1-((d+.39)/.74)**2);
      const envelope=ease((W.start-crest)/2.65)*(deep?1:ease((beach+1.4)/2.5));
      let lift=0;
      // Between crests (or outside the envelope), displacement is exactly
      // zero. Avoid evaluating the expensive amplitude power and ripple
      // sine there; keep the same sample record for foam and shore effects.
      if(envelope!==0&&(peak!==0||lip!==0)){
        lift=(.82+1.66*W.amp(crest))*(1-.64*collapse)*envelope*
          (peak+.32*lip*lip*breaks*(1-collapse))*(1+.044*Math.sin(.68*v+t));
        // Tuck tall swells into the coping along both side walls.
        lift-=Math.max(0,lift-1.43)*(1-ease(margin/2.3));
      }
      if(out){
        out.d=d;out.breaks=breaks;out.collapse=collapse;out.envelope=envelope;
        out.peak=peak;out.steep=steep;out.bend=bend;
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
    // Row locations do not change after construction. Start from a
    // half-metre lookup and correct against the real sorted coordinates;
    // the exact enclosing row pair, including ties, remains unchanged.
    const contactRows=W.rows,contactMin=contactRows[0].u,
      contactLast=contactRows.length-2,contactMax=contactRows[contactLast+1].u;
    const contactBins=new Uint16Array(Math.ceil((contactMax-contactMin)*2)+1);
    for(let i=0,r=0;i<contactBins.length;i++){
      const u=contactMin+i*.5;
      while(r<contactLast&&contactRows[r+1].u<=u)r++;
      contactBins[i]=r;
    }
    function contactRow(u){
      if(u<=contactMin||Number.isNaN(u))return 0;
      if(u>=contactMax)return contactLast;
      let r=contactBins[Math.floor((u-contactMin)*2)];
      // A rounding-edge lookup can start either side of the real row;
      // repair in both directions before using the same interpolation.
      while(r<contactLast&&contactRows[r+1].u<=u)r++;
      while(r>0&&contactRows[r].u>u)r--;
      return r;
    }
    W.contact=(x,z,t,mesh)=>{
      if(!mesh&&!W.on())return o.surface;
      const u=o.along(x,z),rows=W.rows,low=contactRow(u);
      const a=rows[low],b=rows[low+1],f=clamp((u-a.u)/(b.u-a.u));
      const offset=z-(a.z0+(b.z0-a.z0)*f),step=a.dz+(b.dz-a.dz)*f;
      const j=Math.max(0,Math.min(W.columns-1,Math.floor(offset/step)));
      const d=offset-j*step-f*b.dz,lo=level(a,j,t,mesh),hi=level(b,j+1,t,mesh);
      if(d<0)return lo*(1-f)+hi*f+(level(b,j,t,mesh)-hi)*Math.min(f,-d/b.dz);
      return lo*(1-f)+hi*f+(level(a,j+1,t,mesh)-lo)*Math.min(1-f,d/a.dz);
    };
    // The waterfall foam reads the same fixed horizontal samples each
    // presentation frame. Resolve their triangle and weights once, keeping
    // the exact contact interpolation and live Float32 height reads.
    W.fixedContact=(x,z)=>{
      const u=o.along(x,z),rows=W.rows,low=contactRow(u);
      const a=rows[low],b=rows[low+1],f=clamp((u-a.u)/(b.u-a.u));
      const offset=z-(a.z0+(b.z0-a.z0)*f),step=a.dz+(b.dz-a.dz)*f;
      const j=Math.max(0,Math.min(W.columns-1,Math.floor(offset/step))),d=offset-j*step-f*b.dz;
      const weight=d<0?Math.min(f,-d/b.dz):Math.min(1-f,d/a.dz);
      return (t,mesh)=>{
        if(!mesh&&!W.on())return o.surface;
        const lo=level(a,j,t,mesh),hi=level(b,j+1,t,mesh);
        if(d<0)return lo*(1-f)+hi*f+(level(b,j,t,mesh)-hi)*weight;
        return lo*(1-f)+hi*f+(level(a,j+1,t,mesh)-lo)*weight;
      };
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
    W.ringAt=(i,t,p,dist)=>{const r=W.rings[i],sway=Math.sin(t*.37+r.seed),ru=o.along(r.x,r.z),surge=W.influence(ru,t)*(.4+.6*W.amp(ru));
      let x=r.x+o.waveDir[0]*.55*surge+.35*Math.sin(t*.23+r.seed*2),z=r.z+o.waveDir[1]*.55*surge+.45*sway;
      // For a fleet search only: the bank probe chooses exactly one of
      // drift and mooring. Skip it and the height sample if neither can
      // beat the current best, using nearest's exact distance and tie rule.
      if(p&&Math.hypot(p.x-origin-x,p.z-z)>=dist&&Math.hypot(p.x-origin-r.x,p.z-r.z)>=dist)return null;
      const ok=(x,z)=>[[0,0],[W.ringR,0],[-W.ringR,0],[0,W.ringR],[0,-W.ringR]].every(([a,b])=>poolContains(o,x+a,z+b));
      if(!ok(x,z)){x=r.x;z=r.z}
      return {x,z,y:W.contact(x,z,t)+.05,tilt:.2*surge}};
  }
  // Open central fountain: a low round rim the controller steps onto, so the direct
  // route across the plaza is a straight line.
  const fountain=bed(CX,CZ,7,7,PLAZA+.8,'fountain',1.2);fountain.radius=3.5;
  // Player-only one-way steps. Fountain.glb has shallow glazed cups.
  // Follow the lip, dish and small central nozzle underfoot.
  // Use contains rather than radius so the basin's walk-up rule cannot
  // promote a player crossing underneath either tier.
  function fountainStep(r,h,profile,cover){
    const inside=(x,z)=>(x-fountain.x)**2+(z-fountain.z)**2<=r*r&&!cover?.contains(x,z);
    return {kind:'fountainStep',footprintBox:true,x:fountain.x,z:fountain.z,w:2*r,d:2*r,h:PLAZA+h,
      demo:true,noClimb:true,oneWay:true,thickness:.12,contains:inside,
      topAt:(x,z)=>PLAZA+profile(hyp(x-fountain.x,z-fountain.z))};
  }
  const upper=fountainStep(.775,4.09,r=>4.02+.07*clamp((r-.52)/.21)+.16*clamp((.35-r)/.32));
  const middle=fountainStep(1.44,3.26,r=>3.12+.14*clamp((r-1.03)/.36),upper);
  fountain.steps=[upper,middle];
  // Slide around the upper cup at shoulder height while walking on the
  // narrow middle ledge. Never constrain a jump or the route below it.
  fountain.guide=(p,dt)=>{
    if(p.y<PLAZA+3.11||p.y>middle.h+.001||!middle.contains(p.x,p.z))return;
    const dx=p.x-fountain.x,dz=p.z-fountain.z,r=hyp(dx,dz);
    const clear=upper.w/2+.27;
    if(r>=clear||r<.001)return;
    const x=dx/r,z=dz/r,inward=Math.min(0,p.vx*x+p.vz*z);
    const push=Math.min(clear-r,(2.5-inward)*dt);
    p.x+=x*push;p.z+=z*push;p.vx-=x*inward;p.vz-=z*inward;
  };
  // Arrival from the south, with the flume channel alongside behind a low parapet.
  // It runs straight on through the arena gate at z91.
  const arrival=bed(0,71.5,14,39,PLAZA,'entry');
  bed(-7.6,66,1.2,28,9.2,'parapet');bed(-11,66,5.6,28,PLAZA,'channel');
  bed(-16,66,4.4,30,21,'wall');const tutorial=typeof tutorialTerrain==='function'&&typeof tutorialArena==='function'?tutorialTerrain({origin,bed}):null;
  let eastTicketWall;
  if(!tutorial)bed(10,74,6,46,21,'wall');
  else{
    eastTicketWall=bed(10,67.5,6,33,21,'wall');
    bed(10,87.5,6,7,21,'wall');
    // Carries the arena's gate wall across the ends of its east seats.
    bed(18,92,18,2,30,'wall');
  }
  // Continue only the guest lane. The flume channel still terminates here.
  bed(-12.5,82,11,4,23,'wall');
  if(tutorial)bed(-10,87.5,6,7,21,'wall');
  else{bed(-10,90,6,12,21,'wall');bed(0,98,26,4,23,'wall')}
  const reserves=[
    {kind:'stalls',x:-24,z:-8,r:5,label:'STALLS'}
  ];
  const splashPad=createHubSplash(HUB_SPLASH_PLAN);
  // Flush play-water beside Filter Works. The floor is ordinary plaza paving;
  // only the anchored hoops, mushrooms and spray pole are solid.
  function createHubSplash(plan){
    const {outline,tube}=plan;
    // Shaped platforms get no body skin of their own, so uprights include it.
    const skin=.14,post=(x,z,r,top,low=0)=>boundedShape(x,z,r*2,r*2,PLAZA+top,'splash',(u,v)=>hyp(u-x,v-z)<r,top-low);
    for(const {a,b,leg} of plan.hoops){
      const dx=b[0]-a[0],dz=b[1]-a[1],L=hyp(dx,dz),half=L/2,mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
      for(const [x,z] of [a,b])post(x,z,tube+.04+skin,leg);
      // The crown is open underneath: seven short spans follow its half ellipse.
      const N=7,rise=k=>Math.sin(Math.PI*k/N)*half,reach=k=>-Math.cos(Math.PI*k/N)*half;
      for(let k=0;k<N;k++){
        const u0=k?reach(k):-half-tube,u1=k<N-1?reach(k+1):half+tube;
        const low=leg+Math.min(rise(k),rise(k+1))-(k&&k<N-1?tube:0),top=leg+(k===(N-1)/2?half:Math.max(rise(k),rise(k+1)))+tube;
        shaped(mx,mz,Math.abs(dx)+2*tube,Math.abs(dz)+2*tube,PLAZA+top,'splash',(x,z)=>{
          const u=((x-mx)*dx+(z-mz)*dz)/L,v=((x-mx)*dz-(z-mz)*dx)/L;
          return u>=u0&&u<u1&&Math.abs(v)<tube;
        },top-low);
      }
    }
    for(const {at,r,h,stem} of plan.mushrooms){
      const rim=h-.5*r;
      post(...at,stem+.06+skin,rim);post(...at,r,h,rim);
    }
    post(...plan.pole.at,plan.pole.r+.04+skin,plan.pole.h);
    const x0=Math.min(...outline.map(p=>p[0])),x1=Math.max(...outline.map(p=>p[0]));
    const z0=Math.min(...outline.map(p=>p[1])),z1=Math.max(...outline.map(p=>p[1]));
    return {plan,players:[],
      // Same supply as the Hub Lift beside it. Reads progress, never writes it.
      powered:()=>!!works.online&&!evac.pending&&!d.opening?.playing,
      inside(x,z){
        if(x<x0||x>x1||z<z0||z>z1)return false;
        let hit=false;
        for(let i=0,j=outline.length-1;i<outline.length;j=i++){
          const [ax,az]=outline[i],[bx,bz]=outline[j];
          if(az>z!==bz>z&&x<(bx-ax)*(z-az)/(bz-az)+ax)hit=!hit;
        }
        return hit;
      },
      wetAt(p){return Math.abs(p.y-PLAZA)<.11&&this.powered()&&this.inside(p.x-origin,p.z)}
    };
  }
  // Test the fountain before the underlying plaza paving.
  platforms.splice(platforms.indexOf(fountain),1);platforms.unshift(fountain);
  // v0.73: the high Canopy span is gone, so the plaza no longer marks its line.
  const bridge=[];
  const npcLoop={r:43};
  // The round plaza fills the old chord. Water occupies only the exposed channel.

  // Natural seabed over the flat Gap floor: low swells, and a sand toe against each bank (art: gap-banks.js uses this
  // same height). It is a one-way skin, so it never blocks a body sideways, and the flat y 0 floor stays solid below.
  // The plaza ladder foot stays at 0.
  const seabedHeight=(x,z)=>{
    const far=z-bankEdge,hub=hyp(x,z-CZ)-R,ease=t=>{t=clamp(t);return t*t*(3-2*t)};
    const toe=(q,h,w)=>h*(1-ease(q/w));
    const swell=.085+.05*Math.sin(.29*x+.21*z)+.035*Math.sin(.53*x-.37*z+1.4);
    const rise=Math.max(toe(far,.25+.07*Math.sin(.42*x),2.9),toe(hub,.25+.07*Math.sin(.37*x+2),2.9),toe(x+19.5,.24,2.8),toe(33-x,.24,2.8));
    return (swell+rise)*ease((hyp(x,z-SEAM)-1.5)/3.5);
  };
  const seabed=shaped((33+wallX-3.5)/2,(bankEdge-22)/2,33-wallX+3.5,-22-bankEdge,0,'seabed',
    (x,z)=>x>wallX-3.66&&x<33.16&&z>bankEdge-.16&&z< -22&&hyp(x-CX,z-CZ)>R-.16);
  Object.assign(seabed,{oneWay:true,timberStair:true,outletRock:true,height:seabedHeight,topAt:(X,Z)=>seabedHeight(X-origin,Z)});
  const floor=bed((33+wallX)/2,(bankEdge-22)/2,33-wallX,-22-bankEdge,0,'gap');
  const bank=bed(0,(bankEdge+backEdge)/2,66,bankEdge-backEdge,BANK,'bank');
  // The plaza berm runs to the channel. Only the exposed water edge needs a retaining wall.
  // Palm outlet (after v0.447): the Pump wall is set back 3.5 m between rocky returns that stay on the old line, so
  // the water, gauge and outlet sit in a recess (art: assets/PalmOutlet.glb; collision is these plain boxes). Heights,
  // levels and the bordering bank, rail and ladders are unchanged.
  const RECESS={x:wallX-3.5,z0:-61,z1:-40.5,top:13.5};
  const westWall=Object.assign(bed(RECESS.x-1,(RECESS.z0+RECESS.z1)/2,2,RECESS.z1-RECESS.z0,13.5,'wall'),{outletRock:true});
  const outletReturns=[[bankEdge,RECESS.z0],[RECESS.z1,joinZ]].map(([a,b])=>Object.assign(bed((RECESS.x+wallX)/2,(a+b)/2,wallX-RECESS.x,b-a,13.5,'wall'),{outletRock:true}));
  // Complete the bank end and the tall outlet wall. Keep the original
  // submerged recess, lower returns, and solid pipe on their exact lines.
  const endDepth=RECESS.z0-bankEdge, endZ=(RECESS.z0+bankEdge)/2;
  const outletCap=[
    bed(RECESS.x-1,endZ,2,endDepth,RECESS.top,'wall'),
    bed((RECESS.x-2+wallX)/2,endZ,wallX-RECESS.x+2,endDepth,21,'wall',21-RECESS.top),
    bed(RECESS.x-1,westWall.z,2,westWall.d,21,'wall',21-RECESS.top)
  ];
  for(const b of outletCap)b.outletRock=true;
  // The far return eases out of the recess to the bank instead of turning square (art: assets/GapWestStrata.glb).
  const returnLine=z=>Math.min(wallX,RECESS.x+.6+(RECESS.z0-z)*1.02);
  for(const b of [outletReturns[0],outletCap[1]]){
    const {x,z,w,d}=b;
    b.contains=(X,Z)=>X>x-w/2-.16&&X-origin<returnLine(Z)+.16&&Math.abs(Z-z)<d/2+.16;
  }
  // The Hub corner of the recess is rounded rock too.
  const hubCorner=Object.assign(bed(-18.2,-41.95,2.6,2.9,RECESS.top,'wall'),{outletRock:true});
  hubCorner.contains=(X,Z)=>Z<=RECESS.z1&&Z>=-43.4&&X-origin>RECESS.x&&X-origin<-16.74-1.8*((RECESS.z1-Z)/2.9)**.6;
  // The dead-end strip behind that return is closed rock, flush with the Sun Wheel wall.
  const bankClosure=Object.assign(bed(-24.7,-66.15,16.6,3.7,20.8,'wall',11.4),{outletRock:true});
  // The Gap floor runs on under both returns, so no sky shows below the rock.
  const recessFloor=bed((RECESS.x+wallX)/2,(bankEdge+joinZ)/2,wallX-RECESS.x,joinZ-bankEdge,0,'gap');
  // The outlet pipe itself is solid (it juts 1.9 m from the face; its lowest inside lip is 11.59, 3.69 above Pump 2's 7.9).
  const outletPipe=Object.assign(bed(RECESS.x+1,-57,2,3.4,15.2,'wall',3.4),{outletRock:true});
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
  // The verified Astra end is a supported, low dead-end pocket, not a
  // change to the bay, elevated fan stair contour, or return gate.
  // Survey values are conservative front-of-mesh envelopes in park metres
  // at the listed body/plan stations, on the exact west-501-cut asset.
  const westContact=(()=>{
    const X=[32.8,33,33.4,33.8,34.2,34.6,34.9,35.1,35.3,35.5];
    const front=[
      [-25.70,-25.42,-25.08,-24.92,-24.79,-24.61,-24.44,-24.24,-24.06,-23.84],
      [-25.82,-25.71,-25.32,-25.13,-24.95,-24.59,-24.30,-24.16,-23.96,-23.71],
      [-25.19,-25.10,-24.90,-24.75,-24.63,-24.36,-24.24,-24.07,-23.91,-23.66],
      [-24.03,-24.00,-24.00,-24.06,-24.17,-24.17,-24.15,-24.05,-23.92,-23.68],
      [-22.28,-22.24,-22.18,-22.17,-22.16,-22.16,-22.24,-22.45,-22.74,-23.10],
      [-22.00,-22.00,-22.00,-22.00,-22.00,-22.00,-22.00,-22.00,-22.00,-22.00],
    ], Y=[8.0,12,15,17,18.25,18.9];
    const toe=[-25.22,-25.015,-24.613,-24.20,-23.771,-23.337,-23.011,-22.780,-22.546,-22.31];
    const lerp=(u,a,b)=>a+(b-a)*u;
    const interp=(xs,ys,x)=>{for(let i=1;i<xs.length;i++)if(x<=xs[i])return lerp(clamp((x-xs[i-1])/(xs[i]-xs[i-1])),ys[i-1],ys[i]);return ys.at(-1)};
    const depth=(x,y)=>{const profile=front.map(row=>interp(X,row,x+.255));
      return interp(Y,profile,y)+.255;}; // capsule stays on the visible side
    const domain=(x,z)=>x>X[0]&&x<X.at(-1)&&z< -22.001&&z> -26.12;
    function limit(x,y){
      const t=clamp((x-35.29)/.21);
      return lerp(t*t*(3-2*t),depth(x,y),-22);
    }
    return {
      /** Opaque high approach and deep terrain still use the original solids. */
      sample(X,z,y){const x=X-origin;
        if(y<7.75||y>=18.9||!domain(x,z))return null;
        const edge=limit(x,y);
        return z<edge?false:plaza.contains(X,z)?true:null;
      },
      owns(b){return b===eastWall||b===d.canopy.floor;},
      blocker:eastWall,
      /** Reuse the shallow photographed fold, at most 15 cm above plaza. */
      ground(X,z){const x=X-origin;
        if(!domain(x,z)||z<limit(x,8)||!plaza.contains(X,z))return null;
        const t=interp([32.8,33,33.4,33.8,34.2,34.6,34.9,35.1,35.3,35.5],toe,x)-z;
        if(t<-.05||t>.45)return null;
        return PLAZA+.146*Math.sin(Math.PI*(t+.05)/.5);
      },
      /** The sculpted beds close above this recessed lower floor. */
      head(X,z,oldY,newY){const x=X-origin;
        if(!domain(x,z)||oldY<7.75||oldY>=18.9||z<limit(x,oldY))return null;
        const stop=Math.min(newY,18.89);
        if(stop>=18.89||z<limit(x,stop)){
          let a=oldY,b=stop;
          for(let j=0;j<9;j++){const m=(a+b)/2;if(z<limit(x,m))b=m;else a=m;}
          return a;
        }
        return null;
      }
    };
  })();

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
    east:bed(hallEdge,24.75,1,10.5,PLAZA+12,'wall'),
    west:bed(leg.x0-.5,(30.5+hallZ+5.5)/2,1,hallZ+5.5-30.5,PLAZA+12,'wall'),
    end:bed((leg.x0+hallEdge)/2,hallZ+5.5,hallEdge-leg.x0,1,PLAZA+12,'wall'),
    entrance:{x:origin+44.5,z:mouthZ,h:PLAZA,name:'Filter Works entrance'},leg,mouthZ
  };
  // The upper service deck is the ceiling of the widened turn. The three
  // deck slabs surround a clear 4.25 x 3.4 opening against the west sash.
  bed(66.3,34,1.4,8,PLAZA,'mouth');
  Object.assign(bed(56,25,17,10,14.72,'ceiling',.12),{base:14.6,riverPart:true});
  const returnShell=[
    [54, 64.5, 29.7, 30, 14.1, 18.95], // Turn header
    [64.5, 67, 29.65, 30, 8, 20], // Turn return
    [54, 61.6, 30, 38, 18.45, 18.95], // West landing roof
    [54, 67, 38, 48, 18.45, 18.95], // Hall roof
    [66.55, 67, 38, 48, 18.95, 31], // High hall wall
    [65, 79, 48, 48.5, 25, 31], // Hall frieze
    [67, 79, 38, 48, 30.55, 31], // Hall ceiling
    [61.6, 62.75, 30, 38, 18.45, 20], // Deck west
    [62.75, 67, 30, 32.8, 18.45, 20], // Deck north
    [62.75, 67, 36.2, 38, 18.45, 20], // Deck south
    [61.6, 61.9, 30, 38, 20, 26.35], // Service room west
    [61.9, 67, 30, 30.3, 20, 26.35], // Service room north
    [61.9, 67, 37.7, 38, 20, 26.35], // Service room south
    [61.9, 67, 30.3, 37.7, 26, 26.35], // Service room ceiling
    [62.51, 62.69, 32.62, 36.38, 20, 21.24], // Guard west
    [62.69, 67, 32.55, 32.73, 20, 21.24], // Guard north
    [62.69, 67, 36.27, 36.45, 20, 21.24], // Guard south
    [66.72, 67.78, 33.34, 33.5, 20, 21.24], // Handhold north
    [66.72, 67.78, 35.5, 35.66, 20, 21.24], // Handhold south
  ];
  for(const [x0,x1,z0,z1,base,top] of returnShell){
    const piece=bed((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,top,'worksReturn',top-base);
    Object.assign(piece,{base,riverPart:true});
  }
  const shutters=[bed(47,25,1,10,PLAZA+8,'shutter')];
  const recess={rim,path:shaped(53,0,31,40,PLAZA,'hub',(x,z)=>inRecess(x,z)&&!inCircle(x,z)&&!inPool(x,z))};
  recess.walls=rim.slice(1).map(([x1,z1],i)=>{
    const [x0,z0]=rim[i],dx=x1-x0,dz=z1-z0,len=hyp(dx,dz);
    const wall=boundedShape((x0+x1)/2,(z0+z1)/2,Math.abs(dx)+1.2,Math.abs(dz)+1.2,20,'recessWall',(x,z)=>{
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
    if(d.spares){
      d.spares.releasePalm(raft,p.x-origin,p.y+.28-.36*raft.seat,p.z,p.face,pool,p.y);
      palm.raft=null;return;
    }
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
    const wall=boundedShape((x+X)/2,(z+Z)/2,Math.abs(dx)+.8,Math.abs(dz)+.8,PLAZA+screenRise,'fence',(u,v)=>{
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
  // Keep the backing slab. Pots and the display case belonged to the retired arcade.
  const vendorColliders=court.vendorColliders=[];
  function vendorBed(label,x,z,w,D,h,floor=false){
    const b=fixture(bed(x,z,w,D,PLAZA+h,'palm',floor?.16:h));
    Object.assign(b,{name:label,broken:true});
    if(floor){
      Object.assign(b,{oneWay:true,timberStair:true,topAt:()=>PLAZA+h});
      platforms.splice(platforms.indexOf(b),1);platforms.unshift(b);
    }
    vendorColliders.push(b);return b;
  }
  // Vendor artist's local X is frontage and local Z depth. At +90° yaw the
  // restaurant's width follows park z and the open doors face +X.
  function room(label,across,deep,width,depth,h,floor=false){
    return vendorBed(label,-88.85+deep,-35.50-across,depth,width,h,floor);
  }
  room('Restaurant floor and board threshold',0,.04,19.36,8.56,.13,true);
  room('Restaurant rear wall',0,-4.20,19.54,.40,3.81);
  // Match the new pass, dining groups and door leaves. Leave the full
  // centre opening and the aisle between the tables and kitchen clear.
  room('Palm Terrace service counter',0,-3.56,18.30,.946,1.22);
  for(const side of [-1,1]){
    room('Terrace open door',1.75*side,1.62,.14,1.49,3);
    room('Terrace entry pot',2.189*side,2.12,.65,.65,.819);
    for(const [x,z] of [[4.44,-1.29],[7.73,-1.29],[7.90,2.174]]){
      room('Terrace dining table',x*side,z,1.432,1,.971);
      for(const end of [-1,1])room('Terrace chair',x*side+end*1.08,z,.58,.663,.677);
    }
  }
  for(const sign of [-1,1]){
    room('Restaurant side wall',sign*9.70,-1.75,.37,4.78,3.79);
    // Actual wooden door leaves stay drawn propped; 3.26m central opening.
    room('Restaurant glazed return',sign*5.635,.665,8.01,.30,3.51);
    room('Restaurant patio planting',sign*8.07,3.86,3.04,.61,.66);
    for(const x of [3.36,6.44,9.60])room('Restaurant pergola post',sign*x,3.97,.30,.32,3.66);
  }
  for(const x of [-80,-68.70,-57.40]){
    vendorBed('Freestanding kiosk body',x,-56.63,5.92,4.90,3.51);
    vendorBed('Kiosk service sill',x,-53.97,5.25,.32,1.227);
    for(const sign of [-1,1])vendorBed('Kiosk planter',x+sign*2.64,-53.87,.48,.45,.64);
  }
  // Seating and lights share the Blender garden's park-local origins.
  court.cafes=[[-88.9,-52],[-74.35,-52.3],[-63,-50.7],[-53.1,-46]];
  function roundFixture(x,z,r,h,thickness=h){
    const b=fixture(boundedShape(x,z,2*r,2*r,PLAZA+h,'picnic',
      (u,v)=>hyp(u-x,v-z)<r,thickness));
    b.broken=true;vendorColliders.push(b);
    return b;
  }
  for(const [x,z] of court.cafes){
    roundFixture(x,z,.91,.90);
    roundFixture(x,z,.063,3.32,2.42);
    for(const side of [-1,1]){
      roundFixture(x+side*1.31,z,.398,.56);
      vendorBed('Cafe chair back',x+side*1.674,z,.09,.59,1.10);
    }
    const canopy=roundFixture(x,z,1.82,3.32,.12);
    canopy.flight=true;
    canopy.topAt=(u,v)=>canopy.h-.33*hyp(u-origin-x,v-z);
  }
  for(const [x,z,r] of [[-91.6,-47.1,.88],[-84.5,-55,.79],[-52.1,-54.2,.88],
    [-51.24,-42,.77],[-83.56,-24.7,.72],[-51.3,-26,.77],[-88.7,-58,.91]])
    roundFixture(x,z,r,1.43*r);
  for(const [x,z,len] of [[-92.6,-54.7,7.2],[-53.64,-56.6,3.28],[-53.6,-48.75,3.18]]){
    roundFixture(x,z,.095,4.09);
    roundFixture(x+len,z,.095,4.09);
  }
  // The new curved face runs tangent to the west wall and the rear aisle.
  const returnWall=fixture(boundedTerrainShape(-95.2,-54.75,9.6,19.5,PLAZA+13.72,'rock',(x,z)=>{
    if(z> -45||z< -64.5||x< -100||x> -90.4)return false;
    if(x< -96)return z<=-55;
    if(z>=-57.45)return x< -93.46-1.98*Math.sin(Math.PI/2*(-45-z)/12.45);
    return x< -90.4&&hyp(x+90.4,z+57.45)>5.04;
  },13.72));
  returnWall.broken=true;
  returnWall.camera=true;
  vendorColliders.push(returnWall);
  const eastBend=fixture(boundedTerrainShape(-50.45,-61.45,2.9,2.4,PLAZA+13.6,'rock',
    (x,z)=>x>=-51.9&&x<=-49&&z>=-62.65&&z<=-60.25&&hyp(x+51.9,z+60.25)>2.22,13.6));
  Object.assign(eastBend,{camera:true,broken:true});
  vendorColliders.push(eastBend);
  // The current layout owns collision and guest routes from world creation.
  // A delayed art download must never move a doorway around a player.
  for(const b of vendorColliders)b.broken=false;
  court.vendorReady=true;
  court.wallMode='freestanding';
  court.oldTables=[[-80,-34,0xffb318],[-59,-34,0x14bab8],[-62.7,-20,0xf65737]];
  const as=court.splash=createFoodSplash(FOOD_SPLASH_PLAN);
  court.tables=as.plan.tables;
  for(const [x,z] of court.tables){
    const disc=(r,y,t)=>fixture(boundedShape(x,z,r*2,r*2,PLAZA+y,'picnic',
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
  // Private to the splash-play court. Use real existing slope/landing
  // contracts rather than input or controller changes; no kind new to the global game.
  function createFoodSplash(plan){
    const [cx,cz]=plan.center,items=[],outline=[],rings=plan.outline;
    for(let i=0;i<rings.length;i++){
      const vs=[-1,0,1,2].map(j=>rings[(i+j+rings.length)%rings.length]);
      for(let j=0;j<7;j++){
        const t=j/7;
        outline.push([0,1].map(k=>{
          const [a,b,c,d]=vs.map(q=>q[k]);
          return .5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
        }));
      }
    }
    const r=(name,x,y,z,w,L,top=null)=>add(name,bed(cx+x,cz+z,w,L,PLAZA+y,'palm',.16),top);
    function add(name,p,top){
      Object.assign(p,{name,courtFixture:true,oneWay:true,broken:true});
      if(top)p.topAt=(x,z)=>PLAZA+top(x-origin-cx,z-cz);
      platforms.splice(platforms.indexOf(p),1);platforms.unshift(p);items.push(p);return p;
    }
    const circle=(name,x,z,rad,y)=>{
      const q=boundedTerrainShape(cx+x,cz+z,rad*2,rad*2,PLAZA+y,'palm',(a,b)=>hyp(a-cx-x,b-cz-z)<rad,.14);
      return add(name,q);
    };
    const [x0,x1,z0,z1,h]=plan.deck;
    r('Play deck',(x0+x1)/2,h,(z0+z1)/2,x1-x0,z1-z0);
    const [xa,xb,za,zb,count]=plan.stairs,depth=(xb-xa)/count;
    for(let i=0;i<count;i++){
      const y=h*(i+1)/count,x=xb-(i+.5)*depth;
      const tread=r('Splash stair '+(i+1),x,y,(za+zb)/2,depth+.022,zb-za,()=>y);
      tread.timberStair=true;
    }
    const [na,nb,n0,n1]=plan.net;
    r('Cargo net', (na+nb)/2,h,(n0+n1)/2,nb-na,n1-n0,(x,z)=>h+(0.08-h)*clamp((z-n0)/(n1-n0))).flight=true;
    const chuteTop=(z,e,v)=>{const t=clamp((v-z)/(e-z));return .034+h*(1-t*t*(3-2*t))*.985};
    // The collision curve is the modelled chute floor. A descending ground pound
    // over the upper part of the lane hands game.js this same fitted line to ride.
    const chutes=plan.slides.map(([x,z,e,w,label])=>{
      const b=r('Mini slide '+label,x,h,(z+e)/2,w*.91,e-z,(u,v)=>chuteTop(z,e,v));
      b.flight=true;
      b.chute={label,x:origin+cx+x,from:cz+z,to:cz+e,half:w*.455+.06,entry:.6,floor:PLAZA,topAt:v=>PLAZA+chuteTop(z,e,v-cz)};
      return {x,z,e,label,item:b};
    });
    circle('Toddler island',...plan.islet);
    for(const [i,q] of plan.logs.entries())circle('Cedar step '+(i+1),...q);
    for(const [i,q] of plan.lilies.entries())circle('Lily step '+(i+1),...q);
    let stamp=-1,begin=0;
    // Solid waist-height rails over the elevated decks, not floor barriers;
    // entrances, net, and both mini-slide lanes remain open.
    function guard(x,z,X,Z,a,b){
      const dx=X-x,dz=Z-z,len=dx*dx+dz*dz,j=(u,v)=>clamp(((u-x)*dx+(v-z)*dz)/len);
      const shape=shaped(cx+(x+X)/2,cz+(z+Z)/2,Math.abs(dx)+.18,Math.abs(dz)+.18,PLAZA+Math.max(a,b),'palm',(u,v)=>{
        const t=j(u-cx,v-cz);
        return hyp(u-cx-x-dx*t,v-cz-z-dz*t)<.095;
      },.89);
      add('Splash deck guard',shape,(u,v)=>a+(b-a)*j(u,v)).oneWay=false;
    }
    const gh=h+1.04;
    guard(x0,z0,x1,z0,gh,gh);guard(x0,z0,x0,z1,gh,gh);
    guard(x1,-2.23,x1,z1,gh,gh);
    for(const [a,b] of [[-1.55,-1.18],[.33,1.30],[2.82,4.15]])guard(a,z1,b,z1,gh,gh);
    for(const z of [za,zb])guard(xa,z,xb,z,h+.95,1.04);
    const halfSin=t=>(t=clamp(t),t*t*(3-2*t));
    const period=23.6;
    const state={plan,outline,items,chutes,chuteTop,origin,steps:[],age:0,cycle:0,fill:0,tip:0,spill:0,artReady:false,
      enable(){this.artReady=true;for(const b of items)b.broken=false;},
      powered(){return this.artReady&&d.active&&!evac.offline&&!d.opening?.playing&&d.slide.ready();},
      frame(time,reset){
        const wet=this.powered();
        if(!wet||stamp!==reset||time<begin){stamp=reset;begin=time}
        this.age=wet?time-begin:0;
        const a=this.cycle=this.age%period;
        this.fill=wet?halfSin(a/18.31)*(1-halfSin((a-18.45)/1.66)):0;
        this.tip=wet?1.49*halfSin((a-18.08)/.76)*(1-halfSin((a-20.7)/1.15)):0;
        this.spill=wet?halfSin((a-18.30)/.32)*(1-halfSin((a-19.77)/.86)):0;
      },
      wetAt(p){
        if(!this.powered())return false;
        const x=p.x-origin-cx,z=p.z-cz,y=p.y-PLAZA;
        if(Math.abs(x)>11.4||Math.abs(z)>11.4)return false;
        if(Math.abs(y)<.11)return inPoly(outline,x,z);
        return this.spill>.065&&Math.abs(y-h)<.13&&hyp(x-1.68,(z+.97)*.88)<1.5;
      },
      // Visual only: a foot, landing or rider meeting the film. The view drains it.
      step(time,x,y,z,force=1,face=0){
        if(this.steps.length<8)this.steps.push({time,x:x-origin-cx,y:y-PLAZA,z:z-cz,force,face});
      }};
    return state;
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
  // Pond entrance: the terrace paving carries on to a planted sandstone divider that leaves the
  // pond cliff and runs along the old Food Court rim to the lift wall. pond-entrance.js draws
  // this same plan. Path entries are x, z and the height of the crest there. The crest stays low
  // enough that the best jump from it falls short of the pond wall (30), and the buttress at the
  // cliff is sheer, so nobody can walk round the two nets.
  {
    const path=[[-91.7,-65.35,31.2],[-93.35,-63.35,30.7],[-93.45,-63.22,24.7],[-94.3,-62.1,24.7],[-95.5,-60.2,24.6],[-96.15,-57.6,24.5],
      [-96.2,-55,24.6],[-96,-52.6,24.4],[-95.65,-50.2,24.3],[-95.35,-47.6,24.1],[-95.3,-44.7,23.6]];
    // The pond edge carries straight on from the terrace edge at z -65.
    const outline=[[-100,-65],[-91.9,-65],...path.slice(1,8).map(([x,z])=>[x,z]),[-95.6,-48.9],[-96.6,-48.9],[-96.6,-49.3],[-100,-49.3]];
    const deck=shaped(-96,-57.7,8.1,16.9,22,'terrace',(x,z)=>x>=-100.05&&inPoly(outline,x,z),14);
    const divider=[],half=.74;
    for(let i=1;i<path.length;i++)for(const [s,t] of [[0,.5],[.5,1]]){
      const at=u=>path[i].map((v,k)=>path[i-1][k]+(v-path[i-1][k])*u),[x,z,a]=at(s),[X,Z,b]=at(t);
      const dx=X-x,dz=Z-z,l=dx*dx+dz*dz;
      divider.push(boundedTerrainShape((x+X)/2,(z+Z)/2,Math.abs(dx)+2*half,Math.abs(dz)+2*half,i===2?path[2][2]:Math.min(a,b),'rock',(u,v)=>{
        const w=clamp(((u-x)*dx+(v-z)*dz)/l);return hyp(u-x-w*dx,v-z-w*dz)<half;
      },14));
    }
    // The upper Food Court relief stands in front of the old flat cliff plane.
    const relief=bed(-70.25,-64.95,44.9,1.5,30.3,'rock',9);
    const packing=bed(-96.35,-47.1,.6,4.4,22.1,'rock',4);
    for(const b of [deck,relief,packing,...divider])b.pondPart=true;
    for(const b of [relief,...divider])b.camera=true;
    hillside.entrance={path,outline,deck,divider,relief,half};
  }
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
  // Service apron stops exactly at the guide faces. No additional support inside the shaft.
  hillside.serviceApron=[bed(-119,-47,10,4,12,'servicePaving',.54),bed(-103.5,-47,13,4,12,'servicePaving',.54),
    bed(-98.5,hillside.far.z,3,hillside.far.d,12,'servicePaving',.54)];
  const serviceRail=(x,z,w,d,h,t)=>bed(x,z,w,d,h,'serviceFrame',t);
  for(const sign of [-1,1])serviceRail(-112+sign*2.08,-47,.52,4.04,26.05,14.05);
  lift.frontScreen=serviceRail(-112,-45.02,3.94,.12,21.94,7.4);
  lift.frontGuard=serviceRail(-112,-45.18,3.92,.23,24.2,2.28);
  serviceRail(-112,-47,4,4,26.1, .42);
  serviceRail(-123.91,-47,.16,4,13.18,1.18);
  const landingDoors=lift.gates=[serviceRail(-112,-44.8,3.76,.24,14.2,2.2),serviceRail(-112,-49.2,3.76,.24,24.2,2.2)];
  const liftHood=serviceRail(-112,-47,3.72,3.69,15.25,.26);
  liftHood.riverPart=true;
  // The ordinary collision probe is one metre above the feet. Reserve the
  // rest of the helmet under the lifting edge, including during a jump.
  for(const gate of landingDoors)gate.bottomAt=()=>gate.base-.73;
  function serviceDoors(p,powered=false,dt=0){
    const near=p&&Math.abs(p.x-lift.x)<5.7&&p.y<15&&p.z< -41.45;
    for(let i=0;i<2;i++){
      const gate=landingDoors[i],floor=i?lift.high:lift.low;
      const served=powered&&lift.h===floor&&lift.goal===floor;
      const leaving=lift.armed&&lift.dwell>=.15||i&&lift.idle>=1.65;
      const open=served&&!leaving&&(i||near);
      // A reversal runs back along the same eased stroke. Reset parks
      // both leaves on the sill, and transit requires both fully seated.
      const u=gate.stroke=served&&p?clamp((gate.stroke||0)+dt*(open?1/.39:-1/.34)):0;
      gate.base=floor+2.2*u*u*(3-2*u);
      gate.h=gate.base+2.2;
    }
    liftHood.base=lift.h+2.99;liftHood.h=liftHood.base+liftHood.thickness;
  }
  serviceDoors();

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
    bed(-96.8,-47,.4,4,22.5,'fence'), // flush continuation of the intake wall
    bed(-98.3,-49.2,3.4,.4,22.5,'fence')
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
    // The fitted handrails sit on the original flight edge. Use their
    // actual slope and boot-level base, including the short level treads.
    // The player skin rounds the ends so meeting rails share a closed corner.
    const rail=(x,z,X,Z,floor,top)=>{
      const dx=X-x,dz=Z-z,length2=dx*dx+dz*dz,skin=.21;
      const along=(a,b)=>clamp(((a-x)*dx+(b-z)*dz)/length2);
      const contains=(a,b)=>{
        const t=along(a,b);
        return (a-x-dx*t)**2+(b-z-dz*t)**2<skin*skin;
      };
      const h=Math.max(top(0),top(1));
      const b=boundedShape((x+X)/2,(z+Z)/2,Math.abs(dx)+2*skin,Math.abs(dz)+2*skin,h,
        'railing',contains,h-Math.min(floor(0),floor(1)));
      b.topAt=(a,z)=>top(along(a-origin,z));
      b.bottomAt=(a,z)=>floor(along(a-origin,z));
      return b;
    };
    for(const b of flights){
      const start=b.z-b.d/2,end=b.z+b.d/2;
      const low=b.topAt(b.x,start),high=b.topAt(b.x,end);
      for(const side of [-1,1]){
        const x=b.x-origin+side*(b.w/2-.08);
        rail(x,start,x,end,t=>b.topAt(b.x,start+t*b.d)-.015,t=>low+(high-low)*t+1.10);
      }
    }
    const guards=(h,rise,edges)=>{
      for(const [x,z,X,Z] of edges)rail(x,z,X,Z,()=>h-.015,()=>h+rise);
    };
    // The three-sided return in greybox-view and the visible dock and
    // launch-deck fences in palm-tower.js. Leave the open turns and mouths free.
    guards(staff.turn.h,1.095,[
      [-133.9,1,-133.9,-1.3],[-133.9,-1.3,-128.7,-1.3],[-128.7,-1.3,-128.7,1]
    ]);
    guards(staff.dockTurn.h,1.195,[
      [-138.88,.22,-138.88,8.88],[-138.88,8.88,-128.72,8.88],
      [-134.12,.22,-134.12,6.46],[-128.72,6.5,-128.72,8.88]
    ]);
    guards(staff.stationDeck.h,1.195,[
      [-145.85,1.1,-134.12,1.1],[-145.85,1.1,-145.85,12.68],
      [-134.1,12.68,-134.1,9.1],[-134.1,9.1,-128.72,9.1],[-128.72,9.1,-128.72,6.5],
      [-134.1,1.1,-134.1,6.6],[-134.1,6.6,-131.45,6.6]
    ]);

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
  staff.switch={x:origin+nookX-.2,y:PLAZA,z:-16.9,reject:0,yaw:0,
    get on(){return staff.open},
    get ready(){return service.connected&&!this.on}};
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
  // Close-spaced submerged drums. Their gaps are narrower than Joelbot;
  // treat their upper tangent plane as a continuous solid swim/dive floor.
  chute.rollerBed={radius:.38,top:chute.feed.high-.75,step:1.05};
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
  // Reedwater passage (v0.610). The numbers match art/plan.py, which also
  // generates the model. Fourteen isles first, then the stepping shoals. An empty
  // entry keeps the other outlines, which depend on their place in the list.
  const pondStart=-65,depth=49,pondFirst=platforms.length,isleCount=14;
  const dry=[[-110.6,-68.02,4.11],
[-95.41,-90.63,3.7],
[-96.39,-82.38,3.08],
[-109.15,-77.75,3.38],
[-118.4,-88,3.2],
[-108.6,-101.6,3],
[-80.43,-92.02,3.43],
[-78.79,-74.73,3.32],
[-59.4,-71.93,3.39],
[-45.87,-75.48,3.16],
[-44.36,-92.06,3.52],
[-46.38,-105.81,3.05],
[-62.86,-108.83,2.91],
[-79.1,-106.02,3.16],
null,
[-113.85,-82.85,1.9],
[-113.6,-95,1.5],
[-79.18,-83.4,3.7],
[-72.28,-70.26,1.95],
[-66.71,-72.26,2.24],
[-52.49,-73.86,1.99],
[-44.7,-85.34,1.47],
[-44.75,-99.24,1.9],
[-56.55,-109.85,1.73],
[-71.09,-108.88,3.72],
[-78.06,-99.06,2.14],
[-72.22,-75.48,1.6],
[-42.52,-81.03,1.68],
[-51.73,-109.15,1.6],
null,
null].map((spot,i,spots)=>{
    if(!spot)return null;
    // Directions of the jumps on and off this island. Those edges keep a wide level shelf.
    const jumps=spots.flatMap((q,k)=>q&&k!==i&&hyp(q[0]-spot[0],q[1]-spot[1])-q[2]-spot[2]<3.6?[Math.atan2(q[1]-spot[1],q[0]-spot[0])]:[]);
    const [x,z,radius]=spot,island=i<isleCount,plan=pondIslePlan(spot,i,jumps);
    // Rising ground is its own solid block, like the ridge below. The low ground stops at its foot.
    // The first island runs in under the terrace. It is drawn only as far as the paved edge.
    if(i===0)plan.seam=pondStart;
    if(plan.rise)plan.reach=lastPoint(plan.reach);
    const shore=lastPoint((X,Z)=>{
      const dx=X-origin-x,dz=Z-z;if(Math.abs(dx)>1.25*radius||Math.abs(dz)>1.25*radius)return false;
      return hyp(dx,dz)<=plan.rim(Math.atan2(dz,dx));
    });
    const raised=(X,Z)=>plan.reach(X-origin,Z)<1&&shore(X,Z);
    const isle={x:origin+x,z,radius,plan,shore,w:2.5*radius,d:2.5*radius,footprintBox:true,h:22,thickness:3.5,
      kind:island?'isle':'stone',pondPart:true,noClimb:true,demo:true,
      contains:plan.rise?(X,Z)=>shore(X,Z)&&!raised(X,Z):shore};
    if(plan.rise){
      const rise=plan.rise;
      isle.hill={x:isle.x,z,w:isle.w,d:isle.d,footprintBox:true,h:22+rise,thickness:isle.thickness+rise,kind:'isle',
        pondPart:true,noClimb:true,demo:true,isle,cameraCeiling:22+plan.cameraRise,contains:raised,topAt:(X,Z)=>22+plan.lift(X-origin,Z)};
    }
    return isle;
  }).filter(Boolean);
  // Pond outlines and hill profiles are fixed. The low ground, the
  // hill and water often test the very same point in succession.
  function lastPoint(test){
    let x,z,value,valid=false;
    return (X,Z)=>{
      if(valid&&Object.is(x,X)&&Object.is(z,Z))return value;
      value=test(X,Z);x=X;z=Z;valid=true;return value;
    };
  }
  const pondHills=dry.map(s=>s.hill).filter(Boolean);
  // The ridge island stands where two shoals used to. Its low ground joins the dry list like any
  // isle: the landing under the lip and the walk back round to the ramp. The hill is a solid
  // block, so its lip and flanks stop Joelbot from below.
  const ridgePlan=pondRidgePlan();
  const ridgePart=(outline,[cx,cz],extra)=>{
    const w=2*Math.max(...outline.map(q=>Math.abs(q[0]-cx))),deep=2*Math.max(...outline.map(q=>Math.abs(q[1]-cz)));
    // Fixed ridge and landing outlines. Retain the bounds and exact ray crossings,
    // visiting only edges in the probe's Z band.
    const inside=polygonBands(outline,.25);
    return {x:origin+cx,z:cz,w,d:deep,footprintBox:true,h:22,kind:'isle',pondPart:true,noClimb:true,demo:true,outline,
      contains:(X,Z)=>Math.abs(X-origin-cx)<=w/2&&Math.abs(Z-cz)<=deep/2&&inside(X-origin,Z),...extra};
  };
  const lowLanding=ridgePart(ridgePlan.landing,ridgePlan.low,{thickness:3.5,radius:2.7});
  const pondRidge=ridgePart(ridgePlan.hill,ridgePlan.middle,{h:22+ridgePlan.rise,thickness:3.5+ridgePlan.rise,
    cameraCeiling:22+ridgePlan.rise,topAt:(X,Z)=>ridgePlan.top(X-origin,Z)});
  // The low ground ends where the hill begins. Overlapping it would hold a walker at 22 under the ramp.
  {const shore=lowLanding.contains;lowLanding.contains=(X,Z)=>shore(X,Z)&&!pondRidge.contains(X,Z)}
  dry.push(lowLanding);
  // The bounce bot is the way across, so it is no roster kill: it patrols the landing, only notices
  // Joelbot on that landing, and is back within moments.
  const springBot={home:{x:lowLanding.x,z:lowLanding.z,w:3.1,d:2.9,h:22},range:.85,phase:.4,kind:'spring',
    dx:0,lane:0,hunts:true,respawn:1.2,generation:0};
  const pondShaft=(x,z)=>hyp(x+62,z+92)<=13.25;
  const pondBounds=(x,z)=>x>=-124&&x<=-39&&z>=-114&&z<=(x<-91.9?-65:-66)&&!pondShaft(x,z);
  // A tall rock spine splits the pond wall to wall. Its one opening is the
  // net below: only a dive passes it, and nobody dives with loaded hands.
  const spineX=z=>-88.6+.75*Math.sin(.23*z)+.35*Math.sin(.61*z+1);
  const spineW=z=>2.15+.45*Math.sin(.37*z+.8)+.25*Math.sin(.83*z);
  const inSpine=(x,z)=>z>=-115.6&&z<=-65.2&&Math.abs(x-spineX(z))<spineW(z);
  const inGate=z=>z>-102.4&&z<-96.0;
  // The west half is split again. A rock divide closes the middle and the lower
  // right, and a second net under a rock arch joins it to the west bank. The
  // entrance side (0), the middle water (1) and the shaft side (2) only meet
  // under the two nets.
  const divideOutline=(points=>{
    for(let k=0;k<2;k++)points=points.flatMap((a,i)=>{
      const b=points[(i+1)%points.length];
      return [[.75*a[0]+.25*b[0],.75*a[1]+.25*b[1]],[.25*a[0]+.75*b[0],.25*a[1]+.75*b[1]]];
    });
    return points;
  })([[-110.9,-95],[-107.6,-96.6],[-104.5,-97.3],[-102,-95.6],[-100.2,-93.6],[-100.3,-90.4],[-99.8,-87.6],
    [-99.9,-84.4],[-99.8,-79.8],[-99.2,-76.7],[-97.4,-75],[-94.4,-74.5],[-92,-76],[-88.6,-76.4],[-88.6,-71.8],
    [-92,-72.6],[-95,-71.9],[-98,-72.4],[-100.4,-73.9],[-101.9,-76.6],[-102.4,-80],[-103.2,-83],[-105.6,-83],
    [-108,-84.1],[-111.6,-84.7],[-112.5,-86.7],[-111.3,-89.2],[-110.6,-92]]);
  const divideContains=polygonBands(divideOutline);
  const inDivide=(x,z)=>x>-114&&x< -88&&z>-98&&z< -71&&divideContains(x,z);
  // Along the net from its west end, and across it towards the middle water.
  const fence={x:-118.2,z:-102.25,ux:.7627,uz:.6468,nx:.6468,nz:-.7627,from:-3.5,to:11.6,base:21.825,mid:2.4};
  fence.along=(x,z)=>(x-fence.x)*fence.ux+(z-fence.z)*fence.uz;
  fence.across=(x,z)=>(x-fence.x)*fence.nx+(z-fence.z)*fence.nz;
  const archW=u=>1.25+.22*Math.sin(.8*u+.4)+.16*Math.sin(1.9*u);
  const inArch=(x,z)=>{const u=fence.along(x,z);return u>-9.6&&u<13&&x> -125.2&&Math.abs(fence.across(x,z))<archW(u)};
  const middlePond=[[-127.36,-110.02],[-108.73,-94.22],[-105,-89.5],[-101.8,-84.5],[-101,-80],[-100,-76.2],[-96.5,-73.6],
    [-86,-74],[-86,-118],[-130,-118]];
  // Rounded corners and a wandering shoreline on the three outer banks.
  const shoulders=[[-124,-76,3.4,4],
[-124,-102,3.8,5],
[-99,-114,3.8,4.5],
[-117,-114,3,5],
[-39,-114,3,4],
[-39,-66,3.4,4.5],
[-85,-66,2.2,3],
[-49,-66,2.2,3]];
  // Conservative ceiling on the positive Gaussian shoulders per 4m cell.
  // A point is rejected early only when even the largest possible wobble
  // in that whole cell cannot include it; the true edge test is unchanged.
  const bankX=-126,bankZ=-116,bankCell=4,bankW=23,bankD=13,bankMax=new Float64Array(bankW*bankD);
  for(let j=0;j<bankD;j++)for(let i=0;i<bankW;i++){
    const x0=bankX+i*bankCell,x1=x0+bankCell,z0=bankZ+j*bankCell,z1=z0+bankCell;
    let upper=1.65;
    for(const [X,Z,reach,spread] of shoulders){
      const dx=Math.max(0,x0-X,X-x1),dz=Math.max(0,z0-Z,Z-z1);
      upper+=reach*Math.exp(-(dx*dx+dz*dz)/(2*spread*spread));
    }
    bankMax[j*bankW+i]=upper+1e-8;
  }
  const inBank=(x,z)=>{
    if(x< -125.2||x> -37.8||z< -115.2||z> -65.3)return false;
    const R=7,a=Math.max(0,R-Math.min(x+124,-39-x)),b=Math.max(0,R-Math.min(z+114,x> -91?-66-z:99)),d=hyp(a,b);
    const upper=bankMax[Math.floor((z-bankZ)/bankCell)*bankW+Math.floor((x-bankX)/bankCell)];
    if(d<=R-upper)return false;
    if(d>R-.25+1e-8)return true;
    let wobble=.95+.4*Math.sin(.29*x+.17*z)+.3*Math.sin(.53*z-.31*x+2);
    for(const [X,Z,reach,spread] of shoulders)wobble+=reach*Math.exp(-((x-X)**2+(z-Z)**2)/(2*spread*spread));
    return d>R-wobble;
  };
  const trunk=(x,z,r)=>{
    const b=boundedShape(x,z,2*r+.4,2*r+.4,33,'cablePillar',(X,Z)=>hyp(X-x,Z-z)<r+.16,12);b.r=r;return b;
  };
  const reeds={
    floor:shaped(-81.5,-89.5,85,49,18.5,'poolFloor',pondBounds,.45),
    well:shaped(-62,-92,26.5,26.5,9.7,'well',pondShaft,4),
    rim:shaped(-62,-92,26.5,26.5,30.45,'wireFence',(x,z)=>{const r=hyp(x+62,z+92);return r>=12.84&&r<=13.25},12.4),
    walls:[bed(-124.6,-89.5,1.2,49,30,'reeds',12),bed(-81.5,-114.6,85,1.2,30,'reeds',12),
      bed(-65.8,-65.68,53.6,.68,30,'reeds',12),bed(-38.4,-89.75,1.2,49.5,30,'reeds',12)],
    banks:shaped(-81.5,-90.25,87.4,49.9,30,'reeds',inBank,12),
    spine:shaped(-88.6,-90.4,7.8,50.4,34,'reeds',(x,z)=>inSpine(x,z)&&!inGate(z),16),
    arch:shaped(-88.6,-99.2,7.8,6.4,34,'reeds',(x,z)=>inSpine(x,z)&&z>=-102.4&&z<=-96.0,7.6),
    screens:[[-88.111,-99.2,6.7]].map(([x,z,len])=>{
      const b=bed(x,z,.18,len,26.45,'wireFence',4.625);b.riverPart=true;b.base=21.825;return b}),
    // Too smooth to climb, and above the best jump from any isle.
    divide:Object.assign(shaped(-100.8,-84.4,26,28,32,'reeds',inDivide,14),{noClimb:true,outline:divideOutline}),
    brow:Object.assign(shaped(-115.7,-100.1,22,19,34,'reeds',inArch,7.6),{noClimb:true,riverPart:true,base:26.4,wide:archW}),
    weir:Object.assign(shaped(-114.8,-99.4,12,11,26.45,'wireFence',(x,z)=>{
      const u=fence.along(x,z);return u>fence.from&&u<fence.to&&Math.abs(fence.across(x,z))<.25},4.625),
      {noClimb:true,riverPart:true,base:fence.base}),
    fence,
    // Four of these stand on the cable runs and turn a lead physically.
    trunks:[[-96.9,-82,0.95],
[-108.9,-77.9,0.95],
[-119.4,-88.6,0.8],
[-108.9,-102.6,0.7],
[-79.6,-74,0.7],
[-79.9,-107.9,0.7]].map(t=>trunk(...t)),
    ridge:pondRidge,hills:pondHills,lowLanding,springBot,route:dry,stones:dry.slice(isleCount),islands:dry.slice(0,isleCount),isle:dry[10],
    spineX,spineW,inGate,
    // Which water a point is on: 0 the entrance side, 1 the middle, 2 round the shaft.
    side:(X,z)=>X-origin>=spineX(z)?2:inPoly(middlePond,X-origin,z)?1:0
  };
  Object.assign(reeds.arch,{riverPart:true,base:26.4});
  reeds.gate=reeds.screens[0];
  // Both nets, each with its normal, the point to swim for and the rock it hangs from.
  reeds.nets=[{x:-88.111,z:-99.2,nx:1,nz:0,half:3.35,base:reeds.gate.base,mid:0},
    {x:fence.x+fence.ux*(fence.from+fence.to)/2,z:fence.z+fence.uz*(fence.from+fence.to)/2,nx:fence.nx,nz:fence.nz,
      half:(fence.to-fence.from)/2,base:fence.base,mid:fence.mid-(fence.from+fence.to)/2}];
  for(let i=pondFirst;i<platforms.length;i++)platforms[i].pondPart=true;
  platforms.unshift(...dry,...pondHills,pondRidge);
  // Dry ground height anywhere in the pond: 22 but for the ridge and the raised shoulders.
  const pondTop=(x,z)=>pondRidge.contains(x,z)?pondRidge.topAt(x,z):pondHills.find(b=>b.contains(x,z))?.topAt(x,z)??22;
  const onIsle=(p,s)=>d.aboard(p,s)||!!s.hill&&d.aboard(p,s.hill);
  // All dry-island shore closures use fixed authored bounds. Index their
  // enclosing cells once; keep the original shape predicates and order.
  const shoreSize=8,shorePad=1e-7,shoreRanges=dry.map(s=>({
    x0:Math.floor((s.x-origin-s.w/2-shorePad)/shoreSize),x1:Math.floor((s.x-origin+s.w/2+shorePad)/shoreSize),
    z0:Math.floor((s.z-s.d/2-shorePad)/shoreSize),z1:Math.floor((s.z+s.d/2+shorePad)/shoreSize),s}));
  const shoreX=Math.min(...shoreRanges.map(r=>r.x0)),shoreZ=Math.min(...shoreRanges.map(r=>r.z0)),
    shoreW=Math.max(...shoreRanges.map(r=>r.x1))-shoreX+1,shoreD=Math.max(...shoreRanges.map(r=>r.z1))-shoreZ+1,
    shoreCells=Array.from({length:shoreW*shoreD},()=>[]);
  for(const r of shoreRanges)for(let i=r.x0;i<=r.x1;i++)for(let j=r.z0;j<=r.z1;j++)
    shoreCells[(j-shoreZ)*shoreW+i-shoreX].push(r.s);
  const indexedShore=(X,z)=>{
    if(!pondBounds(X-origin,z))return false;
    const i=Math.floor((X-origin)/shoreSize)-shoreX,j=Math.floor(z/shoreSize)-shoreZ;
    const a=i>=0&&i<shoreW&&j>=0&&j<shoreD?shoreCells[j*shoreW+i]:null;
    return !(a?.some(s=>(s.shore||s.contains)(X,z)))&&!pondRidge.contains(X,z);
  };
  reeds.water={x:origin-81.5,z:-89.5,w:85,d:49,surface:21.9,h:18.5,contains:indexedShore};
  // Contoured pond floor. One coarse grid for the drawn bed and the diver's floor, built on first use.
  // It rolls gently, climbs towards the rock banks and stays low and clear under both nets.
  const pondBed=reeds.bed={x0:-125,z0:-115,step:1.25,nx:71,nz:41,grid:null,bankY:pondBankY,
    clear(x,z){
      let far=Infinity;for(const n of reeds.nets){const a=x-n.x,b=z-n.z;far=Math.min(far,hyp(a*n.nx+b*n.nz,Math.max(0,Math.abs(b*n.nx-a*n.nz)-n.half)))}
      const t=clamp((far-3.5)/3.5);return t*t*(3-2*t);
    },
    build(){
      const solid=(x,z)=>x< -124||x> -39||z< -114||z> -66||inBank(x,z)||inDivide(x,z)||inSpine(x,z)&&!inGate(z);
      const grid=this.grid=new Float32Array(this.nx*this.nz);
      for(let j=0;j<this.nz;j++)for(let i=0;i<this.nx;i++){
        const x=this.x0+i*this.step,z=this.z0+j*this.step;let near=0;
        for(let k=0;k<8;k++)for(const r of [1.4,2.9])if(solid(x+r*Math.cos(k*Math.PI/4),z+r*Math.sin(k*Math.PI/4)))near+=1/16;
        const roll=.5+.25*Math.sin(.31*x+.17*z+1)+.15*Math.sin(.47*z-.29*x+2.2)+.1*Math.sin(.9*x+.7*z);
        grid[j*this.nx+i]=18.56+this.clear(x,z)*(.85*roll+1.05*Math.min(1,1.5*near));
      }
      return grid;
    },
    floor(x,z){
      const g=this.grid||this.build(),u=Math.max(0,Math.min(this.nx-1.001,(x-this.x0)/this.step)),v=Math.max(0,Math.min(this.nz-1.001,(z-this.z0)/this.step));
      const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=j*this.nx+i;
      return (g[o]*(1-a)+g[o+1]*a)*(1-b)+(g[o+this.nx]*(1-a)+g[o+this.nx+1]*a)*b;
    },
    // Drawn height anywhere under water, island banks included.
    at(x,z){
      let y=this.floor(x,z);
      for(const {plan:s} of dry){
        if(!s)continue;const dx=x-s.x,dz=z-s.z,reach=s.radius*1.25+3.6;if(Math.abs(dx)>reach+1e-8||Math.abs(dz)>reach+1e-8)continue;const r=hyp(dx,dz);if(r>reach)continue;
        const a=Math.atan2(dz,dx);y=Math.max(y,pondBankY((r-s.rim(a))/s.spread(a)));
      }
      if(x> -110&&x< -91&&z> -112&&z< -92){
        let d=9;for(const line of [ridgePlan.hill,ridgePlan.landing])for(const q of line){const dx=q[0]-x,dz=q[1]-z;if(Math.abs(dx)>d+1e-8||Math.abs(dz)>d+1e-8)continue;d=Math.min(d,hyp(dx,dz))}
        y=Math.max(y,pondBankY(d));
      }
      return y;
    }};
  // Divers glide over the bed. The bank stops counting well below a swimmer's feet, so surface
  // swimming, climbing out and the water level are as before.
  reeds.water.solidBed='raftRollers';
  reeds.water.floorAt=(X,z)=>{const x=X-origin,y=Math.min(20.45,pondBed.at(x,z));return 18.5+(y-18.5)*pondBed.clear(x,z)};
  reeds.pedestal={x:origin-112.45,y:22,z:-67.7};
  reeds.seed={x:origin-44.2,y:22,z:-92};
  // The first guard holds the slot. Two reinforcements cut off both ways
  // round the shaft once the battery is lifted. All keep to the inner side.
  const chuteWave=reeds.encounter=patrolEntrance(
    {x:origin-67,y:23.5,z:-111.8},
    [{home:dry[6],range:1.5,dx:1.35,phase:0},
     {home:dry[9],range:1.1,dx:1.5,phase:.5,delay:.55,duration:1.1},
     {home:dry[11],range:1.1,dx:1.1,phase:1,delay:1.22,duration:1.2}],
    ()=>parkSave.save()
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
  // The car moves diagonally without rotating. Rails follow its exact passenger transform.
  const carRails=[];
  for(const side of [-1,1]){
    for(const z of [-1,1])carRails.push([serviceRail(0,0,.86,.16,23.75,1.75),side*2,z*2.87]);
    carRails.push([serviceRail(0,0,.26,5.92,23.75,1.75),side*2.34,0]);
    carRails.push([serviceRail(0,0,.3,.38,26.94,3.2),side*2.34,0]);
    for(const [X,Z] of [[station.startX,station.start-3],[station.endX,station.end+3]])
      serviceRail(X-origin+side*2.34,Z,.28,.28,27.14,5.14);
  }
  function alignCarrier(){
    for(const [rail,dx,dz] of carRails){rail.x=car.x+dx;rail.z=car.z+dz}
  }
  alignCarrier();

  // The original raft patrol. park-enemies.js owns its pursuit and keeps it down once defeated.
  hillside.sentry={home:hillside.meadow,range:3.2,phase:.4,dx:2,lane:0};
  const works={site,hall:bed(58+site.dx,hallZ,14,10,PLAZA,'works'),shutter:shutters[0],entrance:corridor.entrance};
  bed(0,backEdge-3,78,6,32,'wall');
  const water={x:floor.x,z:floor.z,w:floor.w,d:floor.d,h:0,surface:0,kind:'gapWater',
    contains:(X,z)=>{const x=X-origin;return (x>wallX||x>RECESS.x&&z>RECESS.z0&&z<RECESS.z1||z<=RECESS.z0&&x>returnLine(z))&&x<=33&&z>=bankEdge&&z< -22&&!inCircle(x,z)}};
  // Palm River is the only manual pump.
  const valves=[{x:origin+dockX-4,y:launchY,z:dockZ+4,n:1,name:'Pump 1 · Palm River',yaw:.73,
    get on(){return d.pumps>0},
    get ready(){return d.connected&&cell.installed&&!this.on}}];
  // Recess the support behind the old interaction point. Keep the whole
  // approach and the boarding trays clear, including the gate sweep.
  {
    const v=valves[0];
    const b=bed(v.x-origin-.36*Math.sin(v.yaw),v.z-.36*Math.cos(v.yaw),1.15,1.15,v.y+2.22,'rocker',2.22);
    b.radius=.575;
  }
  // Pump 1's feed: over the hill, down the gap's west wall, out of a spout.
  // The flow leaves the outlet mouth (inside bottom of the bore) and falls into the Gap.
  const feed={spout:{x:RECESS.x+1.9,y:11.6,z:-57},recess:RECESS,cap:outletCap,returns:outletReturns,closure:bankClosure,floor:recessFloor,seabed,pipe:outletPipe};
  // The Canopy return sits below the west shortcut. Its projecting lip
  // shares the Palm barrel's 8 degree fall and clears both water levels.
  const returnFace=feed.canopy={x:31.98,y:17.60,z:-50.92};
  const worksOutlet=feed.worksOutlet=globalThis.worksGapOutlet(returnFace.z);
  const worksImpactAge=worksOutlet.impactAge(LEVELS[1]);
  works.gapAge=()=>d.pumps>=1&&works.online?worksOutlet.age(works.shot):-Infinity;
  const nose=returnFace.x-2.15;
  Object.assign(bed((33+nose)/2,returnFace.z,33-nose,3.46,returnFace.y+1.52,'wall',3.40),
    {base:returnFace.y-1.88,outletRock:true,camera:true});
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

  // Only the arc-supported lower sign recess can move the straight face.
  // Each limit is inset from the shipped mesh across the full wall height
  // and a .16 m actor envelope. Keep the visible post's largest collar solid.
  const ticketFoot=[[53.96,6.84],[54.07,6.95],[54.12,7.12],[54.17,7.30],
    [54.22,7.35],[54.74,7.38],[54.79,7.26],[54.83,7.12],[54.89,6.84]];
  const ticketWallContact=(X,Z)=>{
    const x=X-origin;
    let limit=6.84;
    if(x>=6.77&&x<7.40&&Z>53.95&&Z<55.05){
      if(Z>53.96&&Z<54.89){
        let i=1;while(Z>ticketFoot[i][0])i++;
        const [a,A]=ticketFoot[i-1],[b,B]=ticketFoot[i];
        limit=Math.max(6.84,A+(B-A)*(Z-a)/(b-a)-.012);
      }
      const dz=Z-54.5,r=.55;
      if(Math.abs(dz)<r)limit=Math.min(limit,7.35-Math.sqrt(r*r-dz*dz));
    }
    return x>limit&&x<13.16&&Z>50.84&&Z<84.16;
  };
  // Freestanding litter bins alongside the court, plaza and upper promenade.
  const bins=[[-83.45,-53.55,8],[-54.13,-53.43,8],[-84.6,-41.06,8],[-51.6,-27.45,8],
    [-26,19.65,8],[12,-28,8],[45.8,8,20],[40,30,20]].map(([x,z,y])=>{
    const b=bed(x,z,.59,.59,y+1.06,'litterBin',1.06);
    return {x:b.x,z,y,promptLift:1.32};
  });
  const d={bins,shop,greybox:true,land:true,origin,enableWaveWestFit(){d.waveWestFit=westContact;},
    enableEntryHeadlands(){if(eastTicketWall)d.entryHeadlandFit={wall:eastTicketWall,inside:ticketWallContact};},entryLane:arrival,bay,bayPaving,staff,platforms,westWall,eastWall,bankEdge,water,runout,wave,pools,berm,fountain,reserves,splashPad,bridge,npcLoop,openings,
    round:{x:CX,z:CZ,r:R,seam:SEAM},valves,flume,bank,plaza,floor,mouths,shutters,corridor,recess,
    palm,works,feed,slide,transit:null,sliding:null,washing:null,zapping:null,zap:0,hillside,sentries:[hillside.sentry,...chuteWave.guards,springBot],
    levels:LEVELS,heights:{plaza:PLAZA,bank:BANK},posts:[],tokens:[],count:0,total:0,
    pumps:0,level:0,notice:0,message:''};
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
  // Power runs slot, fixed line, first loose lead, fixed feed, second loose lead, case.
  // The leads can be plugged in any order; only the whole chain opens the case.
  // Stage 0: the slot is empty. 1: battery seated. 4: the chain is complete and the
  // gondola cell is free (the same numbers v0.610 saves use).
  const relay=reeds.relay={stage:0,open:0};
  const post=(x,z)=>({x:x+origin,y:22,z});
  const slotPost=post(-82.0,-92.6),linkPost=post(-94,-92.3),feedPost=post(-108.3,-100.6),
    tapPost=post(-117.2,-89),casePost=post(-109.9,-68.7);
  const pondSupply=(key,extra)=>{
    const u=Object.create(d,{
      carrying:{get:()=>d.plugFrom===key?d.carrying:null,set:v=>{d.carrying=v;d.plugFrom=v?key:null}},
      transfer:{get:()=>d.transfer,set:v=>{d.transfer=v}},
      notice:{get:()=>d.notice,set:v=>{d.notice=v}},message:{get:()=>d.message,set:v=>{d.message=v}}
    });
    Object.assign(u,{key,land:true,progress:[1],installed:false,connected:false,sharedHands:true,queuePlug:false,
      rope:[],slack:0,taut:false,cableFloor:22,cablePosts:[],cableBlockers:[],bankYaw:undefined,outletYaw:undefined,
      restAt:null,loose:null,wraps:[],lastDry:null,district:{drop:p=>({x:p.x,y:p.y,z:p.z})},onSeat:null,...extra});
    attachSupply(u);return u;
  };
  const slot=relay.slot=pondSupply('pond-slot',{bank:slotPost,outlet:linkPost,battery:{...reeds.seed},
    cableLength:4,noCable:true,ownsPlug:()=>false});
  // Each lead bends round the trunks beside its run. A full loop stops it
  // short of its socket until it is walked back.
  const pondLead=(key,bank,outlet,trunks,extra)=>pondSupply(key,{bank,outlet,battery:{...bank},installed:true,
    cableLength:hyp(bank.x-outlet.x,bank.z-outlet.z)+3.6,
    cableBlockers:trunks.map(i=>reeds.trunks[i]).map(b=>({x:b.x,z:b.z,r:b.r})),
    ownsPlug:()=>d.carrying==='plug'&&d.plugFrom===key,onSeat(){settleRelay()},...extra});
  // The first lead crosses the middle water. The second leaves the far end of the fixed feed.
  const first=relay.first=pondLead('pond-lead',linkPost,feedPost,[0,3],{bankYaw:Math.atan2(casePost.x-linkPost.x,casePost.z-linkPost.z),outletYaw:Math.PI/2,
    // Enough to lie over the ridge and still follow the bounce. It rests on the hill, not inside it.
    cableLength:hyp(linkPost.x-feedPost.x,linkPost.z-feedPost.z)+5.4,
    cableGround:pondTop});
  const second=relay.second=pondLead('pond-lead-2',tapPost,casePost,[2,1],{bankYaw:0,cableGround:pondTop});
  const leads=[first,second],seatedLeads=()=>leads.reduce((n,u,i)=>n+(u.connected?1<<i:0),0);
  // The fixed feed under the second net is always attached, but only live once both are true.
  Object.defineProperty(relay,'feed',{get:()=>slot.installed&&first.connected});
  // Clear ground on isles whose middle holds a trunk or a terminal.
  const islandRest=new Map([[1,-95.8,-89.2],[2,-96.3,-84.2],[3,-108.6,-75.6],[4,-117,-86.8],[5,-106.8,-101.9],[6,-79.8,-91.2],[7,-77.5,-76.2],[13,-78.9,-105.2]].map(([i,x,z])=>[dry[i],{...post(x,z),y:pondTop(x+origin,z)}]));
  function settleRelay(){
    const on=slot.installed;
    relay.stage=relay.feed&&second.connected?4:on?1:0;
    if(relay.stage===4)globalThis.sound?.('rail');
    d.notice=2.6;d.message=relay.stage===4?'Case unlocked':
      relay.feed?'Fixed feed live':
      !on?'Cable connected · No power yet':
      second.connected?'Case connected · The first cable is still loose':'Slot live';
    parkSave.save();
  }
  function batteryHome(){
    Object.assign(cell.battery,reeds.pedestal);Object.assign(slot.battery,reeds.seed);
    d.damageDrop=d.toss=lastBatteryIsland=null;
  }
  // Saves from the three-cable layout keep the seated battery at stage 2 or 3.
  // Seated leads are a separate field, so a v0.610 save simply has both still loose.
  function restoreRelay(n,plugged){
    relay.stage=cell.installed?4:d.connected&&Number.isInteger(n)&&n>0&&n<=4?(n===4?4:1):0;
    const seats=relay.stage===4?3:d.connected&&Number.isInteger(plugged)?plugged&3:0;
    if(relay.stage===1&&seats===3)relay.stage=4;
    // A restored chain is already open. Only a live unlock plays the visor.
    relay.open=relay.stage===4?1:0;syncCase();
    Object.assign(slot,{installed:relay.stage>0,connected:false});
    leads.forEach((u,i)=>Object.assign(u,{installed:true,connected:!!(seats&1<<i)}));
    for(const u of [slot,...leads])
      Object.assign(u,{rope:[],wraps:[],loose:null,lastDry:null,taut:false,queuePlug:false});
    for(const u of leads)if(u.connected)u.restoreCable();
    if(d.plugFrom?.startsWith('pond'))d.plugFrom=d.carrying=null;
  }
  function relayInteract(p){
    if(relay.stage===4||!d.connected)return false;
    const u=[slot,...leads].find(u=>u.carrying)||(d.carrying?null:
      !slot.installed&&near(p,slot.battery,1.96)?slot:leads.find(u=>u.canTake(p)));
    if(!u)return false;
    if(d.transfer||Math.abs(p.y-pondTop(p.x,p.z))>.05)return true;
    const was=u.carrying;
    u.interact(p);
    if(!was&&u.carrying==='battery'){
      lastBatteryIsland=reeds.islands.find(b=>onIsle(p,b))||null;
      if(chuteWave.release())globalThis.sound?.('rail');
    }
    if(!relay.stage&&slot.installed)settleRelay();
    return true;
  }
  // Preserve the pond compass detours independently of nearby interactions.
  function pondAnchor(p){
    if(slot.carrying)return slot.bank;
    for(const lead of leads)if(lead.ownsPlug()){
      if(near(p,lead.outlet,1.85))return lead.outlet;
      const caught=lead.wraps.at(-1);
      if(caught&&lead.slack<1.4)return caught.b;
      if(lead===first&&!lead.taut){
        if(d.aboard(p,lowLanding)&&hyp(p.x-lowLanding.x,p.z-lowLanding.z)<3.6)return {x:springBot.x,y:22,z:springBot.z};
        if(pondRidge.contains(p.x,p.z)||lowLanding.contains(p.x,p.z)||hyp(p.x-linkPost.x,p.z-linkPost.z)<5)
          return {x:lowLanding.x,y:22,z:lowLanding.z};
      }
      return lead.outlet;
    }
    const here=reeds.side(p.x,p.z),lead=first.connected?second:first,goal=!slot.installed?2:lead===first?1:0;
    return here!==goal?pondGate(here,goal):goal===2?slot.battery:lead.plugAt()||lead.bank;
  }
  // The near side of the net that leads from one water towards another.
  function pondGate(here,goal){
    const net=reeds.nets[Math.min(here,here+Math.sign(goal-here))?0:1],k=goal>here?-1.2:1.2;
    return {x:origin+net.x-net.nz*net.mid+net.nx*k,y:22,z:net.z+net.nx*net.mid+net.nz*k};
  }
  const glassBlock=bed(-112.45,-67.7,2.06,1.86,23.84,'terminal',1.84);
  glassBlock.pondPart=true;
  // The open case keeps its plinth, side hoops and rear canopy. Each piece lies inside
  // the locked block, so swapping them can never push or trap anyone.
  const casePlinth=bed(-112.45,-67.7,2.06,1.86,22.2,'terminal',.2);
  const caseFrame=[casePlinth,bed(-112.45,-67.025,2.06,.51,23.84,'terminal',1.84),
    ...[-1,1].map(side=>bed(-112.45+side*.96,-67.595,.14,1.65,23.84,'terminal',1.84))];
  for(const b of caseFrame)b.pondPart=true;
  // Solid and out of reach until the visor has finished turning.
  function syncCase(){
    glassBlock.broken=relay.open===1;
    for(const b of caseFrame)b.broken=relay.open<1;
  }
  syncCase();
  const cellInCase=()=>!cell.installed&&cell.battery.x===reeds.pedestal.x&&cell.battery.z===reeds.pedestal.z;
  const cellInReach=p=>!cellInCase()||relay.open===1&&d.cableReach(p,cell.battery);
  for(const q of [slotPost,linkPost,feedPost,tapPost,casePost]){
    const b=bed(q.x-origin,q.z,1.33,1.33,23.18,'terminal',1.18);b.pondPart=true;
  }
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
    onSeat(){d.notice=3;d.message='Switch powered';parkSave.save()}});
  attachSupply(service);
  d.plugFrom=null;
  function staffOpen(announce){
    staff.open=true;positionGrille(announce?0:1);
    if(announce){d.notice=3;d.message='Staff gate open';globalThis.sound?.('heart');parkSave.save()}
  }
  function staffReset(){
    staff.open=false;positionGrille(0);
    Object.assign(service,{connected:false,rope:[],taut:false});
    if(d.plugFrom==='staff'){d.carrying=null;d.plugFrom=null}
  }
  // Both Spin and direct Pulse use this same short-cable interlock.
  function spinSwitch(p){
    const sw=staff.switch;
    if(Math.hypot(p.x-sw.x,p.z-sw.z)>2.35||Math.abs(p.y-sw.y)>1.2||d.carrying)return false;
    if(staff.open)return true;
    if(!sw.ready){
      if(!sw.reject){sw.reject=.46;d.notice=2.5;d.message='Switch offline';globalThis.sound?.('rail')}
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
      if(d.carrying==='plug'){d.notice=2.2;d.message='Short cable'}
      return true;
    }
    return false;
  }
  let stop='entry',available=true;
  const spawns={canopy:{x:origin+54,y:21.5,z:-43},coolant:{x:origin+133+site.dx,y:20,z:-10+site.dz},works:{x:works.hall.x,y:8,z:works.hall.z},entry:{x:origin,y:PLAZA,z:74},hub:{x:origin,y:PLAZA,z:20},palm:{x:origin-70,y:PLAZA,z:-24},meadow:{x:origin-106,y:12,z:-25},outlet:{x:origin-108,y:12,z:-40},overlook:{x:station.endX,y:22,z:dockZ+3},terrace:{x:origin-112,y:22,z:-60},bank:{x:origin,y:BANK,z:bankEdge-6}};
  // Test starts seed the same state as a played checkpoint. Keep the real
  // checkpoint in memory as well, including when browser storage is disabled.
  let savedRun=null,testing=null,playableTest=false;
  // Keep the session's record across Jump To without adding it to disk saves.
  const sessionSnapshot=()=>({raw:snapshot(),deck:d.club.deck});
  const connected={cable:true},seated={...connected,gondola:true};
  const pumped={...seated,pumps:1},trip={...pumped,repairs:{mask:63}};
  const clearedWorks={...pumped,repairs:{mask:63,cleared:true,frozen:true}};
  const restored={...clearedWorks,repairs:{...clearedWorks.repairs,online:true}};
  const fullGap={...restored,pumps:2,canopy:{intros:3}};
  // [recovery stop, progress, optional local position, camera yaw]
  const starts={
    'opening-replay':['entry',{}],
    club:['hub',{openingComplete:true,plazaDefeats:63},null,shop.row[2].angle],
    dj:['hub',{openingComplete:true,plazaDefeats:63},null,shop.row[2].angle],
    'dj-final':['hub',{openingComplete:true,plazaDefeats:63},null,shop.row[2].angle],
    'canyon-intro':['canyon',{...fullGap,splashComplete:true,canyonVisited:true}],
    orange:['bank',fullGap,[-33,40.56,-102.25],Math.PI/2],
    entrance:['entry',{}],plaza:['hub',{plazaDefeats:0,plazaGroups:0,plazaRoster:3}],
    staff:['hub',{},[-87,8,1]],rafts:['meadow',{},[-116.5,12,-21.6]],
    lift:['outlet',connected,null,.52],pond:['terrace',connected],
    gondola:['terrace',seated,[-117.5,22,-52],Math.PI],
    pump:['overlook',seated,[-144,launchY,6.5],0],
    slide:['overlook',{...pumped,worksArrival:true},[-136,launchY,6],Math.PI],
    works:['works',pumped,null,-Math.PI/2],
    climb:['works',trip,site.point(134,8,15)],gallery:['coolant',trip,site.point(133,20,-10),Math.PI/2],
    // v0.414: the guard start sits past the crawler breach (milestone 2), beside the burst guard-room door.
    guard:['coolant',{...pumped,repairs:{mask:63,breach:true}},site.point(77,20,-11),Math.PI/2],
    control:['coolant',clearedWorks,site.point(62,20,0),-Math.PI/2],
    powered:['hub',restored,[16.5,8,41.8],Math.atan2(-3.05,-6.3)],
    canopy:['canopy',restored,null,Math.PI],
    floats:['hub',fullGap,[5,8,SEAM+6]],bank:['bank',fullGap]
  };
  d.inPlaza=p=>inHub(p.x-origin,p.z)||inRecess(p.x-origin,p.z);
  const onFootprint=(p,b)=>b.contains?b.contains(p.x,p.z):b.radius?Math.hypot(p.x-b.x,p.z-b.z)<b.radius+.16:
    Math.abs(p.x-b.x)<b.w/2+.16&&Math.abs(p.z-b.z)<b.d/2+.16;
  d.aboard=(p,b)=>onFootprint(p,b)&&
    Math.abs(p.y-(b.topAt?b.topAt(p.x,p.z):b.h))<.012&&p.vy===0;
  pumpGallery(d,bed);
  // Flush wall exits use the same ladder movement as Works. A swim jump
  // peaks below the bank lip. Only the plaza rungs reach the dry floor.
  d.plazaReturn={x:origin,z:SEAM,rungOffset:-.12,nx:0,nz:-1,half:1,y0:0,y1:PLAZA};
  d.bankClimb={x:origin+8,z:bankEdge+.14,rungOffset:.26,nx:0,nz:1,half:1,y0:6.85,y1:BANK};
  d.ladders.push(d.plazaReturn,d.bankClimb);
  // Presentation only: the roll-up shutter's actual collider remains owned
  // by the original stage-one water threshold. A walk-up is the alternate reveal.
  const worksCue=d.worksCue={pending:false,exit:false,kind:null};
  function resetWorksCue(pending=false){
    worksCue.pending=pending;worksCue.exit=false;worksCue.kind=null;d.shutterFlash=0;
  }
  function revealWorks(kind){
    worksCue.pending=false;worksCue.exit=false;worksCue.kind=kind;
    d.shutterFlash=3.2;
    if(kind==='ride'){
      d.notice=3.2;d.message='Filter Works opening';
    }
    if(kind)parkSave.save();
  }
  // The shutter still requires stage-one water to reach its threshold.
  Object.defineProperty(d,'turbineOn',{get:()=>d.pumps>=1&&d.level>=LEVELS[1]-.01});
  // One writer for both launch and stair colliders; a live clearance keeps them shut until it finishes.
  palm.lockGates=()=>{
    palm.gate.broken=d.pumps<1||palm.clear.active?undefined:true;
    if(staff.stairGate)staff.stairGate.broken=palm.gate.broken;
  };
  function settle(level,rider){
    d.level=level;water.surface=level;
    for(const {deck,guides,freeboard} of d.gapPontoons){
      const aboard=rider&&d.aboard(rider,deck);
      // A live step can catch a descending player between the two deck heights.
      // Loading or resetting has no swept movement.
      deck.previousH=rider===undefined?level+freeboard:deck.h;
      deck.h=level+freeboard;
      if(aboard)rider.y=deck.h;
      for(const pile of guides){
        pile.h=deck.h-.49;
        pile.thickness=pile.h-pile.base;
      }
    }
    palm.lockGates();
    works.shutter.broken=d.turbineOn?true:undefined;
  }
  // Keep the intermediate Works level until Pump 2.
  d.target=()=>d.pumps===1&&works.gapAge()>=worksImpactAge?worksLevel:LEVELS[d.pumps];
  function snapshot(){return JSON.stringify({stop,oreStation:atStation&&stop==='canyon'||undefined,canyonIntro:canyonIntro||undefined,equipped:canyonIntro?equipped:undefined,surfTee,robotopiaCap:robotopiaCap||undefined,tutorial:stop==='entry'?yard?.snapshot():undefined,openingComplete:openingComplete||undefined,shopGreeted:shopGreeted||undefined,healthUpgrade:healthUpgrade||undefined,terraceGreeted:terraceGreeted||undefined,regenAvailable:regenAvailable||undefined,healthRegen:healthRegen||undefined,plazaSalvage:d.salvage.snapshot(),scrubPending:bruiser.retryPending||undefined,scrubSurvivors:bruiser.cleanup&&bruiser.remaining||undefined,plazaDefeats:evac.mask??(d.opening?.playing?0:undefined),plazaRoster:evac.mask!=null||d.opening?.playing?3:undefined,plazaGroups:evac.mask!=null?evac.groups:d.opening?.playing?0:undefined,canyonGate:d.canyon.open,canyonVisited:d.canyon.visited,splashComplete:landComplete||undefined,summit:d.summitAscent?.snapshot(),clubClear:d.club.clear||undefined,economy:economyState(),coinIds:extraCoins().filter(c=>c.taken).map(coinId),coins:coinMask()||undefined,bossRewards:bossRewards||undefined,repairs:works.snapshot(),pumps:d.pumps,worksArrival:worksCue.pending&&d.pumps===1?true:undefined,gapLevel:d.pumps&&d.level!==d.target()?d.level:undefined,cable:d.connected,gondola:cell.installed,pondRelay:relay.stage,pondLeads:seatedLeads()||undefined,pond:chuteWave.snapshot(),enemies:d.roster?.snapshot(),staffCable:service.connected,staffGate:staff.open,canopy:{open:canopy.open,mask:canopy.mask,fill:canopy.open&&canopy.fill<1?canopy.fill:undefined,intros:canopy.intros||undefined}})}
  // Allocate once, alongside the map's other real combat actors. The home
  // rectangle bounds pursuit only. It is not another floor or collider.
  // Absence of a mask means legacy progress or a practice start. A zero
  // mask is the interrupted opening, never an automatic crowd unlock.
  const bruiser=d.bruiser=scrubEncounter(d,()=>{
    evac.age=0;evac.exit=3.8;d.message='Plaza clear · Guests are coming back';d.notice=3;
    parkSave.save();
  },(b,p)=>sprayCoins(scrubBit,origin+b.x,b.y+1.35,b.z,p));
  const expandedGroups=[
    [[-1.4,.58,'basic'],[1.4,-.58,'spring'],[2.1,2.5,'armour'],[.05,1.75,'helmet']],
    [[-1.4,.58,'basic'],[1.4,-.58,'helmet'],[-2.45,-1.45,'spring'],[-2.6,2.3,'armour'],[2.6,1.12,'basic']],
    [[-1.4,.58,'basic'],[1.4,-.58,'spring'],[-2.4,-1.45,'helmet'],[.9,2.6,'armour']]
  ];
  // Shields hold the approach, flyers the flank and throwers the back. The west group brings the first
  // flyer, the east the first thrower, and the fountain both behind two shields.
  // Their save bits follow the 13 above, which keep their meaning.
  const reinforcedGroups=[
    [[-2.6,-1.6,'basic'],[-3.6,1.9,'flyer']],
    [[4.6,-2.4,'thrower'],[-.4,-3.6,'flyer']],
    [[-.6,-5,'thrower'],[4,-2.4,'flyer'],[-2.7,2.7,'armour']]
  ];
  const priorGroups=(1<<expandedGroups.reduce((total,group)=>total+group.length,0))-1;
  const allGroups=(1<<[...expandedGroups,...reinforcedGroups].reduce((total,group)=>total+group.length,0))-1;
  const evac=d.evac={
    mask:null,groups:0,exit:0,age:null,nextAlert:0,nextRoute:0,nextLob:0,
    get startersPending(){return this.mask!=null&&(this.mask!==63||this.groups!==allGroups)},
    get pending(){return this.startersPending||bruiser.pending||bruiser.cleanup},
    get offline(){return this.mask!=null},
    restore(mask,pending=false,left=0,groups,roster){
      this.mask=Number.isInteger(mask)&&mask>=0&&mask<=63?mask:null;
      // The original six bits are stable. An old save past the starter
      // fight already earned that checkpoint, including a pending boss.
      const valid=Number.isInteger(groups)&&groups>=0&&groups<=(roster===3?allGroups:roster===2?priorGroups:63);
      this.groups=valid?groups:mask===63?allGroups:0;
      if(valid&&roster!==3){
        // Keep the earlier bits. A group already cleared in a previous
        // roster stays cleared when its reinforcements are loaded.
        const known=roster===2?priorGroups:63;
        for(const e of d.starters){
          if(e.ring||e.bit<=known)continue;
          let had=0;
          for(const q of d.starters)if(q.group===e.group&&q.bit<=known)had|=q.bit;
          if((groups&had)===had)this.groups|=e.bit;
        }
      }
      this.nextAlert=this.nextRoute=this.nextLob=0;
      bruiser.reset(this.mask===63&&this.groups===allGroups&&pending);
      if(bruiser.pending&&Number.isInteger(left)&&left>0&&left<=15){
        bruiser.restoreMask=left;bruiser.hits=3;bruiser.set('cleanup');
      }
      this.age=null;this.exit=0;doors(!this.pending);
    },
    field(e){return e.ring?'mask':'groups'},
    remaining(e){return this.startersPending&&!(this[this.field(e)]&e.bit)},
    lastStand(){
      if(!this.startersPending)return false;
      let count=0,groups=0;
      for(const e of d.starters){
        if(!this.remaining(e))continue;
        count++;
        groups|=1<<e.group;
      }
      return count>0&&(count<4||(groups&(groups-1))===0);
    },
    target(p){
      let nearest=null,distance=Infinity;
      for(const e of d.starters){
        if(!this.remaining(e))continue;
        const x=e.dead?e.home.x+e.dx:e.x,z=e.dead?e.home.z+e.lane:e.z;
        const gap=(p.x-x)**2+(p.z-z)**2;
        if(gap<distance){distance=gap;nearest={x,y:PLAZA,z}}
      }
      return nearest;
    },
    defeated(e){
      if(!this.remaining(e))return;
      this[this.field(e)]|=e.bit;
      if(!this.startersPending){
        bruiser.reset(true,true);
        d.message='Scrub Bruiser';d.notice=4;
      }
      parkSave.save();
    }
  };
  // The Palm leaf beat ends at 2.57. Let the returning walkers clear
  // the threshold before cutting to the three sliding doors.
  shop.slideAt=5.55;
  shop.revealEnd=9.65;
  shop.merchants=[-1,1].map((side,i)=>{
    const a=31.475*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const x=-41.55*c+side*.94*s,z=CZ-41.55*s-side*.94*c,h=Math.PI/2-a-side*.14;
    return {x,z,h,role:'merchant',zone:'hub',name:i?'Bolt':'Pip',
      shown:()=>shop.open||shop.reveal!=null&&shop.reveal>=5.2,pose:()=>({x,y:PLAZA,z,h,v:0,s:0})};
  });
  Object.defineProperties(shop,{
    open:{get:()=>!evac.pending&&!d.opening?.playing&&shop.glass.broken&&(openingComplete||stop!=='entry'||d.pumps>0)},
    upgraded:{get:()=>healthUpgrade},
    terraceGreeted:{get:()=>terraceGreeted},
    regenAvailable:{get:()=>regenAvailable},
    regen:{get:()=>healthRegen},
    greeted:{get:()=>shopGreeted},
    reveal:{get:()=>evac.age!=null&&evac.age>=entryGate.revealTo&&evac.age<shop.revealEnd?evac.age:null}
  });
  // Everything the two stores can actually unlock here. Pressure Pulse is standard equipment, not an unlock.
  shop.upgrades=[
    {id:'capacity',get owned(){return healthUpgrade}},
    {id:'regen',get owned(){return healthRegen}}
  ];
  shop.greet=p=>{
    const near=shop.at(p);
    if(!near||near==='counter')return false;
    if(near==='Rivet'){
      if(terraceGreeted)return true;
      terraceGreeted=true;
      if(testing||parkSave.save())return true;
      terraceGreeted=false;return false;
    }
    if(shopGreeted)return true;
    shopGreeted=true;
    return !!testing||parkSave.save();
  };
  // A dev counter changes access for this claim only. Ownership and saves stay shared.
  shop.claim=(p,offer='capacity',remote=false)=>{
    const dev=remote&&canClaimRemotely();
    if(!p||remote&&!dev||!dev&&shop.at(p)!=='counter')return false;
    if(offer==='regen'){
      const price=dev?0:d.wallet.regenPrice;
      if(healthRegen||(!dev&&(!regenAvailable||!healthUpgrade))||balance()<price)return false;
      healthRegen=true;spent+=price;
      if(testing||parkSave.save())return true;
      healthRegen=false;spent-=price;return false;
    }
    if(offer!=='capacity'||healthUpgrade)return false;
    healthUpgrade=true;
    // A Jump To run (including the opening iframe) owns only temporary state.
    if(!testing&&!parkSave.save()){healthUpgrade=false;return false}
    return true;
  };
  shop.at=p=>{
    if(shop.terrace&&shop.terrace.open(p)){
      if(shop.terrace.inside(p))return 'counter';
      const m=shop.terrace.keeper;
      if(shop.terrace.v(p)>=0&&Math.hypot(p.x-origin-m.x,p.z-m.z)<2.25)return m.name;
      return null;
    }
    if(!shop.open||shop.reveal!=null||Math.abs(p.y-PLAZA)>.17||d.carrying||d.transfer)return null;
    const x=p.x-origin,z=p.z,room=shop.row[1];
    if(Math.abs(room.u(x,z))<2.95&&room.v(x,z)<-1.52&&room.v(x,z)>-4.04)return 'counter';
    let near=null,best=2.15;
    for(const m of shop.merchants){
      if(m.zone!=='hub')continue;
      const r=Math.hypot(x-m.x,z-m.z);
      if(r<best){near=m;best=r}
    }
    return near?.name??null;
  };
  // Palm River plaza entrance: one pose clock derived from the existing opening & six-bit evacuation.
  // Separate from the promenade shop glass, Pump 1 slide/stair gates and Works shutter.
  const entryGate=d.palmEntryGate={
    x:-48.4,y:PLAZA,z:1,hinge:4.26,inset:.37,spanScale:.84,len:4.242,top:6.51,
    closeFrom:12.68,closeTo:14.8,revealTo:2.57,
    get beat(){
      const shot=d.opening;
      if(shot?.playing&&shot.age>=this.closeFrom&&shot.age<this.closeTo)return {mode:'close',t:shot.age-this.closeFrom};
      if(evac.mask===63&&evac.age!=null&&evac.age<this.revealTo)return {mode:'open',t:evac.age};
      return null;
    },
    amount(side){
      const ease=u=>{u=clamp(u);return u*u*(3-2*u)};
      const shot=d.opening,lag=side<0?.07:0;
      if(shot?.playing)return 1-ease((shot.age-this.closeFrom-.79-lag)/1.18);
      if(evac.pending)return 0;
      if(evac.mask===63&&evac.age!=null)return ease((evac.age-.52-lag)/1.23);
      return 1;
    },
    leaf(side,r){
      const a=this.amount(side)*Math.PI/2,c=Math.cos(a),s=Math.sin(a),k=this.spanScale;
      const n=Math.hypot(k*c,s)||1;
      return {x:this.x-this.inset-r*s,z:this.z+side*k*(this.hinge-r*c),nx:-k*c/n,nz:side*s/n};
    },
    hit(side,x,z,r=.45){
      const hx=this.x-this.inset,hz=this.z+side*this.spanScale*this.hinge;
      if(x<hx-this.len-r||x>hx+r||Math.abs(z-hz)>this.spanScale*this.len+r)return false;
      const a=this.amount(side)*Math.PI/2,c=Math.cos(a),s=Math.sin(a),k=this.spanScale;
      const dx=-this.len*s,dz=-side*k*this.len*c,t=clamp(((x-hx)*dx+(z-hz)*dz)/(dx*dx+dz*dz));
      return Math.hypot(x-hx-dx*t,z-hz-dz*t)<r;
    }
  };
  // Existing authored fixed stone jambs. Leave leaf collision on its
  // original pose clock; do not give lanterns, pots or foliage a blocker.
  const entryPier=(side,fore,w,span,low,high,r)=>{
    const x=entryGate.x+fore,z=entryGate.z+side*4.88*entryGate.spanScale,d=span*entryGate.spanScale;
    // Shaped colliders don't get the standard .16 standing wall skin from
    // inBounds. Sweep that same radius around each measured rounded contour.
    const skin=.16,ex=w/2+skin,ez=d/2+skin,edge=r+skin;
    const inProfile=(X,Z)=>{
      const a=Math.abs(X-x),b=Math.abs(Z-z);
      return a<ex&&b<ez&&hyp(Math.max(0,a-ex+edge),Math.max(0,b-ez+edge))<=edge;
    };
    boundedTerrainShape(x,z,2*ex,2*ez,PLAZA+high,'palmEntryPost',inProfile,high-low).palmEntryPost=true;
  };
  for(const side of [-1,1]){
    entryPier(side,.41,1.37,1.30,0,.61,.042);
    entryPier(side,.38,1.27,1.08,.59,4.68,.031);
    const b=shaped(entryGate.x-2,entryGate.z,5.4,8.1,PLAZA+entryGate.top,'palmEntryLeaf',
      (x,z)=>entryGate.hit(side,x,z),entryGate.top);
    b.palmEntryLeaf=true;
  }
  // Follow the dressed south return behind the pier, then the splashdown
  // rock on both sides of the slide mouths (art: assets/PalmSplashdown.glb).
  // The foot meets the outside divider's front edge. Stay clear of the lanes
  // by the standing skin. The plans are also used for fallback art.
  const returns=entryGate.southReturn=[
    {top:13.18,outline:[[-47.94,5.49],[-48.08,5.67],[-49.11,6.19],[-50.12,6.76],[-50.86,7.09],[-52.61,6.95],[-52.81,6.46],[-52.81,5.54],[-52.51,5.32],[-50.56,5.26],[-49,5.21],[-48.6,5.19]]},
    {top:14.1,outline:[[-48.37,5.85],[-48.49,6.1],[-48.67,6.4],[-48.77,6.8],[-48.89,7.6],[-49.04,8.5],[-49.03,9.34],[-52.65,9.34],[-52.65,6.6],[-50.5,6.6]]},
    {base:14.1,top:20,outline:[[-50.43,6],[-50,6.35],[-49.56,6.9],[-49.22,7.5],[-49.03,8.15],[-48.91,8.8],[-48.9,9.34],[-52.65,9.34],[-52.65,5.8]]},
    {top:20,outline:[[-49.12,18.66],[-49.33,19],[-49.68,19.6],[-49.99,20.2],[-50.41,21],[-50.69,21.7],[-50.77,22.6],[-50.68,23.2],[-50.47,23.8],[-50.16,24.5],[-49.9,25.2],[-49.95,26],[-52.65,26],[-52.65,18.66]]}
  ];
  for(const {base=PLAZA,top,outline} of returns){
    const xs=outline.map(q=>q[0]),zs=outline.map(q=>q[1]),skin=.17;
    const x0=Math.min(...xs)-skin,x1=Math.max(...xs)+skin,z0=Math.min(...zs)-skin,z1=Math.max(...zs)+skin;
    const near=(x,z)=>{
      if(x<x0||x>x1||z<z0||z>z1)return false;
      if(inPoly(outline,x,z))return true;
      for(let i=0;i<outline.length;i++){
        const [a,b]=outline[i],[c,d]=outline[(i+1)%outline.length];
        const u=c-a,v=d-b,t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v));
        if((x-a-u*t)**2+(z-b-v*t)**2<.16**2)return true;
      }
      return false;
    };
    const b=shaped((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,top,'palmSouthReturn',near,top-base);
    b.palmSouthReturn=true;b.footprintBox=true;
    if(base>PLAZA){b.base=base;b.riverPart=true}
  }
  const bruiserTarget={
    get x(){return origin+bruiser.x-Math.sin(bruiser.yaw)*bruiser.rearOffset},
    get y(){return bruiser.y},
    get z(){return bruiser.z-Math.cos(bruiser.yaw)*bruiser.rearOffset}
  };
  const homeRing={x:origin,y:8,h:8,z:46.71,w:12,d:13};
  function starter(home,dx,lane,kind,bit,delay,group=0){
    // A thrower keeps the small-thrower controller used by the pond and court. Its pad follows Joelbot's floor.
    const gun=kind==='thrower'&&globalThis.createThrower?.({x:home.x,z:home.z,w:32,d:32,h:PLAZA});
    if(kind==='thrower'&&!gun)kind='basic';
    const enemy=Object.assign(gun?gun.enemy:{},{home,dx,lane,kind,bit,delay,group,ring:group===0,starter:true,hunts:true,
      dead:true,defeatedAt:-100,onDefeat:()=>evac.defeated(enemy)});
    if(gun){
      enemy.escortGun=gun;gun.returns=true;
      gun.onPad=()=>enemy.hunting&&!enemy.alert&&enemy.shotClear;
    }
    return enemy;
  }
  const entrance=[[-1.95,-3.38],[1.95,-3.38],[-4,0],[4,0],[-2.68,3.12],[2.68,3.12]];
  d.starters=entrance.map(([dx,lane],i)=>starter(homeRing,dx,lane,
    ['basic','spring','armour','helmet','spring','basic'][i],1<<i,.11*i));
  // West promenade, east apron, and the far side of the fountain.
  // Each marker stays on open paving so a returning bot is easy to find.
  let extraBit=6;
  for(const [group,[x,z]] of [[-18,22],[27,36],[-10,-13]].entries()){
    const home={x:origin+x,z,h:PLAZA,y:PLAZA,w:44,d:44};
    expandedGroups[group].forEach(([dx,lane,kind],index)=>{
      const bit=1<<(index<2?2*group+index:extraBit++);
      d.starters.push(starter(home,dx,lane,kind,bit,.12*index,group+1));
    });
  }
  reinforcedGroups.forEach((row,group)=>row.forEach(([dx,lane,kind],index)=>{
    // Own home record: the sight cache is per home and a flyer looks from higher up.
    const home={...d.starters.find(e=>e.group===group+1).home};
    d.starters.push(starter(home,dx,lane,kind,1<<extraBit++,.12*(expandedGroups[group].length+index),group+1));
  }));
  d.sentries.push(...d.starters,...bruiser.backup);
  d.tutorial=tutorial;
  let surfTee=false,robotopiaCap=false;
  const yard=tutorial&&(tutorial.arenaControl=tutorialArena(d,tutorial,finishTutorial));
  // The gift counter faces +Z. Keep the reach on the customer floor,
  // clear of the worktop, the door and both neighbouring stores.
  const gifts=tutorial?.village.shops.find(s=>s.trade==='gifts');
  const counter=gifts&&{x:origin+gifts.x,y:gifts.h,z:133.81,promptLift:1.72};
  d.souvenir={
    target(p){
      if(!counter||!p||p.ghost||!d.active||testing||stop!=='entry'||openingComplete||
         !yard.present||d.carrying||d.transfer||d.opening?.playing)return null;
      return Math.abs(p.x-counter.x)<=1.5&&p.z>=133.85&&p.z<=135.55&&
        Math.abs(p.y-counter.y)<.12&&p.vy===0?counter:null;
    },
    claim(p){
      if(robotopiaCap||!this.target(p))return false;
      robotopiaCap=true;
      if(parkSave.save())return true;
      robotopiaCap=false;
      return false;
    }
  };
  // Keep one ordered physical registry for saves. Only the tallies split.
  if(yard)d.tokens=tutorial.coins.map(c=>({...c,park:true,tutorial:true}));
  const tutorialCoins=d.tokens.filter(c=>c.tutorial);
  const allTutorialCoins=()=>tutorialCoins.length>0&&tutorialCoins.every(c=>c.taken);
  function finishTutorial(){
    if(!testing&&stop==='entry'&&!openingComplete&&allTutorialCoins())surfTee=true;
  }
  function savedSurfTee(s){
    if(testing||!allTutorialCoins())return false;
    // An unfinished yard contradicts ownership. After entry the yard drops
    // out of the save, but an earned shirt stays with the run.
    if(s.tutorial!==undefined&&(s.stop!=='entry'||s.pumps!==0||
       !yard?.clear||s.tutorial?.entered!==true))return false;
    // Store false too, so picking up a missed coin after the gate never
    // becomes a win on reload. Only older saves need completion evidence.
    if(s.surfTee!==undefined)return s.surfTee===true;
    // Interrupted entry snapshots already store the award decision.
    if(s.tutorial!==undefined)return !openingComplete;
    return s.stop!=='entry'&&s.openingComplete===true;
  }
  // Freeze the original mask. Additional placements have stable string IDs.
  // Keep locker contents out of the physical pickup loop. Stable keys survive
  // moves and reordering. Coordinates are local x,z,floor,yaw,payload.
  const lockers=d.lockers=[
    ['basin-welcome',-6,16,8,1.57,3],
    ['basin-shops',-25,4,8,0,3],
    ['wave-walk',32,19,8,0,3],
    ['palm-court',-73,-13,8,1.57,4],
    ['palm-tables',-66,-47,8,0,3],
    ['pond-terrace',-108,-56,22,1.57,4],
    ['works-mouth',52,27,8,0,4],
    ['canopy-apron',51,-37,21.5,1.57,4],
    ['bank-west',-14,-66.5,BANK,0,4],
    ['summit-line',-13,-95,31,0,5]
  ].map(([key,x,z,y,yaw,n])=>({x:x+origin,y,z,yaw,broken:false,
    coins:Array.from({length:n},(_,i)=>({coinId:'sh.locker.'+key+'.'+i,taken:false}))}));
  const contents=lockers.flatMap(c=>c.coins);
  const extraCoins=()=>d.tokens.slice(52).concat(contents);
  const coinId=c=>c.coinId??c.id;
  function validateCoinIds(){
    const ids=extraCoins().map(coinId);
    if(ids.some(id=>typeof id!=='string'||!id)||new Set(ids).size!==ids.length)
      throw Error('Each additional park coin needs a unique string coinId');
  }
  const coinMask=()=>d.tokens.slice(0,52).reduce((n,c,i)=>c.taken?n+2**i:n,0);
  // The five one-time bonuses are independent of the 52 physical pickup bits.
  // Bits 1/2/4 match the Court outlets. The Bruiser can die before its crew.
  const scrubBit=8,djBit=16,perBoss=5,flights=[];
  // Bonus coins banked by another land but still in the air.
  let landFlights=0;
  let bossRewards=0,legacyClears=0,djPending=false;
  function coinTotal(){
    d.total=d.tokens.length-tutorialCoins.length+contents.length;
    for(let bit=1;bit<=djBit;bit*=2)if(!(legacyClears&bit)||bossRewards&bit)d.total+=perBoss;
  }
  function settleCoins(){
    flights.length=landFlights=0;djPending=false;
    for(const c of lockers)c.pop=null;
    d.count=d.tokens.filter(c=>!c.tutorial&&c.taken).length+contents.filter(c=>c.taken).length;
    for(let bit=1;bit<=djBit;bit*=2)if(bossRewards&bit)d.count+=perBoss;
  }
  function restoreCoins(mask,rewards,ids,state){
    const collected=new Set(Array.isArray(ids)?ids:[]);
    const n=Number.isSafeInteger(mask)&&mask>0?mask:0;
    d.tokens.forEach((c,i)=>{c.taken=i<52?Math.floor(n/2**i)%2===1:collected.has(coinId(c));c.pickedAt=undefined});
    for(const coin of contents)coin.taken=collected.has(coin.coinId);
    for(const c of lockers)c.broken=c.coins.every(coin=>coin.taken);
    bossRewards=Number.isInteger(rewards)&&rewards>=0&&rewards<=31?rewards:0;
    legacyClears=0;
    settleCoins();coinTotal();restoreEconomy(state);
  }
  // One checkpoint write commits purchases and their debit together. Prices
  // can change independently of past spend. Tutorial bits never fund shops.
  const regenPrice=10, slots=['head','torso','feet'];
  const catalogue=[null,['Common',3],['Common',3],['Rare',6],['Rare',6],['Rare',6],['Epic',10]];
  const owned=new Set(), defeated=new Set();
  let spent=0,otherLands={};
  function economyState(){
    return {v:1,spent,owned:[...owned],defeated:[...defeated],otherLands};
  }
  function restoreEconomy(state){
    owned.clear();defeated.clear();otherLands={};spent=0;
    if(state?.v!==1)return;
    if(Number.isSafeInteger(state.spent)&&state.spent>=0)spent=state.spent;
    if(Array.isArray(state.owned))for(const k of state.owned)if(/^(head|torso|feet):[1-6]$/.test(k))owned.add(k);
    if(Array.isArray(state.defeated)){
      const known=new Set([...d.starters,...d.roster.units].map(enemyId).filter(Boolean));
      for(const id of state.defeated)if(known.has(id))defeated.add(id);
    }
    for(const [land,n] of Object.entries(state.otherLands??{}))
      if(land!=='splash'&&/^[a-z][a-z0-9-]*$/.test(land)&&Number.isSafeInteger(n)&&n>=0)otherLands[land]=n;
  }
  function enemyId(e){
    if(e.starter)return 'plaza:'+e.group+':'+e.bit;
    if(e.roster&&!e.club)return e.id;
  }
  function lifetime(){
    return d.count+defeated.size+Object.values(otherLands).reduce((a,b)=>a+b,0)-landFlights;
  }
  const balance=()=>Math.max(0,lifetime()-spent);
  function piece(slot,id){
    return slots.includes(slot)&&Number.isInteger(id)&&id>0&&id<catalogue.length;
  }
  d.wallet={
    get balance(){return balance()},
    get lifetime(){return lifetime()},
    get regenPrice(){return testing?0:regenPrice},
    owns(slot,id){return slots.includes(slot)&&(id===0||piece(slot,id)&&owned.has(slot+':'+id))},
    quote(slot,id){
      if(!piece(slot,id)||this.owns(slot,id))return null;
      const [tier,price]=catalogue[id];
      return {tier,price:testing?0:price};
    },
    buy(slot,id){
      return this.buyPieces({[slot]:id});
    },
    buyPieces(items){
      // Recheck every missing slot before changing the shared purse.
      const keys=[];
      let total=0;
      for(const [slot,id] of Object.entries(items)){
        const offer=this.quote(slot,id);
        if(!offer)return false;
        keys.push(slot+':'+id);
        total+=offer.price;
      }
      if(!keys.length||balance()<total)return false;
      const before=spent;
      for(const key of keys)owned.add(key);
      spent+=total;
      let saved=false;
      try{
        saved=testing||parkSave.save();
        return !!saved;
      }finally{
        if(!saved){
          spent=before;
          for(const key of keys)owned.delete(key);
        }
      }
    },
    reward(e){
      const id=enemyId(e);
      if(!id||defeated.has(id))return false;
      defeated.add(id);return true;
    }
  };
  function bankBonus(bit){
    if((bossRewards|legacyClears)&bit)return false;
    bossRewards|=bit;
    return true;
  }
  function sprayCoins(bit,x,y,z,p){
    if(!bankBonus(bit))return;
    parkSave.save();
    // Clear the taller carrier wrecks while keeping the same arrival beats.
    const bearing=Math.atan2(p.x-x,p.z-z),baseRise=bit===scrubBit?2.1:2.85;
    for(let i=0;i<perBoss;i++){
      const a=bearing+i*2*Math.PI/perBoss,r=bit===scrubBit?2.7:3.55;
      flights.push({x,y,z,ox:x,oy:y,oz:z,dx:r*Math.sin(a),dz:r*Math.cos(a),
        rise:baseRise+.63*Math.cos(2*(a-bearing)),age:-.06,arc:.54+.04*i,pull:.5+.07*i,
        trail:new Float32Array(18),samples:0,next:0});
    }
  }
  d.openLocker=(c,p)=>{
    if(!d.active||c.broken)return false;
    const fresh=c.coins.filter(coin=>!coin.taken);
    for(const coin of fresh)coin.taken=true;
    // Commit all IDs before animating. Only arrivals increment the live tally.
    if(!testing&&!parkSave.save()){
      for(const coin of fresh)coin.taken=false;
      return false;
    }
    c.broken=true;
    const {x,z}=c,y=c.y+.83,bearing=Math.atan2(p.x-x,p.z-z);
    for(let i=0;i<fresh.length;i++){
      const a=bearing+i*2*Math.PI/fresh.length;
      flights.push({x,y,z,ox:x,oy:y,oz:z,dx:1.38*Math.sin(a),dz:1.38*Math.cos(a),
        rise:1.46+.28*Math.cos(a-bearing),age:0,arc:.32+.035*i,pull:.36+.055*i,
        trail:new Float32Array(18),samples:0,next:0});
      if(!i)c.pop=flights[flights.length-1];
    }
    globalThis.sound?.('snap');
    return true;
  };
  // One bonus per land and save. The purse entry is the receipt, and stays out
  // of the Splash tally. Commit first, as for the lockers. Arrivals show it.
  d.landCoins=(land,n,{x,y,z},p)=>{
    if(!d.active||Object.hasOwn(otherLands,land)||!Number.isSafeInteger(n)||n<1)return false;
    otherLands[land]=n;
    if(!testing&&!parkSave.save()){delete otherLands[land];return false}
    landFlights+=n;
    const bearing=Math.atan2(p.x-x,p.z-z);
    for(let i=0;i<n;i++){
      const a=bearing+i*2.4,r=.7+.95*Math.sqrt((i+.5)/n);
      flights.push({land:true,x,y,z,ox:x,oy:y,oz:z,dx:r*Math.sin(a),dz:r*Math.cos(a),
        rise:1.2+.42*Math.cos(i*1.7),age:-.045*i,arc:.42+.02*i,pull:.42+.035*i,
        trail:new Float32Array(18),samples:0,next:0});
    }
    return true;
  };
  d.bossCoins={flights,capacity:5*perBoss+contents.length+(globalThis.CanyonGallery?.REWARD??0),
    // The controller saves clubClear and this bit together on contact. Only
    // the live presentation is delayed. Loading never arms a second burst.
    bankDJ(){djPending=bankBonus(djBit)},
    burstDJ(club){
      if(!djPending)return;
      djPending=false;
      const {x,z}=club.point(0,club.dj+.86),y=club.floor+club.stage+1.55;
      for(let i=0;i<perBoss;i++){
        const arm=i-2,tip=club.point(arm*1.11,club.dj+1.72+.12*arm);
        flights.push({dj:true,x,y,z,ox:x,oy:y,oz:z,dx:tip.x-x,dz:tip.z-z,
          rise:2.03-.286*arm*arm,age:0,arc:.49+.04*i,pull:.5+.07*i,
          trail:new Float32Array(18),samples:0,next:0});
      }
    },
    settleDJ(){if(djPending||flights.some(c=>c.dj))settleCoins()},
    step:stepFlights
  };
  function stepFlights(dt,p,take){
    for(let i=flights.length-1;i>=0;i--){
      const c=flights[i];
      if(c.dj)c.age=Math.max(0,d.club.cheer-d.club.finale.burst);
      else c.age+=dt;
      if(c.taken){
        if(c.age>=c.arc+c.pull+.29)flights.splice(i,1);
        continue;
      }
      if(c.age<0)continue;
      // Sample the actual path at 30 Hz so turns leave a short curved trail.
      if(c.age>=c.next){
        c.trail.copyWithin(3,0,15);
        c.trail[0]=c.x;c.trail[1]=c.y;c.trail[2]=c.z;
        c.samples=Math.min(6,c.samples+1);c.next+=1/30;
      }
      // Rise faster than the radial spread, crest, then accelerate to Joelbot.
      const u=Math.min(1,c.age/c.arc),out=u+u*u*(1-u),height=u*(2-u);
      const magnet=clamp((c.age-c.arc)/c.pull)**2;
      c.x=(c.ox+c.dx*out)*(1-magnet)+p.x*magnet;
      c.y=(c.oy+c.rise*height)*(1-magnet)+(p.y+.92)*magnet;
      c.z=(c.oz+c.dz*out)*(1-magnet)+p.z*magnet;
      if(magnet===1){if(c.land)landFlights--;take(c)}
    }
  }
  // The third hit already commits clubClear. Derive both the wardrobe and the
  // tally from it, including pre-outfit clears, without touching coin rewards.
  d.discoGroove={id:'disco-groove',get found(){return !testing&&d.club.clear}};
  d.secrets=[d.discoGroove];
  let atStation=false,landComplete=false,canyonIntro=false,equipped='pulse';
  // Leaving by the Summit launch finishes the land. Continue commits a
  // safe landing checkpoint, not the still-live arc. Before Continue a
  // reset or reload leaves the finish to be earned as before.
  d.completion={
    get done(){return landComplete},
    finish(){
      if(landComplete)return false;
      landComplete=true;d.summitAscent?.retreat();
      if(parkSave.checkpointRun&&d.pumps===2)stop='canyon';
      parkSave.save();return true;
    },
    stats(){
      const count=(list,has)=>({got:list.filter(has).length,total:list.length});
      return {coins:{got:d.count,total:d.total},tutorialCoins:count(tutorialCoins,c=>c.taken),
        upgrades:count(d.shop.upgrades,u=>u.owned),secrets:count(d.secrets,x=>x.found)};
    }
  };
  let freshEntry=false,openingComplete=false,healthUpgrade=false,shopGreeted=false,terraceGreeted=false,regenAvailable=false,healthRegen=false;
  // Defeats are banked for good whenever the stop or one of these durable milestones moves on.
  const milestone=()=>[stop,d.pumps,+d.connected,+cell.installed,relay.stage,seatedLeads(),+staff.open,canopy.mask,
    Object.values(works.snapshot()).join(),+(d.roster?!d.roster.besieged:0)].join('/');
  const parkSave=d.parkSave={
    get testing(){return testing},
    // Named jumps play through in memory. Ability overrides aren't checkpoints.
    get checkpointRun(){return !testing||playableTest},
    // The intro alone grants the toy. Equipment can never establish ownership.
    get hasPopStar(){return canyonIntro&&this.checkpointRun},
    get special(){return this.hasPopStar?equipped:'pulse'},
    equipSpecial(id){
      if(!this.hasPopStar||!['pulse','toy'].includes(id)||equipped===id)return false;
      equipped=id;this.save();return true;
    },
    finishCanyonIntro(){
      if(!this.checkpointRun||canyonIntro||!landComplete||d.pumps!==2||stop!=='canyon')return false;
      canyonIntro=true;equipped='toy';d.mine.reset();this.save();return true;
    },
    station(value){
      if(!this.hasPopStar||stop!=='canyon'||!landComplete||d.pumps!==2)return;
      atStation=value;
      d.mine.reset(value);
      this.save();
    },
    testAbility(){
      if(testing)return;
      savedRun=sessionSnapshot();testing='ability';
    },
    get surfTee(){return !testing&&surfTee},
    get robotopiaCap(){return !testing&&robotopiaCap},
    finishOpening(struckBit=0){
      if((testing&&testing!=='opening-replay'&&testing!=='entrance')||openingComplete)return;
      // Only an actual ring bit can be included in the opening transaction.
      openingComplete=true;evac.restore(d.starters.some(e=>e.ring&&e.bit===struckBit)?struckBit:0);
      if(stop==='entry')stop='hub';
      this.save();
    },
    skip(id,playable=true){
      if(!Object.hasOwn(starts,id))return;
      if(!testing)savedRun=sessionSnapshot();
      testing=id;playableTest=playable;
      const [stop,state]=starts[id];
      // Capture and benchmark runners use the old empty hub or supply their own data.
      if(!playable){this.load(JSON.stringify({stop,pumps:0}));return}
      // Restart from the selected milestone, including the current plaza roster.
      // Returning to a checkpoint within a run uses reset(), not skip().
      const cleared=stop==='entry'?{}:{openingComplete:true,plazaDefeats:63};
      this.load(JSON.stringify({stop,pumps:0,...cleared,...state}));
      // These starts are past the fill and spin-up. The Warden film and
      // conduit can take over before another park tick runs.
      if(state.pumps===2)hydroTick(null,0,true);
    },
    resumeSave(){
      if(!testing)return;
      testing=null;playableTest=false;this.load(savedRun.raw);d.club.deck=savedRun.deck;savedRun=null;
    },
    load(raw){
      if(raw===undefined)try{raw=localStorage.getItem(key)}catch{available=false;return}
      atStation=false;lastBatteryIsland=null;resetWorksCue();d.salvage.restore();
      equipped='pulse';canyonIntro=landComplete=surfTee=robotopiaCap=false;restoreCoins(0);
      shopGreeted=false;healthUpgrade=false;terraceGreeted=regenAvailable=healthRegen=false;freshEntry=raw==null&&!testing;openingComplete=false;evac.restore(null);
      if(freshEntry)yard?.start();else yard?.restore(null);
      chuteWave.restore();
      d.canyon.restore(false);works.restore();stop='entry';d.pumps=0;unplug();cell.installed=false;batteryHome();restoreRelay(0);staffReset();canopyReset();
      let gapLevel,summit,roll=null,clubClear=false,legacyOutfit=true;
      // Earlier selector checkpoints stored a bare string.
      if(raw==='hub'||raw==='entry')stop=raw;
      else{
        let s;try{s=JSON.parse(raw)}catch{s=null}
        if(s&&spawns[s.stop]&&[0,1,2].includes(s.pumps)&&!(['bank','canyon'].includes(s.stop)&&s.pumps<2)){
          legacyOutfit=s.economy===undefined;
          summit=s.summit;landComplete=s.splashComplete===true;clubClear=s.clubClear===true;restoreCoins(s.coins,s.bossRewards,s.coinIds,s.economy);
          healthUpgrade=s.healthUpgrade===true;shopGreeted=s.shopGreeted===true;roll=s.enemies;
          terraceGreeted=s.terraceGreeted===true;healthRegen=s.healthRegen===true;
          regenAvailable=healthRegen||s.regenAvailable===true;
          evac.restore(s.plazaDefeats,s.scrubPending===true&&s.scrubSurvivors!==0&&!s.pumps&&!s.cable&&!s.staffGate&&!s.gondola&&['entry','hub'].includes(s.stop),s.scrubSurvivors,s.plazaGroups,s.plazaRoster);openingComplete=s.openingComplete===true||evac.offline;stop=s.stop;d.pumps=s.pumps;gapLevel=s.gapLevel;palm.clear.cancel();d.canyon.restore(s.canyonGate,s.canyonVisited);
          // A started reveal is already consumed. Older saves have no promise
          // of a reveal and must not replay a gate that was already open.
          resetWorksCue(this.checkpointRun&&d.pumps===1&&s.worksArrival===true&&
            !['works','coolant','canopy','bank'].includes(stop)&&!s.repairs?.cleared);
          // During the walk snapshot() writes the empty plaza roster before
          // finishOpening(). Keep the consumed opening and its spawn. Entry
          // still needs its cleared yard, including after the next save writes
          // openingComplete. At the hub the same walk has dropped the yard.
          const entryRoute=!testing&&!d.pumps&&!s.cable&&!s.staffGate&&!s.gondola;
          const openingCheckpoint=entryRoute&&s.plazaDefeats===0&&s.plazaGroups===0&&s.plazaRoster===3&&
            (s.openingComplete===undefined||s.openingComplete===true);
          if(entryRoute&&stop==='entry'){
            if(!openingComplete)yard?.restore(s.tutorial);
            else if(openingCheckpoint&&s.tutorial?.entered===true){
              yard?.restore(s.tutorial);
              if(!yard?.clear)yard?.restore(null);
            }
          }
          surfTee=savedSurfTee(s);
          // Real entry saves retain the yard. After the opening it drops
          // out. A bare checkpoint, test start or fitted head grants nothing.
          robotopiaCap=!testing&&s.robotopiaCap===true&&Object.hasOwn(spawns,s.stop)&&
            (stop==='entry'?yard?.present:s.tutorial===undefined&&
              (s.openingComplete===true||stop==='hub'&&openingCheckpoint));
          if(evac.mask===63&&!evac.startersPending)d.salvage.restore(s.plazaSalvage);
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
          chuteWave.restore(s.pond,cell.installed);restoreRelay(s.pondRelay,s.pondLeads);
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
          // A Canyon checkpoint is valid only after the completion screen.
          if(stop==='canyon'&&!landComplete)stop='bank';
          canyonIntro=!testing&&landComplete&&d.pumps===2&&s.canyonIntro===true&&Object.hasOwn(spawns,s.stop);
          // Pre-wheel saves with an earned intro always had Pop Star equipped.
          atStation=globalThis.CanyonRail.restoreStation(stop,canyonIntro,s.oreStation);
          if(canyonIntro)equipped=s.equipped==='pulse'?'pulse':'toy';
          const saved=s.canopy?.mask;
          restoreOutlets(d.pumps>=2||s.canopy?.open===true?7:Number.isInteger(saved)&&saved>=0&&saved<=7?saved:0,s.canopy?.intros,s.canopy?.fill);
          // A pre-reward clear (including survivor cleanup) has no back pay.
          legacyClears=canopy.mask|(evac.mask===63&&!evac.startersPending&&!bruiser.pending?scrubBit:0)|(clubClear?djBit:0);
          coinTotal();
        }
      }
      // v1519 kept only the current outfit, including for bare checkpoints.
      // Never infer a secret from clothing or grant it to Jump To.
      if(!testing&&legacyOutfit)try{
        const outfit=JSON.parse(localStorage.getItem('joelbot.outfit.v1'));
        for(const slot of slots)if(piece(slot,outfit?.[slot]))owned.add(slot+':'+outfit[slot]);
      }catch{}
      // Old completed saves retain the former steady-state restore. New
      // saves during a transition restore its physical elevation.
      settle(d.pumps&&Number.isFinite(gapLevel)?Math.max(0,Math.min(gapLevel,d.pumps===1?worksLevel:LEVELS[2])):d.target());
      canopySettle();
      d.club.restore(clubClear);
      // Read the milestone after roster.load restores the store siege flag.
      d.roster.load(roll,{store:terraceGreeted||regenAvailable,court:canopy.mask===7,crawler:works.breach.done,get key(){return milestone()}});
      chuteWave.settle();
      d.summitAscent?.restore(summit);
      d.mine.reset(atStation);
    },
    save({existingOnly=false}={}){
      if(globalThis.joelTitle?.active)return false;
      // A jump via the planter can reach the Wheel without touching the bank.
      // Pair an earned landing with its base stop before banking roster progress.
      // mark('bank') would retreat from the landing we are saving.
      if(stop!=='bank'&&d.summitAscent?.snapshot()?.landing)stop='bank';
      d.roster?.progress(milestone());
      if(testing)return false;
      try{
        if(!existingOnly||localStorage.getItem(key)!==null)localStorage.setItem(key,snapshot());
        return true;
      }catch{available=false;return false}
    },
    mark(id){
      if(stop!==id){d.summitAscent?.retreat();stop=id;this.save()}
      else if(id==='bank'&&d.summitAscent?.retreat())this.save();
    },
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
      if(this.checkpointRun&&landComplete&&d.pumps===2&&
        (d.aboard(p,d.orange.pad)||d.aboard(p,d.canyon.ground)))this.mark('canyon');
      // The remodelled entry is a terrain/boardwalk blend, and the
      // route can enter without touching the old exact-height entry pad.
      // Bank the existing Canopy checkpoint on any grounded court surface,
      // not while passing below the terrace or flying above it.
      if(works.online&&stop!=='canopy'&&p.y>=canopy.levels.lagoonBed-.65&&
          canopy.geom.onPlateau(p.x-origin,p.z)&&p.y<=canopy.floor.topAt(p.x,p.z)+4)
        this.mark('canopy');
    },
    get stop(){return stop},
    get label(){return (atStation?'Ore Exchange':d.summitAscent?.checkpointLabel||{canopy:'Canopy Court',coolant:'Coolant gallery',works:'Filter Works',entry:'Greybox entrance',hub:'Greybox plaza',palm:'Greybox Palm River',meadow:'Greybox chute meadow',outlet:'Greybox chute far bank',overlook:'Greybox pump deck',terrace:'Greybox upper terrace',bank:'Greybox far bank',canyon:'Canyon Passage'}[stop])+(available?'':' · Session only')}
  };
  // A cable in hand or lying loose is never saved: a reset or reload reels it back to its
  // resting plug, and a half-finished plug-in is cancelled. A seated cable stays plugged.
  function unplug(){
    // A checkpoint can put a wrapped lead away without another solver tick.
    Object.assign(d,{connected:false,rope:[],wraps:[],loose:null,lastDry:null,slack:cableLength,
      carrying:null,transfer:null,queuePlug:false,taut:false});
  }
  function reelIn(){
    batteryHome();
    restoreRelay(relay.stage,seatedLeads());
    if(d.plugFrom==='staff'){d.carrying=null;d.plugFrom=null}
    if(!service.connected)service.rope=[];
    if(!d.connected)unplug();else{d.carrying=d.transfer=null}
  }
  function parkLift(){
    car.x=stop==='overlook'?station.endX:station.startX;
    car.z=car.goal=stop==='overlook'?station.end:station.start;
    car.elapsed=car.dwell=car.idle=0;car.armed=true;car.passenger=false;
    lift.h=lift.goal=lift.low;lift.dwell=lift.idle=0;lift.armed=true;serviceDoors(null,d.connected);alignCarrier()}
  d.clear=()=>{atStation=false;d.club.restore(false);d.summitAscent?.restart();d.buttonPress=null;d.salvage.restore();equipped='pulse';canyonIntro=landComplete=surfTee=robotopiaCap=false;shopGreeted=false;healthUpgrade=false;terraceGreeted=regenAvailable=healthRegen=false;yard?.start();restoreCoins(0);evac.restore(null);freshEntry=true;openingComplete=false;palm.raft=null;palm.clear.cancel();palm.queue.reset();resetWorksCue();d.canyon.restore(false);canopyReset();chuteWave.restore();d.roster.clear();works.restore();stop='entry';d.pumps=0;unplug();cell.installed=false;batteryHome();restoreRelay(0);staffReset();d.notice=d.zap=0;d.sliding=d.washing=d.zapping=d.transit=null;settle(0);parkLift();parkSave.save()};
  d.placeTestStart=p=>{
    const [,,position,yaw=0]=starts[testing];
    if(testing==='club')Object.assign(p,d.club.point(0,3.3),{y:PLAZA});
    if(position){const [x,y,z]=position;Object.assign(p,{x:origin+x,y,z})}
    return yaw;
  };
  let shelterEscape=null;
  d.reset=function(p,active,clubRetry=false){
    shelterEscape=null;
    if(flights.length)settleCoins();
    shop.arcade.reset(clubRetry);
    d.buttonPress=null;
    d.canyon.resetLocation();d.canyon.gallery?.reset();d.salvage.reset();
    d.mine.reset(active&&atStation&&stop==='canyon'&&!clubRetry);
    evac.restore(evac.mask,bruiser.retryPending,bruiser.cleanup?bruiser.remaining:0,evac.groups,3);
    lastBatteryIsland=null;
    palm.raft=null;palm.clear.cancel();palm.queue.reset();palm.dispatch?.reset();works.release();
    if(d.roster.fell)d.roster.recover(stop);
    d.roster.fell=false;chuteWave.settle();
    this.active=active;d.pumps=Math.min(d.pumps,2);settle(d.pumps?d.level:0);resetWorksCue(worksCue.pending);d.notice=d.zap=0;d.sliding=d.washing=d.zapping=d.transit=null;reelIn();parkLift();
    d.opening=null;
    if(active){
      Object.assign(p,d.mine.station?d.mine.spawn:spawns[stop]);
      if(clubRetry)Object.assign(p,d.club.point(0,d.club.checkpointV),{y:d.club.floor,face:d.club.site.angle+Math.PI});
      // Shut only while the lesson is unfinished. A cleared yard never replays the swing.
      tutorial?.gate.settle(!!yard?.clear||!yard?.present&&openingComplete);
      if(yard?.active&&stop==='entry'){
        yard.reset();
        Object.assign(p,yard.entered?{x:origin,y:8,z:130}:tutorial.spawn);
      }else if(testing==='entrance'&&!openingComplete&&stop==='entry'){
        d.opening={armed:true,age:0,weight:0};
      }else if((freshEntry||yard?.clear)&&!openingComplete&&!testing&&stop==='entry'){
        p.z=86;
        d.opening={armed:true,age:0,weight:0};
      }
      freshEntry=false;
    }
  };
  // Only Palm River starts at the player's request.
  d.pump=n=>{
    if(n!==1||d.pumps!==0)return false;
    if(!valves[0].ready){
      d.notice=2;d.message=d.connected?'Gondola offline':'Lift disconnected';return false;
    }
    d.pumps=1;resetWorksCue(parkSave.checkpointRun);d.notice=3;d.message='Pump 1 on · Slide running · Gap part-filling';
    palm.clear.start();palm.queue?.stage();palm.lockGates();
    globalThis.sound?.('heart');parkSave.save();return true;
  };
  function useValve(p){
    const v=valves.find(v=>Math.hypot(p.x-v.x,p.z-v.z)<2.4&&Math.abs(p.y-v.y)<1.2);
    if(v&&!v.on)d.pump(v.n);
  }
  // Use (E, Triangle, touch) on the four campaign switches. Each trigger is the function Spin and
  // Pulse already call, so prerequisites, messages, saves and sounds have one owner. face/height
  // locate the button in front of the switch point, range is the original Spin range, and
  // near/far is how close his body may stand to the button (the staff housing is wider).
  const REACH=2.5,RECOVER=.36,HANDLES=[
    {label:'Start Pump 1',at:valves[0],yaw:()=>valves[0].yaw,face:.235,height:.864,range:2.4,near:.52,far:.62,
      ready:()=>valves[0].ready,on:()=>valves[0].on,trigger:()=>d.pump(1)},
    {label:'Press the staff switch',at:staff.switch,yaw:()=>0,face:.235,height:.864,range:2.35,near:.96,far:.98,
      ready:()=>staff.switch.ready,on:()=>staff.open,trigger:at=>spinSwitch(at)},
    {label:'Open the gate',get at(){return d.canyon.switch},yaw:()=>Math.PI/2,face:1.184,height:1.676,range:2.65,near:.54,far:.62,rocker:1.18,
      ready:()=>true,on:()=>d.canyon.open,trigger:at=>d.canyon.spin(at)},
    // Face point, already at the rim. No blind instant-use fallback through the cabinet.
    {label:'Press the coolant switch',at:works.button,yaw:()=>0,face:0,height:works.button.height,range:0,near:.55,far:.61,canUse:works.canPress,
      ready:()=>works.cleared&&d.turbineOn,on:()=>works.online,trigger:at=>works.spin(at,true)}
  ];
  const spot=h=>({x:h.at.x,y:h.y??h.at.y,z:h.at.z,vy:0});
  function useSwitch(p){
    let best=null,gap=Infinity;
    for(const h of HANDLES){
      if(h.canUse&&!h.canUse(p))continue;
      const at=spot(h),r=Math.hypot(p.x-at.x,p.z-at.z);
      if(r<gap&&!h.on()&&Math.abs(p.y-at.y)<1.2&&r<h.face+REACH+h.range){best=h;gap=r}
    }
    // No clean reach (behind or beside the housing, hands full, on a ring, something in the
    // way) but inside the original range: activate at once, as Spin would.
    if(best&&!reachButton(p,best)&&gap<best.range)best.trigger(spot(best));
  }
  d.buttonPress=null;
  function reachButton(p,h){
    const at=spot(h),yaw=h.yaw(),fx=Math.sin(yaw),fz=Math.cos(yaw);
    if(d.carrying||d.transfer||d.sliding||d.transit||palm.raft?.mounted||d.spares?.rider||Math.abs(p.y-at.y)>.1)return false;
    const x=at.x+h.face*fx,z=at.z+h.face*fz,dx=p.x-x,dz=p.z-z;
    const ahead=dx*fx+dz*fz,side=dx*fz-dz*fx;
    // In front of the housing. A tall rocker overhangs its base, so he may start under it.
    if(ahead<(h.rocker?-.35:.2)||Math.hypot(dx,dz)>REACH)return false;
    // Keep his own angle where possible, clear of an open door. A slight step to his left
    // puts the right shoulder behind the button.
    const a=yaw+Math.max(-.45,Math.min(.5,Math.atan2(side,Math.max(.3,ahead))));
    const r=Math.max(h.near,Math.min(h.far,Math.hypot(side,Math.max(0,ahead))));
    const stand={x:x+r*Math.sin(a)-.06*Math.cos(a),y:p.y,z:z+r*Math.cos(a)+.06*Math.sin(a)};
    if(!d.cableReach(p,stand))return false;
    const approach=Math.hypot(stand.x-p.x,stand.z-p.z);
    const contact=Math.max(h.rocker?.18:.13,Math.min(.28,.05+approach/8.5));
    p.face=a+Math.PI;
    d.buttonPress={handle:h,target:h.at,button:{x,y:at.y+h.height,z,yaw},rocker:h.rocker||0,stand,approach,
      pace:approach/(contact-.03),contact,age:0,since:0,fired:false,live:h.ready(),
      // Pose only: a hop up to a tall rocker, a lunge across a wide housing.
      lift:Math.max(0,h.height-1.02),lunge:Math.max(0,r-.6)};
    return true;
  }
  function firePress(b){
    if(b.fired)return;
    b.fired=true;b.approach=0;b.live=b.handle.ready();
    if(!b.handle.on())b.handle.trigger(spot(b.handle));
  }
  // A spin, jump or slide takes over at once. The accepted press still counts, exactly once.
  d.finishPress=()=>{const b=d.buttonPress;d.buttonPress=null;if(b)firePress(b)};
  function stepPress(p,dt,grounded){
    const b=d.buttonPress;
    if(!b)return;
    if(b.fired){if((b.since+=dt)>=RECOVER)d.buttonPress=null;return}
    // Knocked off his feet or carried away before contact: nothing was pressed.
    if(!grounded||Math.hypot(p.x-b.button.x,p.z-b.button.z)>REACH+.3){d.buttonPress=null;return}
    const dx=b.stand.x-p.x,dz=b.stand.z-p.z,left=Math.hypot(dx,dz),step=Math.min(left,b.pace*dt);
    if(left>1e-4){p.x+=dx/left*step;p.z+=dz/left*step}
    b.approach=left-step;b.age+=dt;
    if(b.age>=b.contact-1e-6)firePress(b);
  }
  const near=(p,o,r)=>Math.hypot(p.x-o.x,p.z-o.z)<r&&Math.abs(p.y-o.y)<1.2;
  // E: the shared supply first (take the cable, plug it in, or let it reel back), then
  // the pump valves.
  d.interact=p=>{
    if(d.toss||d.damageDrop||works.shot||d.buttonPress&&!d.buttonPress.fired)return;
    if(works.interact(p)||serviceInteract(p))return;
    // The gondola battery first: seat or set it down while held, or pick it up.
    if(relayInteract(p)||d.carrying==='battery'&&Math.abs(p.y-22)>.05)return;
    const footing=Math.abs(p.y-22)<.05||!d.carrying&&Math.abs(p.y-casePlinth.h)<.05&&d.aboard(p,casePlinth);
    if(relay.stage===4&&footing&&(d.carrying==='battery'||!cell.installed&&!d.carrying&&Math.hypot(p.x-cell.battery.x,p.z-cell.battery.z)<1.96&&Math.abs(p.y-cell.battery.y)<.55)){
      const seated=cell.installed,wasCarryingBattery=d.carrying==='battery';
      if(!wasCarryingBattery&&!cellInReach(p)){
        if(!d.transfer){d.notice=1.6;d.message=relay.open<1?'Case opening…':'Case open'}
        return;
      }
      const fromCase=!wasCarryingBattery&&cellInCase();
      cell.interact(p);
      // Lift it out over the sill: step up to the plinth, never through it.
      if(fromCase&&d.transfer?.kind==='grab'){
        const run=Math.cos(p.face),gap=reeds.pedestal.z-1.1-p.z;
        d.transfer.approach=Math.max(0,Math.min(d.transfer.approach,run>.05?gap/run:0));
      }
      if(!wasCarryingBattery&&d.carrying==='battery')lastBatteryIsland=null;
      if(cell.installed&&!seated){d.notice=3;d.message='Battery seated · Gondola powered';parkSave.save()}
      return;
    }
    const was=[d.carrying,d.connected,d.notice,d.transfer];
    supplyInteract(p);
    if(d.carrying===was[0]&&d.connected===was[1]&&d.notice===was[2]&&d.transfer===was[3])useSwitch(p);
  };
  // Power and the save wait for the pins to seat at the end of the plug-in animation.
  d.onSeat=()=>{d.notice=3;d.message='Cable plugged in · Lift powered';parkSave.save()};
  d.spin=p=>{if(!d.canyon.spin(p)&&!works.spin(p)&&!spinSwitch(p))useValve(p)};
  {
    const raftLimit=d.limitCable;
    d.limitCable=(p,dt)=>works.held?works.held.limitCable(p,dt):d.plugFrom==='staff'?service.limitCable(p,dt):(u=>u?u.limitCable(p,dt):raftLimit(p,dt))(leads.find(u=>u.ownsPlug()));
  }
  const inside=(w,p)=>(w.contains?w.contains(p.x,p.z):Math.abs(p.x-w.x)<=w.w/2&&Math.abs(p.z-w.z)<=w.d/2)&&p.y>=w.h-.001;
  const mix=(a,b,t)=>a+(b-a)*t;
  const ch=hillside.chute;
  const crossingWater={
    x:origin+(ch.flat.x0+ch.flat.x1)/2,z:(ch.z0+ch.z1)/2,
    w:ch.flat.x1-ch.flat.x0,d:ch.z1-ch.z0,h:hillside.chuteBed.h,surface:ch.surface,
    floorAt:()=>ch.rollerBed.top,solidBed:'raftRollers'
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
    // Never recover through the rock.
    const side=reeds.side(p.x,p.z);
    let best={x,z:edge+1.15},gap=side?Infinity:Math.hypot(x-p.x,edge-p.z);
    for(const s of dry){
      if(reeds.side(s.x,s.z)!==side)continue;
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
    const b=relay.stage===0?slot.battery:cell.battery,h=t.target,low=reeds.water.surface-.77;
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
  function batteryRecovery(){
    const home=relay.stage===0?reeds.seed:reeds.pedestal;
    const island=lastBatteryIsland;
    if(!island||island===(relay.stage===0?reeds.isle:dry[0]))return home;
    return islandRest.get(island)||{x:island.x,y:pondTop(island.x,island.z),z:island.z};
  }
  d.dropOnDamage=(p,ground)=>{
    if(d.carrying==='plug'){
      const lead=works.held||(d.plugFrom==='staff'?service:leads.find(u=>u.ownsPlug())||d);
      if(lead.connected||!lead.ownsPlug())return;
      d.transfer=null;d.queuePlug=false;
      const water=d.waterAt(p);
      lead.dropCable(p,!!water&&water.surface>p.y+.05);
    }else if(d.carrying==='battery'){
      const supply=slot.carrying?slot:cell;
      if(supply.installed)return;
      const dryLanding=Math.abs(ground-22)<.05;
      const target=dryLanding?{x:p.x,y:ground,z:p.z}:batteryRecovery();
      Object.assign(supply.battery,target);
      if(dryLanding){
        const height=Math.max(.22,p.y+.26-ground);
        supply.battery.y+=height;
        d.damageDrop={battery:supply.battery,floor:ground,height,age:0};
      }
      d.transfer=null;d.queuePlug=false;
      supply.carrying=null;
    }
  };
  function zap(p,dt){
    if(!d.zapping){
      d.zapping={t:0,x:p.x,y:p.y,z:p.z,to:closestDry(p)};
      // Back to the last isle it was carried across, on clear ground.
      const target=batteryRecovery();
      d.toss={x:p.x,y:p.y+.32,z:p.z,age:0,target};
      d.plugFrom=d.carrying=d.transfer=null;d.notice=2.3;d.message='Zap! Battery returning';
      globalThis.sound?.('splash');
    }
    const z=d.zapping;
    if(z.t<.18&&z.t+dt>=.18)globalThis.sound?.('zap');
    z.t+=dt;tossBattery(dt);
    const u=clamp((z.t-.18)/.72);
    p.x=mix(z.x,z.to.x,ease(u));p.z=mix(z.z,z.to.z,ease(u));
    p.y=mix(z.y,Math.max(hillside.terrace.h,pondTop(z.to.x,z.to.z)),u)+2.55*4*u*(1-u);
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
        car.goal=car.z===start?end:start;car.armed=false;globalThis.sound?.('gondola');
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
    for(let k=0;k<=17;k++){const f=k/17,a=(-90-765*f)*Math.PI/180;A(-62+7.48123078755*Math.cos(a),-92+7.48123078755*Math.sin(a),39.4-23.65*f,k===17?'t':'o')}
    // Down into the reed-pool block: a lit tunnel under Battery Pond's floor and the gondola terrace, out of the west face.
    A(-74,-91,13.68,'t');A(-84,-85,12.76,'t');A(-94,-80.5,12.39,'t');A(-103,-76,12.3,'t');A(-111,-70,12.2,'t');A(-117,-62,12.4,'t');A(-123,-54,12.8,'t');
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
  // Only the wide terraces shift the slide start.
  const lay=globalThis.summitLayoutPilot?.(d,LA)??null,shift=lay?.shift??0;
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
      const begin=281.45+shift,finish=337.5+shift;
      const ramp=x=>{const t=clamp(x);return t*t*t*(10+t*(6*t-15))};
      // Integrate a smoothstep rate over each end fifth. Both rate
      // and acceleration vanish at the level ends and the 40° crown.
      const shoulder=x=>{
        const t=clamp(x),u=5*Math.min(t,1-t);
        if(u>=1)return (t-.1)/.8;
        const f=.25*u*u*u*(1-.5*u);
        return t>.5 ? 1-f : f;
      };
      o.rollAt=s=>-40*Math.PI/180*shoulder((s-begin)/(308.75+shift-begin))*shoulder((finish-s)/(finish-(312.55+shift)));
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
      sh.orangeShell=true;sh.footprintBox=true;return sh});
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
    // Build pressure through the west jump pair and banked turn.
    // Ease off over the last two coin rows to allow a turn into the bowl.
    orange.pressure=(P,s)=>{
      for(const [a,b,rise,fall,power] of P.jetRuns)if(s>=a&&s<=b){
        return power*ease((s-a)/rise)*ease((b-s)/fall);
      }
      return 0;
    };
    // Only the open climb from the Palm River tube to the flyover.
    // Its spline stations follow the inlet across Summit start layouts.
    const [westStart,westEnd]=orange.spans.find(([,,tag])=>tag==='b');
    orange.accel=(P,s,v)=>{const q0=P.path(Math.max(0,s-.5)/P.length),q1=P.path(Math.min(P.length,s+.5)/P.length);
      const dy=(q1.y-q0.y)/Math.max(.01,Math.hypot(q1.x-q0.x,q1.y-q0.y,q1.z-q0.z));
      const down=clamp(-dy/.25);
      // Ease thrust back early, then let it build again towards the crest.
      // The ports and rider still respond to the full water pressure.
      const thrust=P===orange?1-.38*ease((s-westStart)/8)*ease((westEnd-s)/(westEnd-westStart)):1;
      const drive=-(G+6*down*down*(3-2*down))*dy+JET*orange.pressure(P,s)*thrust;
      const accel=drive-MU-K*v*v;
      return accel>0?accel*clamp((VMAX-v)/3):accel};
    orange.clampV=v=>Math.max(VMIN,Math.min(VMAX,v));
    orange.bowl=bowl;
    orange.bowlInlet=true;
    orange.bowlCut=Math.round((1-13/orange.length)*(orange.track.length-1));
    orange.next.bowlFloor=bowl;
    orange.next.bowlCut=Math.round(9/orange.next.length*(orange.next.track.length-1));
    orange.next.outletCamera=()=>bowl.after(d.sliding.s,orange.next);
    // Joel's map, projected onto the bed in metres. Keep the enclosure
    // and escape landmarks in spans. Measure A back from its fixed inlet
    // so changing the Summit approach never moves the west run.
    // [start, end, ease in, ease out, peak pressure]
    const B=orange.next;
    orange.jetRuns=[[orange.length-223.85,orange.length-38.25,112,54,.82]];
    B.jetRuns=[[B.bowlCut*B.length/(B.track.length-1),111,24,14,.82],[187.35,206.9,3,3,1]];
    // The launch lip fires the rider south-west onto the Canyon pad centre: elevation from the lip's tangent (at least
    // 28 degrees), speed solved with the game's own air gravity (softened apex, firmer fall).
    const a=B.path(1-2/B.length),b=B.path(1),hx=b.x-a.x,hz=b.z-a.z,hl=Math.hypot(hx,hz);
    const pad={x:origin-58,z:63,y:9.5},el=Math.max(28*Math.PI/180,Math.atan2(b.y-a.y,hl));
    const fly=(v)=>{const sm=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};let y=b.y,vy=v*Math.sin(el),t=0;const dt=1/120;
      while(t<8){const apex=1-sm(Math.abs(vy)/2.3),falling=sm(-vy/6);vy-=21*(1-.34*apex+.28*falling)*dt;y+=vy*dt;t+=dt;if(vy<0&&y<=pad.y)break}return {d:v*Math.cos(el)*t,t}};
    const dist=Math.hypot(pad.x-b.x,pad.z-b.z);let lo=5,hi=80;for(let k=0;k<50;k++){const m=(lo+hi)/2;if(fly(m).d<dist)lo=m;else hi=m}
    const v=(lo+hi)/2,dx=(pad.x-b.x)/dist,dz=(pad.z-b.z)/dist;
    orange.launch={vx:v*Math.cos(el)*dx,vy:v*Math.sin(el),vz:v*Math.cos(el)*dz,t:fly(v).t,aim:Math.acos(Math.max(-1,Math.min(1,(hx*dx+hz*dz)/hl)))};
    orange.current=()=>{const r=d.sliding;return !r?.orange?null:r.leg==='a'?orange:r.leg==='b'?orange.next:bowl};
  }
  // Stable save bits 22..51. Stations are metres along the same two splines
  // as the seat, never Euclidean proximity across neighbouring coils.
  const summitCoins=orange.coins=[];
  function line(course,start,lane,high=false){
    const offset=-lane*1.03;
    for(let i=0;i<(high?1:3);i++){
      const s=start+i*3.6,q=course.path(s/course.length);
      const coin={park:true,summit:course.leg,s,lane,high,face:q.face,
        x:q.x+Math.cos(q.face)*offset,z:q.z-Math.sin(q.face)*offset,
        y:q.y+.26*q.bank*offset+(high?1.96:.74)};
      summitCoins.push(coin);d.tokens.push(coin);
    }
  }
  // Preserve the original bit order, even where lines now cross in time.
  // A pair of staggered high targets shares the long open west straight.
  line(orange,7,0);line(orange,19.7,0,true);
  line(orange,154+shift,-1);line(orange,198+shift,1);line(orange,259+shift,.36,true);
  line(orange,354+shift,-1);line(orange,393+shift,0);
  line(orange,241+shift,1);line(orange,269+shift,-.36,true);line(orange,429+shift,-1);
  line(orange.next,125,1);line(orange.next,179,0);
  // Permanent coinIds are save keys. Keep the original 52 mask slots above intact.
  // Local [key,x,z,support height]. Only the dry shoulders of the changing basins.
  function parkTrail(zone,points){
    for(const [key,x,z,h=PLAZA] of points)
      d.tokens.push({coinId:'sh.'+zone+'.'+key,park:true,x:origin+x,y:h+.86,z,taken:false});
  }
  parkTrail('basin',[
    ['welcome',0,16],['curve',-4,13],['west',-7,9],['turn',-10,5],
    ['paving',-16,2],['bend',-23,1],['runout',-31,1],['shops',-39,1],
    ['arcade',-17,-8],['window',-23,-13],['counter',-29,-16],
    ['spray',9,23],['south',13,31],['lift',17,39]
  ]);
  parkTrail('wave',[
    ['beach',17,0],['shore',21,0,7.74],['wash',25,0,7.14],
    ['north',21,-7,7.34],['cove',21,-12,7.08],
    ['south',25,9,7.64],['lip',30,13,7.12],['promenade',35,18]
  ]);
  parkTrail('palm',[
    ['mouth',-44,1],['arc',-54,1],['walk',-61,1],['fork',-68,1],
    ['court',-70,-6],['lane',-70,-13],['deck',-70,-20],
    ['east',-61,-25],['stairs',-59,-36.6],['aisle',-60,-47],
    ['tables',-69,-50],['west',-78,-50],
    ['staff',-82,1],['trail',-91,1],['meadow',-110,-24,12],['rafts',-116,-24,12]
  ]);
  parkTrail('pond',[
    ['terrace',-111,-55,22],['arch',-110.6,-63,22],['isle',-108.7,-67,22],
    ['bend',-108.6,-75.6,22.19],['hop',-113.85,-82.85,22],['west',-117,-86.8,22],
    ['skip',-113.6,-95,22],['north',-106.8,-101.9,22],
    ['middle',-77.5,-76.2,22.3],['shoal',-52.49,-73.86,22.55],['east',-44.7,-85.34,22]
  ]);
  parkTrail('works',[
    ['approach',26,24],['front',33,25],['entry',40,25],['tunnel',49,25],
    ['elbow',56,25],['south',59,31],['turn',59,38],['hall',64,43],
    ['gallery',141,24,20],['deck',135,24,20],['rail',129,24,20]
  ]);
  parkTrail('canopy',[
    ['apron',54,-37,21.5],['west',62.54,-30.42,23.6],['crown',67.29,-29.92,24.4],
    ['east',72.04,-29.42,23.8],['cross',96.42,-102.01,23],['rise',99.34,-107.34,23.2],
    ['gate',113,-111.5,22.03],['span',118,-111.5,22.59],['far',123,-111.5,22.03],
    ['bend',184.15,-81.35,22.2],['rim',187.55,-86.21,22],
    ['south',187.05,-48.66,22],['loop',188.85,-43.11,22.3],['return',190.19,-38.94,21.8]
  ]);
  parkTrail('bank',[
    ['gap',0,-24],['ladder',0,-31],['edge',0,-37],
    ['landing',8,-68,BANK],['walk',6,-73,BANK],['wheel',4,-78,BANK],
    ['lookout',-9,-69,BANK],['west',-15,-69,BANK]
  ]);
  parkTrail('summit',[
    ['first',-23,-98,31],['line',-16,-98,31],['cross',-9,-98,31],
    ['east',0,-98,31],['turn',9,-98,31],
    ['race',14,-118,36.5],['far',-32,-120,36.5],
    ['upper',-28,-144,42.4],['corner',-22,-142.5,42.4],['last',-14,-142.5,42.4]
  ]);
  validateCoinIds();
  coinTotal();

  // Slide jumps. Anywhere on the ride up to the last ten metres, which
  // belong to the scripted launch.
  const exitLeg=orange.next,lastJump=exitLeg.length-10;
  orange.jump=()=>{
    const r=d.sliding;
    if(!r?.orange||r.daze||r.leg==='b'&&r.s>=lastJump)return false;
    // Keep a press made just before touchdown for the end of the landing.
    if(r.hop){r.queued=.22;return false}
    r.queued=0;
    r.hop={age:0,vy:9.75,held:true};
    return true;
  };
  // The helmet's bounding circle in the airborne pose, measured from the seat.
  const helmet={y:.855,r:.31};
  // Roof above the seat through the bowl's outlet, [metres past the mouth, height].
  const outletRoof=[[-.8,1.95],[.2,1.84],[1.2,1.77],[2.2,1.82],[3.2,1.93],[5.2,2.14],[7.2,2.3],[10.2,2.42],[13.2,2.36],[17.2,2.36],[20.2,2.43],[23.7,2.52]];
  function roofAt(x){
    if(x<outletRoof[0][0])return Infinity;
    for(let i=1;i<outletRoof.length;i++){
      const [a,h]=outletRoof[i-1],[b,k]=outletRoof[i];
      if(x<=b)return mix(h,k,(x-a)/(b-a));
    }
    return outletRoof.at(-1)[1];
  }
  // Highest lift that keeps the helmet inside the real section at this
  // station and lean. Tubes and nets are round, so leaning costs height.
  orange.headroom=(leg,s,lane)=>{
    if(leg==='bowl'||leg==='throat')return roofAt(s)-helmet.y-helmet.r-.02;
    let centre,radius,seat=0;
    if(leg==='b'){
      if(s>=57)return Infinity;
      radius=1.88;centre=mix(2.5,3.05,ease(clamp(s/9)))-radius;
    }else{
      const tag=orange.tagAt(s);
      if(tag!=='t'&&tag!=='u'&&tag!=='n')return Infinity;
      radius=2.3;centre=.8;
      // Crossfall raises or lowers the seat inside the round section. The
      // rolled run also seats the boots a little up the wall.
      seat=-1.1*lane*.26*orange.path(s/orange.length).bank+(tag==="u"?.04:0);
    }
    const x=1.1*Math.abs(lane)+.06*Math.abs(lane)**3,r=radius-helmet.r;
    return centre+Math.sqrt(Math.max(0,r*r-x*x))-helmet.y-seat;
  };
  // Lips met from the open flume.
  const tubeLips=orange.spans.filter(([,,tag],i,all)=>'tu'.includes(tag)&&all[i-1]?.[2]==='o').map(([s])=>s);
  // Gravity that brings this hop under the next lip, or back onto the water
  // before the launch. Zero or less whenever nothing is close ahead.
  function settleHop(r,distance,lift,vy){
    let gap,height=0;
    if(r.leg==='b')gap=exitLeg.length-2-r.s;
    else if(r.leg==='bowl'){gap=-.8-distance;height=1.77-helmet.y-helmet.r-.05}
    else if(r.leg==='a'){
      const mouth=tubeLips.find(m=>m>r.s);
      if(mouth===undefined)return 0;
      gap=mouth-r.s;height=orange.headroom('a',mouth+.01,r.lane)-.04;
    }else return 0;
    const time=gap/Math.max(1,r.v);
    return time>0&&time<1?2*(lift-height+vy*time)/(time*time):0;
  }
  // One clock for every leg. Lift is measured from the seat. Speed, station
  // and steering never change. In the bowl, distance is metres past the
  // outlet mouth.
  orange.fly=(r,dt,held,distance=r.s)=>{
    r.prevLift=r.lift??=0;
    r.queued=Math.max(0,(r.queued||0)-dt);
    r.daze=Math.max(0,(r.daze||0)-dt);
    if(!r.hop&&r.queued)orange.jump();
    const hop=r.hop;
    if(!hop)return;
    hop.age+=dt;
    hop.held&&=held;
    if(hop.landed){
      if(hop.age-hop.landed>=.14)r.hop=null;
      return;
    }
    if(hop.age<=.08)return;
    const h=Math.min(dt,hop.age-.08);
    // Holding stretches the rise, then softens the fall until release.
    const natural=hop.held?(hop.vy<0?36:hop.age<.34?26:42):42;
    const gravity=Math.max(natural,settleHop(r,distance,r.prevLift,hop.vy));
    r.lift=Math.max(0,r.prevLift+(hop.vy-.5*gravity*h)*h);
    hop.vy-=gravity*h;
    const room=Math.max(0,orange.headroom(r.leg,distance,r.lane));
    if(r.lift>room){
      r.lift=room;
      // A brush at the top of the arc just slides along the roof.
      if(hop.vy>1.2&&!hop.bumped){hop.bumped=hop.age;hop.vy=-1.6;hop.held=false}
      else hop.vy=Math.min(0,hop.vy);
    }
    if(!r.lift){
      hop.landed=hop.age;
      if(hop.bumped)r.daze=.8;
    }
  };
  // The water can be running before the fight. Use the actual exit lock
  // for both the park status board and admission to the wide course.
  orange.canBoard=()=>lay?d.summitAscent?.locked===false:orange.ready();
  if(lay)orange.summit=lay.build(bed,platforms);
  else{
    // Original two-flight geometry for isolated replay and outfit runners.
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
  const canyonStart=platforms.length;
  canyonGateway(d,bed,shaped,CZ,polygonBands);
  // One authored asset, three frames: the original row, the miners' supply
  // beside the drift, and the barber and stables across the street. Sizes
  // below stay in the modeller's units. K and V are its enlargement.
  {
    const K=1.4,V=1.5,y=d.orange.pad.h,solids=[];
    const row=[-66.7,41.5,0],supply=[-86.3,42.4,Math.PI/6],street=[-85.75,66.1,136.4*Math.PI/180];
    // Side offset, distance out from the front wall, width, depth, underside
    // and top. An optional profile follows the roof in the same units.
    function solid([x,z,yaw],a,b,w,l,base,h,profile,round){
      const c=Math.cos(yaw),s=Math.sin(yaw),X=x+K*(a*c+b*s),Z=z+K*(b*c-a*s),W=w*K,L=l*K;
      // Match the .16 m contact margin of the unrotated boxes.
      const near=(u,v)=>round?Math.hypot(u-X,v-Z)<W/2:Math.abs((u-X)*c-(v-Z)*s)<W/2+.16&&Math.abs((u-X)*s+(v-Z)*c)<L/2+.16;
      const e=round?0:.32;
      const p=yaw||round?boundedTerrainShape(X,Z,(W+e)*Math.abs(c)+(L+e)*Math.abs(s),(W+e)*Math.abs(s)+(L+e)*Math.abs(c),
        y+V*h,'canyon',near,V*(h-base)):bed(X,Z,W,L,y+V*h,'canyon',V*(h-base));
      p.camera=true;solids.push(p);
      if(base>0){p.riverPart=true;p.base=y+V*base}
      if(profile)p.topAt=(u,v)=>{
        const dx=(u-d.origin-x)/K,dz=(v-z)/K;
        return Math.min(p.h,y+V*profile(dx*c-dz*s-a,dx*s+dz*c));
      };
      return p;
    }
    const deck=(f,a,b,w,l)=>{const p=solid(f,a,b,w,l,-.16,.133);p.timberStair=true;p.topAt=()=>p.h;return p};
    const post=(f,...at)=>at.map(a=>solid(f,a,2.346,.303,.303,0,3.17));
    // Symmetric crest given as [half-width, height] from the ridge out.
    const crest=line=>a=>{
      const r=Math.abs(a);
      for(let i=1;i<line.length;i++){
        const [u,h]=line[i-1],[v,k]=line[i];
        if(r<=v)return v===u?h:h+(k-h)*(r-u)/(v-u);
      }
      return line.at(-1)[1];
    };
    const shed=(_,b)=>3.85-.245*b;

    const walk=deck(row,0,1.23,20,2.9);
    const fronts=[solid(row,-7,-1.63,6,3.54,-.16,4.96),
      solid(row,0,-1.63,8,3.54,-.16,7.26,(_,b)=>7.24+.168*Math.min(0,b)),
      solid(row,7,-1.63,6,3.54,-.16,5.93,a=>5.93-.43*Math.abs(a))];
    const ell=solid(row,0,-4.06,6.1,1.36,-.16,4.72,(_,b)=>4.72+.444*(b+3.2));
    const flue=solid(row,2.1,-4.05,.36,.36,4.2,8.5,null,true);
    const tank=solid(row,-7.158,-1.769,3.36,3.36,4.96,10.614,(a,b)=>10.614-.49*Math.hypot(a,b+1.769),true);
    const crown=solid(row,0,.065,8,.54,7.14,9.1,a=>{
      const r=Math.abs(a);
      return r<=2?8.32+.76*Math.sqrt(1-r*r/4):r<2.24?8.27:r<3.3?8.03:r<3.56?7.78:7.49;
    });
    const hat=solid(row,-7,.07,6,.49,4.94,5.83,a=>Math.abs(a)<2.19?5.83:Math.abs(a)<2.7?5.46:5.13);
    const porch=solid(row,0,1.24,8,2.72,3.06,3.48);
    const wings=[-7,7].map(a=>solid(row,a,1.237,6,2.674,2.97,3.86,shed));
    const cases=[-6.191,6.191].map(a=>solid(row,a,.232,3.88,.47,0,3.09));
    const posts=post(row,-9.827,-8.117,-4,-1.42,1.42,4,8.117,9.827);
    const rail=solid(row,0,2.35,8,.19,3.48,4.46);
    const miners={walk:deck(supply,0,1.17,5.7,2.94),
      front:solid(supply,0,-1.635,5.74,3.55,-.16,6.92,(_,b)=>6.92+.123*Math.min(0,b+.1)),
      crown:solid(supply,0,.09,5.76,.6,6.3,9.05,crest([[0,9.05],[1,8.67],[1.18,8.25],[2.3,7.67],[2.42,7.41],[2.88,7.41]])),
      oriel:solid(supply,0,.38,2.66,.9,3.9,6.43,(_,b)=>6.42-.43*(b+.03)),
      wing:solid(supply,0,1.237,5.8,2.674,2.97,3.86,shed),
      case:solid(supply,.86,.232,3.7,.47,0,3.09),
      posts:post(supply,-2.68,-.86,2.68),
      barrels:[solid(supply,-2.38,.42,.6,.6,0,.93,null,true),solid(supply,2.45,.62,.63,.63,0,.98,null,true)]};

    const A=-3.035,B=2.32;
    const barber={walk:deck(street,A,1.17,4.64,2.94),
      front:solid(street,A,-1.635,4.68,3.55,-.16,5.12,(_,b)=>5.12+.11*Math.min(0,b+.1)),
      crown:solid(street,A,.09,4.68,.6,4.55,7.05,a=>{
        const r=Math.abs(a);return r<1.87?6.07+.98*Math.sqrt(1-r*r/3.4969):r<1.95?6.07:5.77;
      }),
      wing:solid(street,A,1.237,4.74,2.674,2.97,3.86,shed),
      posts:post(street,A-2.17,A-.45,A+2.17),
      poles:[A-.31,A+2.14].map(a=>solid(street,a,.36,.33,.33,.95,2.65,null,true))};
    const gambrel=a=>{const r=Math.abs(a);return r<2.22?7.16-.527*r:5.95-1.94*(r-2.22)};
    const stables={walk:deck(street,B,.62,6.07,1.84),
      front:solid(street,B,-1.75,6.09,3.3,-.16,7.16,gambrel),
      roof:solid(street,B,-1.7,6.47,3.85,3.75,7.16,gambrel),
      cupola:solid(street,B,-1.75,1.2,1.2,6.9,8.72,(a,b)=>8.72-Math.max(Math.abs(a),Math.abs(b+1.75))),
      hoist:solid(street,B,.6,.24,1.26,6,6.53),
      rail:solid(street,B-2.135,1.3,1.18,.15,0,1.28),
      trough:solid(street,B+2.2,1.05,1.36,.62,0,.78)};
    d.canyon.town={x:row[0],z:row[1],y,K,V,solids,walk,fronts,ell,flue,tank,crown,hat,porch,wings,cases,posts,rail,miners,barber,stables};
  }
  globalThis.CanyonRail.install(d,bed);
  globalThis.CanyonGallery?.install(d,boundedTerrainShape);
  const arrivalPad=orange.pad,gate=d.canyon;
  // Use the actual surface footprints for the score, including any installed
  // town, shop or gallery roofs beyond the pad. Below a surface its footprint
  // alone cannot claim the adjacent hillside or the underground route.
  const canyonSurfaces=[arrivalPad,...platforms.slice(canyonStart).filter(b=>b!==gate.path&&b!==d.mine.platform)];
  const above=(p,b)=>!b.broken&&onFootprint(p,b)&&p.y>=(b.topAt?.(p.x,p.z)??b.h)-.05;
  gate.musicAt=p=>{
    // Keep the existing rail and Ore Exchange score handoffs.
    if(d.mine.run||d.mine.station)return gate.inside;
    const x=p.x-origin,u=gate.along(x,p.z);
    return u>gate.hinge&&Math.abs(gate.across(x,p.z))<gate.half&&above(p,gate.path)||
      canyonSurfaces.some(b=>above(p,b));
  };
  spawns.canyon={x:arrivalPad.x,y:arrivalPad.h,z:arrivalPad.z,
    face:d.canyon.arrivalYaw};
  // Trail-level turf meets the upper meadow toe and stops inside the Canyon ridge.
  const lawnEdge=[[-164,12],[-150,12],[-150,17],[-110,17],[-110,5],[-52,5],[-52,26],[-49,26],
    ...d.canyon.north.slice(0,12).reverse().map(([x,z])=>[x,z])];
  hillside.lawn=shaped(-107,31,116,52,PLAZA,'meadow',(x,z)=>inPoly(lawnEdge,x,z),10);
  hillside.lawn.outline=lawnEdge;
  // The player commits across the real tray lip, after collision resolution.
  // Dispatch is a supply choice, not a barrier: no hull means a body ride.
  palm.enter=(p,from,time)=>{
    if(!d.active||!slide.ready()||!palm.gate.broken||!staff.stairGate?.broken||
       palm.clear.active||d.sliding||d.transit||d.carrying||d.transfer)return false;
    const dz=p.z-from.z;
    if(dz<=.001||from.z<6.8||from.z>13.45||p.z<9.5)return false;
    let lane=-1,t0=2;
    for(const [i,t] of staff.trays.entries()){
      // Intersect a swept mouth volume: legal approach on foot or in the air,
      // including angled jumps, but never from under/beside a separator.
      const lip=t.z-1.5;
      const bands=[[from.x,p.x,t.x-1.55,t.x+1.55],[from.y,p.y,t.h-.20,t.h+1.95],
        [from.z,p.z,lip,t.z+2.6]];
      let a=0,b=1;
      for(const [v0,v1,low,high] of bands){
        const step=v1-v0;
        if(Math.abs(step)<1e-7){if(v0<low||v0>high){a=2;break}continue}
        const x=(low-v0)/step,y=(high-v0)/step;
        a=Math.max(a,Math.min(x,y));b=Math.min(b,Math.max(x,y));
      }
      // Sideways entry only counts while still in the forward mouth throat.
      if(a>b||a>=t0||from.z+dz*a>t.z+1.60&&p.vy>=0)continue;
      lane=i;t0=a;
    }
    if(lane<0)return false;
    const course=palm.courses[lane],tray=staff.trays[lane];
    const contact={x:from.x+(p.x-from.x)*t0,y:from.y+(p.y-from.y)*t0,z:from.z+dz*t0,vz:p.vz};
    // Hand a borrowed ring back to the existing world pool on supported deck.
    if(d.spares?.rider)d.spares.leave({...contact,y:launchY,z:Math.min(contact.z,8.6),face:p.face},false);
    if(palm.raft?.mounted)palm.leaveRaft({...contact,y:launchY,z:Math.min(contact.z,8.6),face:p.face},false);
    const choice=palm.queue.playerLaunch(lane,contact);
    d.crowd?.contact?.clearMouth(lane,contact,time);
    palm.raft=choice.raft?Object.assign(palm.dispatch.take?.(lane)||{},
      {mounted:true,seat:1,kid:false,ticket:0,ringFit:0,rest:0,doze:0}):null;
    globalThis.sound?.('spray');
    palm.run=course;
    d.sliding={course,body:!choice.raft,passing:choice.lead,side:choice.side,lane:0,
      v:Math.max(6,Math.min(course.speed,Math.hypot(p.vx,p.vz))),
      s:Math.max(.002,p.z-tray.z),x:p.x,y:p.y,z:p.z};
    d.sliding.entry=d.sliding.s;d.sliding.playerTrip=true;
    d.transit={slide:true,arrived:true,spill:true,age:5};
    return true;
  };
  d.conduit=(p,dt,axis=0,jumpHeld=false)=>{
    // Recover a missed landing from the high Summit approach inside
    // the maintenance well. Riders never enter free movement here.
    if(!d.sliding&&!d.transit&&p.y>=9&&p.y<26.36&&hyp(p.x-origin+62,p.z+92)<12.84){
      Object.assign(p,{x:origin-78.9,y:22,z:-105.2,vx:0,vy:0,vz:0});
    }
    // A wet lead stays where it was last dry, so a fall costs one jump.
    const wet=inReeds(p)&&leads.find(u=>u.ownsPlug());
    if(wet){
      d.transfer=null;wet.dropCable(p,true);d.notice=2;d.message='Wet lead · Left on the last dry stone';globalThis.sound?.('splash');
    }
    if(p.y>18.5&&p.y<22.6&&p.x<origin-80&&p.z< -65)for(const net of reeds.nets){
      const dx=p.x-origin-net.x,dz=p.z-net.z,off=dx*net.nx+dz*net.nz,side=Math.abs(dz*net.nx-dx*net.nz);
      const run=p.vx*net.nx+p.vz*net.nz;
      let push=0;
      // A current under the net carries a diver already heading for it, so a dive
      // begun a few metres out still comes up on the far side.
      if(!d.carrying&&p.y<net.base-1.14&&side<net.half-.35&&Math.abs(run)>.3){
        const way=Math.sign(run),along=off*way;
        if(along>-5.5&&along<.55)push=way*3.4*dt;
      }
      // Surfacing against the net slides clear on the nearer side.
      if(p.y>net.base-1.13&&Math.abs(off)<.27&&side<net.half)
        push+=(off>=0?1:-1)*Math.min(3*dt,.27-Math.abs(off));
      // Never into the foot of a stepping stone.
      const x=p.x+net.nx*push,z=p.z+net.nz*push;
      if(push&&(net.nz===0||!dry.some(s=>s.contains(x,z))&&!inDivide(x-origin,z))){p.x=x;p.z=z}
    }
    // The relay battery is held in by rock. This only recovers a fall out of the map.
    const lost=relay.stage<4?p.y<18.45||p.x<origin-126||p.x>origin-37||p.z< -116||p.z> -64:
      p.y<18.45||p.x<origin-124||p.x>origin-39||p.z> -48||p.z< -114||p.z> -66&&p.x>origin-100;
    if(d.carrying==='battery'&&lost){
      d.plugFrom=d.carrying=d.transfer=null;batteryHome();d.notice=2;d.message='Battery returned to its stand';
    }
    const transport=works.transport(p,dt);
    if(transport)return transport;
    if(d.zapping||!d.sliding&&!d.washing&&d.active&&d.carrying==='battery'&&inReeds(p))return zap(p,dt);

    if(d.washing||!d.sliding&&d.active&&cableInWater(p))return wash(p,dt);
    if(!d.sliding){
      const S0=orange.summit.start;
      if(!d.active||!orange.canBoard()||
         !d.aboard(p,orange.summit.deck)||Math.hypot(p.x-origin-S0[0],p.z-S0[1])>=2)return false;
      globalThis.sound?.('spray');
      d.sliding={orange:true,leg:"a",v:6,lane:0,s:0,x:p.x,y:p.y,z:p.z};d.transit={slide:true,arrived:true,spill:true,age:5};
    }
    const r=d.sliding,course=r.orange?(r.leg==='b'?orange.next:orange):r.course;
    if(r.orange&&(r.leg==='bowl'||r.leg==='throat')){
      bowl.advance(p,dt,r,axis,orange,orange.next,jumpHeld);
      return true;
    }else if(r.orange){
      r.prevS=r.s;r.prevLane=r.lane;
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
    }else{
      const target=course.speed*(.42+.58*clamp(r.s/22));
      r.v+=(target-r.v)*(1-Math.exp(-dt*4.2));
      r.s=Math.min(course.length,r.s+r.v*dt);
    }
    const at=course.path(r.s/course.length);
    // Ease from the actual point of contact to the middle of the trough.
    // A jump from the waiting line can land past the centre of the
    // launch tray. Ease out the extra offset without moving backwards.
    const travelled=r.s-(r.entry||0);
    const ref=r.orange?course.track[0]:course.path((r.entry||0)/course.length);
    const entryLength=r.orange?3:Math.max(4,2.1*Math.abs(r.z-ref.z));
    const blend=r.leg==='b'?1:clamp(travelled/entryLength);
    const entry=1-blend*blend*(3-2*blend);
    p.x=at.x+(r.x-ref.x)*entry;p.y=at.y+(r.y-ref.y)*entry;p.z=at.z+(r.z-ref.z)*entry;
    if(r.body&&r.passing){
      const separation=palm.queue.ahead(r),wide=palm.courses.indexOf(course)===2?.73:.62;
      const want=separation<3.1&&course.length-r.s>4?wide:0;
      r.drift=(r.drift||0)+(want-(r.drift||0))*(1-Math.exp(-9*dt));
      const current=(p.x-at.x)*Math.cos(at.face)-(p.z-at.z)*Math.sin(at.face);
      const side=(r.side*wide-current)*clamp(r.drift/wide)*Math.min(1,travelled/.94);
      p.x+=Math.cos(at.face)*side;p.z-=Math.sin(at.face)*side;p.y+=.20*at.bank*side;
    }
    if(r.orange){
      r.lane+=(Math.max(-1,Math.min(1,axis))-r.lane)*(1-Math.exp(-8*dt));
      const cut=course.bowlCut*course.length/(course.track.length-1);
      orange.fly(r,dt,jumpHeld);
      const lift=r.lift||0;
      const inlet=r.leg==='a';
      const t=inlet?clamp((r.s-cut)/(course.length-cut)):clamp(1-r.s/cut);
      const weight=t*t*(3-2*t);
      const offset=-r.lane*blend*1.1;
      if(inlet&&weight>0){
        Object.assign(p,bowl.entrySeat(at,-r.lane,weight));
        p.y+=lift;
      }else if(at.roll){
        [p.x,p.y,p.z]=course.section(at,offset,lift);
      }else{
        const steer=offset*(1-weight);
        p.x+=Math.cos(at.face)*steer;p.z-=Math.sin(at.face)*steer;
        p.y+=steer*.26*at.bank+lift;
      }
    }
    p.face=at.face;
    if(r.orange&&r.leg==='a'&&r.s>=course.length){
      bowl.begin(r,orange,orange.next);
      return true;
    }
    if(r.s>=course.length){
      if(!r.orange&&palm.courses.includes(course)){
        if(worksCue.pending)worksCue.exit=true;
        if(r.playerTrip&&travelled>course.length*.9)d.salvage.landed();
      }
      // A legacy completion has no results callback to release a new escape checkpoint.
      if(r.escape&&landComplete&&d.summitAscent?.retreat())parkSave.save();
      d.sliding=d.transit=null;return r.orange?'orangeLaunch':'skim';
    }
    return true;
  };
  d.liftLock=()=>true;
  d.advance=(p,dt,_steering,grounded=false,sliding=false)=>{
    if(d.damageDrop){
      const drop=d.damageDrop;
      drop.age+=dt;
      drop.battery.y=Math.max(drop.floor,drop.floor+drop.height-13*drop.age*drop.age);
      if(drop.battery.y===drop.floor)d.damageDrop=null;
    }
    if(d.crowd){d.crowd.localX=p.x-origin;d.crowd.localZ=p.z}
    if(d.active&&grounded&&!cell.installed&&d.carrying==='battery'){
      const island=reeds.islands.find(s=>Math.hypot(p.x-s.x,p.z-s.z)<s.radius&&onIsle(p,s));
      if(island)lastBatteryIsland=island;
    }
    if(d.active&&dt>0)d.salvage.tick(p,dt);
    if(d.active&&dt>0)shop.arcade.advance(p,dt);
    if(evac.age!=null)evac.age+=dt;
    if(evac.exit>0&&evac.age>=shop.slideAt){
      evac.exit=Math.max(0,evac.exit-dt);
      if(evac.exit<3.35&&!shop.glass.broken)doors(true);
    }
    d.canyon.advance(dt);
    palm.clear.tick(dt);
    works.switch.reject=Math.max(0,works.switch.reject-dt);
    stepPress(p,dt,grounded);
    d.notice=Math.max(0,d.notice-dt);d.shutterFlash=Math.max(0,(d.shutterFlash||0)-dt);
    // A step that straddles first contact only fills for its post-contact fraction.
    // Pump 1 can still finish its own fill while the gallery charges.
    const worksFill=d.pumps===1&&works.online&&works.shot>0&&d.level>=LEVELS[1];
    const fillTime=worksFill?Math.min(dt,Math.max(0,works.gapAge()+dt-worksImpactAge)):dt;
    const goal=worksFill?worksLevel:d.target(),wasOn=d.turbineOn;
    if(fillTime>0&&d.level!==goal){
      const rate=fillTime*(works.shot ? .38 : 1.6);
      settle(d.level<goal?Math.min(goal,d.level+rate):Math.max(goal,d.level-rate),grounded?p:null);
    }else{
      for(const {deck} of d.gapPontoons)deck.previousH=deck.h;
    }
    if(!wasOn&&d.turbineOn){
      d.notice=3;d.message='Gap filled to mark · Filter Works open (east)';globalThis.sound?.('heart');
      if(!worksCue.pending)revealWorks(null); // original threshold cue for unarmed/practice states
    }
    if(d.turbineOn){
      if(worksCue.pending){
        const S=works.shutter;
        if(worksCue.exit)revealWorks('ride');
        else if(p.x>S.x-22&&Math.abs(p.z-S.z)<18)revealWorks('walk');
      }
      works.advance(p,dt);
      const machinery=works.moveLine(p,dt,sliding);
      if(machinery)return machinery;
    }
    chuteWave.tick(dt);
    if(relay.stage===4&&relay.open<1){relay.open=Math.min(1,relay.open+dt/1.9);syncCase()}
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
    moveCabin(p,dt);alignCarrier();
    // Lift: powered, it travels to the other end half a second after someone steps on.
    // A rider must step off before it will travel again; left at the top for two seconds,
    // it comes home to the meadow. Riders are carried.
    // The lift shares a thin seam with the meadow and terrace; a player on the terrace
    // edge is not a rider, so it can't be pulled down with the lift.
    const riding=d.aboard(p,lift)&&!(p.y>=hillside.terrace.h-.01&&d.aboard(p,hillside.terrace));
    // Begin the existing dwell only once clear of the retracting gate.
    const inside=Math.abs(p.z-lift.z)<1.57&&Math.abs(p.x-lift.x)<1.7;
    const atSill=Math.abs(p.x-lift.x)<2.05&&Math.abs(p.z+49)<.62&&p.y>21.9;
    if(lift.h===lift.high&&atSill)lift.idle=0;
    runLift(lift,p,dt,d.connected,riding,inside);
    serviceDoors(p,d.connected,dt);
    hubCabin(p,dt);
    canopyTick(p,dt);
  };
  // Powered lifts: a rider standing still for half a second sends it to the other end; it won't
  // travel again until the rider steps off; left empty at the top it comes home. Riders are carried.
  function runLift(L,p,dt,powered,riding,inside,speed=3.2){
    if(!powered)return;
    if(riding){L.dwell=inside?L.dwell+dt:0;L.idle=0}else{L.dwell=0;L.idle+=dt;L.armed=true}
    if(L.h===L.goal&&landingDoors.every(g=>g.stroke===0)){
      if(riding&&L.armed&&L.dwell>.5){L.goal=L.h<=L.low?L.high:L.low;L.armed=false}
      else if(!riding&&L.h>=L.high&&L.idle>2)L.goal=L.low;
    }
    const next=L.goal>L.h?Math.min(L.goal,L.h+dt*speed):Math.max(L.goal,L.h-dt*speed);
    if(next!==L.h){L.h=next;if(riding)p.y=L.h}
  }
  const use=(label,anchor)=>({action:'use',label,anchor,ready:true});
  d.interaction=p=>{
    if(yard?.present&&p.z>91||bruiser.cleanup||bruiser.fighting||evac.startersPending&&d.inPlaza(p))return null;
    if(shop.near(p))return {...use('Change outfit',shop.target),wardrobe:true};
    if(d.transfer||d.sliding||d.toss||d.damageDrop||works.shot||d.buttonPress)return null;
    if(works.chase?.canSpinOil(p))return {action:'spin',label:'Break the oil tank',ready:true};
    if(d.turbineOn&&!works.tripped&&(!d.carrying||works.held)){
      const unit=works.selectLead(p);
      if(unit)return unit.cableAction(p,'Connect pump '+unit.id,'Take cable '+unit.id);
    }
    if(d.connected&&relay.stage<4&&Math.abs(p.y-pondTop(p.x,p.z))<=.05){
      if(slot.carrying)return near(p,slot.bank,2.6)?use('Set the battery in the slot',slot.bank):null;
      if(!d.carrying&&!slot.installed&&near(p,slot.battery,1.96))return use('Take the relay battery',slot.battery);
      const lead=leads.find(u=>u.ownsPlug())||(!d.carrying&&leads.find(u=>u.canTake(p)));
      if(lead)return lead.cableAction(p,lead===first?'Plug into the fixed feed':'Plug into the glass case','Take the loose cable');
    }
    if(relay.stage===4){
      if(d.carrying==='battery'&&Math.abs(p.y-22)<.05&&near(p,station.seat,2.6))return use('Seat the battery',station.seat);
      if(!d.carrying&&!cell.installed&&near(p,cell.battery,1.96)&&Math.abs(p.y-cell.battery.y)<.55&&cellInReach(p))
        return use('Pick up the battery',cell.battery);
    }
    if(d.ownsPlug()||!d.carrying&&d.canTake(p))return d.cableAction(p);
    if(d.carrying)return null;
    for(const h of HANDLES){
      if(h.on()||!h.ready()||h.canUse&&!h.canUse(p))continue;
      const at=spot(h);
      if(Math.abs(p.y-at.y)<1.2&&Math.hypot(p.x-at.x,p.z-at.z)<2.35)return use(h.label,h.at);
    }
    return null;
  };
  function idle(){}
  Object.assign(d,{press:idle,landedInWater:idle});
  d.constrain=(p,startZ,dt)=>{if(d.active)d.limitCable(p,dt)};
  // Canopy Court: clear the outlets and let the river feed the Gap.
  // The future arena reserve east of x 150 stays closed.
  const canopy=d.canopy={open:false,fill:0,bridges:[],rails:[]};
  pools.wave.gate.canopy=canopy;
  // The shaft, threshold, roof and moving floor use one wall-tangent frame.
  // Local u points to the right from the plaza, v out through the doors.
  const bayPlan=canopy.landing={"angle":61.6,"r":45.27,"x":21.531507944611363,"z":47.82169089367173,"lip":[[30.9123,40.01062],[30.54897,39.93274],[30.175,39.81036],[29.78963,39.64939],[29.39209,39.45575],[28.98163,39.23535],[28.5575,38.99411],[28.11894,38.73794],[27.66518,38.47276],[27.19548,38.20449],[26.70907,37.93904],[26.2052,37.68232],[25.68312,37.44026],[25.14205,37.21876],[24.58126,37.02375],[23.99997,36.86113],[23.39743,36.73683],[22.7729,36.65675],[22.1256,36.62682],[21.45478,36.65295],[20.75968,36.74106],[20.03955,36.89705],[19.29364,37.12686],[18.52117,37.43638],[17.7214,37.83154],[17.16715,38.15045],[16.64375,38.49037],[16.1515,38.84997],[15.6907,39.22795],[15.26167,39.62298],[14.86469,40.03373],[14.50009,40.45891],[14.16815,40.89718],[13.86918,41.34722],[13.60349,41.80772],[13.37137,42.27736],[13.17314,42.75483],[13.0091,43.23879],[12.87954,43.72794],[12.78478,44.22095],[12.72512,44.71651],[12.70085,45.2133],[12.71229,45.70999],[12.75973,46.20528],[12.84349,46.69783],[12.96386,47.18634],[13.12114,47.66948],[13.31564,48.14594],[13.54767,48.6144],[13.8289,49.1095],[14.11999,49.57138],[14.42149,49.9988],[14.7339,50.3905],[15.05775,50.74522],[15.39355,51.06174],[15.74183,51.33879],[16.1031,51.57512],[16.47788,51.76949],[16.8667,51.92065],[17.27007,52.02735],[17.6885,52.08833],[18.12253,52.10236],[18.57267,52.06817],[19.03944,51.98453],[19.52336,51.85018]],"rail":[[31.00955,40.11133],[30.64255,40.03614],[30.26521,39.91622],[29.87676,39.7575],[29.47642,39.56591],[29.06344,39.34736],[28.63703,39.10779],[28.19642,38.85311],[27.74085,38.58926],[27.26955,38.32216],[26.78175,38.05773],[26.27666,37.80191],[25.75354,37.5606],[25.21159,37.33975],[24.65006,37.14527],[24.06817,36.9831],[23.46516,36.85915],[22.84024,36.77935],[22.19266,36.74962],[21.52164,36.7759],[20.82641,36.8641],[20.1062,37.02016],[19.36024,37.24999],[18.58776,37.55953],[17.78799,37.95469],[17.23402,38.27264],[16.71145,38.60979],[16.22052,38.96497],[15.76148,39.33705],[15.3346,39.72485],[14.94012,40.12724],[14.5783,40.54305],[14.2494,40.97113],[13.95366,41.41034],[13.69135,41.8595],[13.46272,42.31748],[13.26801,42.78311],[13.1075,43.25524],[12.98142,43.73272],[12.89004,44.2144],[12.8336,44.69911],[12.81237,45.18572],[12.8266,45.67305],[12.87654,46.15996],[12.96245,46.6453],[13.08458,47.12791],[13.24318,47.60663],[13.43851,48.08032],[13.67082,48.54781],[13.95202,49.04293],[14.24291,49.50493],[14.54383,49.93265],[14.85513,50.32495],[15.17714,50.68067],[15.51021,50.99866],[15.85467,51.27778],[16.21086,51.51686],[16.57911,51.71476],[16.95978,51.87032],[17.3532,51.9824],[17.7597,52.04984],[18.17963,52.07149],[18.61332,52.04619],[19.06112,51.97281],[19.52336,51.85018]],"hole":[[25.03803,48.33577],[20.04163,51.03732],[18.02498,47.30761],[23.02139,44.60606]]};
  const yaw=-Math.PI/2-bayPlan.angle*Math.PI/180,cs=Math.cos(yaw),sn=Math.sin(yaw);
  const lift2=canopy.lift=bed(bayPlan.x,bayPlan.z,7.3,7.3,PLAZA,'hubLift',.32);
  const U=(X,Z)=>(X-lift2.x)*cs-(Z-lift2.z)*sn,V=(X,Z)=>(X-lift2.x)*sn+(Z-lift2.z)*cs;
  const inHubBay=(X,Z)=>Math.abs(X-lift2.x)<4&&Math.abs(Z-lift2.z)<4;
  const inLift=(x,z)=>inHubBay(x+origin,z)&&Math.abs(U(x+origin,z))<2.84&&Math.abs(V(x+origin,z))<2.12;
  Object.assign(lift2,{yaw,U,V,low:PLAZA,high:20,goal:PLAZA,door:0,dwell:0,idle:0,armed:true,
    contains:(X,Z)=>inHubBay(X,Z)&&Math.abs(U(X,Z))<=2.46&&Math.abs(V(X,Z))<=2.13});
  function shaft(lo,hi,hit){
    const slab=bed(bayPlan.x,bayPlan.z,8.6,8.6,hi,'hubLift',hi-lo);
    slab.contains=(X,Z)=>inHubBay(X,Z)&&hit(U(X,Z),V(X,Z));
    slab.base=lo;slab.riverPart=true;slab.camera=true;
    return slab;
  }
  shaft(8,24,(u,v)=>Math.abs(u)<3.05&&v> -2.32&&v<2.32&&
    (Math.abs(u)>1.81||v< -.87||v>1.52&&Math.abs(u)>1.13));
  shaft(11.32,20,(u,v)=>Math.abs(u)<2.87&&v>1.54&&v<2.29);
  shaft(23.32,24,(u,v)=>Math.abs(u)<2.87&&v>1.54&&v<2.51);
  const cap=shaft(24,25.6,(u,v)=>Math.abs(u)<3.06&&v> -2.36&&v<2.66);
  cap.topAt=(x,z)=>24+1.6*Math.sqrt(Math.max(0,1-(U(x,z)/3.06)**2));
  const cabRoof=shaft(11.2,11.38,(u,v)=>Math.abs(u)<2.44&&Math.abs(v)<1.77);
  for(const stop of [lift2.low,lift2.high]){
    shaft(stop,stop+3.4,(u,v)=>v>1.66&&v<2.28&&Math.abs(u)<1.43&&
      (lift2.h!==stop||Math.abs(u)+.255>1.39*lift2.door));
  }
  function hubCabin(p,dt){
    const L=lift2,top=L.high,bottom=L.low;
    const u=Math.abs(U(p.x,p.z)),v=V(p.x,p.z);
    const inside=u<1.83&&v>=-.89&&v<1.67&&p.y>=L.h-.02&&p.y<L.h+3.18;
    const seated=inside&&v<1.19&&d.aboard(p,L);
    const beam=u<1.55&&v>=1.19&&v<=2.58&&p.y>=L.h-.02&&p.y<L.h+3.22;
    const here=L.h===bottom||L.h===top;
    const callTop=d.aboard(p,canopy.terrace)&&Math.hypot(p.x-L.x,p.z-L.z)<14;
    if(!works.online){L.door=0;return}
    if(here){
      if(!inside&&!beam)L.armed=true;
      // Reopen on withdrawal, even while already partway through closing.
      const steppingOut=inside&&v>.42&&p.vx*sn+p.vz*cs>1;
      if(beam||inside&&!seated||steppingOut)L.goal=L.h;
      if(inside||beam||callTop)L.idle=0;else L.idle+=dt;
      L.dwell=seated&&!steppingOut&&L.armed?L.dwell+dt:0;
      if(!beam){
        if(seated&&L.dwell>.5)L.goal=L.h===bottom?top:bottom;
        else if(!inside&&L.h===bottom&&callTop)L.goal=top;
        else if(!inside&&L.h===top&&L.idle>2)L.goal=bottom;
      }
      if(L.goal===L.h){L.door=Math.min(1,L.door+dt*2.55);return}
      L.door=Math.max(0,L.door-dt*2.95);
      if(L.door>0)return;
      L.armed=!inside;L.dwell=L.idle=0;
    }
    // Use the original ride speed. Carry the rider's relative jump as
    // well as planted boots so a moving ceiling never crosses their head.
    const next=L.goal>L.h?Math.min(L.goal,L.h+dt*8):Math.max(L.goal,L.h-dt*8);
    if(inside)p.y+=next-L.h;
    L.h=next;cabRoof.h=L.h+3.38;cabRoof.base=L.h+3.2;
  }
  // Sloped bridge strip from a to b (local [x,z]) at heights h0..h1, level for 0.8 at each end.
  function strip(a,b,half,h0,h1,kind,bump=0){
    const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L;
    const along=(x,z)=>(x-a[0])*ux+(z-a[1])*uz,across=(x,z)=>-(x-a[0])*uz+(z-a[1])*ux;
    const x0=Math.min(a[0],b[0])-half-1,x1=Math.max(a[0],b[0])+half+1,z0=Math.min(a[1],b[1])-half-1,z1=Math.max(a[1],b[1])+half+1;
    const deck=shaped((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,Math.max(h0,h1)+bump,kind,(x,z)=>{const u=along(x,z);return u>=0&&u<=L&&Math.abs(across(x,z))<half},.6);
    // Level for 0.8 at each end: flat before any neighbour's 0.16 collision edge starts.
    deck.footprintBox=true;deck.topAt=(X,Z)=>{const t=clamp((along(X-origin,Z)-.8)/(L-1.6));return h0+(h1-h0)*t+bump*Math.sin(Math.PI*t)};
    for(const side of [-1,1]){
      const rail=shaped((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,Math.max(h0,h1)+bump+1.2,'bridgeRail',(x,z)=>{const u=along(x,z),v=across(x,z)*side;return u>=.8&&u<=L-.8&&v>=half&&v<half+.25},Math.abs(h0-h1)+bump+1.6);
      // Solid only over the rail's own height band along the slope, so nothing below is walled off.
      rail.footprintBox=true;rail.topAt=(X,Z)=>deck.topAt(X,Z)+1.2;rail.noClimb=true;canopy.rails.push(rail);
    }
    Object.assign(deck,{a,b,half,h0,h1,L});return deck;
  }
  // Terrace at y20 from lift to bridge. Its one-unit slab leaves the
  // Works approach open below. The enlarged lip surrounds the enclosed lift.
  const T0=-27,T1=66,deg=Math.PI/180,polar=(x,z)=>[Math.hypot(x-CX,z-CZ),Math.atan2(z-CZ,x-CX)/deg];
  const sector=(r0,r1,a0,a1)=>(x,z)=>{const [r,a]=polar(x,z);return r>=r0&&r<=r1&&a>=a0&&a<=a1};
  const box=[11,-18,68,77],bw=box[2]-box[0],bd=box[3]-box[1],bx=(box[0]+box[2])/2,bz=(box[1]+box[3])/2;
  // The market spans the low Works corridor. Keep the water span narrow,
  // then follow the bend in the hall with a second, deeper shop court.
  const marketStart=14,marketRadius=64,backStart=29,backRadius=71;
  const onMarket=sector(52,marketRadius,marketStart,backStart);
  const onTerrace=sector(44.5,52,T0,T1),onBack=sector(52,backRadius,backStart,T1);
  const lobe=[...bayPlan.lip];
  for(let i=66;i>=46;i--){const a=i*deg;lobe.push([46*Math.cos(a),8+46*Math.sin(a)])}
  const inLanding=(x,z)=>z>36&&z<53&&x>12&&x<34&&inPoly(lobe,x,z);
  canopy.terrace=shaped(bx,bz,bw,bd,PLAZA+12,'terrace',(x,z)=>(onTerrace(x,z)||onMarket(x,z)||onBack(x,z)||inLanding(x,z))&&!inLift(x,z),1);
  Object.assign(canopy.terrace,{r0:44.5,r1:52,marketStart,marketRadius,backStart,backRadius,a0:T0,a1:T1,lip:48,cx:CX,cz:CZ});
  const lipRail=sector(44.5,44.77,T0,46);
  // Retain the lift and deck height. Open the outside edge above the water.
  const railSpan=canopy.span={start:T0,end:marketStart};
  const outerRail=sector(51.75,52,railSpan.start,railSpan.end);
  // Only test short segments in the probe's one-metre row.
  const turns=Array.from({length:18},()=>[]);
  for(let i=1;i<bayPlan.rail.length;i++){
    const [a,b]=bayPlan.rail[i-1],[x,z]=bayPlan.rail[i],du=x-a,dv=z-b;
    const seg={a,b,du,dv,inv:1/(du*du+dv*dv)};
    for(let j=Math.floor(Math.min(b,z)-.23);j<=Math.floor(Math.max(b,z)+.23);j++)turns[j-36].push(seg);
  }
  const landingRail=(x,z)=>{
    if(z<36||z>53||x<12||x>33)return false;
    for(const {a,b,du,dv,inv} of turns[Math.floor(z)-36]){
      const k=clamp(((x-a)*du+(z-b)*dv)*inv);
      if((x-a-k*du)**2+(z-b-k*dv)**2<.23**2)return true;
    }
    return false;
  };
  canopy.terraceRail=shaped(bx,bz,bw,bd,PLAZA+13.2,'bridgeRail',(x,z)=>outerRail(x,z)||lipRail(x,z)||landingRail(x,z),1.4);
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
      const b=boundedShape(px,pz,w*n+d*c,w*c+d*n,20+hi,'market',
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
      if(kind==='swim'||kind==='upgrades')solid('display',side*4.5,-.45,3.55,1.25,0,5.35);
    }
    if(kind==='upgrades')solid('counter',0,-3.32,12.4,1.46,0,1.38);
  }
  frontage('shade',61,21.6);
  frontage('upgrades',65.9,37.6);
  frontage('swim',65.9,54.6);
  frontage('garden',66,46.1);
  {
    const room=canopy.market.find(site=>site.kind==='upgrades'),a=room.yaw,c=Math.cos(a),n=Math.sin(a);
    const x=room.x-1.85*c+2.15*n,z=room.z+1.85*n+2.15*c,h=a+.39;
    const v=p=>(p.x-origin-room.x)*n+(p.z-room.z)*c;
    const point=(u,V)=>({x:room.x+u*c+V*n,z:room.z-u*n+V*c});
    // Two sliding glass leaves behind the display cases, under a fixed transom. They only ever open.
    const across=(X,Z)=>Math.abs((X-origin-room.x)*c-(Z-room.z)*n),depth=(X,Z)=>Math.abs((X-origin-room.x)*n+(Z-room.z)*c+1.2);
    const sill=point(0,-1.2),span=5.62*Math.abs(c)+.3*Math.abs(n),run=5.62*Math.abs(n)+.3*Math.abs(c);
    const leaf=(lo,hi)=>{
      const b=boundedShape(sill.x,sill.z,span,run,20+hi,'market',(x,z)=>across(x+origin,z)<2.81&&depth(x+origin,z)<.13,hi-lo);
      b.camera=false;b.base=20+lo;b.riverPart=lo>0;return b;
    };
    const doors=leaf(0,4.2);leaf(4.2,5.35);
    const freed=()=>!d.roster||d.roster.storeAge>3.4;
    const open=p=>freed()&&Math.abs(p.y-20)<.16&&works.online&&!d.carrying&&!d.transfer&&!d.opening?.playing;
    const inside=p=>v(p)<-.18&&v(p)>-2.59&&Math.abs((p.x-origin-room.x)*c-(p.z-room.z)*n)<(v(p)<-1.08?6.18:2.72);
    // Rivet hides at the counter until the front is clear, then walks out to the usual spot.
    const hide=point(-.78,-2.02),gap=point(-.5,-.9);
    const keeper={x,z,h,name:'Rivet',role:'merchant',zone:'terrace',shown:()=>works.online,
      pose:()=>{
        const age=d.roster?.storeAge??60,cower=!!d.roster?.besieged||age<1.1;
        if(age>=3.4)return {x,y:20,z,h,v:0,s:0};
        if(cower)return {x:hide.x,y:20,z:hide.z,h:a+.1,v:0,s:0,cower:1-ease(clamp((age-.7)/.4))};
        const k=(age-1.1)/2.3,first=k<.42,q=first?k/.42:(k-.42)/.58,from=first?hide:gap,to=first?gap:{x,z};
        const way=Math.atan2(to.x-from.x,to.z-from.z),end=ease(clamp((q-.72)/.28));
        const face=first?way:way+Math.atan2(Math.sin(h-way),Math.cos(h-way))*end;
        return {x:from.x+(to.x-from.x)*q,y:20,z:from.z+(to.z-from.z)*q,h:face,v:1.6,s:age*1.9,walk:1-(first?0:end)};
      }};
    shop.terrace={room,keeper,open,inside,v,point,doors,hitAt:-9,hitSide:1,slide:0,
      settle(t){this.slide=t;doors.broken=t>.72?true:undefined},visit(p){
      if(regenAvailable||!open(p)||!inside(p))return;
      regenAvailable=true;
      if(!testing&&!parkSave.save()){
        d.notice=3;d.message='Health Regen offer available this session only';
      }
    }};
    shop.merchants.push(keeper);
  }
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
    const rail=boundedShape((a[0]+b[0])/2,(a[1]+b[1])/2,Math.abs(dx)+.4,Math.abs(dz)+.4,21.2,'bridgeRail',(x,z)=>{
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
  // ramp, detached spillway, flume or trough. Routes: A outer west/north bank and B west arch → island landing →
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
  // Side culverts return the same outlets to separate bank cuts. The pipe
  // frames are independent from the existing combat/arrival camera frames.
  const tidalYaw=-.96;
  const SIDE_OUTLETS=[
    {name:'Tidal',x:219+2.4*Math.sin(tidalYaw),z:-80+2.4*Math.cos(tidalYaw),y:LV.lagoonBed,
      yaw:tidalYaw,setback:4.8,reach:11,depth:4.4,half:4.32,shift:7.8,end:5.9,jet:3.8},
    {name:'Stone',x:161.75,z:-19.1,y:LV.bed,yaw:Math.PI-.16,
      setback:7.5,reach:7.5,depth:3.45,half:3.94,shift:7.2,end:8,jet:4.2}
  ];
  const sideInlets=SIDE_OUTLETS.map(o=>{
    const dx=Math.sin(o.yaw),dz=Math.cos(o.yaw);
    const point=(u,v)=>[o.x+u*dz+v*dx,o.z-u*dx+v*dz];
    const pipe=point(0,-o.shift),length=o.shift+o.end;
    const along=(x,z)=>(x-pipe[0])*dx+(z-pipe[1])*dz;
    const across=(x,z)=>(x-pipe[0])*dz-(z-pipe[1])*dx;
    const halfAt=v=>2.32+.88*smoothT(clamp((v-2)/(length-3)));
    function cut(x,z){
      const v=along(x,z);
      const u=Math.abs(across(x,z)),side=u-halfAt(v),end=Math.max(-1-v,v-length);
      return Math.hypot(Math.max(0,side),Math.max(0,end))+Math.min(0,Math.max(side,end));
    }
    return {o,pipe,length,dx,dz,point,along,across,halfAt,cut};
  });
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
  const PLP=PLY.map(q=>[q[0],q[1]]),plateauContains=polygonBands(PLP);
  const PL={x0:Math.min(...PLP.map(q=>q[0])),x1:Math.max(...PLP.map(q=>q[0])),z0:Math.min(...PLP.map(q=>q[1])),z1:Math.max(...PLP.map(q=>q[1])),poly:PLY};
  const onPlateau=(x,z)=>x>=PL.x0&&x<=PL.x1&&z>=PL.z0&&z<=PL.z1&&plateauContains(x,z);
  // Ring grate: low curved bars on the upstream side of the apron, seated into the bank at both ends. Between it
  // and the fall wall the apron floor is cut to 19.9 so the restored water reaches the lip across its full width.
  const GRATE=crest.map(at=>at(2.6));
  const APRON=[...GRATE,...crest.map(at=>at(-.45)).reverse()];
  const feedEdge=crest.map(at=>at(7.5));
  const throat=[...GRATE,...feedEdge.reverse()];
  // Gold pads (walkable decks baked into the landform; collision is the ground) and the lagoon plaza.
  const loopContains=polygonBands(LOOP),lagoonContains=polygonBands(LAG.shore),plazaContains=polygonBands(plazaEdge),apronContains=polygonBands(APRON);
  const PADS=[
    {id:'entry',x0:49,x1:59,z0:-50,z1:-36,h:LV.deck,blend:4},        // 2 · widened entry / split landing
    {id:'pavilion',x0:98,x1:108,z0:-76,z1:-68,h:23.4,blend:5},        // 4 · level boardwalk landing
    {id:'junction',x0:94,x1:106,z0:-125,z1:-117,h:LV.ground+.2,blend:4}, // north junction (A + B) before the culvert
    {id:'cove',x0:150,x1:158,z0:-50,z1:-44,h:LV.ground+.2,blend:3},   // 8 · east cove deck
    {id:'plaza',x0:185,x1:225,z0:-43,z1:-27,h:LV.deck,blend:2,outline:plazaEdge,chairs}        // 10 · lagoon plaza
  ];
  // Shallow cuts below the raised decks. These only lower dry lawn, and
  // leave the pad reservations that the seeded planting reads untouched.
  const CUTS=[
    {x0:96.2,x1:110.6,z0:-77.4,z1:-66.6,h:22.95,blend:4.5},    // open undercroft of the rest pavilion
    {x0:165,x1:169.8,z0:-67.1,z1:-63.3,h:21.5,blend:1.5},      // east bridge landing
    {x0:176.3,x1:181.5,z0:-72.2,z1:-63.3,h:22.08,blend:2.5},   // lagoon junction and its north arm
    {x0:178.6,x1:181.5,z0:-75,z1:-73.6,h:21.45,blend:2},       // foot of the inlet stair
    {x0:160.2,x1:163.9,z0:-45,z1:-42.9,h:21.6,blend:.9}        // cove bridge landing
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
    const tx=new Float64Array(n),tz=new Float64Array(n),df=new Float64Array(n);
    for(let i=0;i<(closed?n:n-1);i++){const a=line[i],b=line[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
      tx[i]=(b[0]-a[0])/l;tz[i]=(b[1]-a[1])/l;df[i]=b[2]-a[2]}
    // Each field owns a distinct scratch record, consumed synchronously by terrainExact.
    const q={d:0,f:0,tx:0,tz:0,i:0,t:0};
    return c=>{const i=si[c];if(i<0)return FAR;const a=line[i],t=st[c];
      q.d=Math.sqrt(d2[c]);q.f=a[2]+df[i]*t;q.tx=tx[i];q.tz=tz[i];q.i=i;q.t=t;return q};
  }
  const fL=field(LOOP,true),fS=field(SRC,false),fI=field(INL,false,12),fO=field(OUT,false,12);
  const shoreDistance=field(LAG.shore,true,6),deckDistance=field(plazaEdge,true,4);
  const landDistance=field(LAND.outline,true,5);
  function lagoonEdge(x,z,c){
    if(x<185||x>231||z< -93||z> -34)return 1e9;
    const dist=Math.min(6,shoreDistance(c).d);
    return lagoonContains(x,z)?-dist:dist;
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
    // Lower only the two narrow branch cuts; the confluences leave the old
    // main-channel floor at its original depth.
    const bank=1.95;
    const mouth=sideInlets.findIndex(q=>Math.abs(x-q.pipe[0])<23&&Math.abs(z-q.pipe[1])<23&&q.cut(x,z)<bank);
    const inlet=sideInlets[mouth],eB=inlet?inlet.cut(x,z)-bank:Infinity;
    const e=Math.min(eL,eS,eI,eQ,eG,eB);
    let h,chan=0,flow=L;
    if(e<0){
      h=Math.min(prof(L.d,L.f),prof(S.d,S.f),prof(I.d,I.f),prof(Q.d,Q.f),lagProf(-eG));
      if(inlet)h=Math.min(h,inlet.o.y+(LV.ground-inlet.o.y)*smoothT(clamp((eB+bank)/bank)));
      if(e===eL)chan=1;else if(e===eS){chan=2;flow=S}else if(e===eG)chan=5;else if(e===eI){chan=6;flow=I}
      else if(e===eB){chan=8+mouth;flow={tx:inlet.dx,tz:inlet.dz}}else{chan=7;flow=Q}
    }else{const island=loopContains(x,z);h=LV.ground+(island?2.6*smoothT(clamp((e-1)/10)):1.1*smoothT(clamp((e-1)/9)))}
    if(e>=0&&x<58&&z>-58){const w=clamp((z+58)/8)*clamp((58-x)/6);if(w>0)h+=(entryH(x)-h)*w}
    if(e>=0)for(const p of PADS){
      const ox=Math.max(p.x0-x,0,x-p.x1),oz=Math.max(p.z0-z,0,z-p.z1);
      if(!p.outline&&(ox>p.blend+1e-8||oz>p.blend+1e-8))continue;
      const dist=p.outline?(ox>3||oz>3?Infinity:plazaContains(x,z)?0:deckDistance(c).d):Math.hypot(ox,oz);
      const w=1-clamp(dist/p.blend);if(w>0)h+=(p.h-h)*smoothT(w)
    }
    if(e>=0&&x>90)for(const p of CUTS){
      if(h<=p.h)continue;
      const ox=Math.max(p.x0-x,0,x-p.x1),oz=Math.max(p.z0-z,0,z-p.z1);
      if(ox>p.blend+1e-8||oz>p.blend+1e-8)continue;
      const w=1-clamp(Math.hypot(ox,oz)/p.blend);
      if(w>0)h+=(p.h-h)*smoothT(w);
    }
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
    if(apronContains(x,z)){h=LV.apron;chan=4;flow={tx:-1,tz:0}}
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
  const WET=[0,1,1,0,1,1,1,1,1,1];  // 1 loop, 2 source, 4 apron, 5 lagoon, 6 inlet, 7 outlet, 8/9 side culverts
  // Physical water once restored: loop, source, apron, lagoon and its branches (all at one surface).
  const wet=(x,z)=>onPlateau(x,z)&&WET[GR.c[cellOf(x,z)]]===1&&groundAt(x,z)<LV.water-.02;
  canopy.terrainAt=(X,Z)=>groundAt(X-origin,Z);
  canopy.geom={loop:LOOP,loopPts:LOOP_PTS,src:SRC,inlet:INL,outlet:OUT,lagoon:LAG,grate:GRATE,apron:APRON,loopLen,sideInlets,plateau:PL,grid:GR,levels:LV,pads:PADS,onPlateau,
    channelAt:(x,z)=>GR.c[cellOf(x,z)],groundAt,wet};
  let maxGround=0;for(const v of GR.h)maxGround=Math.max(maxGround,v);
  canopy.floor=shaped((PL.x0+PL.x1)/2,(PL.z0+PL.z1)/2,PL.x1-PL.x0,PL.z1-PL.z0,maxGround+.01,'canopyFloor',onPlateau,maxGround+8.01);
  canopy.walks=canopyDeckBays();
  canopy.floor.deckAt=(X,Z)=>canopy.walks.at(X-origin,Z);
  canopy.floor.topAt=(X,Z)=>canopy.floor.deckAt(X,Z)??groundAt(X-origin,Z);
  // These timber boards sit on the terrain collider rather than a separate platform.
  const lagoonPlaza=PADS.find(p=>p.id==='plaza');
  canopy.floor.footSurfaceAt=({x,y,z})=>
    Math.abs(y-lagoonPlaza.h)<.06&&inPoly(plazaEdge,x-origin,z)?'boardwalk':null;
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
      // Build the walking face and art from the same station cuts. Retain
      // the arch for the stringers, rail sweep and original underpass clearance.
      const spine=u=>{const t=clamp((u-.8)/(L-1.6));return a[2]+(b[2]-a[2])*t+bump*Math.sin(Math.PI*t)};
      const cuts=[0],tops=[];
      const tread=(end,h)=>{cuts.push(end);tops.push(h)};
      if(bump){
        // Quantize each half relative to its own abutment. Choose a common
        // summit and limit pitch so even the steep west run advances one riser.
        const n=Math.ceil(L/.38),mid=(L-1.6)*Math.acos((a[2]-b[2])/(Math.PI*bump))/Math.PI+.8;
        const crest=spine(mid),low=a[2]+.089,high=b[2]+.089;
        for(let j=0;j<n;j++){
          const u=L*(j+.5)/n,base=u<mid?low:high;
          const rise=(crest-base)/Math.ceil((crest-base)/.207);
          tread((j+1)*L/n,base+Math.max(0,Math.round((spine(u)-base)/rise))*rise);
        }
      }else if(a[2]===b[2])tread(L,a[2]);
      else{
        // Both flights have 26 identical risers and a level joint at the turn.
        const up=b[2]>a[2],lo=Math.min(a[2],b[2])+.08,hi=Math.max(a[2],b[2]);
        const first=up?.83:1.81,last=L-(up?1.81:.83);
        for(let j=0;j<26;j++)tread(first+(last-first)*j/25,lo+(hi-lo)*(up?j:26-j)/26);
        tread(L,up?hi:lo);
      }
      const profile=u=>{
        let l=0,r=tops.length-1;
        while(l<r){const m=(l+r)>>1;if(u<cuts[m+1])r=m;else l=m+1}
        return tops[l];
      };
      const top=(x,z)=>Math.max(profile(along(x,z)),groundAt(x,z));
      const seg={a,b,L,ux,uz,half,bump,profile,spine,cuts,tops,along,across,top,r0:Math.max(.8,s>0?trimAt(s-1,s):0),r1:Math.min(L-.8,s<P.length-2?L-trimAt(s,s+1):L)};seg.broken=()=>pieces[0]?.broken;segs.push(seg);
      const n=bump>.3?Math.ceil(L/1.6):1;
      for(let c=0;c<n;c++){
        const u0=L*c/n,u1=L*(c+1)/n;let hi=-1e9,lo=1e9;
        for(let q=0;q<=8;q++){const u=u0+(u1-u0)*q/8,pr=spine(u);for(const v of [-half,0,half]){const t=Math.max(pr,groundAt(a[0]+ux*u-uz*v,a[1]+uz*u+ux*v));hi=Math.max(hi,t)}lo=Math.min(lo,pr)}
        const box=(u0,u1,v0,v1)=>{const xs=[],zs=[];for(const u of [u0,u1])for(const v of [v0,v1]){xs.push(a[0]+ux*u-uz*v);zs.push(a[1]+uz*u+ux*v)}
          return [(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...zs)+Math.max(...zs))/2,Math.max(...xs)-Math.min(...xs)+.2,Math.max(...zs)-Math.min(...zs)+.2]};
        const [cx,cz,w,dd]=box(u0,u1,-half,half);
        const piece=shaped(cx,cz,w,dd,hi+.01,kind,(x,z)=>{const u=along(x,z);return u>=u0&&u<=u1&&Math.abs(across(x,z))<half},hi+.01-(lo-.6));
        piece.footprintBox=true;piece.topAt=(X,Z)=>top(X-origin,Z);piece.timberStair=true;pieces.push(piece);
        if(!rails)continue;
        for(const side of [-1,1]){
          const r0=Math.max(u0,.8,s>0?trimAt(s-1,s):0),r1=Math.min(u1,L-.8,s<P.length-2?L-trimAt(s,s+1):L);if(r1<=r0)continue;
          const [rx,rz,rw,rd]=box(r0,r1,side*half,side*(half+.25));
          const rail=shaped(rx,rz,rw,rd,hi+1.21,'bridgeRail',(x,z)=>{const u=along(x,z),v=across(x,z)*side;return u>=r0&&u<=r1&&v>=half&&v<half+.25},hi+1.21-(lo-.4));
          rail.footprintBox=true;rail.topAt=(X,Z)=>top(X-origin,Z)+1.2;rail.noClimb=true;canopy.rails.push(rail);pieces.push(rail);
        }
      }
      // Joint pad (no rail gap leaves a wedge open at a bend) at every interior corner.
      if(s>0){const pad=shaped(a[0],a[1],2*half+.4,2*half+.4,a[2]+.001,kind,(x,z)=>Math.hypot(x-a[0],z-a[1])<half+.15,.6);const sA=segs[s-1],sB=segs[s],on=(sg,x,z)=>sg.profile(Math.max(0,Math.min(sg.L,sg.along(x,z))));
        pad.footprintBox=true;pad.topAt=(X,Z)=>{const x=X-origin;return Math.max(groundAt(x,Z),Math.min(on(sA,x,Z),on(sB,x,Z)))};pieces.push(pad)}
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
  // The shelter landing continues along the dry bank. The inboard
  // return skirts the old rain tree and meets the hillside at deck grade.
  const edge=[[75,-35],[84,-35],[88,-28],[91,-27],[98,-32.6],[106,-39.3],
    [114,-46],[117,-46],[118,-43],[115,-40],[105,-31],[97,-24],[90,-18],
    [86,-15],[79,-16],[74,-21],[73,-26],[73,-32]];
  const pier=canopy.pier=shaped(95.5,-30.5,45,31,22.6,'canopyPlank',polygonBands(edge),.44);
  pier.guards=[];
  // Leave the west bridge throat, north walk and bank side open.
  for(let i=6;i<16;i++){
    const a=edge[i],b=edge[i+1],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);
    const rail=boundedShape(a[0]+dx/2,a[1]+dz/2,Math.abs(dx)+.36,Math.abs(dz)+.36,pier.h+1.14,
      'bridgeRail',(x,z)=>{
        const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(L*L));
        return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)<.16;
      },1.31);
    pier.guards.push({a,b});
    canopy.rails.push(rail);
  }
  pier.outline=edge;pier.deckAt=canopy.floor.deckAt;
  pier.topAt=(X,Z)=>pier.deckAt(X,Z)??pier.h;
  // Rest pavilion. The deck itself is one bay of the shared walk polygons.
  // Seating stays off the straight lines between the three stair mouths.
  const rest=canopy.rest=restPavilion();
  {
    const kit=d.palm.court.kit,{h,tree,tables,guards}=rest;
    const solid=[];
    const disc=(x,z,r,top,thickness,kind='picnic')=>{
      const b=shaped(x,z,2*r,2*r,top,kind,(u,v)=>hyp(u-x,v-z)<r,thickness);b.footprintBox=true;solid.push(b);return b;
    };
    // Square to the boards: flat faces let a shoulder slide past on either axis.
    solid.push(bed(tree.x,tree.z,2*tree.r,2*tree.r,h+tree.seat,'picnic',tree.seat));
    disc(tree.x,tree.z,.42,h+4.6,4.6,'canopyTrunk');
    for(const {x,z} of tables){
      disc(x,z,kit.tableR,h+kit.tableH,kit.tableH);
      disc(x,z,.11,h+kit.shadeH,kit.shadeH-kit.tableH);
      for(const sign of [-1,1]){
        solid.push(bed(x+sign*kit.seat,z,kit.seatD,kit.seatL,h+kit.seatH,'picnic',kit.seatH));
        solid.push(bed(x,z+sign*kit.seat,kit.seatL,kit.seatD,h+kit.seatH,'picnic',kit.seatH));
      }
      const shade=disc(x,z,kit.shadeR,h+kit.shadeH,.15);
      shade.flight=true;
      shade.topAt=(u,v)=>{const r=hyp(u-origin-x,v-z);return shade.h-r*(.18+.145*r)};
    }
    for(const {a,b} of guards){
      const dx=b[0]-a[0],dz=b[1]-a[1],len2=dx*dx+dz*dz;
      const rail=boundedShape(a[0]+dx/2,a[1]+dz/2,Math.abs(dx)+.36,Math.abs(dz)+.36,h+1.14,'bridgeRail',(x,z)=>{
        const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/len2);
        return hyp(x-a[0]-t*dx,z-a[1]-t*dz)<.16;
      },1.31);
      canopy.rails.push(rail);solid.push(rail);
    }
    // Drawn by the fitted timber and the picnic kit, not as raw collider boxes.
    for(const b of solid)b.courtFixture=true;
    rest.solid=solid;
  }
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
    const solid=boundedTerrainShape((ridge.x0+ridge.x1)/2,z,ridge.x1-ridge.x0+.2,v1-v0+1,top,'riverStone',
      (x,z)=>x>=ridge.x0&&x<=ridge.x1&&z-ridge.centre(x)>=v0&&z-ridge.centre(x)<=v1,top-bottom);
    ridge.shell.push(solid);
  };
  ridgeBlock(-5.8,-ridge.half,19.8,26.95);
  ridgeBlock(ridge.half,5.6,19.8,26.95);
  for(let i=0;i<14;i++){
    const a=-ridge.half+2*ridge.half*i/14,b=-ridge.half+2*ridge.half*(i+1)/14;
    ridgeBlock(a,b,Math.min(ridge.soffit(a),ridge.soffit(b)),26.95);
  }
  // The final nosing steps onto existing bank or pier collision. Only
  // follow this small drop while crossing a live abutment, never a broken span.
  const abutments=Object.values(canopy.spans).flatMap(sp=>[sp.segs[0],sp.segs.at(-1)]);
  canopy.floor.atSill=pier.atSill=(X,z)=>{
    const x=X-origin;
    for(let i=0;i<abutments.length;i++){
      const s=abutments[i],p=i%2?s.b:s.a;
      if(Math.abs(x-p[0])>3||Math.abs(z-p[1])>3||s.broken())continue;
      if(Math.abs(s.along(x,z)-(i%2?s.L:0))<.85&&Math.abs(s.across(x,z))<=s.half+.14)return true;
    }
    return false;
  };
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
   // Keep the seeded forest tied to the original planting exclusions.
   // Walk the outside of the thicket, not diagonally through its collider.
   canopy.plantingB=canopy.routes.B.slice();
   canopy.plantingC=canopy.routes.C.slice();
   // Follow the built decks: round the pavilion tree, straight into the
   // cove landing, and square through the lagoon junction.
   canopy.routes.B.splice(8,1,[96.476,-67.265],[99.3,-70.5],[100.6,-74.5],[101.4,-78]);
   canopy.routes.C.splice(0,1,[99.3,-70],[103.4,-68],[110.21,-67.7]);
   canopy.routes.C.splice(canopy.routes.C.indexOf(e0)-1,1,[160.534,-45.227]);
   canopy.routes.C.splice(canopy.routes.C.indexOf(e1)+1,1,[169.329,-64.725],[180.08,-64.725],[180.08,-74.6]);
   canopy.routes.C.splice(canopy.routes.C.indexOf(s0),0,[130.1,-119.82],[130.1,-111.5]);
   canopy.routes.C.splice(canopy.routes.C.indexOf(i1)+1,0,[191.05,-91.4],[191.05,-96.65],[186.8,-97.73]);
   canopy.junction=padC('junction');canopy.culvertApproach=[112,-119]}
  // Sightline screens (solid planting / rock piles) on land, clear of every route.
  const screen=(x,z,w,dd,ht,kind='canopyHedge')=>{const g=groundAt(x,z),b=bed(x,z,w,dd,g+ht,kind,g+ht+8);b.ground=g;return b};
  canopy.hedges=[screen(43,-96,3,9,2.6),screen(66,-128,9,3,2.6,'canopyRock'),screen(126,-82,8,3,2.4),screen(92,-36,3,7,2.4,'canopyRock'),
    screen(188,-92,3,7,2.4),screen(140,-128,8,3,2.4,'canopyRock'),screen(226.5,-56,2,8,2.6)];
  // The inlet screen previously occupied the inside of the lower step.
  // Keep its old exclusion for the seeded grove, fit the solid bed to the trimmed plants.
  const thicket=canopy.hedges.find(h=>h.x===origin+188);
  thicket.reserve={x:thicket.x,z:thicket.z,w:thicket.w,d:thicket.d};
  Object.assign(thicket,{x:origin+187.58,z:-92.81,w:2.12,d:4.14});
  // Solid cores on the dry shoulders only; leave the river bed and ring lane open below the lintel.
  canopy.outcrop=[bed(144,-114,6,4.6,28.4,'riverStone'),bed(148,-96,6,4.6,28.4,'riverStone'),
    bed(146,-105,5,15,30,'riverStone',3.4)];
  // ---- Ring grate: low curved permeable bars (1.5 over the restored water), seated into both banks.
  const grateNear=(x,z)=>{let best=1e9;for(let i=0;i<GRATE.length-1;i++){const a=GRATE[i],b=GRATE[i+1],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz));best=Math.min(best,hyp(x-a[0]-dx*t,z-a[1]-dz*t))}return best};
  // The ring grate only asks whether a point is within .22m of any segment.
  // Precompute padded bounds and keep the original exact projection and hypot
  // for candidate segments; no collision threshold or shape changes.
  const grateSpans=GRATE.slice(1).map((b,i)=>{const a=GRATE[i],dx=b[0]-a[0],dz=b[1]-a[1];return {a,dx,dz,den:dx*dx+dz*dz,x0:Math.min(a[0],b[0])-.220000001,x1:Math.max(a[0],b[0])+.220000001,z0:Math.min(a[1],b[1])-.220000001,z1:Math.max(a[1],b[1])+.220000001}});
  const grateSafe=grateSpans.every(g=>Number.isFinite(g.den)&&g.den>0);
  const grateHit=(x,z)=>{
    if(!grateSafe)return grateNear(x,z)<.22;
    for(const g of grateSpans){if(x<g.x0||x>g.x1||z<g.z0||z>g.z1)continue;const {a,dx,dz,den}=g,t=clamp(((x-a[0])*dx+(z-a[1])*dz)/den);if(hyp(x-a[0]-dx*t,z-a[1]-dz*t)<.22)return true}return false;
  };
  canopy.grate=shaped(63,-10,26,33,LV.water+1.5,'canopyGrate',grateHit,LV.water+1.5-LV.apron+.6);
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
      wheel:{x:.8,z:bankEdge-31.9,y:BANK+15.58,r:15.5,yaw:.39,period:2.3,cars:12,turn:0,angle:0,speed:0,
        ...lay?.wheel}}; // private wide-terrace layout only: square to the plaza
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
    // The short west return is closed rock now (bankClosure), so it needs no rail.
    rail(-24.85,-68.2,16.3,.14,W.ridge.h);
    for(const [a,b] of [[-119,W.land.z-5],[W.land.z+5,-68.2]])
      rail(-16.88,(a+b)/2,.14,b-a,W.ridge.h);
    const S=orange.summit;
    if(lay)lay.guard(rail,W.rails);
    else{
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
    }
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
    const hunt=canopy.hunt=canopyPursuit(canopy,origin,platforms,works);
    let sightHeight=1.30;
    // Extend from the mouth back into the solid rim. Keep the attacks,
    // clearance checks, colliders and the built shell in one local frame.
    canopy.outlets=[
      Object.assign(canopy.culvert,{name:'Timber',yaw:0,setback:5.6,reach:8.6}),
      ...sideInlets.map(({o,pipe})=>({...o,x:origin+o.x,pipeX:origin+pipe[0],pipeZ:pipe[1]}))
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
          const u=a+origin-o.pipeX,v=b-o.pipeZ,f=u*sn+v*cs;
          return Math.abs(u*cs-v*sn)<half&&f> -depth&&f<.65;
        };
        o.headwall=boundedTerrainShape(o.pipeX-origin+sn*mid,o.pipeZ+cs*mid,
          w*Math.abs(cs)+len*Math.abs(sn),w*Math.abs(sn)+len*Math.abs(cs),
          28.205,'culvertHeadwall',contains,10);
      }
      const site={point,yaw:o.yaw,bed,floor:(a,b)=>canopy.fill?Math.max(bed(a,b),canopy.river.surface):bed(a,b),
        // Surviving bay bots wade once the river refills (boss.js keeps them above it).
        water:(a,b)=>canopy.fill>0&&canopy.river?.contains(a,b)?canopy.river.surface:null,
        near:p=>forward(p)>1&&forward(p)<o.reach+3&&Math.abs(side(p))<6&&p.y<LV.ground+.35,
        aim:(p,dir)=>point(Math.max(-2.6,Math.min(2.6,side(p)+dir*2.8)),Math.max(5.5,Math.min(o.reach,forward(p))))};
      // See the player from the outlet, then keep facing them across
      // the court. Neither memory nor a bay bot can start an unseen intro.
      // Measure from the live carrier, not the outlet mouth. Widen the
      // attack fan down long lanes without reaching around the headwall.
      const range=i===2?51:55,wide=[12,14,15][i];
      const seen=()=>i===2||!!(canopy.intros&o.bit);
      site.retains=p=>seen()&&hunt.court(p);
      site.scopeTop=6.25;
      site.notice=p=>{
        if(!site.retains(p))return false;
        const b=o.station.boss;
        if(Math.hypot(p.x-b.x,p.z-b.z)>range)return false;
        hunt.refresh();
        return hunt.carrierSight(b,p,sightHeight,site);
      };
      // The same flight time drives clearance and release. Give distant
      // throws more hang time without changing the close-range rhythm.
      site.extraFlight=d=>Math.max(0,d-range/2)*.022;
      // Stone's dry side channel reaches the carrier's shoulder. A mark
      // there is still in the court and has to pass the same sight and
      // scoop-to-ground checks as a forward shot.
      if(i===2)site.sideShot=(p,b)=>{
        const f=forward(p),u=side(p);
        // The south channel curves sideways past the old fan to the
        // bend at (136,-43). Only admit its actual bed up to that turn.
        if(u>Math.max(wide,f*.87)&&f>1&&p.x-origin>=136-2.4&&canopy.river.contains(p.x,p.z))return true;
        return f>=-.65&&f<=1&&Math.abs(u)<=wide&&
          Math.hypot(p.x-b.x,p.z-b.z)<=16;
      };
      site.canLob=(p,st)=>{
        const f=forward(p),b=st.boss,d=Math.hypot(p.x-b.x,p.z-b.z);
        if(d>range)return false;
        if((f<=1||Math.abs(side(p))>Math.max(wide,f*.87))&&!site.sideShot?.(p,b))return false;
        const h=hunt.floor(p),yaw=Math.atan2(p.x-b.x,p.z-b.z);
        return Math.abs(p.y-h)<3.5&&hunt.arc(st.scoop(yaw),p,st.t.FLIGHT+site.extraFlight(d),st.t.BOMB_R);
      };
      site.smallShot=(e,p,gun)=>Math.abs(p.y-e.y)<3.5&&hunt.clear(e,p,.8)&&hunt.arc(gun.scoop(),p,1.15,.26);
      site.targetFloor=hunt.floor;
      site.track=(e,p)=>{hunt.refresh();return hunt.court(p)};
      site.canStep=(e,x,z)=>hunt.step(x,z,e.y)!=null;
      site.level=e=>{
        const y=hunt.surface(e.x,e.z,e.y+.28),w=site.water(e.x,e.z);
        return w==null?y:Math.max(y,w-.42);
      };
      site.follow=hunt.follow;
      // Only the extra's shot needs its exact old stage mark on approach.
      site.approach=p=>i===1&&!seen()?Math.max(0,Math.min(1,(Math.hypot(p.x-x,p.z-z)-17.4)/7)):1;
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
          const dx=p.x-st.pad.x,dz=p.z-st.pad.z,bridge=i===0;
          const ahead=dx*Math.sin(o.yaw)+dz*Math.cos(o.yaw);
          if(ahead<0||Math.hypot(dx,dz)>(bridge?16.3:17))continue;
          // A jumping arrival can already be standing on the bridge.
          // Never take a supporting deck away during a camera lock.
          if(bridge&&canopy.spans.source.pieces.some(q=>q.contains(p.x,p.z)))continue;
          canopy.intro={o,bridge,t:0,hit:bridge?2.2:1.6,end:bridge?4.58:3.78};
          break;
        }
        if(!canopy.intro)return false;
      }
      const cut=canopy.intro,{o,hit,bridge}=cut;
      cut.t+=dt;
      if(!cut.struck&&cut.t>=hit-1e-8){
        cut.struck=true;
        markEntrances(canopy.intros|o.bit);
        parkSave.save();
        globalThis.sound?.(bridge ? 'snap' : 'impact');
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
      sightHeight=env.canopySightHeight??1.30;
      for(const o of canopy.outlets){
        const st=o.station,b=st.boss;
        // A committed bay wave finishes rolling out even after the boss is retired.
        if(!st.active){st.tickUnits(dt);continue}
        if(b.sightGeneration!==b.generation){
          b.sightGeneration=b.generation;b.scope=0;
        }
        if(!b.tracking&&!b.scope&&b.state==='idle'&&Math.hypot(env.player.x-b.x,env.player.z-b.z)>56&&!st.wave.on&&!st.bombs.length)continue;
        // A hidden target cannot trigger a windup while the sight is
        // rising. Keep the optic up through the tell, not through the toss.
        st.site.raiseSight=false;
        const stage=b.stage;
        st.update(dt,env);
        if(stage!==b.stage&&(b.stage==='explosion'||b.stage==='wreck')&&!(canopy.mask&o.bit))
          sprayCoins(o.bit,b.x,b.y+2.55,b.z,env.player);
        const lift=b.state==='idle'?st.site.raiseSight:b.state==='aim'&&b.scope===1;
        b.scope=lift?Math.min(1,b.scope+dt/.18):Math.max(0,b.scope-dt/.23);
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
  // Legacy placeholder logs removed; the authored culvert obstruction remains.
  canopy.debris=[];
  // A few separated low puddles on the exposed bed before the clear (view only: no water object, no current).
  canopy.puddles=[[2,.5,1.6],[5,.4,1.3],[9,.6,1.8],[14,.3,1.4],[18,.7,1.5],[22,.4,1.3]].map(([s,t,r])=>{const k=Math.round((s+t)*LPER)%LOOP.length;return {x:LOOP[k][0]+.6,z:LOOP[k][1]-.4,r}});
  // River water object: physically present only once the jam is cleared (fill > 0); rises from the dry bed.
  canopy.river=canopy.basin={x:origin+(PL.x0+PL.x1)/2,z:(PL.z0+PL.z1)/2,w:PL.x1-PL.x0,d:PL.z1-PL.z0,h:LV.bed-.4,surface:LV.sheen,kind:'canopyBasin',contains:(X,Z)=>wet(X-origin,Z),floorAt:(X,Z)=>groundAt(X-origin,Z)};
  // Current: the loop and source for swimmers and waders; a gentle .35 into the inlet, .6 down the outlet back to the
  // loop (nothing gets stranded); the lagoon and apron are calm.
  canopy.flow=(X,Z,y)=>{
    if(canopy.fill<=0)return null;const x=X-origin;if(!wet(x,Z)||y>canopy.river.surface+.05||canopy.fill<1&&groundAt(x,Z)>=canopy.river.surface)return null;
    const k=cellOf(x,Z),ch=GR.c[k];if(ch===4||ch===5)return null;
    const v=(ch===6?.35:ch>=8?.46:ch===7?.6:y<canopy.river.surface-.5?.9:.7)*canopy.fill;return {x:GR.tx[k]*v,z:GR.tz[k]*v};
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
    if(bluff)boundedShape(cx,cz,w+.6,dd+.6,31,'canopyRim',(x,z)=>edgeNear(a,b,x,z)<.55,15);
    if(kind==='rim'){
      // The two high rock piles at z -128 give a charged jump enough
      // altitude to clear the old crown. Raise just the backing runs.
      const high=Math.max(a[1],b[1])<=-132&&[66,140].some(x=>edgeNear(a,b,x,-128)<14);
      const crown=high?32:RIM;
      const piece=boundedShape(cx,cz,w,dd,crown,'canopyRim',(x,z)=>edgeNear(a,b,x,z)<.3,crown-10);
      Object.assign(piece,{a,b});canopy.rim.push(piece);return;
    }
    let lo=1e9,hi=-1e9;for(let t=0;t<=1;t+=.05){const g=groundAt(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);lo=Math.min(lo,g);hi=Math.max(hi,g)}
    const piece=boundedShape(cx,cz,w,dd,hi+1.3,'bridgeRail',(x,z)=>edgeNear(a,b,x,z)<.22,hi+1.3-lo+2);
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
      const panel=boundedTerrainShape((a[0]+b[0])/2,(a[1]+b[1])/2,Math.abs(dx)+.6,dz+.6,a[2]+west.height,'fence',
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
  // Fixed deck offsets preserve the five jumps at the upper Gap waterline.
  // Captured telescoping guides stop under the decks at every height.
  d.gapPontoons=[
    [23.3,-38.4,3.8,3.8,.72,.54,.44],
    [23.8,-45.8,3.7,3.7,3.90,.78,1],
    [28.45,-46.65,3.55,3.35,7.12,.78,1],
    [30.15,-42.65,3.45,3.4,10.36,.92,1]
  ].map(([x,z,w,depth,freeboard,dryLift,drumScale])=>{
    const kind='canopyFloat',deck=bed(x,z,w,depth,freeboard,kind,.52);
    deck.previousH=deck.h;
    deck.bottomAt=()=>deck.h-deck.thickness;
    const guides=[-1,1].map(side=>{
      const u=x+side*(w/2-.72),r=.22,top=freeboard-.49,base=seabed.height(u,z)-.10;
      return Object.assign(boundedShape(u,z,2*r,2*r,top,kind,
        (px,pz)=>(px-u)**2+(pz-z)**2<r*r,top-base),{r,base});
    });
    return {deck,guides,freeboard,dryLift,drumScale};
  });

  // First-match order: spans, grate, debris and screens are tested before the landform beneath them.
  for(const b of [...rest.solid,...canopy.outcrop,...ridge.shell,...canopy.hedges,canopy.grate,...canopy.debris,...allPieces,pier].reverse()){platforms.splice(platforms.indexOf(b),1);platforms.unshift(b)}
  canopy.rockFit=fitCanopyRock(bed,canopy,origin);
  // Prefer authored features, then the surveyed rock surface, then terrain.
  for(const b of canopy.rockFit)platforms.splice(platforms.indexOf(b),1);
  platforms.splice(platforms.indexOf(canopy.floor),0,...canopy.rockFit);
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
  function restoreOutlets(mask,bits,fill){
    markEntrances(bits);
    canopy.mask=mask;canopy.open=mask===7;canopy.fill=stages[clears()];
    if(canopy.open&&d.pumps<2&&Number.isFinite(fill))canopy.fill=clamp(fill);
    // A completed checkpoint already has its population before the first frame.
    // Live refills and partial loads start empty. In-place retries keep their groups.
    canopy.restoreGuests();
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
      const riding=p&&live&&!b.broken&&!carried&&d.aboard(p,b);
      b.previousH=p?b.h:h;b.x=x+origin;b.z=z;b.h=h;b.broken=!live;
      if(!p)continue;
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
  function hydroTick(p,dt,settled=false){
    const H=canopy.hydro,Tb=H.turbine,W=H.wheel;H.q=canopy.fill>=1?clamp((canopy.river.surface-H.lip)/.6):0;
    Tb.speed+=(H.q-Tb.speed)*(settled?1:Math.min(1,dt/1.4));if(Tb.speed<.002&&!H.q)Tb.speed=0;Tb.spin+=dt*Tb.speed*3.2;
    const drive=Tb.speed>.8?Tb.speed:0;W.speed+=(drive-W.speed)*(settled?1:Math.min(1,dt/2.6));if(W.speed<.002&&!drive)W.speed=0;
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
  function feedGapFromCanopy(){
    // Check the actual settled height after this tick's water update.
    // The existing durable pump milestone makes the transition once-only.
    if(d.pumps!==1||canopy.mask!==7||!canopy.open||canopy.river.surface<LV.water)return;
    d.pumps=2;d.notice=3.2;
    d.message='River full · Water is filling the Gap · West shortcut open';
    palm.lockGates();globalThis.sound?.('heart');parkSave.save();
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
    }
    canopySettle();
    feedGapFromCanopy();
    hydroTick(p,dt);
  }
  {
    const baseWater=d.waterAt,inBasin=p=>canopy.fill>0&&(canopy.fill===1||groundAt(p.x-origin,p.z)<canopy.river.surface)&&canopy.river.contains(p.x,p.z)&&p.y>=canopy.river.h-.001;
    d.waterAt=p=>inBasin(p)?canopy.river:baseWater(p);
    // Enemy defeat can reject dry positions conservatively before sampling
    // the precise water/floor. Keep all ambiguous positions, and disable
    // the broadphase if another world extension replaces waterAt.
    const currentWaterAt=d.waterAt,trainingTop=Math.max(-Infinity,...(tutorial?.pools??[]).map(b=>b.surface));
    const close=(p,b)=>Math.abs(p.x-b.x)<=b.w/2+1e-6&&Math.abs(p.z-b.z)<=b.d/2+1e-6;
    const below=(p,s)=>p.y<=s-.12+1e-6;
    d.enemyWaterPossible=p=>{
      if(d.waterAt!==currentWaterAt)return true;
      // The chute crossing is the westernmost water (local x = -126).
      // Pond starts at -124, runout at -49, and even the Gap recess,
      // tutorial, Wave and Canopy are farther east. Keep the edge itself.
      if(p.x<crossingWater.x-crossingWater.w/2)return false;
      if(below(p,trainingTop)||water.surface>.05&&below(p,water.surface))return true;
      if(below(p,runout.surface)&&close(p,runout))return true;
      // The crest is <= (0.82+1.66) * 1.32 * 1.044 < 3.5;
      // contact interpolates within those vertex heights.
      if(close(p,wave)&&below(p,Math.max(wave.surface,pools.wave.surface)+(pools.wave.waves.on()?3.5:0)))return true;
      if(below(p,reeds.water.surface)&&close(p,reeds.water))return true;
      if(below(p,crossingWater.surface)&&close(p,crossingWater))return true;
      // The exact Canopy wet predicate begins with this plateau rectangle.
      if(canopy.fill>0&&below(p,canopy.river.surface)&&p.x>=origin+PL.x0-1e-6&&p.x<=origin+PL.x1+1e-6&&p.z>=PL.z0-1e-6&&p.z<=PL.z1+1e-6)return true;
      return false;
    };
  }
  {
    const baseReset=d.reset;
    d.reset=function(p,active,clubRetry=false){baseReset.call(this,p,active,clubRetry);resetFights(active);canopySettle();lift2.h=lift2.goal=lift2.low;lift2.door=lift2.dwell=lift2.idle=0;lift2.armed=true;cabRoof.h=11.38;cabRoof.base=11.2};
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
        roaming:!!TL,period:TL?TL.T:1,offset:o.offset||0,kid:o.kid,personality:o.personality,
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
          const pace=l/e.d*Math.min(1,start?f/start:1,end?(1-f)/end:1)/norm;
          const P=o.personality;let skip=0;
          // Rare low skips only on the wide, open, flat hub route; disable
          // on short legs and toward intersections, ledges and fences.
          if(P?.skip&&pace>1.15&&progress*l>2.1&&(1-progress)*l>2.1){
            const k=((t+P.seed*1.67)%P.skip+P.skip)%P.skip;
            const cx=d.crowd?.localX,cz=d.crowd?.localZ;
            const room=cx===undefined?1:smoothT(clamp((Math.hypot(cx-x,cz-z)-1.8)/.9));
            if(k<.42)skip=.17*Math.sin(Math.PI*k/.42)*room;
          }
          return {x:x+side*(e.b[1]-e.a[1])/l,y,z:z-side*(e.b[0]-e.a[0])/l,h:e.h,
            v:P?Math.min(1,pace/.65):1,s:progress*l,pace,skip};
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
      [route([[10,-24],[9,-10],[9,2],[12,18],[21.5,21.4],[36,24],[41,28],[36,38],[24,37.4],[13.6,38.9],[10.5,36],[11.1,30]],{pause:[[2,[5,Math.PI/2]],[5,[3,Math.PI/2]]]}),5,1.25],
      [route([[-25,45],[-14,47.5],[0,43],[14,46.3],[20,43.9],[24.65,42.5]],{loop:false,pause:[[0,[3,0]],[5,[3,0]]]}),4,1.1]
    ];
    const agents=[];
    // Only pending impacts, moving loads and guests awaiting re-entry.
    const beltGuests=new Set();
    function resetBeltGuests(){
      for(const a of beltGuests){
        a.sweep=null;a.beltHidden=false;a.touching=false;a.lastQ=null;
      }
      beltGuests.clear();
    }
    // Fixed identity, independent of shell/wardrobe and frustum. Authored
    // safe route tracks, with a mix of quick regulars and unhurried visitors.
    const hubKids=new Set([1,4,10,15,19]);
    hub.forEach(([R,n,sp],ri)=>{for(let i=0;i<n;i++){
      const id=agents.length,kid=hubKids.has(id),runner=kid&&id!==10||[2,8,13,20].includes(id);
      const personality={seed:id+11,jog:runner,sun:id%4===1||id%7===0,
        skip:kid&&(ri===0||ri===4)?5.7+id%5*.87:0};
      agents.push(agent({route:R,speed:runner?sp*(kid?1.78:1.62):sp,
        offset:i/n,kid,personality,accent:pick(id+ri)}));
    }});
    for(const [x,z,h] of [[12.5,-6,Math.PI/2],[12.8,1,Math.PI/2],[-30,19.3,Math.PI]])agents.push(agent({at:[x,z],face:h,accent:pick(agents.length)}));
    // Civilian walk pockets in the Canyon fan, not the diagonal return throat, the
    // Summit landing or the elevated ore tram. The default contact registry applies.
    const canyonWalks=[
      [[-77,47],[-81,52],[-76,54]],
      [[-85,51],[-88,54],[-85,58]],
      [[-74,66],[-73,71],[-77,72]],
      [[-69,74],[-67,79],[-65,75]],
      [[-62,49],[-66,47],[-68,51]],
    ];
    canyonWalks.forEach((p,i)=>agents.push(Object.assign(agent({
      route:route(p,{y:d.orange.pad.h,pause:[[i%3,[1.5+i*.28]]]}),zone:'canyon',
      speed:.88+i*.045,offset:i*.177,accent:pick(7-i)
    }),{wardrobeSlot:i})));
    // Filter Works staff: 10 here plus the 2 already on the coolant deck (staff-crew.js) = 12 once Filter Works is restored.
    const sx=works.site.dx,sz=works.site.dz,online=()=>!!works.online,eng=(o,station)=>{
      const a=agent({role:'engineer',zone:'works',dress:'engineer',accent:0xdde62a,shown:online,...o});
      if(station){
        // Reassign three existing posts. A legacy solved Works may have no statue.
        const [job,dx,dz,h]=station,post=a.pose;
        a.inspecting=()=>works.online&&works.cleared&&works.breach.frozen;
        a.pose=t=>{
          if(!a.inspecting())return post(t);
          const {stopZ,ZC}=works.breach.finale;
          return {x:sx+stopZ+dx,y:works.arena413.floor,z:sz+ZC+dz,h,v:0,s:0,inspection:job};
        };
      }
      agents.push(a);
    };
    const floor=route([[84,44.5],[138,44.5],[138,57],[84,57]],{pause:[[1,[3,0]],[3,[3,Math.PI]]]});
    eng({route:floor,speed:1,offset:0,clip:true});eng({route:floor,speed:1.05,offset:.33});eng({route:floor,speed:.95,offset:.66,clip:true});
    eng({at:[101,47.6],face:0},['survey',-3.86,2.42,2.02]);eng({at:[125,41.3],face:Math.PI,clip:true});
    const deck=route([[92,23.5],[150,23.5]],{y:20,loop:false,pause:[[0,[4,Math.PI/2]],[1,[4,-Math.PI/2]]]});
    eng({route:deck,y:20,speed:1,offset:0,clip:true});eng({route:deck,y:20,speed:.9,offset:.5});
    const control=route([[80,30.2],[80,36]],{y:20,loop:false,pause:[[0,[5,Math.PI]],[1,[5,0]]]});
    eng({route:control,y:20,speed:.8,clip:true});eng({at:[72.5,35.6],y:20,face:-Math.PI/2},['tap',3.327,.69,-Math.PI/2]);eng({at:[74,30.2],y:20,face:Math.PI},['record',4.24,-1.86,-1.04]);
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
      const along=(u,m,out)=>{u=((u+m/Ln)%1+1)%1;const k=u*L.length,i0=Math.floor(k)%L.length,i1=(i0+1)%L.length,f=k-Math.floor(k);
        const x=L[i0][0]+(L[i1][0]-L[i0][0])*f,z=L[i0][1]+(L[i1][1]-L[i0][1])*f;
        if(!out)return [x,z];
        out[0]=x;out[1]=z;return out};
      // One sticky bit per drift slot, shared by contact, crowd and tube instances.
      const allSlots=(1<<N)-1,centre=[0,0];
      let admitted=0,lastCheck=-Infinity;
      canopy.restoreGuests=()=>{admitted=canopy.open&&full()?allSlots:0;lastCheck=-Infinity};
      canopy.guestShown=i=>full()&&(canopy.previewGuests||canopy.open&&!!(admitted&(1<<GU[i][0])));
      canopy.guestsDue=t=>admitted!==allSlots&&full()&&canopy.open&&!canopy.intro&&
        (t<lastCheck||t-lastCheck>=.25)&&!canopy.outlets?.some(o=>o.station?.active);
      canopy.admitGuests=(t,p,outside)=>{
        lastCheck=t;
        for(let g=0;g<N;g++){
          if(admitted&(1<<g))continue;
          along(g/N+t*.6/Ln,0,centre);
          // Max stagger + breathing + drift < 4 m. Keep even the nearest
          // member beyond the 30 m recycle radius, including under bridges.
          const x=origin+centre[0],z=centre[1];
          if((x-p.x)**2+(z-p.z)**2>34*34&&outside(x,canopy.river.surface,z))admitted|=1<<g;
        }
      };
      canopy.guestAt=(j,t)=>{const [g,off,side]=GU[j],u=g/N+t*.6/Ln,c=along(u,0),a=along(u,-4),b=along(u,4);
        // Formation frame from a smoothed ±4 m chord, so the spacing holds through the bends and nobody jumps.
        const tl=Math.hypot(b[0]-a[0],b[1]-a[1])||1,tx=(b[0]-a[0])/tl,tz=(b[1]-a[1])/tl,w=GU.some((q,m)=>m!==j&&q[0]===g)?.55:.8;
        const m=off+.15*Math.sin(t*.37+j*1.7);
        const x=c[0]+tx*m+tz*side+Math.sin(t*.4+g)*w,z=c[1]+tz*m-tx*side+Math.cos(t*.3+g)*w;
        return {x,z,y:canopy.river.surface,h:Math.atan2(tx,tz),group:g}};
      for(let i=0;i<GU.length;i++)agents.push(Object.assign(agent({at:[0,0],accent:pick(agents.length+3)}),{zone:'canopy',ringIndex:i,seated:true,shown:()=>canopy.guestShown(i),period:Ln/.6,
        pose(t){
          const r=canopy.guestAt(i,t),phase=((t+i*8.23)%41+41)%41;
          const recliner=[0,3,6,10,13].includes(i);
          const lounge=recliner?smoothT(clamp((phase-2)/1.8))*smoothT(clamp((34-phase)/1.7)):0;
          return {x:r.x,y:r.y-.06,z:r.z,h:r.h,v:0,s:0,seated:true,lounge};
        }}));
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
      // The hood remains solid to Joelbot even at full shutter travel.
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
      const dryRoute=sequence([{walk:[[-24.3,14,PLAZA],[-23,11,PLAZA],[-22,7,PLAZA],
        ...back.slice(5,back.findIndex(q=>q[0]===-130&&q[1]===1.3)) ,[-130,1.3,PLAZA+4]],speed:walk}]);
      const dryWalker=seqAgent({seq:dryRoute});
      const delivery=sequence([{walk:[[-24.3,14,PLAZA],pickup],speed:walk},
        {wait:.95,at:pickup,face:0},{walk:carryPath,speed:1.75}]);
      const dropAt=delivery.T,rollAt=dropAt+.72,land=belt.start-1.1;
      const hiddenX=belt.hood-1.18,hiddenAt=rollAt+(land-hiddenX)/belt.speed,returnEnd=hiddenAt+.48;
      const route=sequence([{walk:back,speed:walk}]);
      for(const ev of route.ev)ev.t+=dropAt+1;
      route.ev.unshift(...delivery.ev,{t:dropAt,d:1,x:unload[0],z:belt.z,y:PLAZA,h:-Math.PI/2});
      route.T+=dropAt+1;
      const walker=seqAgent({seq:route});
      // Real dry pavers only, strictly outside the gate sweep, rails and stairs.
      // The plaza bends roomily before the arch; the long straight approach
      // behind it is the only place we let guests pass. Pair separation is
      // decided in this same simulation clock, never in the crowd renderer.
      const atX=(from,to,x)=>{
        const e=route.ev.find(e=>e.a?.[0]===from&&e.b?.[0]===to);
        return e.t+e.d*(x-from)/(to-from);
      };
      const plazaSide=atX(-30,-42,-30),plazaFull=atX(-30,-42,-34),
        plazaMerge=atX(-30,-42,-37),plazaEnd=atX(-30,-42,-40.8);
      const wideStart=atX(-50,-72,-54),wideFull=atX(-50,-72,-60),
        wideMerge=atX(-72,-99,-92),wideEnd=atX(-72,-99,-97);
      const passing=(t)=>t>=wideFull&&t<=wideMerge;
      const span=(t,a,b,c,d)=>ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)));
      const stride=(a,t)=>a.laps?
        span(t,plazaSide,plazaFull,plazaMerge,plazaEnd)*.70+
        span(t,wideStart,wideFull,wideMerge,wideEnd):0;
      const foot=(a,t)=>{
        const f=stride(a,t);
        if(!f)return 0;
        const x=a.id*.97+a.laps*.69;
        return a.side*f*(.72+.075*Math.sin(x)+.055*Math.sin(t*.17+x));
      };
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
      // Body riders reserve clearance, never dispatch a hull. Keep the same
      // agent in both detail tiers until the return walk reaches its post.
      const diverted=new Set(),mouth=[null,null,null];
      function displace(a,q,dx,dz){
        if(!open()||!palm.gate.broken||palm.clear.active||a.trip||dz<=0)return false;
        const gate=palm.gate.z-palm.gate.d/2-.12;
        if(q.z+dz<gate)return false;
        const cross=q.x+dx*Math.max(0,(gate-q.z)/dz);
        const i=staff.trays.findIndex(t=>Math.abs(cross-(t.x-origin))<1.50);
        if(i<0||mouth[i]||riders[i]||freeAt[i]>now||d.sliding?.course===palm.courses[i]||
          boarding&&boarding!==a&&boarding.lane===i)return false;
        const guard=a.role==='lifeguard',index=line.indexOf(a);
        if(!guard&&index<0&&boarding!==a)return false;
        if(index>=0)line.splice(index,1);
        if(boarding===a)boarding=null;
        const start=rides[i].pose(0);
        a.trip={lane:i,q,cross,gate,stock:!!palm.dispatch?.lanes[i]?.stock,age:0,entry:Math.max(.32,(start.z-q.z)/5),start,
          back:guard?guardRoute(a.post.x,a.post.z):guardRoute(-140,7.6,RUSH),guard};
        a.react=null;a.touching=true;
        if(!guard){a.phase='body';a.ticket=0;a.hull=null;a.rush=false}
        diverted.add(a);mouth[i]=a;
        nextExit=Math.max(nextExit,now+a.trip.entry+rides[i].duration+exitGap);
        return true;
      }
      function bodyPose(a){
        const {lane:i,age,entry,start,q,cross,gate,back:run}=a.trip;
        const ride=rides[i],t=age-entry,poolAge=t-ride.duration;
        if(t<0){
          const f=age/entry,z=q.z+(start.z-q.z)*f;
          const x=z<gate?q.x+(cross-q.x)*((z-q.z)/(gate-q.z)):cross+(start.x-cross)*ease((z-gate)/(start.z-gate));
          return {x,z,y:q.y+(start.y-q.y)*f+.44*Math.sin(Math.PI*f)+(a.trip.stock?.54*ease(f):0),h:q.h*(1-ease(f)),v:0,s:0,seat:f,cheer:f};
        }
        if(poolAge<0){
          const b=ride.pose(t/ride.duration);
          // Vault the waiting tube if present. Never pull it out of stock.
          if(a.trip.stock)b.y+=.54*(1-ease((b.z-11)/1.75))*Math.max(0,1-ease((t-1)/.4));
          return b;
        }
        if(poolAge<poolT)return splashdown(poolAge/poolT,i);
        const walk=(poolAge-poolT)*(a.trip.guard?2.25:1);
        if(walk<dryRoute.T)return dryWalker.pose(walk);
        const u=(walk-dryRoute.T)/(a.trip.guard?2.25:1),b=run.pose(u);
        if(a.trip.guard&&u>run.T-.4)b.h+=(q.h-b.h)*ease((u-run.T+.4)/.4);
        return b;
      }
      function advanceBodies(dt){
        for(const a of diverted){
          const trip=a.trip,i=trip.lane;
          const last=trip.age,arrival=trip.entry+rides[i].duration;
          // In the flume the rider must clear the lane. Once ashore
          // stop the actual return clock, including a displaced guard's.
          if(trip.guard)advanceReaction(a,dt);
          if(a.react?.pauseRoute)continue;
          trip.age+=dt*leadPace(a,i);
          if(last<arrival&&trip.age>=arrival){
            const q=splashdown(0,i);
            globalThis.joelAudio?.parkAt(d,'guest_body_splash',origin+q.x,q.y,q.z,22,.60);
          }
          if(trip.age<trip.entry+rides[i].duration+poolT)continue;
          if(mouth[i]===a)mouth[i]=null;
          if(trip.age<trip.entry+rides[i].duration+poolT+dryRoute.T/(trip.guard?2.25:1)+(trip.guard?trip.back.T:0))continue;
          if(!trip.guard){
            a.phase='walk';a.walk=stairFoot;a.lane=-1;a.age=0;
            const at=line.findIndex(g=>g.walk<=a.walk);
            line.splice(at<0?line.length:at,0,a);
          }
          a.trip=null;a.touching=false;diverted.delete(a);
        }
      }
      function resetQueue(){
        resetBeltGuests();
        for(const a of diverted)a.trip=null;
        diverted.clear();mouth.fill(null);
        now=turn=next=nextExit=serial=0;boarding=null;stageAge=null;
        riders.fill(null);freeAt.fill(0);line.length=0;
        guests.forEach((a,i)=>{
          a.phase='walk';a.lane=-1;a.age=0;a.ticket=0;a.hull=null;a.react=null;a.yield=null;a.moving=false;a.hold=a.rush=false;
          a.laps=0;a.side=0;a.strideRate=0;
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
          if(a.yield){
            const f=a.yield,k=ease(f.age/.28),back=ease((f.age-.21)/.45),merge=ease((f.age-.63)/.75);
            const x=f.x+(f.side-f.x)*k,z=f.z+(Math.min(f.z,8.55)-f.z)*back;
            return {x:x+(q.x-x)*merge,y:f.y+(q.y-f.y)*ease(f.age/.32),
              z:z+(q.z-z)*merge,h:f.h+(q.h-f.h)*merge,v:1,s:f.age*2.8,seat:(f.seat||0)*(1-k)||undefined};
          }
          const t=a.walk,lateral=foot(a,t);
          if(lateral){
            const delta=(foot(a,t+.025)-foot(a,t-.025))/.05;
            q.x+=Math.cos(q.h)*lateral;q.z-=Math.sin(q.h)*lateral;
            q.h+=Math.atan2(delta,walk);
          }
          if(!a.moving)q.v=0;
          else if(a.repeatJog&&t>=returnEnd&&t<stairFoot-.65&&!a.hull){
            q.run=true;q.pace=walk*(a.strideRate||1.67);
          }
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
        return !mouth[i]&&!palm.clear.active&&(!state||state.stock)&&freeAt[i]<=now&&boarding?.lane!==i;
      }
      // Guards use dispatch headway, not the player's more permissive
      // launch check. The guest currently being invited through gets a go.
      function guestClear(i){
        return !riders[i]&&available(i)&&now+boardTime+rides[i].duration>=nextExit&&d.sliding?.course!==palm.courses[i];
      }
      function leadDistance(a,i){
        if(!a)return Infinity;
        if(a.trip){
          if(a.trip.age<a.trip.entry)return 0;
          const u=(a.trip.age-a.trip.entry)/rides[i].duration;
          return u<1?rides[i].distanceAt(u):Infinity;
        }
        return a.phase==='ride'?rides[i].distanceAt(clamp(a.age/rides[i].duration)):Infinity;
      }
      function ahead(r){return leadDistance(r.passing,palm.courses.indexOf(r.course))-r.s}
      function leadPace(a,i){
        const r=d.sliding;
        if(!r?.body||r.passing!==a||palm.courses[i]!==r.course)return 1;
        // The NPC actively clears ahead, at bounded speed, rather than delaying
        // Joelbot or snapping either rider to another point on the slide.
        return 1+.75*clamp((3.7-ahead(r))/3.7);
      }
      function playerLaunch(i,p){
        const t=staff.trays[i],a=boarding?.lane===i?boarding:null;
        const lead=mouth[i]||riders[i],close=leadDistance(lead,i)<4.1;
        const raft=!!palm.dispatch?.lanes[i]?.stock&&!a&&!close;
        const side=p.x>=t.x?1:-1;
        if(a){
          const q=pose(a);boarding=null;
          a.phase='walk';a.lane=-1;a.age=0;a.walk=route.T-.00001;
          a.yield={...q,age:0,side:t.x-origin-side*1.46};
          line.unshift(a);
        }
        freeAt[i]=now+4;next=Math.max(next,now+minGap);
        nextExit=Math.max(nextExit,now+rides[i].duration+poolT);
        return {raft,lead:close?lead:null,side};
      }
      function advanceReaction(a,dt){
        const r=a.react;
        if(!r)return;
        r.elapsed=(r.elapsed||0)+dt;
        if(r.elapsed>=r.end)a.react=null;
      }
      // Clip the grounded part of a skid to the exposed drums. A diagonal
      // can cross a corner between samples even if both ends are outside.
      function beltContact(from,q){
        if(belt.onDrums(q.x+origin,q.z))return q;
        if(!from)return null;
        let lo=0,hi=1;
        for(const [start,delta,min,max] of [[from.x,q.x-from.x,belt.hood,belt.start],
          [from.z,q.z-from.z,belt.z-belt.halfWidth,belt.z+belt.halfWidth]]){
          if(!delta){if(start<min||start>max)return null;continue}
          const u=(min-start)/delta,v=(max-start)/delta;
          lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));
          if(lo>hi)return null;
        }
        const k=(lo+hi)/2,x=from.x+(q.x-from.x)*k,z=from.z+(q.z-from.z)*k;
        return belt.onDrums(x+origin,z)?{x,z}:null;
      }
      function watchBelt(a){
        const {q0,dx,dz}=a.react;
        beltGuests.delete(a); // a second knock may redirect a pending landing
        // The plaza is .14 below the roller tops. Match the player step
        // allowance, but never borrow a landing from another floor.
        if(slide.ready()&&Math.abs(q0.y-belt.height)<=.15&&
           beltContact(q0,{x:q0.x+dx,z:q0.z+dz}))beltGuests.add(a);
      }
      function advanceBeltGuests(dt,p,time){
        for(const a of beltGuests){
          if(a.beltHidden){
            // Keep the original FIFO slot (and any already rolling raft)
            // moving. Reveal the same guest on a distant part of its route.
            const q=a.routePose(time);
            if(a.phase==='board'||Math.hypot(q.x+origin-p.x,q.z-p.z)>30&&Math.hypot(q.x-belt.start,q.z-belt.z)>30){
              a.beltHidden=false;beltGuests.delete(a);
            }
            continue;
          }
          const s=a.sweep;
          if(s){
            s.age+=dt;
            s.x=Math.max(hiddenX,s.x-belt.speed*dt);
            s.z=belt.z+(s.z-belt.z)*Math.exp(-5*dt);
            continue;
          }
          const r=a.react;
          if(!r||!['down','spin'].includes(r.kind)||!a.shown()||(a.hull&&a.walk<rollAt)){
            beltGuests.delete(a);continue;
          }
          const age=time-r.t0;
          if(age<0||r.toss&&age<r.toss.flight)continue;
          const q=a.pose(time);
          if(!(q.fall>.52)||Math.abs(q.y-belt.height)>.15)continue;
          // A throw can touch down and skid in a single station tick.
          const from=r.lastGround||(r.toss&&a.pose(r.t0+r.toss.flight));
          const at=beltContact(from,q);
          if(!at){
            // Both reaction paths stop translating at their validated end.
            if(Math.hypot(q.x-r.q0.x-r.dx,q.z-r.q0.z-r.dz)<1e-8)beltGuests.delete(a);
            else r.lastGround=q;
            continue;
          }
          a.sweep={r,x:at.x,z:at.z,age,entry:age};
          a.react=null;a.touching=false;
        }
      }
      // Share the physical shutter with both kinds of raft. Wait for the
      // trailing feet to clear it AND for all loads to let it close.
      function sweepShutter(opening){
        if(!beltGuests.size)return opening;
        for(const a of beltGuests){
          const s=a.sweep;
          if(s)opening=Math.max(opening,ease(Math.min((belt.hood+2.65-s.x)/1.5,(s.x-hiddenX)/.52)));
        }
        if(!opening)for(const a of beltGuests){
          if(a.sweep?.x===hiddenX){
            a.sweep=null;a.beltHidden=true;a.lastQ=null;
          }
        }
        return opening;
      }
      function tick(dt,p,time=now+dt){
        const live=open();
        if(dt>0&&beltGuests.size&&slide.ready())advanceBeltGuests(dt,p,time);
        if(dt<=0||!(live||reopening()))return;
        if(stageAge!==null){
          stageAge+=dt;release();
          if(stageAge>40&&!line.some(a=>a.hold||a.rush))stageAge=null;
        }
        if(live){now+=dt;advanceBodies(dt)}
        for(const a of guests){
          // A held queue clock must resume even if crowd rendering is culled.
          advanceReaction(a,dt);
          if(a.yield&&!a.react?.pauseRoute&&(a.yield.age+=dt)>=1.38)a.yield=null;
          if(a.phase==='walk'||a.trip||a.react?.pauseRoute)continue;
          const i=a.lane;
          a.age+=dt*leadPace(a,i);
          if(a.phase==='board'&&a.age>=boardTime){
            a.age-=boardTime;a.phase='ride';a.ticket=++serial;
            a.hull=Object.assign(palm.dispatch?.take?.(i)||{},{ticket:a.ticket,kid:a.kid});
            a.launch=now;freeAt[i]=now+4;
            riders[i]=a;boarding=null;next=now+minGap;
            nextExit=now+rides[i].duration+exitGap;
          }else if(a.phase==='ride'&&a.age>=rides[i].duration){
            a.age-=rides[i].duration;a.phase='pool';riders[i]=null;
            const q=splashdown(0,i);
            globalThis.joelAudio?.parkAt(d,'guest_raft_splash',origin+q.x,q.y,q.z,23,.66);
          }else if(a.phase==='pool'&&a.age>=poolT){
            a.phase='walk';a.walk=0;a.age=0;a.laps++;
            a.side=(a.id+(a.laps>>1))%2?1:-1;
            line.push(a);
          }
        }
        let limit=route.T,ahead=false;
        for(let i=0;i<line.length;i++){
          const a=line[i];
          if(a.hold)break;
          if(a.walk>=returnEnd)a.hull=null;
          if(a.yield||a.react?.pauseRoute){a.moving=false;limit=a.walk-1;continue}
          // Never step backwards: a staged group closer than the normal spacing simply waits until it opens up.
          const old=a.walk,jog=a.repeatJog&&!a.hull&&old>=returnEnd&&old<stairFoot-.65;
          const mix=stride(a,old),personal=((a.id*11+a.laps*7)%17)/16;
          const rate=a.rush?RUSH:jog?1.67+(.26*personal-.18)*mix:1+(.39*personal-.13)*mix;
          const nextWalk=old+dt*rate;
          // Passing is legal only at full lane width, before either rider
          // starts to converge, and never against a reacting/held guest.
          let cap=limit,j=i;
          if(i>0&&a.laps&&!a.rush&&!a.react&&!a.hull&&passing(old)&&passing(nextWalk)){
            cap=route.T;
            for(let k=i-1;k>=0;k--){
              const b=line[k];
              if(b.laps&&b.side!==a.side&&!b.rush&&!b.react&&!b.hull&&!b.yield&&passing(b.walk)){
                if(nextWalk>b.walk+1e-7)j=k;
                continue;
              }
              cap=b.walk-(b.rush?GROUP_GAP*.9:1);
              break;
            }
          }
          a.walk=Math.max(old,Math.min(nextWalk,cap,jog?stairFoot-.65:route.T));
          a.moving=a.walk>old;a.strideRate=a.moving?(a.walk-old)/dt:0;
          if(j<i&&a.walk>line[i-1].walk+1e-7){
            while(j<i&&a.walk<=line[j].walk+1e-7)j++;
            const last=line[i-1];
            for(let k=i;k>j;k--)line[k]=line[k-1];
            line[j]=a;
            ahead=last.rush;limit=last.walk-(last.rush?GROUP_GAP*.9:1);
            continue;
          }
          // Slow to the normal pace only once packed behind a leader who has settled too.
          if(a.rush&&!ahead&&a.walk>=limit-1e-6)a.rush=false;
          ahead=a.rush;limit=a.walk-(a.rush?GROUP_GAP*.9:1);
        }
        if(!live||boarding||now<next||!line.length||line[0].react||line[0].walk<route.T-.00001)return;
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
        const a={id:i,role:'guest',zone:'palm',kid:i%4===2,repeatJog:[1,5,10,13,18].includes(i),accent:pick(agents.length+7),offset:(i%12)/12,shown:()=>!a.hold&&(open()||reopening()),
          pose(){return pose(a)}};
        agents.push(a);guests.push(a);
      }
      canopy.slideLoop=palm.queue={guests,line,slots,top,belt,raftAt,dropAt,rollAt,hiddenAt,returnEnd,rides,poolT,minGap,exitGap,riders,tick,reset:resetQueue,stage,guardRoute,
        displace,bodyPose,ahead,playerLaunch,watchBelt,sweepShutter,
        // Reserve space behind a moving body for loose tubes. Release
        // that space inside the hood so a following tube can finish too.
        get sweptX(){
          let x=Infinity;
          for(const a of beltGuests)if(a.sweep?.x>hiddenX)x=Math.min(x,a.sweep.x);
          return x;
        },
        visitRides(offer){
          // At most two existing riders per lane; audio reads an exact
          // path position regardless of the camera or the crowd LOD.
          for(let i=0;i<rides.length;i++){
            const a=riders[i],m=mouth[i],ride=rides[i];
            if(a?.phase==='ride'){
              const q=ride.pose(clamp(a.age/ride.duration));
              offer(q.x,q.y,q.z,false);
            }
            if(m?.trip){
              const age=m.trip.age-m.trip.entry;
              if(age>=0&&age<ride.duration){
                const q=bodyPose(m);
                offer(q.x,q.y,q.z,true);
              }
            }
          }
        },
        atMouth:i=>!!mouth[i]&&mouth[i].trip.age<mouth[i].trip.entry+1,
        get stageAge(){return stageAge},get boarding(){return boarding},get time(){return now},available,
        canJumpIn(i,z=staff.trays[i].z){
          // A guest can still be riding further down the flume. Wait only
          // for their hull to clear the launch, not for the replacement.
          if(mouth[i]||palm.clear.active||palm.dispatch?.lanes[i]?.stock!==false||boarding?.lane===i)return false;
          if(!riders[i])return true;
          const rider=riders[i].pose(),tray=staff.trays[i];
          return rider.z>Math.max(z,tray.z)+2.2||Math.abs(rider.x+origin-tray.x)>3||rider.y<tray.h-3;
        },
        signal(i){return open()&&(boarding?boarding.lane===i:now>=next&&guestClear(i))}};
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
    // The Warden's blast is independent of the opening evacuation. Read its
    // live clock through the handoff. A retry rewinds only the ride clock.
    let blastSerial,blastTime;
    function blastClock(){
      const c=d.summitAscent?.cinematic;
      if(!c?.exploded||!d.active||evac.pending||d.opening?.playing)return null;
      if(c.active)return c;
      if(d.sliding?.escape?.serial===c.serial)shelterEscape=d.sliding.escape;
      // Hold the final shelters over the completion board until Continue.
      else if(d.sliding||shelterEscape?.serial!==c.serial||d.completion.done)return null;
      return c;
    }
    // Leave from the occupied segment of the visitor's own circuit.
    function toExit(q,R,exit){
      const p=R.pts,n=p.length,at=i=>p[(i+n)%n];
      let start=0,best=Infinity;
      for(let i=0;i<(R.loop?n:n-1);i++){
        const [x,z]=p[i],[u,v]=at(i+1),dx=u-x,dz=v-z;
        const f=clamp(((q.x-x)*dx+(q.z-z)*dz)/(dx*dx+dz*dz));
        const gap=(q.x-x-f*dx)**2+(q.z-z-f*dz)**2;
        if(gap<best){best=gap;start=i+f}
      }
      let count=exit-start;
      if(R.loop&&Math.abs(count)>n/2)count-=Math.sign(count)*n;
      const dir=Math.sign(count),end=Math.round(start+count);
      return Array.from({length:Math.ceil(Math.abs(count))},(_,i)=>at(end-dir*i)).reverse();
    }
    function refuge(a,id,q,R){
      // Doors, bench islands and the slab over the Works approach. All
      // positions are on the dry public floor, including the second dash.
      const door=()=>{
        const {room,slot}=a.shelter,store=shop.row[room],col=slot%3-1;
        const depth=slot<3?-1:slot<6?-2:-3;
        const side=slot===9 ? -2.6 : slot===10 ? .4 : col*(slot<3?2.3:1.42);
        return [store.point(col*1.24,3.4),store.point(col*1.15,depth),store.point(side,depth)];
      };
      const circle=(i,j)=>toExit(q,hub[i][0],j);
      if(id<4){
        const east=id%2;
        const path=east?circle(0,1):circle(0,3);
        if(d.salvage.mask&(east?4:2)){
          const side=east?1:-1;
          return [[...path,id<2?[side*2.05,16.32]:[side*4.2,17.1]]];
        }
        if(east)return [[...path,[4.6,18],[5,22.9],id===1?[6.46,22.88]:[7.56,22.35]]];
        return [[...path,[-9.7,16.3],[-10.7,20.4],[-12.35,20.14],id===0?[-14.15,18.89]:[-12.68,19.32]]];
      }
      if(id<9||id===24)return [[...(id===24?[[-29.6,22],[-22,23]]:circle(1,2)),
        [-21-(id%3)*.72,7],[-30,1],...door()]];
      if(id<13)return [[...circle(2,id===9||id===12?1:2),...door()]];
      if(id<18){
        const j=id-13;
        return [[...circle(3,j<2?5:8),[[45,25.5],[42.8,27],[26,41.7],[24.5,44.3],[21.6,43.05]][j]]];
      }
      if(id<22){
        const j=id-18;
        return [[[q.x,43.3-j*.87],[15.4+j*1.42,[44.5,43.9,42.88,42.12][j]]]];
      }
      if(id===34)return [[[-7.54,13.64]]]; // stop alongside the seated junior
      if(id===35||a.restSeat||a.seated)return [[]];
      if(a.courtActivity){
        if(splashPad.players.includes(a)){
          const i=splashPad.players.indexOf(a);
          return [[...toExit(q,R,[4,0,2][i]),...[[[30,29],[41,30]],[[25,36.6],[30,40]],[[15,37.5],[18,40]]][i]]];
        }
        if(a.courtActivity==='order')return [toExit(q,R,0)];
        if(a.courtActivity==='walk'){
          const i=Math.round(a.offset*3);
          return [[...toExit(q,R,[1,2,3][i]),[[-79.7,-48.4],[-63,-49.25],[-54.2,-44.85]][i]]];
        }
        // Children already on the play deck run out to the dining perimeter.
        const i=Math.round(a.offset*3);
        return [[...toExit(q,R,[0,1,1][i]),[[-83.9,-32.1],[-64.26,-18.46],[-55.4,-32.94]][i]]];
      }
      if(id===27||id===28)return [[id===27?[44,21.8]:[45.1,23.25]]];
      // The first wave gets low behind the fountain and the shaded bench.
      // As the falling sheets cross the plaza, break cover in small groups
      // and make the exposed crossing below the pool to the deep terrace.
      if(id===22)return [[[11.5,8],[8,14.35],[3.3,14.2]],26.92,[[11.9,16.4],[31,18.2],[44.8,19.5]]];
      if(id===23)return [[[11,11],[6,12.8],[1,14.67]],28.6,[[12.8,17.8],[30,19.6],[42,25.1]]];
      const benchGone=d.salvage.mask&4;
      if(id===25)return [benchGone?[[12,20.15],[6.7,16.5]]:[[12,20.15],[10.25,22],[8.62,22.44]],
        31.65,[[13,19.6],[34,21],[40,28.6],[39.8,31.6]]];
      if(id===26)return [[[15,21],benchGone?[7.8,17.8]:[10.15,23.1]],
        33.05,[[14.6,21.3],[26,22.6],[35,25],[40.9,28.8]]];
      if(id===33)return [[[13.55,6.3],[10,12.35],[5.25,13.24]],35.1,[[12,18.6],[31,21],[43.7,23.9]]];
      const j=id-29,lane=11.5+j*.73;
      return [[[q.x,-19.7],[13.5+j*1.2,-18.4],[lane,-4],[lane,11],[11.4,17.7],[11.25,26],[10.45,37],[23-j*1.75,j?40.8+j*.26:40.46]],
        30.7+j*2.55,[[26,37.3+j*.36],[37.1-j*1.51,34.65+j*1.43]]];
    }
    function bindPanic(a,id,R){
      if(!lay?.wide)return;
      const ordinary=a.pose,seed=id*2.4,variation=((id*17+7)%29)/29;
      // Space the merges at the fountain, west store and terrace.
      const wait={1:.93,17:.16,18:.93,24:.22}[id]||0;
      const alert=.12+.61*variation,go=alert+.52+(id%5)*.29+wait;
      const speed=3.24+variation*.91,stride=1.59-.13*variation;
      let serial,initial,first,second,again,threat;
      if(id===34)a.blastClock=blastClock;
      function sprint(from,points){
        let length=0;
        const legs=[];
        for(const [x,z] of points){
          const dx=x-from.x,dz=z-from.z,l=hyp2(dx,dz);
          if(l<.001)continue;
          length+=l;
          legs.push({x,z,l,end:length,dx,dz,h:Math.atan2(dx,dz)});
          from={x,z};
        }
        const ramp=Math.min(.32,Math.sqrt(length/12)),pace=ramp?Math.min(speed,length/ramp):0;
        return {legs,length,ramp,pace,duration:pace?length/pace+ramp:0,end:from};
      }
      a.pose=(t,lag)=>{
        const c=blastClock();
        if(!c||t==null)return ordinary(t,lag);
        const ride=c.active?0:shelterEscape.age,age=c.t-c.blastAt+ride;
        // Reconstruct the exact start even if the first draw is distant or
        // skipped. Never chase the ordinary position once the guest reacts.
        const wet=a.wavePool&&a.fate!=='deck'&&pools.wave.waves.on();
        if(serial!==c.serial){
          if(blastSerial!==c.serial){blastSerial=c.serial;blastTime=t-age}
          serial=c.serial;
          initial=ordinary(blastTime);
          const boss=d.summitAscent.boss;
          threat=Math.atan2(boss.x-initial.x,boss.z-initial.z);
          const [p,when,next]=wet?[[]]:refuge(a,id,initial,R);
          first=sprint(initial,p);again=when;second=next&&sprint(first.end,next);
        }
        const flinch=ease((age-alert)/.2)*(1-ease((age-alert-.32)/.54));
        if(wet)return {...ordinary(t,lag),panic:true,flinch,duck:0};
        const dash=second&&ride>=again-.43,plan=dash?second:first;
        const u=dash?ride-again:age-go,{legs,length,ramp,pace,duration}=plan;
        const dt=Math.min(duration,Math.max(u,0));
        const v=legs.length?clamp(Math.min(dt,duration-dt)/ramp):0;
        const s=!legs.length?0:dt<ramp?pace*dt*dt/(2*ramp):dt>duration-ramp?
          length-pace*(duration-dt)**2/(2*ramp):pace*(dt-ramp/2);
        const l=legs.find(b=>b.end>=s)??legs.at(-1),f=l?clamp((l.end-s)/l.l):0;
        const x=l?l.x-l.dx*f:initial.x,z=l?l.z-l.dz*f:initial.z;
        const duck=dash&&u<0?1-ease((u+.43)/.43):ease((u-duration+.1)/.42);
        const h=u<-.32&&!dash?(age<alert?initial.h:threat):l?.h??initial.h;
        const look=(.27*Math.sin(seed+age*1.9)+.18*Math.sin(seed+age*.73))*duck;
        const sit=initial.seated&&legs.length&&!dash?1-ease((u+.48)/.4):0;
        return {...(legs.length?null:initial),x,z,y:initial.y,h,s,v,pace:v*pace,stride,look,
          seated:initial.seated&&(!legs.length||sit>0),panic:true,flee:!!legs.length,duck,flinch,sit};
      };
    }
    evac.bindGuest=(a,index)=>{
      const k=rows.findIndex(row=>row.includes(index)),slot=rows[k].indexOf(index);
      const room=shop.row[k],col=slot%3-1,row=Math.floor(slot/3);
      const normal=a.pose,shown=a.shown;
      if(front[k][slot])a.accent=front[k][slot];
      // Four adults take over from the four cautious Palm shot doubles.
      // Match their last positions, colours and clearance inside the doors.
      const palmSlot=[18,20,21,8].indexOf(index),fromGate=palmSlot>=0;
      if(fromGate)a.accent=[0x4fb8c4,0xf1ce56,0x89bf70,0xda7290][palmSlot];
      const start=fromGate?[entryGate.x+[-6.92,-8.14,-7.97,-8.18][palmSlot],entryGate.z+[-.42,1.84,.39,-1.66][palmSlot]]:
        room.point(col*1.05,-.85-row*.81);
      // Three independent release rhythms. A head start for the next
      // group in a neighbouring doorway keeps the plaza from marching in rows.
      const leave=fromGate?entryGate.revealTo+[0,.11,.26,.43][palmSlot]:shop.slideAt+[
        [2.52, 0.93, 1.91, 4.52, 3.44, 4.12, 5.68, 5.82, 6.99, 7.02, 7.46, 8.41],
        [1.28, 0.65, 2.32, 3.04, 4.49, 6.11, 5.15, 5.34, 6.67, 7.44, 8.38, 8.66],
        [1.53, 2.11, 0.88, 2.82, 3.65, 4.43, 5.23, 6.14, 6.75, 7.71, 8.22, 8.86]
      ][k][slot];
      const rhythm=(index*17+7)%29/29;
      a.gait={phase:index*2.4,stride:.87+.26*rhythm,look:.67+.21*(index%5)};
      // Small periodic pace changes keep each walker's original circuit
      // time and spacing, without accumulating long-term phase drift.
      const stroll=!a.wavePool&&a.period>1?t=>normal(t+.17*Math.sin(6*Math.PI*t/a.period)*Math.cos(a.gait.phase+t*.39)):normal;
      // Delay the return to the walking circuit along with the door, so nobody has to sprint to catch up.
      // Stagger the destination times, too. Slow walkers need space
      // through the shared aisles after they leave the frame.
      const stagger=[2.625,0.75,-7.125,-2.25,-0.75,-3.625,-3.875,-0.75,6,0,0,0,-6.625,0.125,3.875,0.75,6.125,-1.375,-2.875,4.375,0,2.375,-1.625,-6.25,0.25,3.625,7.25,0,7.5,-1.875,0,4.375,5.625,3.75,0,1.25][index];
      const join=6+stagger+(fromGate?0:shop.slideAt)+(index===34?28:index<4?24:index<9?29:index<13?18:index<18?34:index<22?36:34);
      const target=normal(0);
      const points=fromGate?[start,[-46,start[1]],[-41,1+[-.68,2.13,.69,-2.01][palmSlot]],...waypoints[index],[target.x,target.z]]:
        [start,room.point(col*1.05,2.35),room.point(col*(2.25+.85*rhythm)+.36*Math.sin(index),3.7+1.15*rhythm),
        ...waypoints[index].map(([x,z],j)=>[x+(j?.44:.97)*Math.cos(index*2.4),z+(j?.33:.7)*Math.sin(index*2.4)]),[target.x,target.z]];
      // Pass in front of the occupied lounger at the wave-pool end.
      if(index===31)points.splice(-1,0,[22.4,-20.24]);
      let length=0;
      const legs=points.slice(1).map(([x,z],j)=>{
        const [u,v]=points[j],dx=x-u,dz=z-v,l=Math.hypot(dx,dz);
        length+=l;
        return {u,v,dx,dz,l,end:length,h:Math.atan2(dx,dz)};
      });
      // A shorter first stride for guests checking the way out. The
      // lead visitor clears Palm River first, followed by three lanes.
      const careful=fromGate?palmSlot===2||palmSlot===3:[2,5,10,13,16,22,24,29,33].includes(index);
      const initial=fromGate?[2.93,2.54,1.78,1.57][palmSlot]:
        careful?1.21+.24*rhythm:1.70+.44*rhythm;
      const stride=(1+.42*Math.max(0,Math.min(1,(initial-1.46)/1.36)))/(1+.45*(a.gait.stride-1));
      const rise=.23+.13*rhythm,hold=fromGate?3.95:3.15,blend=1.34;
      const slow=hold+blend/2,stop=.37;
      // Integrals of linear velocity ramps. Rejoin at exactly the route
      // origin, with enough time left to brake instead of running in place.
      const duration=join-leave;
      const cruise=(length-initial*(slow-rise/2))/(duration-slow-stop/2);
      const ramp=(t,d)=>t<=0?0:t<d?t*t/(2*d):t-d/2;
      const unit=v=>Math.max(0,Math.min(1,v));
      a.shelter={room:k,slot,leave,join,fromGate,careful};
      a.shown=()=>!evac.pending&&shown();
      a.pose=(t,lag=0)=>{
        if(!evac.pending&&evac.age==null)return stroll(t);
        const elapsed=(evac.age??0)-lag;
        if(elapsed>=join)return stroll(a.wavePool?t:elapsed-join);
        if(a.wavePool&&evac.age!=null){
          const tracker=canopy.wavePool.tracker;
          tracker.epoch=canopy.waveEpoch;tracker.seenOff=true;tracker.onAt=null;
        }
        const age=elapsed-leave,brake=age-duration+stop;
        const travel=initial*ramp(age,rise)+(cruise-initial)*ramp(age-hold,blend)-cruise*ramp(brake,stop);
        const pace=initial*unit(age/rise)+(cruise-initial)*unit((age-hold)/blend)-cruise*unit(brake/stop);
        const l=legs.find(q=>q.end>travel)??legs.at(-1),u=unit(1-(l.end-travel)/l.l);
        const care=careful?(1-ease((age-hold+.45)/1.64))*ease((age+.48)/.68):0;
        return {x:l.u+u*l.dx,z:l.v+u*l.dz,y:PLAZA,h:l.h,v:unit(pace/.48),s:travel,
          returning:true,stride,pace,care,look:care*(.22+.24*Math.sin(age*2.5+index))*(col||1)};
      };
      bindPanic(a,index);
    };
    agents.filter(a=>a.zone==='hub').forEach(evac.bindGuest);
    let extraGuest=36;
    // New seats follow existing physical bench anchors. Append after the
    // evacuation cast is bound so nobody changes wardrobe, age or refuge.
    function restVisitor(x,z,base,h,seatH,id,shown,stand=.58){
      let visible=false;
      const A=agent({at:[x,z],y:base,face:h,accent:pick(103+id),shown:()=>{
        if(!shown()){visible=false;return false}
        const cx=d.crowd?.localX,cz=d.crowd?.localZ;
        if(cx===undefined||Math.hypot(cx-x,cz-z)>39)visible=true;
        return visible;
      }});
      A.kid=false;A.restSeat=true;
      A.pose=t=>{
        const period=28+id*5,u=((t+id*9)%period+period)%period;
        const seat=smoothT(clamp((u-2.3)/.72))*smoothT(clamp((period-3-u)/.71));
        // Rise/settle in local +z. When standing the boots have a clean
        // ground patch past the seat edge; do not wander into traffic.
        const f=stand*(1-seat);
        return {x:x+Math.sin(h)*f,y:base,z:z+Math.cos(h)*f,h,v:0,s:0,seated:seat>.18,restSeat:true,rest:seat,seatH};
      };
      bindPanic(A,extraGuest++);agents.push(A);
    }
    const parkCalm=()=>!evac.pending&&(evac.age==null||evac.age>36)&&!d.opening?.playing;
    // Existing Food Court picnic benches (one visitor per selected table).
    for(const [i,side] of [[0,1],[2,-1]]){
      const [x,z]=court.tables[i],k=court.kit;
      restVisitor(x+side*k.seat,z+.73,PLAZA,side*Math.PI/2,k.seatH,i,parkCalm);
    }
    // Existing shaded upper hub timber bench, exact authored local transform.
    const shade=canopy.market.find(o=>o.kind==='shade'),B=shade.parts.find(b=>b.type==='bench');
    const cp=Math.cos(shade.yaw),sp=Math.sin(shade.yaw);
    restVisitor(shade.x+cp*(B.u-.62)+sp*B.v,shade.z-sp*(B.u-.62)+cp*B.v,20,shade.yaw,B.hi,4,()=>parkCalm()&&works.online,.94);
    // The dining area opens with the returning park guests. Keep the
    // roster fixed so normal crowd batching, contact and recovery apply.
    const diningOpen=()=>court.vendorReady&&!evac.pending&&!d.opening?.playing&&(evac.age==null||evac.age>=entryGate.revealTo);
    function visitor(options,activity){
      const a=agent({accent:pick(agents.length),shown:diningOpen,kid:false,...options});
      a.courtActivity=activity;bindPanic(a,extraGuest++,options.route);
      agents.push(a);
      return a;
    }
    for(const [i,[x,z]] of court.cafes.entries()){
      for(const side of [-1,1]){
        if(i===2&&side===1)continue;
        const a=visitor({at:[x+side*1.31,z],face:-side*Math.PI/2,seated:true,offset:.17*i+.09*side},'dine');
        const pose=a.pose;
        a.pose=t=>({...pose(t),restSeat:true,rest:1,seatH:.56,seated:true});
      }
    }
    function circuit(pts,speed,offset,pause,activity){
      const kid=activity==='play';
      visitor({route:route(pts,{pause}),speed,offset,kid,
        personality:{seed:agents.length,skip:kid?2.85:0}},activity);
    }
    for(const [i,x] of [-80,-68.7,-57.4].entries()){
      circuit([[x,-52.96],[x+1.51,-51.6],[x+1.72,-49.72],[x+.52,-49.72]],
        .93+i*.08,.14+i*.27,[[0,[7+i,Math.PI]],[2,[1.6,-1.2]]],'order');
    }
    const promenade=[[-82.8,-43.62],[-78.1,-46.45],[-63,-46.5],[-55.86,-42.72],
      [-55.86,-25],[-59,-20.5],[-71,-19.5],[-80.96,-24],[-82.8,-29]];
    for(const [i,offset] of [.05,.38,.71].entries()){
      const lane=promenade.map(([x,z],j)=>[x+(j<2||j>6?.39:-.44)*(i-1),z+(j===1||j===2?.42:0)*(i-1)]);
      circuit(lane,1.13,offset,[],'walk');
    }
    circuit([[-77.6,-31.9],[-76.5,-29.1],[-74,-27.1],[-74.7,-29.3]],1.91,.12,[[2,[1.2,Math.PI]]],'play');
    circuit([[-71,-25.35],[-66.5,-24.36],[-65.1,-26.29],[-68.5,-25.93]],1.8,.4,[[2,[1.35,Math.PI]]],'play');
    circuit([[-61.8,-32.51],[-59.9,-32],[-61.7,-30.15],[-63.45,-31.86]],1.67,.73,[[0,[1.1,-1.4]]],'play');
    // Three young robots share the pad only while its water runs. Their tracks
    // keep clear of every post and of each other, with unrelated periods.
    splashPad.players=splashPad.plan.play.map((q,i)=>visitor({route:route(q.points,{loop:q.loop,pause:q.pause}),
      speed:q.speed,offset:q.offset,kid:true,accent:q.accent,shown:()=>parkCalm()&&splashPad.powered(),
      personality:{seed:211+i*7,skip:0}},'play'));
    // NPC follow-up (park-wide NPC contact, replaces the v0.428 hub/Lazy River pilot). Joelbot is never blocked, slowed or hurt
    // by guests or staff. One policy for every ordinary cohort, chosen by what the character is doing right now:
    //   ground  glancing: Joelbot leans and the guest brushes aside; head-on into a guest facing him: anticipate, hop
    //           aside, land, settle; into a guest facing away: stumble, fall with weight, lie, kneel and stand. A spin
    //           throws harder (further, twisting, longer down). Where the landing is not safe (wall, ledge, stairs,
    //           another floor, water edge) the same hit becomes an in-place stagger instead of a slide or teleport.
    //   seated  flinch back (stronger on a spin), never pulled out of the seat.
    //   water   swimmers and waders bob away and dip (spin: further and deeper), staying in the same water.
    //   ring    a bump rocks the rider; a spin ejects them: they arc off, splash, surface and dog-paddle after their own
    //           ring at the real water surface. The freed ring stays on its lane and is boardable (spare fleet). The
    //           rider only climbs back on when that ring is free, Joelbot is over 30 m away and no camera has drawn
    //           them for 1.5 s; otherwise they keep swimming. Several riders can be off their rings at once.
    // Authored routes share the hit overlay. A queue pauses in simulation,
    // timed walks keep their route debt, and a moving ride keeps its rail.
    const npcContact=(()=>{
      const W=pools.wave.waves,WO=pools.wave,river=canopy.river,G=canopy.geom;
      const lagoon=G.pads.find(p=>p.id==='plaza');
      const clamp01=u=>u<=0?0:u>=1?1:u,ease=u=>{u=clamp01(u);return u*u*(3-2*u)};
      canopy.vacancies=new Map();W.vacancies=new Map();
      const RING={river:{list:canopy.vacancies,at:(i,t)=>canopy.guestAt(i,t),water:()=>river,surf:()=>river.surface},
        wave:{list:W.vacancies,at:(i,t)=>W.ringAt(i,t),water:()=>d.wave,surf:(x,z,t)=>W.contact(x,z,t)}};
      const all=[],extras=[];
      // ---------- floor safety (only evaluated when a reaction starts)
      // In the water means below that water's surface, not merely above its basin (decks and bridges over the river).
      const wet=(x,y,z)=>{const w=d.waterAt({x:x+origin,y:y+.05,z});return !!w&&y<(w.surface??Infinity)};
      // Agent poses are greybox-local (x without the origin); collision platforms are in world x.
      function support(x,z,y){
        x+=origin;
        for(const b of d.contactFootprints?.(x,z)??d.platforms){
          // Plain deck height can reject before invoking a shaped horizontal test.
          if(b.broken||(!b.topAt&&Math.abs(b.h-y)>=.13)||!inBounds(b,x,z,0))continue;
          const top=b.topAt?b.topAt(x,z):b.h;
          if(Math.abs(top-y)<.13)return true;
        }
        return false;
      }
      // An occupied seat can enclose its guest's origin. Ignore only that
      // support for the attack ray, never for player or landing collision.
      function ownFixture(b,q){
        if(q.fixture)return b.club===q.fixture;
        return q.seated&&q.seatH&&Math.abs(b.h-q.y-q.seatH)<.001&&inBounds(b,q.x+origin,q.z,0);
      }
      function wall(x,z,y,height=1.5,target){
        x+=origin;
        for(const b of d.contactFootprints?.(x,z)??d.platforms){
          if(b.broken||b.oneWay||(!b.topAt&&!(b.h>y+.3))||
            (!b.bottomAt&&!(b.flight&&b.topAt)&&!(b.h-(b.thickness||1.6)<y+height))||!inBounds(b,x,z,.28))continue;
          const top=b.topAt?b.topAt(x,z):b.h;
          if(top>y+.3&&undersideAt(b,x,z)<y+height&&!(target&&ownFixture(b,target)))return true;
        }
        return false;
      }
      function zoneFloor(a,x,z,y){
        if(a.zone==='hub')return (Math.abs(y-PLAZA)<.13&&(inHub(x,z)||inRecess(x,z))||support(x,z,y))&&!wet(x,y,z);
        // Canopy: the plateau ground, or real decking (boardwalks, spans, stones) at the same height.
        if(a.zone==='canopy')return !G.wet(x,z)&&Math.abs(G.groundAt(x,z)-y)<.08||support(x,z,y)&&!wet(x,y,z);
        return support(x,z,y)&&!wet(x,y,z);
      }
      // A landing is safe when every sample along the push and a body-width ring at the end stand on the same floor.
      function safe(a,q,ex,ez,steps=3){
        for(let i=1;i<=steps;i++){
          const f=i/steps;
          const x=q.x+ex*f,z=q.z+ez*f;
          if(!zoneFloor(a,x,z,q.y)||wall(x,z,q.y)||q.villageWalk&&nearFurniture(x,z,q.y))return false;
        }
        const x=q.x+ex,z=q.z+ez;
        for(const [ox,oz] of [[.3,0],[-.3,0],[0,.3],[0,-.3]])if(!zoneFloor(a,x+ox,z+oz,q.y))return false;
        return true;
      }
      // Round village fixtures use contains(), which ignores the box
      // margin. Reserve helmet width even on a grazing throw.
      function nearFurniture(x,z,y){
        return tutorial.village.furniture.some(b=>Math.abs(y-b.h)<.13&&(x-b.x)**2+(z-b.z)**2<(b.r+.44)**2);
      }
      function landing(a,q,dx,dz){
        for(const [k,turn] of [[1,0],[1,.45],[1,-.45],[.6,0],[.6,.6],[.6,-.6]]){
          const c=Math.cos(turn),s=Math.sin(turn),ex=(dx*c-dz*s)*k,ez=(dx*s+dz*c)*k;
          if(q.villageWalk){
            // A short stumble also needs space beyond the boots.
            const reach=1+1.05/(Math.hypot(ex,ez)||1);
            if(safe(a,q,ex*reach,ez*reach,12))return [ex,ez];
          }else if(safe(a,q,ex,ez))return [ex,ez];
        }
        return null;
      }
      // ---------- reaction shapes: [timeline end, ...] evaluated as an overlay at age u
      const FOLLOW=new Set(['flinch','rock','bob','brush','brace']);
      // When a knocked character is upright again (s): from then on they pick up their own route where they were hit and
      // walk it ~30% faster until back on schedule, instead of sliding to where the route has moved on to.
      const UP={hop:.8,down:2.5,spin:3.0,stagger:.6},CATCH=.3;
      const END={brace:.76,brush:.7,hop:1.25,down:3.0,spin:3.5,stagger:1.1,flinch:1.0,bob:1.4,rock:1.0};
      function overlay(r,u,q){
        const out={dx:0,dz:0,y:0,fall:0,crouch:0,tilt:0,twist:0,stagger:0,dip:0,blend:0};
        switch(r.kind){
          case 'brace':{
            const k=(r.hard?1:.62)*ease(u/.085)*(1-ease((u-.12)/.64));
            out.stagger=k;out.crouch=.34*k;out.tilt=-.38*k;break;
          }
          case 'brush':{const k=Math.sin(Math.PI*clamp01(u/.7));out.tilt=.28*k;break}
          case 'hop':{
            // Plant and lift before Joelbot reaches the space the guest occupied.
            // Even the trigger frame advances a fraction of the validated route.
            const go=1-.82*(1-clamp01(u/.29))**3,air=clamp01((u-.050)/.29);
            const plant=(.48+.52*ease(u/.045))*(1-ease((u-.050)/.09));
            const tuck=Math.sin(Math.PI*air),land=Math.sin(Math.PI*clamp01((u-.335)/.17));
            out.dx=r.dx*go;out.dz=r.dz*go;out.y=.32*tuck;
            out.crouch=.55*plant+.72*land;
            out.tilt=-.14*plant+.13*land;
            out.blend=ease((u-.8)/.45);
            out.motion={plant,tuck,land,brace:Math.max(.54*(1-ease(u/.53)),tuck,.68*land)};break;
          }
          case 'down':case 'spin':{
            if(r.toss){
              const {flight,height}=r.toss,air=clamp01(u/flight),impact=u-flight;
              // Almost constant horizontal speed in flight, then a friction slide.
              const skid=clamp01(impact/.22),go=.87*air+.13*skid*(2-skid);
              const tuck=Math.sin(Math.PI*air),land=Math.sin(Math.PI*clamp01(impact/.19));
              const rise=ease((u-1.61)/(UP[r.kind]-1.61)),kneel=4*rise*(1-rise);
              const turn=ease(air),flail=tuck*(1+.28*Math.sin(air*10));
              out.dx=r.dx*go;out.dz=r.dz*go;
              out.y=height*4*air*(1-air)+.075*land;
              out.fall=(r.prone?1:turn)*(1-rise)-.075*land;
              out.twist=(r.kind==='spin'?2.45:1.1)*turn+.26*tuck;
              out.crouch=.21*tuck+.38*land+.55*kneel;
              out.motion={plant:flail,tuck,land,brace:Math.max(flail,.8*land,.62*kneel)};
              break;
            }
            const S=r.kind==='spin'?{st:.18,fl:.45,lie:1.9,kn:2.6,up:3.0}:{st:.32,fl:.62,lie:1.55,kn:2.1,up:2.5};
            // The hit first plants a boot and throws the arms out; then the
            // legs buckle and the lead hand catches the floor. No neutral frame.
            const hard=r.kind==='spin',drop=ease((u-.072)/(S.fl-.072));
            const rise1=ease((u-S.lie)/(S.kn-S.lie)),rise2=ease((u-S.kn)/(S.up-S.kn));
            const go=1-(hard?.87:.79)*(1-clamp01(u/(hard?.39:.48)))**(hard?2.45:3);
            const flail=(.64+.36*ease(u/.075))*(1-ease((u-.08)/.30));
            const brace=ease((u-.10)/.22)*(1-ease((u-S.fl-.08)/.20));
            const land=Math.sin(Math.PI*clamp01((u-S.fl+.075)/.21));
            const kneel=rise1*(1-rise2);
            out.dx=r.dx*go;out.dz=r.dz*go;
            out.fall=u<S.fl?(r.prone?Math.max(r.source.react.fall,.111+.889*drop):.111+.889*drop):u<S.lie?1:u<S.kn?1-.62*rise1:.38*(1-rise2);
            out.crouch=.33*flail+.52*land+.62*kneel;
            out.y=.065*land+(hard?.14:0)*Math.sin(Math.PI*clamp01(u/S.fl));
            out.stagger=flail;
            if(hard)out.twist=1.8*ease(u/S.fl);
            out.motion={plant:flail,tuck:land,land,brace:Math.max(.6*flail,brace,.65*kneel)};
            out.blend=ease((u-S.up)/(END[r.kind]-S.up));break;
          }
          case 'stagger':{const k=Math.sin(Math.PI*clamp01(u/.6));out.stagger=k;out.tilt=(r.hard?.32:.2)*k;out.crouch=.2*k;out.blend=ease((u-.6)/.5);break}
          case 'flinch':{const k=Math.sin(Math.PI*clamp01(u/1));out.tilt=-(r.hard?.42:.24)*k;out.crouch=.15*k;break}
          case 'bob':{const go=ease(u/.45);out.dx=r.dx*go;out.dz=r.dz*go;out.dip=(r.hard?.32:.18)*Math.sin(Math.PI*clamp01(u/.6));out.blend=ease((u-.7)/.7);break}
          case 'rock':{out.tilt=.22*Math.sin(Math.PI*clamp01(u))*Math.cos(6*u);out.dip=.08*Math.sin(Math.PI*clamp01(u/.5));break}
        }
        return out;
      }
      // ---------- ejected riders: fly, splash, surface, dog-paddle after the ring (or recover on the bank)
      function ejectPose(a,t){
        const e=a.eject,u=t-e.t0,R=RING[e.water];
        const at=(t)=>{const q=R.at(e.ring,t);return {x:q.x,z:q.z}};
        if(e.ground){
          const go=ease(u/.5),x=e.from.x+e.dx*go,z=e.from.z+e.dz*go,y=e.from.y+(e.gy-e.from.y)*go+.8*Math.sin(Math.PI*clamp01(u/.5));
          // Keep the separate ground-ejection pose rather than borrowing the contact knockdown.
          const age=Math.max(0,u-.5)+.32,drop=ease((age-.32)/(.62-.32)),rise1=ease((age-1.55)/(2.1-1.55)),rise2=ease((age-2.1)/(2.5-2.1));
          const crouch=age<1.55?0:age<2.1?.55*rise1:.55*(1-rise2);
          const fall=u<.5?.5*go:age<.62?.25+.75*drop*drop:age<1.55?1:age<2.1?1-.62*rise1:.38*(1-rise2);
          return {x,y,z,h:e.h,v:0,s:0,seated:false,fall,fallYaw:e.yaw,react:{kind:'down',crouch,fall,tilt:0,twist:0,stagger:0},ejected:'ground'};
        }
        const FLY=.55;
        if(u<FLY){
          const go=ease(u/FLY),x=e.from.x+(e.land.x-e.from.x)*go,z=e.from.z+(e.land.z-e.from.z)*go;
          const y0=e.from.y,y1=R.surf(e.land.x,e.land.z,e.t0+FLY)-.3;
          return {x,y:y0+(y1-y0)*go+1.05*Math.sin(Math.PI*u/FLY),z,h:e.h,v:0,s:0,seated:false,fall:.55*go,fallYaw:e.yaw,react:{kind:'fly',fall:.55*go,crouch:.3,tilt:0,twist:2.4*go,stagger:1},ejected:'fly'};
        }
        // After the splash, paddle from the landing spot to a station 1.3 m behind the moving ring, over 3 s.
        const s=u-FLY,ring=at(t),back=at(t-.9),gx=ring.x-back.x,gz=ring.z-back.z,gl=Math.hypot(gx,gz)||1;
        const sx=ring.x-gx/gl*1.3,sz=ring.z-gz/gl*1.3,k=ease(s/3);
        let x=e.land.x+(sx-e.land.x)*k,z=e.land.z+(sz-e.land.z)*k;
        if(!wet(x,R.surf(x,z,t)-.3,z)){x=sx;z=sz}
        const surf=R.surf(x,z,t),under=s<.5?-.5*Math.sin(Math.PI*s/.5):0;  // dip under, then surface
        const y=surf-.3+under*(1-ease((s-.2)/.3));
        const h=Math.atan2(ring.x-x,ring.z-z);
        return {x,y,z,h,v:1,s:t*1.3,seated:false,swim:true,paddle:ease(s/.35),splash:s,ejected:'swim',surface:surf};
      }
      function wrap(a,entry=a){
        const physical=entry.pose;
        if(entry===a&&a.role==='guest'&&(a.zone==='palm'||a.zone==='hub')){
          const shown=entry.shown;
          entry.shown=()=>!a.beltHidden&&shown();
        }
        a.react=null;a.touching=false;a.eject=null;
        if(a.role==='lifeguard')a.post=physical(0);
        // Sample the transport itself, never recursively sample an old
        // reaction. Hull queries without a clock still get the true seat.
        const base=a.routePose=(t,lag=0)=>a.trip?palm.queue.bodyPose(a):
          a.eject?ejectPose(a,t):physical(t,lag);
        entry.pose=t=>{
          const sweep=a.sweep,r=sweep?.r||a.react;
          if(!r||t==null)return base(t);
          // Finish the original impact, then hold its prone pose in both LODs.
          const u=sweep?Math.min(1,sweep.age):t-r.t0;
          if(u<0||u>=r.end){if(u>=0)a.react=null;return base(t)}
          const o=overlay(r,u),q0=r.q0;
          if(r.source){
            const f=r.source,t=ease(u/.16),mix=(a,b)=>(a||0)*(1-t)+(b||0)*t;
            for(const k of ['fall','tilt','stagger','crouch'])o[k]=mix(f.react[k],o[k]);
            if(o.motion)for(const k of ['plant','brace','tuck','land'])o.motion[k]=mix(f.react.motion?.[k],o.motion[k]);
            // Keep the old contact exactly at onset, then nudge along the safe route.
            if(!r.toss){
              o.dx*=t;o.dz*=t;
              o.y=r.prone?0:o.y*t;
              o.y+=f.lift*(1-ease(u/.22));
              if(r.prone)o.twist=0;
            }else o.y+=f.lift*(1-clamp01(u/r.toss.flight));
          }
          const fallYaw=r.source?r.source.yaw+Math.atan2(Math.sin(r.yaw-r.source.yaw),Math.cos(r.yaw-r.source.yaw))*ease(u/.24):r.yaw;
          const react={kind:r.kind,crouch:o.crouch,fall:o.fall,tilt:o.tilt,twist:o.twist,stagger:o.stagger,side:r.side||1};
          if(o.motion)react.motion=o.motion;
          if(sweep){
            const align=ease((sweep.age-sweep.entry)/.7);
            // Settle lengthwise, helmet first and visor up under the shutter.
            const turn=(h,to)=>h+Math.atan2(Math.sin(to-h),Math.cos(to-h))*align;
            return {x:sweep.x,y:palm.queue.belt.height,z:sweep.z,h:turn(q0.h+o.twist,Math.PI/2),
              v:0,s:0,fall:o.fall,fallYaw:turn(fallYaw,-Math.PI/2),react};
          }
          if(FOLLOW.has(r.kind)){
            // Seated, riding and swimming characters keep moving with their seat, ring or stroke; the push eases out.
            const q=base(t),k=1-o.blend;
            const f=r.residual;
            if(f){
              const fade=1-ease(u/.18);
              o.dx+=f.x*fade;o.dz+=f.z*fade;o.y+=f.y*fade;
              for(const key of ['tilt','crouch','stagger'])react[key]+=(f[key]||0)*fade;
            }
            if(r.kind==='brace'){
              const old=q.react;
              react.fall=q.fall||0;
              react.crouch+=(old?.crouch||0);
              react.tilt+=(old?.tilt||0);
              react.stagger=Math.max(react.stagger,old?.stagger||0);
              return {...q,cheer:0,reach:0,react};
            }
            return {...q,x:q.x+o.dx*k,y:q.y+o.y-o.dip,z:q.z+o.dz*k,react};
          }
          const up=UP[r.kind];
          if(u<up)return {...q0,x:q0.x+o.dx,y:q0.y+o.y-o.dip,z:q0.z+o.dz,h:q0.h+o.twist,v:0,s:q0.s,fall:o.fall,fallYaw,react};
          if(r.toss){
            // Walk back over the validated segment before advancing route time.
            const pause=up+r.walk,debt=pause+r.heldTime;
            if(u>=pause){
              const lag=Math.max(0,debt-CATCH*(u-pause));
              return base(t-lag,lag);
            }
            const dx=r.dx+r.carryX,dz=r.dz+r.carryZ,f=(u-up)/r.walk;
            const travel=Math.atan2(-dx,-dz),turn=(h,target,k)=>h+Math.atan2(Math.sin(target-h),Math.cos(target-h))*k;
            const heading=turn(q0.h+o.twist,travel,ease(f/.22));
            const h=turn(heading,base(r.t0-r.heldTime,r.heldTime).h,ease((f-.76)/.24));
            const m=f<.15?f*f/.30:f>.85?.85-(1-f)**2/.30:f-.075;
            return {...q0,x:q0.x+r.dx-dx*m/.85,z:q0.z+r.dz-dz*m/.85,h,
              s:(q0.s||0)+Math.hypot(dx,dz)*m/.85,v:Math.min(1,f/.15,(1-f)/.15),react:null,fall:0,skip:0};
          }
          const lag=r.pauseRoute?0:Math.max(0,up+(r.heldTime||0)-CATCH*(u-up)),q=base(t-lag,lag),k=1-ease((u-up)/.7),turn=ease((u-up)/.5);
          // Once upright, the reaction clock still repays the lost
          // route time. Let the walking rig plant its feet during catch-up.
          // Fixed inspection posts can resume work after the stand-up.
          if(u>=up+.7&&(a===entry||entry.shelter||q.villageWalk||q.climb))return q;
          const h0=q0.h+o.twist,dh=((q.h-h0+Math.PI*3)%(Math.PI*2))-Math.PI;
          return {...q,x:q.x+(r.dx+(r.carryX||0))*k,y:q.y+o.y,z:q.z+(r.dz+(r.carryZ||0))*k,h:h0+dh*turn,fall:o.fall,fallYaw,react:{...react,crouch:o.crouch}};
        };
        all.push({a,entry});
      }
      for(const a of agents)wrap(a);
      const walkers=agents.filter(a=>a.roaming&&(a.zone==='hub'||a.zone==='canopy'));   // kept for older checks
      const riders=agents.filter(a=>a.ringIndex!==undefined&&(a.zone==='canopy'||a.fate==='ring'));
      // Exclude only noninteractive shots. In motion, distinguish a
      // constrained seat/flight from a walker who can safely stop.
      function state(a,q,entry=a){
        if(a.sweep||a.beltHidden)return null;
        if(a.zone==='hub'&&(d.palmEntryGate.beat||shop.reveal!=null))return null;
        // Fixtures and synchronised performers stay on their marks.
        if(entry.anchored||a.role==='merchant')return a.seated?'seated':'moving';
        if(q.ejected==='swim')return 'water';
        if(q.ejected||q.bank!==undefined||q.leap||q.stage==='jump')return 'moving';
        if(!a.trip&&a.zone==='palm'&&(a.role==='lifeguard'||a.phase==='board'||a.phase==='walk'&&!a.hold)&&
           Math.abs(q.y-palm.queue.top)<.14&&q.x>=-146&&q.x<=-134&&q.z>=5)return 'deck';
        if(a.zone==='palm'&&q.style&&a.hull&&a.walk<palm.queue.dropAt)return 'carrier';
        if(q.style||q.seat!==undefined&&!q.swim)return 'moving';
        if(a.ringIndex!==undefined&&a.zone==='canopy'&&q.seated)return canopy.fill>=1?'ring':'seated';
        if(a.fate==='ring'&&q.seated&&d.waterAt({x:q.x+origin,y:q.y-.25,z:q.z})===d.wave)return W.on()?'ring':'seated';  // on their reserved ring
        if(q.swim||q.paddle>0||q.wade||wet(q.x,q.y+.2,q.z))return 'water';
        if(q.seated||a.seated&&!q.returning&&a.ringIndex===undefined)return 'seated';
        return 'ground';
      }
      function start(a,kind,q,dx,dz,yaw,time,extra){
        if(a.hull&&q.style&&a.walk<palm.queue.dropAt&&d.spares&&!['brush','hop'].includes(kind)&&
           (kind==='spin'||extra?.hard||extra?.impact)){
          const [x,y,z,h]=palm.queue.raftAt(a,q);
          // A blow toward the water can knock the tube off the apron.
          const ex=q.x+1.94*Math.sin(yaw),ez=q.z+1.94*Math.cos(yaw);
          const into=d.runout.contains(ex+origin,ez)&&!wall(ex,ez,PLAZA);
          const dry=support(x,z,PLAZA)&&!wall(x,z,PLAZA);
          d.spares.releasePalm(a.hull,into?ex:dry?x:q.x,y,into?ez:dry?z:q.z,h,into?d.runout:null,PLAZA,x,z);
          a.ticket=0;a.hull=null;q=a.pose(time);
        }
        const up=UP[kind];
        // A paused route needs only the return to its mark. Free-running
        // routes repay the accumulated delay through the same waypoints.
        const pauseRoute=up!=null&&a.zone==='palm'&&(!!a.phase||!!a.trip);
        const held=pauseRoute||a.role==='merchant';
        const prior=a.react,stand=prior?.walk?UP[prior.kind]+prior.walk:UP[prior?.kind];
        // A second flinch or bob starts at the displaced pose, fading
        // into the new motion without pulling a swimmer back to lane zero.
        if(prior&&FOLLOW.has(kind)&&FOLLOW.has(prior.kind)&&q.react){
          const rest=a.routePose(time);
          extra={...extra,residual:{x:q.x-rest.x,y:q.y-rest.y,z:q.z-rest.z,tilt:q.react.tilt,crouch:q.react.crouch,stagger:q.react.stagger}};
        }
        let heldTime=0,carryX=0,carryZ=0;
        if(stand!=null&&up!=null){
          const u=Math.max(0,time-prior.t0);
          heldTime=held?0:Math.max(0,(prior.heldTime||0)+Math.min(u,stand)-CATCH*Math.max(0,u-stand));
          if(u<stand+.7){
            const rest=a.routePose(time-heldTime,heldTime);
            carryX=q.x-rest.x;carryZ=q.z-rest.z;
          }
        }
        const walk=extra?.toss?.flight?Math.max(.45,Math.hypot(dx+carryX,dz+carryZ)/2.35):0;
        a.react={kind,t0:time,pauseRoute,heldTime,carryX,carryZ,q0:{...q},dx,dz,yaw,...extra,walk,
          end:up===undefined?END[kind]:up+walk+(held?.7:Math.max(.7,(up+walk+heldTime)/CATCH))};a.touching=true;
        if((kind==='down'||kind==='spin')&&a.role==='guest'&&(a.zone==='hub'||a.zone==='palm'&&a.phase==='walk')&&
           a.pose&&!q.style&&!a.trip)palm.queue.watchBelt(a);
      }
      function eject(a,q,ux,uz,time,water){
        const R=RING[water],ring=a.ringIndex;
        // Land in the same water: try the push, then turned either way, then shorter.
        let land=null;
        for(const [k,turn] of [[2,0],[2,.6],[2,-.6],[1.4,1.1],[1.4,-1.1],[1,0]]){
          const c=Math.cos(turn),s=Math.sin(turn),x=q.x+(ux*c-uz*s)*k,z=q.z+(ux*s+uz*c)*k;
          if(R.water()===d.waterAt({x:x+origin,y:R.surf(x,z,time)-.3,z})&&!wall(x,z,R.surf(x,z,time)-.3)){land={x,z};break}
        }
        if(land)a.eject={ring,water,t0:time,from:{...q},land,h:Math.atan2(ux,uz),yaw:Math.atan2(ux,uz)};
        else{
          // No water that way (a bank or deck): a short throw onto safe ground and a full knockdown recovery.
          const gy=q.y,ex=ux*1.2,ez=uz*1.2,okLand=safe({zone:a.zone==='canopy'?'canopy':'other'},{...q,y:gy},ex,ez);
          a.eject={ring,water,t0:time,from:{...q},ground:true,dx:okLand?ex:0,dz:okLand?ez:0,gy,h:q.h,yaw:Math.atan2(ux,uz)};
        }
        a.react=null;a.touching=true;R.list.set(ring,{agent:a,t0:time});
      }
      // Reach a guest along a short, unobstructed path. For a pound, every sample must
      // also stand on its actual floor (prevents bridging a trench or striking under a deck).
      function openPath(a,s,q,pound,shallow){
        const dx=q.x-s.x,dz=q.z-s.z,len=Math.hypot(dx,dz),count=Math.ceil(len/.18);
        for(let i=1;i<count;i++){
          const u=i/count,x=s.x+dx*u,z=s.z+dz*u,y=s.y+(q.y-s.y)*u;
          if(a.zone==='palm'&&Math.abs(y-palm.queue.top)<1.2&&
             Math.abs(z-(palm.gate.z-palm.gate.d/2-.12))<.23&&
             staff.trays.some(t=>Math.abs(Math.abs(x+origin-t.x)-t.w/2)<.22))return false;
          if(wall(x,z,y,1.5,q)||pound&&!zoneFloor(a,x,z,y)&&!(shallow&&support(x,z,y)))return false;
        }
        return true;
      }
      // A thin or one-way deck still separates a corkscrew from someone on its underside.
      function crossedDeck(s,q){
        if(Math.abs(s.y-q.y)<.24)return false;
        const a=s.y+.44,b=q.y+.44,x0=s.x+origin,x1=q.x+origin;
        // A deck can only qualify when at least one endpoint is inside.
        // The existing conservative contact index retains all unbounded and moving bodies.
        const c0=d.contactFootprints?.(x0,s.z)??d.platforms;
        const c1=c0===d.platforms?c0:d.contactFootprints?.(x1,q.z)??d.platforms;
        const decks=c0===d.platforms||c1===d.platforms?d.platforms:new Set([...c0,...c1]);
        for(const p of decks){
          if(p.broken)continue;
          const inside0=inBounds(p,x0,s.z,0),inside1=inBounds(p,x1,q.z,0);
          if(!inside0&&!inside1)continue;
          const x=inside0?x0:x1,z=inside0?s.z:q.z,top=p.topAt?p.topAt(x,z):p.h;
          if(Math.min(a,b)>top||Math.max(a,b)<top)continue;
          const u=(top-a)/(b-a);
          if(inBounds(p,x0+(x1-x0)*u,s.z+(q.z-s.z)*u,0)&&!ownFixture(p,q))return true;
        }
        return false;
      }
      function spill(a,q,ux,uz,length){
        if(uz<=0)return false;
        const end={x:q.x+ux*length,y:q.y,z:q.z+uz*length};
        return openPath(a,q,end,false,false)&&palm.queue.displace(a,q,ux*length,uz*length);
      }
      // Use the visible reaction position, including a shortened body when prone.
      const bodyHeight=q=>(q.contactHeight??1.05)-.72*(q.fall||0);
      function guestVoice(a,key,distance){
        if(a.role!=='frog')globalThis.joelAudio?.reaction?.(key,distance,a);
      }
      function nudge(a,q,ux,uz,time,hard){
        start(a,'brace',q,0,0,Math.atan2(ux,uz),time,{hard,side:Math.sign(ux*Math.cos(q.h)-uz*Math.sin(q.h))||1});
      }
      function attackGround(a,q,ux,uz,time,kind,push,extra){
        const r=a.react,previous=q.react;
        if(extra?.throwPower&&a.role==='guest'&&a.zone!=='palm'&&!q.returning&&!q.style&&!a.trip){
          const interrupted=r&&time-r.t0<UP[r.kind]+(r.walk||0);
          const y=interrupted?r.q0.y:q.y,seed={...q,y};
          const anchor=interrupted?{x:r.q0.x-r.carryX,y,z:r.q0.z-r.carryZ,villageWalk:q.villageWalk}:seed;
          const power=extra.throwPower,range=1.1+4.1*power;
          const yaw=Math.atan2(ux,uz),lift=Math.max(0,q.y-y);
          // Sweep the body and leave room beyond the feet for the fallen
          // head. Never rotate a blocked throw into an unrelated direction.
          let length=0;
          const floor=(x,z)=>!(a.zone==='hub'&&Math.abs(y-PLAZA)<.13&&inPool(x,z))&&zoneFloor(a,x,z,y);
          const reach=range+1.05,n=Math.ceil(reach/.16);
          for(let i=1;i<=n;i++){
            const d=reach*i/n,x=q.x+ux*d,z=q.z+uz*d;
            if(!floor(x,z)||wall(x,z,y,1.7+lift+1.05*power)||q.villageWalk&&nearFurniture(x,z,y)||
              !floor(x+.31*uz,z-.31*ux)||!floor(x-.31*uz,z+.31*ux))break;
            length=Math.max(0,d-1.05);
          }
          // A second blow can redirect the arc, but must leave a safe,
          // bounded straight return to the suspended route.
          while(interrupted&&length>.16){
            const dx=q.x+ux*length-anchor.x,dz=q.z+uz*length-anchor.z;
            const distance=Math.hypot(dx,dz);
            if(distance<=6.4&&safe(a,anchor,dx,dz,Math.max(3,Math.ceil(distance/.18))))break;
            length-=.32;
          }
          if(length<.16)length=0;
          if(!length&&!interrupted){
            start(a,'stagger',seed,0,0,yaw,time,{hard:true});return;
          }
          const height=(.18+1.05*power)*Math.min(1,.45+length/range);
          const source=previous?{react:previous,yaw:q.fallYaw??q.h,lift}:null;
          start(a,kind,seed,ux*length,uz*length,yaw,time,{
            prone:(q.fall||0)>.52,source,toss:{flight:Math.sqrt(8*height/22),height}
          });
          return;
        }
        if(!r||!previous||FOLLOW.has(r.kind)){
          const L=landing(a,q,ux*push,uz*push);
          if(L)start(a,kind,q,L[0],L[1],Math.atan2(L[0],L[1]),time,extra);
          else start(a,'stagger',q,0,0,Math.atan2(ux,uz),time,{hard:true,...extra});
          return;
        }
        const prone=(q.fall||0)>.52;
        // The live pose can still be airborne from a dodge. Validate on its
        // previous supporting floor, but fade in from the actual rendered height.
        const canUseOldFloor=time-r.t0<UP[r.kind]&&(r.toss!=null||Math.abs(q.y-r.q0.y)<.42);
        const y=canUseOldFloor?r.q0.y:q.y;
        const seed={...q,y},d=prone?.36:Math.min(.78,push);
        let L=landing(a,seed,ux*d,uz*d);
        // Bound cumulative displacement and keep a clear return segment
        // even when successive blows change direction near a corner.
        if(L&&canUseOldFloor){
          const anchor={x:r.q0.x-r.carryX,y,z:r.q0.z-r.carryZ,villageWalk:q.villageWalk};
          const x=q.x+L[0]-anchor.x,z=q.z+L[1]-anchor.z;
          if(Math.hypot(x,z)>2.1||!safe(a,anchor,x,z))L=null;
        }
        const oldYaw=q.fallYaw??q.h,yaw=L&&!prone?Math.atan2(L[0],L[1]):oldYaw;
        start(a,kind,seed,L?.[0]||0,L?.[1]||0,yaw,time,{
          ...extra,prone,source:{react:previous,yaw:oldYaw,lift:q.y-y}
        });
      }
      // A cup follows the registered robot, never a mesh or a saved route point.
      // Keep shopkeepers and non-robot fixtures out of the lock roster.
      const cupRoles=new Set(['guest','staff','engineer','maintenance','helper','lifeguard','host','attendant']);
      const cupTargets=new WeakMap();
      function cupTarget(pair,time){
        const {a,entry}=pair;
        if(d.opening?.playing||canopy.intro||d.sliding||!cupRoles.has(a.role)||!entry.shown())return null;
        const q=entry.pose(time);
        if(!state(a,q,entry))return null;
        let target=cupTargets.get(a);
        if(!target){
          target={guest:pair};
          cupTargets.set(a,target);
        }
        target.x=q.x+origin;target.y=q.y;target.z=q.z;target.height=bodyHeight(q);
        return target;
      }
      // Only collect candidates at launch. Sample their live pose when
      // the swept jet or expanding crest reaches them, even during get-up.
      function pulseNear(x,z,range,time){
        const list=[];
        x-=origin;
        for(const pair of all){
          if(!pair.entry.shown())continue;
          const q=pair.entry.pose(time);
          if(Math.abs(q.x-x)<=range+4&&Math.abs(q.z-z)<=range+4)list.push(pair);
        }
        return list;
      }
      function pulseGuests(s,time,contact){
        if(!s.guests||d.opening?.playing||canopy.intro||d.sliding)return;
        for(const {a,entry} of s.guests){
          if(s.touched.has(a)||!entry.shown())continue;
          const q=entry.pose(time),st=state(a,q,entry);
          if(!st)continue;
          const r=a.react,foot=r&&time-r.t0<UP[r.kind]?r.q0.y:q.y;
          const hit=contact(q.x+origin,q.y,q.z,foot,st,bodyHeight(q));
          if(!hit)continue;
          const {ux,uz,force}=hit,yaw=Math.atan2(ux,uz);
          s.touched.add(a);guestVoice(a,'hurt',Math.hypot(q.x+origin-s.x,q.z-s.z));
          if(st==='moving'){nudge(a,q,ux,uz,time,true);continue}
          if(st==='deck'&&spill(a,q,ux,uz,1.12+force))continue;
          if(st==='ring'){
            if(!s.arcs&&s.q===1)eject(a,q,ux,uz,time,a.zone==='canopy'?'river':'wave');
            else start(a,'rock',q,0,0,yaw,time,{hard:true});
            continue;
          }
          if(st==='seated'){start(a,'flinch',q,0,0,yaw,time,{hard:true});continue}
          if(st==='water'){
            const len=.4+.55*force,x=q.x+ux*len,z=q.z+uz*len;
            const clear=wet(x,q.y+.2,z)&&!wall(x,z,q.y)&&openPath(a,q,{x,y:q.y,z},false,false);
            start(a,'bob',q,clear?ux*len:0,clear?uz*len:0,yaw,time,{hard:true});continue;
          }
          attackGround(a,q,ux,uz,time,'down',.55+.86*force,{impact:true,throwPower:st==='ground'?(s.arcs?force:.09+.91*s.q):0});
        }
      }
      function special(kind,p,time,id,from){
        if(d.opening?.playing||canopy.intro||d.sliding)return;
        const pound=kind==='pound',px=p.x-origin,pz=p.z;
        const s=pound?{x:px,y:p.y,z:pz}:{x:from.x-origin,y:from.y,z:from.z};
        const dx=px-s.x,dy=p.y-s.y,dz=pz-s.z;
        const len2=dx*dx+dz*dz;
        for(const {a,entry} of all){
          if(a.specialId===id)continue;
          const last=!(a.react||a.trip||a.eject||a.zone==='palm')&&a.lastQ;
          if(last&&(last.x<Math.min(px,s.x)-3||last.x>Math.max(px,s.x)+3||last.z<Math.min(pz,s.z)-3||last.z>Math.max(pz,s.z)+3))continue;
          if(!entry.shown())continue;
          const q=entry.pose(time);
          if(q.x<Math.min(px,s.x)-2||q.x>Math.max(px,s.x)+2||q.z<Math.min(pz,s.z)-2||q.z>Math.max(pz,s.z)+2)continue;
          const st=state(a,q,entry);
          if(!st)continue;
          let hit=s;
          if(pound){
            // Check the floor carrying the reaction, not the little
            // animated lift above it. A ledge or a trench still blocks it.
            const r=a.react,foot=r&&time-r.t0<UP[r.kind]?r.q0:q;
            const target={x:q.x,y:foot.y,z:q.z};
            if(st==='ring'||Math.abs(target.y-p.y)>.16||Math.hypot(q.x-px,q.z-pz)>1.75||!openPath(a,s,target,true,st==='water'))continue;
            if(st==='water'&&!support(q.x,q.z,q.y)&&!zoneFloor(a,q.x,q.z,q.y))continue;
          }else{
            // Clamp the sweep to the interval where the descending body overlaps the target vertically;
            // then project onto its horizontal path to avoid missing even a fast contact between ticks.
            const low=q.y-.83,high=q.y+Math.min(.87,bodyHeight(q));
            if(Math.max(s.y,p.y)<low||Math.min(s.y,p.y)>high)continue;
            const lo=dy?clamp01(Math.min((low-s.y)/dy,(high-s.y)/dy)):0;
            const hi=dy?clamp01(Math.max((low-s.y)/dy,(high-s.y)/dy)):1;
            const t=Math.max(lo,Math.min(hi,len2?((q.x-s.x)*dx+(q.z-s.z)*dz)/len2:1));
            hit={x:s.x+t*dx,y:s.y+t*dy,z:s.z+t*dz};
            if(Math.hypot(q.x-hit.x,q.z-hit.z)>.81||crossedDeck(hit,q)||!openPath(a,hit,q,false,false))continue;
          }
          const nx=q.x-hit.x,nz=q.z-hit.z,len=Math.hypot(nx,nz);
          const ux=len>.04?nx/len:Math.sin(p.face),uz=len>.04?nz/len:Math.cos(p.face);
          const yaw=Math.atan2(ux,uz);
          a.specialId=id;guestVoice(a,'hurt',len);
          if(st==='moving'){nudge(a,q,ux,uz,time,!pound);continue}
          if(st==='deck'&&spill(a,q,ux,uz,pound?1.2:1.92))continue;
          if(st==='ring'){start(a,'rock',q,0,0,yaw,time);continue}
          if(st==='seated'){start(a,'flinch',q,0,0,yaw,time,{hard:!pound});continue}
          if(st==='water'){
            const l=[ux*.55,uz*.55],ok=wet(q.x+l[0],q.y+.2,q.z+l[1])&&!wall(q.x+l[0],q.z+l[1],q.y);
            start(a,'bob',q,ok?l[0]:0,ok?l[1]:0,yaw,time,{hard:!pound});continue;
          }
          attackGround(a,q,ux,uz,time,kind==='cork'?'spin':'down',pound?.68:1.12,{impact:true});
        }
      }
      function clearMouth(i,p,time){
        const t=staff.trays[i],px=p.x-origin;
        for(const {a,entry} of all){
          if(a.zone!=='palm'||a.trip||a.eject||a.yield||!entry.shown())continue;
          const q=entry.pose(time);
          if(Math.abs(q.y-t.h)>.22||Math.abs(q.x-px)>1.15||Math.abs(q.z-p.z)>1.85)continue;
          const st=state(a,q,entry);
          if(st!=='ground'&&st!=='deck')continue;
          const side=Math.sign(q.x-px)||Math.sign(q.x+origin-t.x)||1;
          const L=landing(a,q,.92*side,-.24)||landing(a,q,-.92*side,-.24)||landing(a,q,0,-.85);
          if(L)start(a,'hop',q,L[0],L[1],Math.atan2(L[0],L[1]),time,{side});
          else nudge(a,q,side,0,time,true);
        }
      }
      // ---------- per tick
      let acc=0,lx=null,lz=null,lean=0,leanT=0;
      function boatFor(water,ring){return d.spares?.boats.find(b=>b.zone.vacated===water&&b.i===ring)}
      function tick(p,dt,o){
        leanT=Math.max(0,leanT-dt);if(!leanT)lean=0;
        const time=o.time;
        recycle(p,time);
        if(d.opening?.playing||canopy.intro||d.sliding){lx=null;return}
        acc+=dt;if(acc<1/30)return;acc=0;
        const px=p.x-origin,pz=p.z;
        const sx=lx??px,sz=lz??pz;lx=px;lz=pz;
        const mvx=px-sx,mvz=pz-sz,len=Math.hypot(mvx,mvz),speed=Math.hypot(p.vx,p.vz);
        if(o.busy)return;
        const reach=(o.ringR||.36)+.4,spin=o.attack>0,spinId=o.spinId;
        // IDs come from actual accepted input, not the 30 Hz contact sampler.
        // A held spin keeps one ID even when it loops.
        const near=q=>{
          const t=len?Math.max(0,Math.min(1,((q.x-sx)*mvx+(q.z-sz)*mvz)/(len*len))):1;
          return Math.hypot(q.x-(sx+mvx*t),q.z-(sz+mvz*t));
        };
        let ejected=false;
        for(const {a,entry} of all){
          const canAttack=spin&&a.spun!==spinId;
          // Re-arm only after physical separation. Never turn another
          // sample of this spin into a shove when the victim swings back.
          if(spin&&!canAttack&&!a.touching)continue;
          const last=!(a.react||a.trip||a.eject||a.zone==='palm')&&a.lastQ;   // drawn this or last frame (crowd view); skips the pose for anyone clearly far away
          if(last&&(Math.abs(last.x-px)>6||Math.abs(last.z-pz)>6)){a.touching=false;continue}
          if(!entry.shown())continue;
          const q=entry.pose(time);
          if(Math.abs(q.x-px)>3||Math.abs(q.z-pz)>3){a.touching=false;continue}
          const st=state(a,q,entry);
          if(!st){a.touching=false;continue}
          // Same floor and real vertical overlap only: a jump clears a character, stacked floors never touch.
          if(st!=='ring'&&(p.y>q.y+bodyHeight(q)||p.y+1.1<q.y)){a.touching=false;continue}
          if(st==='ring'&&Math.abs(p.y-q.y)>1.6){a.touching=false;continue}
          const gap=st==='ring'?Math.hypot(q.x-px,q.z-pz)-.8*palm.ringScale(false)+.36:near(q)-(spin?q.spinReach||0:0);
          if(gap>reach+(spin?.45:0)+.35){a.touching=false;continue}
          const nx=q.x-px,nz=q.z-pz,nl=Math.hypot(nx,nz)||1,ux=nx/nl,uz=nz/nl,yaw=Math.atan2(ux,uz);
          if(st==='carrier'||st==='deck'){
            const src={x:px,y:p.y,z:pz};
            if(nl>reach+(spin?.45:0)+.24||crossedDeck(src,q)||!openPath(a,src,q,false,false))continue;
          }
          if(canAttack&&gap<=reach+.45){
            const src={x:px,y:p.y,z:pz};
            if(crossedDeck(src,q)||!openPath(a,src,q,false,false))continue;
            a.spun=spinId;guestVoice(a,'hurt',gap);
            if(st==='moving'){nudge(a,q,ux,uz,time,true);continue}
            if(st==='deck'&&spill(a,q,ux,uz,2.06))continue;
            if(st==='ring'){
              if(!ejected){eject(a,q,ux,uz,time,a.zone==='canopy'?'river':'wave');ejected=true}
              else start(a,'rock',q,0,0,yaw,time);
              continue;
            }
            if(st==='seated'){start(a,'flinch',q,0,0,yaw,time,{hard:true});continue}
            if(st==='water'){const l=[ux*1.1,uz*1.1],ok=wet(q.x+l[0],q.y+.2,q.z+l[1])&&!wall(q.x+l[0],q.z+l[1],q.y);start(a,'bob',q,ok?l[0]:0,ok?l[1]:0,yaw,time,{hard:true});continue}
            attackGround(a,q,nx||nz?ux:Math.sin(p.face),nx||nz?uz:Math.cos(p.face),time,'spin',1.5,{throwPower:st==='ground'?.61:0});
            continue;
          }
          if(spin||a.touching||gap>reach)continue;
          a.touching=true;
          if(speed<.6)continue;
          const src={x:px,y:p.y,z:pz};
          if(crossedDeck(src,q)||!openPath(a,src,q,false,false))continue;
          guestVoice(a,'bump',gap);
          if(st==='moving'){nudge(a,q,ux,uz,time,false);continue}
          const vx=p.vx/speed,vz=p.vz/speed,ahead=vx*ux+vz*uz,side=Math.sign(vx*uz-vz*ux)||1;
          if(st==='ring'){start(a,'rock',q,0,0,yaw,time);continue}
          if(st==='seated'){start(a,'flinch',q,0,0,yaw,time);continue}
          if(st==='water'){const l=[vx*.6,vz*.6],ok=wet(q.x+l[0],q.y+.2,q.z+l[1])&&!wall(q.x+l[0],q.z+l[1],q.y);start(a,'bob',q,ok?l[0]:0,ok?l[1]:0,yaw,time);continue}
          if(a.react&&UP[a.react.kind]!=null){
            // A body check can knock a rising guest back down. Never
            // start a standing hop or slide off the old reaction's floor.
            attackGround(a,q,vx,vz,time,(q.fall||0)>.04||ahead>=.55?'down':'stagger',ahead>=.55?.62:0,{side});
            continue;
          }
          if(ahead<.55){lean=-side;leanT=.38;start(a,'brush',q,0,0,yaw,time,{side});continue}   // glancing: both slip past
          if(st==='deck'&&spill(a,q,vx,vz,1.32))continue;
          const fx=Math.sin(q.h),fz=Math.cos(q.h),facing=-(fx*ux+fz*uz)>.2;
          // Bias the stumble off the player's line instead of leaving a prone
          // rig under their feet. Every fraction of the retreat uses safe landings.
          const aheadStep=facing?.16:.46,aside=facing?.85:.70;
          const L=landing(a,q,vx*aheadStep-vz*side*aside,vz*aheadStep+vx*side*aside);
          if(L)start(a,facing?'hop':'down',q,L[0],L[1],Math.atan2(L[0],L[1]),time,{side});
          else start(a,'stagger',q,0,0,yaw,time,{side});
        }
      }
      // A rider climbs back onto their own ring only when it is free, Joelbot is well away and nobody can see them.
      function recycle(p,time){
        for(const [water,R] of Object.entries(RING)){
          for(const [ring,v] of R.list){
            const a=v.agent,b=boatFor(water,ring);
            if(b&&(b.mounted||b.parked))continue;
            const q=a.pose(time),r=R.at(ring,time),px=p.x-origin;
            if(Math.hypot(q.x-px,q.z-p.z)<30||Math.hypot(r.x-px,r.z-p.z)<30)continue;
            if(a.seenAt!=null&&time-a.seenAt<1.5&&a.seenAt<=time)continue;
            if(time-v.t0<1.2)continue;
            a.eject=null;a.react=null;a.touching=false;R.list.delete(ring);
          }
        }
      }
      function clear(){
        resetBeltGuests();
        for(const {a} of all){a.react=null;a.eject=null;a.touching=false;a.lastQ=null;a.spun=a.specialId=undefined}
        canopy.vacancies.clear();W.vacancies.clear();lx=lz=null;acc=0;lean=leanT=0;
      }
      // View-owned actors register once, independent of mesh or detail changes.
      function register(entry){const a={zone:entry.zone,seated:!!entry.seated,kid:!!entry.kid,role:entry.role||'staff'};wrap(a,entry);entry.contact=a;extras.push(entry);return a}
      return {tick,cupTarget,pulseNear,pulseGuests,special,clearMouth,reset:()=>{lx=lz=null;acc=0;lean=leanT=0},clear,register,recycle,overlay,state,landing,safe,END,
        get lean(){return lean*Math.min(1,leanT/.12)},walkers,riders,all,extras};
    })();
    for(const keeper of shop.merchants)npcContact.register(keeper);
    canopy.restoreRing=npcContact.clear;
    d.crowd={agents,route,agent,contact:npcContact,zones:{works:{x0:68,x1:180,z0:10,z1:66,roof:34}},staffCount:()=>agents.filter(a=>a.role==='engineer'&&a.shown()).length+(works.online?2:0)};
  }
  // Campaign HUD only: stable milestones from existing state, no new
  // progression flags, collision, triggers, door logic or save data.
  {
    const zone=(anchor,contains)=>({anchor,contains});
    const point=anchor=>({anchor});
    const entryAnchor=(x,z)=>({x,z});
    const boxIn=(p,lx,rx,lz,rz,lo,hi,m=0)=>p.x>=lx-m&&p.x<=rx+m&&p.z>=lz-m&&p.z<=rz+m&&p.y>=lo&&p.y<=hi;
    // Arrival needs an actual deck or room footprint and vertical band.
    // Allow only a narrow release fringe after confirmed entry.
    const floorIn=(b,p,m=.02,headroom=4.35)=>{
      if(!b||b.broken)return false;
      if(b.contains?!b.contains(p.x,p.z):b.radius?
        (p.x-b.x)**2+(p.z-b.z)**2>(b.radius+m)**2:
        Math.abs(p.x-b.x)>(b.w||0)/2+m||Math.abs(p.z-b.z)>(b.d||0)/2+m)return false;
      const y=b.topAt?b.topAt(p.x,p.z):b.h;
      return Number.isFinite(y)&&p.y>=y-.30&&p.y<=y+headroom;
    };
    const onAny=(a,p,m)=>{for(const b of a)if(floorIn(b,p,m))return true;return false};
    const H=hillside,W=canopy.hydro.wheel,S=orange.summit;
    const palmFloors=[palm.path,palm.link,H.trail,H.gully,H.nookApron,H.slope,H.meadow,H.near,H.far,
      H.terrace,H.lift,...H.serviceApron,staff.steps,...staff.stairs,reeds.floor,car];
    const summitFloors=[W.ridge,...(S.tiers??[S.f1,S.land,S.f2,S.deck])];
    const tutorialGround=tutorial?.arena;
    const yardGoal=tutorialGround&&zone(entryAnchor(tutorialGround.x,tutorialGround.z),
      (p,held)=>floorIn(tutorialGround,p,held?.48:.02));
    const entryGoal=point({x:origin,y:PLAZA,z:66});
    const scrubGoal=point(bruiserTarget);
    const palmGoal=zone(entryAnchor(origin+entryGate.x,entryGate.z),(p,held)=>{
      const m=held?.46:.02;
      return (p.x<origin+entryGate.x+(held?.42:-.32)&&onAny(palmFloors,p,m))||
        boxIn(p,origin+west,origin+intake,ch.z0,ch.z1,H.chuteBed.h-.1,13.5,m)||
        boxIn(p,origin-150,origin-111,staff.bankZ,7.1,11.72,15.8,m);
    });
    const worksBounds=works.arena413?.camera,ox=origin+works.site.dx,oz=works.site.dz;
    const worksGoal=zone(entryAnchor(corridor.entrance.x,corridor.entrance.z),(p,held)=>{
      const m=held?.47:.02;
      return (p.x>works.shutter.x+(held?-.35:.54)&&
          (floorIn(corridor.court,p,m)||floorIn(corridor.leg,p,m)||floorIn(works.hall,p,m)))||
        boxIn(p,ox+65,ox+143,oz-5.95,oz+29.9,7.8,19.6,m)||
        boxIn(p,ox+55,ox+143,oz-21.9,oz+3.48,19.7,30.8,m)||
        boxIn(p,ox+143,ox+193,oz-5.95,oz+29.9,7.8,39,m)||
        (worksBounds&&boxIn(p,worksBounds.x0,worksBounds.x1,worksBounds.z0,worksBounds.z1,20-.30,32.6,m));
    });
    // Floor.topAt resolves the land/boardwalk, not the separate timber
    // spans above it. Use the actual standing pieces and their profile;
    // do not count rails, a broken source deck or nearby approach roofs.
    const canopySpanFloors=[canopy.pier,...Object.values(canopy.spans).flatMap(span=>
      span.pieces.filter(piece=>piece.kind!=='bridgeRail'))];
    const canopyDeckHeight=(p,y,held)=>Number.isFinite(y)&&
      p.y>=y-(held?.58:.36)&&p.y<=y+(held?5.2:3.35);
    const onCanopyRaisedRoute=(p,held)=>{
      const m=held?.43:0,x=p.x,z=p.z,lx=x-origin;
      for(const floor of canopySpanFloors){
        if(floor.broken||Math.abs(x-floor.x)>floor.w*.5+m||Math.abs(z-floor.z)>floor.d*.5+m)continue;
        let u=x,v=z;
        if(!floor.contains(u,v)){
          if(!m)continue;
          if(floor.contains(x-m,z))u-=m;
          else if(floor.contains(x+m,z))u+=m;
          else if(floor.contains(x,z-m))v-=m;
          else if(floor.contains(x,z+m))v+=m;
          else continue;
        }
        if(canopyDeckHeight(p,floor.topAt?floor.topAt(u,v):floor.h,held))return true;
      }
      // The cut boardwalk polygons also include the actual sills and
      // reconnect bays, some just outside the ground reservation edge.
      return canopyDeckHeight(p,canopy.walks.at(lx,z),held);
    };
    const canopyArea=(p,held)=>{
      // Shared physical footprint (including the dry bed), not the
      // large rectangular reservation over the Works and wave pool.
      let x=p.x,z=p.z;
      const on=canopy.geom.onPlateau;
      if(!on(x-origin,z)){
        // The west landing extends off the plateau and through the gate.
        const {floor,door}=canopy.exit;
        if(x>=door.x+door.w/2&&floorIn(floor,p,0))return true;
        if(!held)return onCanopyRaisedRoute(p,false);
        if(on(x-origin-.46,z))x-=.46;
        else if(on(x-origin+.46,z))x+=.46;
        else if(on(x-origin,z-.46))z-=.46;
        else if(on(x-origin,z+.46))z+=.46;
        else return onCanopyRaisedRoute(p,held);
      }
      return canopyDeckHeight(p,canopy.floor.topAt(x,z),held)||onCanopyRaisedRoute(p,held);
    };
    const canopyGoal=zone(entryAnchor(canopy.lift.x,canopy.lift.z),canopyArea);
    const canopyTerraceGoal=zone(entryAnchor(canopy.deck.x,canopy.deck.z),canopyArea);
    const summitGoal=zone(entryAnchor(W.board.x,W.board.z),(p,held)=>
      floorIn(bank,p,held?.45:.02)||onAny(summitFloors,p,held?.45:.02)||onAny(W.decks,p,held?.45:.02));
    const canyonGoal=point(d.canyon.switch);
    d.majorObjective=(p,previous)=>{
      if(yardGoal&&yard.active)return p.z>131?null:yardGoal;
      if(!openingComplete&&!evac.offline&&stop==='entry'&&d.pumps===0&&(!testing||testing==='entrance'))return entryGoal;
      if(bruiser.cleanup)return point(bruiser.target);
      if(bruiser.pending)return scrubGoal;
      if(evac.startersPending)return point(evac.target(p));
      if(!d.pumps&&d.connected&&!cell.installed&&p.y>=18.45&&p.y<29&&p.x<origin-39&&p.z< -49&&!d.sliding){
        if(relay.stage<4)return point(pondAnchor(p));
        return d.carrying==='battery'?point(station.seat):point(cell.battery);
      }
      if(!d.pumps)return palmGoal;
      if(!works.online)return d.turbineOn?worksGoal:null;
      if(!canopy.open){
        // The lift is the correct public approach. Only a player on
        // the upper approach sees the court entrance beyond it; a
        // person below those same world coordinates still sees the lift.
        const m=previous===canopyTerraceGoal?.44:.02;
        return canopyArea(p,previous===canopyGoal||previous===canopyTerraceGoal)||
          floorIn(canopy.terrace,p,m)||onAny(canopy.bridges,p,m)||floorIn(canopy.deck,p,m)?
          canopyTerraceGoal:canopyGoal;
      }
      if(d.pumps<2||d.level<LEVELS[2]-.01)return null;
      if(d.canyon.open)return null;
      return d.canyon.inside?canyonGoal:summitGoal;
    };
  }
  // Keep the new solids at the end of the platform list. The promenade
  // still owns the street glass, shelter slots and the flume footing.
  shop.arcade=serviceArcade();
  function serviceArcade(){
    const site=shop.row[2],door=site.shutter,c=Math.cos(site.angle),s=Math.sin(site.angle);
    const half=7.5,front=-8.5,back=-21,height=6.6,throat=2;
    function solid(left,right,rear,face,base,top){
      const w=right-left,d=face-rear,[x,z]=site.point((left+right)/2,(face+rear)/2);
      const b=boundedShape(x,z,c*w+s*d,s*w+c*d,PLAZA+top,'arcade',(x,z)=>{
        const u=site.u(x,z),v=site.v(x,z);
        return u>=left&&u<=right&&v>=rear&&v<=face;
      },top-base);
      if(base>0)Object.assign(b,{base:PLAZA+base,riverPart:true});
      return b;
    }
    // There is no deck in the pocket between Palm Court and the outlet.
    // Lap the threshold into both floors. The lining keeps a body clear
    // of the jambs and the recessed machines along the perimeter.
    solid(-throat,throat,front-.1,-6,-2,0);
    solid(-throat,throat,front-.1,-6,4.55,height);
    const club=d.club=createSecretClub(d,site,solid,PLAZA);
    // Cut the car well out of the old slab, keeping a lip on each side.
    const well=club.shaft;
    solid(-half,half,well.near,front,-2,0);
    solid(-half,-well.half,back,well.near,-2,0);
    solid(well.half,half,back,well.near,-2,0);
    solid(-well.half,well.half,back,well.far,-2,0);
    solid(-half,half,back-.2,back+.24,0,height);
    for(const sign of [-1,1]){
      const side=(a,b,...rest)=>solid(sign<0?-b:a,sign<0?-a:b,...rest);
      side(throat,site.w/2,-6.2,-5.7,0,4.55);
      side(throat-.22,throat+.32,front-.25,-5.66,0,4.55);
      side(throat,half,front-.24,front+.24,0,height);
      side(half-.24,half+.24,back-.2,front+.2,0,height);
    }
    // The crown joins the existing shop web (r=47.27..51.78), the
    // Palm court return, the north bank and the recessed outlet wall.
    const rim=[[-49.12,-65.56],[-33,-65.56],[-32.96,-64.45],[-21.34,-64.45],
      [-21.34,-40.6],[-19.38,-40.6],[-19.38,-39.15]];
    for(let i=0;i<=24;i++){
      const a=(67.8-51.4*i/24)*Math.PI/180;
      rim.push([-51.3*Math.cos(a),8-51.3*Math.sin(a)]);
    }
    const cap=boundedShape(-34,-35,31,63,18.8,'arcade',(x,z)=>inPoly(rim,x,z),18.8-PLAZA-height);
    Object.assign(cap,{base:PLAZA+height,riverPart:true});
    let raised=false,fraction=0;
    function roll(t){
      fraction=t;
      door.base=PLAZA+4.55*t*t*(3-2*t);
      door.thickness=door.h-door.base;door.riverPart=true;door.broken=t===1;
    }
    roll(0);
    return {half,front,back,height,throat,zone:club.zone,rim,cap,site,club,
      get lift(){return door.base-PLAZA},
      reset(retry=false){raised=retry;roll(+retry);club.reset(retry)},
      advance(p,dt){
        const x=p.x-origin;
        if(!raised&&!fraction&&(x<site.x-8||x>site.x+4||p.z<site.z-9||p.z>site.z+4))return;
        const u=Math.abs(site.u(x,p.z)),v=site.v(x,p.z);
        // Never drop the shutter across a returning player or trailing camera.
        if(raised){
          if(!club.inside&&(v>3.5||v>-.5&&u>4.5||p.y>cap.h-.1))raised=false;
        }else if(u<2.1&&v< -3.2&&v> -7&&p.y>=PLAZA-.1&&p.y<door.h&&shop.open&&shop.reveal==null)raised=true;
        if(raised?fraction<1:fraction>0)roll(clamp(fraction+(raised?2.65:-1.8)*dt));
      }
    };
  }
  d.roster=createParkEnemies(d,platforms,chuteWave.guards,hillside.sentry);
  d.sentries.push(...d.roster.units.filter(e=>!d.sentries.includes(e)));
  // Low planted coping only at the unsupported west edges. The far bank
  // turns inside the netted Summit bend and ends at the apron handrail.
  // Leave the drop from the grove onto the lower lawn open.
  hillside.palmCoping=[
    [12,[[-150.26,-6.1],[-150.26,12]]],
    [8,[[-150.18,11.74],[-164,11.74]]],
    [22,[[-124.26,-64.59],[-124.26,-49.22]]],
    [12,[[-123.91,-44.8],[-127.38,-44.8],[-129.8,-43.25],[-129.8,-37.61]]]
  ];
  for(const [y,line] of hillside.palmCoping)for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],[X,Z]=line[i],dx=X-x,dz=Z-z,r=.39; // .23 stone + .16 player skin
    boundedShape((x+X)/2,(z+Z)/2,Math.abs(dx)+2*r,Math.abs(dz)+2*r,y+.64,'fence',(u,v)=>{
      const t=clamp(((u-x)*dx+(v-z)*dz)/(dx*dx+dz*dz));
      return (u-x-dx*t)**2+(v-z-dz*t)**2<r*r;
    },.64);
  }
  restoreOutlets(0);settle(0);canopySettle();
  return d;
}

// The level supplies the mouth, patrol routes and entrance timings. Allocate
// each enemy once so reloads and retries cannot add a second wave.
// Ridge island in Battery Pond. One plan for the collision, the cable's ground and the model
// (the art build reads this function). s runs from the first lead's isle to its socket isle,
// t out towards the south bank. A walkable ramp climbs to a level crest that ends in a sheer lip.
function pondRidgePlan(){
  const at=([s,t])=>[-95.41-.7689*s+.6395*t,-90.63-.6395*s-.7689*t];
  const round=(points,passes=3)=>{
    for(let k=0;k<passes;k++)points=points.flatMap((a,i)=>{
      const b=points[(i+1)%points.length];
      return [[.75*a[0]+.25*b[0],.75*a[1]+.25*b[1]],[.25*a[0]+.75*b[0],.25*a[1]+.75*b[1]]];
    });
    return points.map(at);
  };
  const hill=round([[3,6.2],[3.5,4.9],[5,4.3],[6.6,4.9],[7.6,6.2],[8.5,7.3],[9.6,7.9],[10.6,8.2],[10.8,9.3],[10.75,10.5],
    [10.2,11.7],[9,12.4],[7.5,12.1],[6.3,11],[5.2,9.6],[4,8.4],[3.2,7.4]]);
  // The low ground is one shore: the spring bot's landing under the lip, then a level way back along
  // the ridge's open side to the foot of the ramp. Its inner edge runs under the hill, so the two never part.
  const landing=round([[9.5,11.3],[10.3,11.75],[11.5,11.3],[12.7,11.15],[13.75,10.75],[14.35,9.75],[14.6,8.75],[14.1,7.75],[13.3,6.95],[12.4,6.3],
    [11.3,5.6],[10.1,4.85],[8.9,4.05],[7.7,3.45],[6.4,3.15],[5.1,3.3],[4,3.85],[3.2,4.75],[2.95,5.9],[3.15,7.15],[4.3,7.5],[6,7.3],[7.8,8.6],[8.8,10.2]],2);
  const foot=at([5,6.4]),end=at([9.3,10.6]),len=Math.hypot(end[0]-foot[0],end[1]-foot[1]);
  const ux=(end[0]-foot[0])/len,uz=(end[1]-foot[1])/len;
  const rise=1.9,from=.6,run=4.6,ease=.5,slope=rise/(run-ease);
  return {at,hill,landing,rise,foot,end,middle:at([7.2,8.6]),low:at([12.7,8.2]),
    top(x,z){
      const u=(x-foot[0])*ux+(z-foot[1])*uz-from;
      return 22+(u<=0?0:u<ease?slope*u*u/(2*ease):u<run-ease?slope*(u-ease/2):u<run?rise-slope*(run-u)**2/(2*ease):rise);
    }};
}
// The other Battery Pond islands. One plan for the collision, the resting cable and the model
// (pond-isles.js bends the art with it). Angles are degrees from +x towards +z. Every edge that
// faces a jump keeps its old line: headlands, bays and shoulders only use the free sides.
// Bends are [angle, share of the radius, spread]. Hills are [angle, distance to crown, reach, rise].
// Islands with guards, terminals or the bounce landing stay low.
// Mounds are [rise, angle, lean]: one rounded rise over the whole middle, a little higher towards
// that angle. A level shelf stays all round it, wide where a jump lands or leaves.
// Bank height [distance out from the shore, height]: a rounded lip, then an even slope that eases out.
const POND_BANK=[[0,22],[.1,21.88],[.3,21.5],[.62,20.85],[1.1,20.05],[1.75,19.3],[2.7,18.4]];
function pondBankY(d){
  for(let i=1;i<POND_BANK.length;i++){
    const [b,y]=POND_BANK[i],[a,h]=POND_BANK[i-1];if(d<b)return h+(y-h)*Math.max(0,d-a)/(b-a);
  }
  return 18.4;
}
function pondIslePlan([x,z,radius],i,jumps=[]){
  const {bends=[],hill=null,mound=null}={
    0:{bends:[[5,-.18,.4],[-150,-.12,.36]]},
    1:{bends:[[20,-.2,.4],[165,-.12,.35]]},
    2:{bends:[[60,.08,.35],[0,-.2,.4],[172,-.14,.35]],mound:[1.0,100,.12]},
    3:{bends:[[-30,.1,.35],[35,-.18,.35],[160,-.18,.4]],mound:[1.05,-25,.12]},
    4:{bends:[[120,-.18,.42],[-170,.1,.3]]},
    5:{bends:[[175,-.16,.3]]},
    6:{bends:[[35,-.14,.33],[130,-.18,.35]]},
    7:{bends:[[165,.1,.35],[88,-.18,.33]],mound:[1.05,155,.12]},
    8:{bends:[[95,.12,.45],[-95,-.24,.45]],mound:[1.05,95,.12]},
    9:{bends:[[55,-.18,.42],[-125,-.14,.32],[108,.1,.3]]},
    10:{bends:[[-10,.12,.4],[140,-.12,.3],[-140,-.14,.3]],hill:[0,3.2,2.6,.7]},
    11:{bends:[[-40,-.18,.4],[135,-.15,.38],[-95,.08,.3]]},
    12:{bends:[[-80,.1,.35],[90,-.16,.4]],mound:[.9,-75,.12]},
    13:{bends:[[-145,.1,.4],[28,-.16,.33]],mound:[1.0,-140,.12]},
    15:{bends:[[-40,-.15,.4],[135,.15,.4]]},
    16:{bends:[[35,.15,.35],[-145,-.15,.4]]},
    17:{bends:[[175,.14,.45],[-35,-.2,.4]],mound:[1.4,178,.12]},
    18:{bends:[[80,.12,.4],[150,-.16,.35]],mound:[.55,80,.1]},
    19:{bends:[[-75,.12,.35],[80,-.2,.35]],mound:[.7,-75,.1]},
    20:{bends:[[75,.14,.4],[-100,-.2,.4]],mound:[.55,75,.1]},
    21:{bends:[[-10,.15,.35],[180,-.15,.4]]},
    22:{bends:[[-5,.15,.4],[178,-.18,.4]],mound:[.5,-5,.1]},
    23:{bends:[[-85,.15,.4],[90,-.15,.4]]},
    24:{bends:[[-110,.08,.4],[75,-.2,.42]],mound:[1.3,-110,.12]},
    25:{bends:[[180,.12,.35],[5,-.18,.45]],mound:[.62,180,.1]},
    26:{bends:[[-55,-.18,.4]]},
    27:{bends:[[10,.16,.45]]},
    28:{bends:[[110,.15,.35],[-70,-.15,.42]]}
  }[i]||{};
  const rad=Math.PI/180,base=a=>radius*(1+.055*Math.sin(3*a+i)+.04*Math.cos(5*a-i));
  const bend=a=>bends.reduce((k,[at,size,spread])=>{
    const off=a-at*rad;return k+size*Math.exp(-((Math.atan2(Math.sin(off),Math.cos(off))/spread)**2));
  },1);
  const rim=a=>base(a)*bend(a),plan={x,z,radius,base,bend,rim,seed:i,rise:0,reach:()=>Infinity,lift:()=>0};
  if(hill){
    const [at,out,size,rise]=hill,cx=x+out*Math.cos(at*rad),cz=z+out*Math.sin(at*rad),ease=.25;
    // 0 at the crown, 1 where the ground is level again. The foot wanders a little.
    plan.reach=(X,Z)=>{
      const a=Math.atan2(Z-cz,X-cx);
      return Math.hypot(X-cx,Z-cz)/(size*(1-.07*(1+Math.sin(2*a+i))-.03*(1+Math.sin(5*a-2*i))));
    };
    // Level foot and crown with one even, walkable grade between them.
    plan.lift=(X,Z)=>{
      const u=1-plan.reach(X,Z),k=1/(1-ease);
      return rise*(u<=0?0:u<ease?k*u*u/(2*ease):u<1-ease?k*(u-ease/2):1-k*(1-u)**2/(2*ease));
    };
    plan.rise=rise;plan.cameraRise=rise;
  }
  if(mound){
    const [rise,at,lean]=mound,ax=Math.cos(at*rad)/radius,az=Math.sin(at*rad)/radius,low=.15,high=.22,k=1/(1-(low+high)/2);
    const foot=a=>rim(a)-Math.min(.22*radius,.24+.5*jumps.reduce((m,j)=>{
      const off=a-j;return Math.max(m,Math.exp(-((Math.atan2(Math.sin(off),Math.cos(off))/.5)**2)));
    },0));
    plan.reach=(X,Z)=>Math.hypot(X-x,Z-z)/foot(Math.atan2(Z-z,X-x));
    // Eased foot, even walkable flank, broad round crown.
    plan.lift=(X,Z)=>{
      const u=1-plan.reach(X,Z);if(u<=0)return 0;
      const h=u<low?k*u*u/(2*low):u<1-high?k*(u-low/2):1-k*(1-u)**2/(2*high);
      return rise*h*(1+lean*((X-x)*ax+(Z-z)*az));
    };
    plan.rise=rise*(1+lean);
    // The shore is bounded by a square +/- 1.25 radii. The projection onto a unit lean axis is at most 1.25 sqrt(2) radii, so 2 is a conservative exact ceiling.
    plan.cameraRise=rise*(1+2*Math.abs(lean));
  }
  // The bank under water: how far it runs out before the pond floor. It wanders like the shore.
  plan.spread=a=>(i===16?.55:radius<2.5?.75:1)*(1+.2*Math.sin(3*a+1.7*i)+.1*Math.sin(7*a-i));
  return plan;
}
function patrolEntrance(mouth,guards,save){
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
      for(const e of guards){
        e.dead=e.cleared||!!e.delay&&!released;
        e.defeatedAt=-Infinity;e.entering=false;e.safeUntil=0;
        e.launchX=e.launchZ=0;
      }
    },
    release(){
      if(!released){released=true;clock=0;save();return true}
      return false;
    },
    tick(dt){
      if(!released)return;
      if(Number.isFinite(clock))clock+=dt;
      for(const e of guards){
        if(!e.delay||e.cleared||!e.dead||!Number.isFinite(clock)||clock<e.delay)continue;
        e.dead=false;e.entering=true;e.path=e.phase;e.travel=0;e.generation=(e.generation||0)+1;
        globalThis.sound?.('jet');
      }
    },
    // The patrol is already posed at its first step. Blend it out of the
    // chute to that exact spot, then let normal movement take over.
    progress(e){return Math.min(1,(clock-e.delay)/e.duration)},
    launch(e){
      const u=this.progress(e);
      e.x=mouth.x+(e.x-mouth.x)*u;
      e.z=mouth.z+(e.z-mouth.z)*u;
      e.y=mouth.y+(e.y-mouth.y)*u+12*u*(1-u);
      e.heading=Math.atan2(e.home.x-mouth.x,e.home.z-mouth.z);
      if(u===1){e.entering=false;e.generation++;return true}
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
  block(59,1,12,6,19.5);block(58,17,14,6,25);
  block(104,9,78,10,8,'works');
  block(104,22,78,16,8,'works');block(104,-1,78,10,8,'works');
  block(104,31,82,2,33);
  block(104,-23,82,2,33);block(59,-23,12,2,33);
  // West faces -X into the dry entrance leg. Keep the wall below the sill.
  block(54,-9,2,26,20);
  block(54,-12,2,20,32,'pumpWall',20);
  block(54,3.5,2,1,32,'pumpWall',20);
  block(54,.5,2,5,32,'pumpWall',25);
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
  // Separate the wall instruments, sloping counter and forward plinth from the
  // actual mushroom. Only the last, compact solid can stop a switch shot.
  const cx=69.29;
  block(cx,-4.93,7.8,1.14,25.8,'controlDesk',20);
  const desk=block(cx,-3.1,8,2.8,22.36,'controlDesk',20);
  desk.topAt=(x,z)=>Math.min(22.36,21.36+(-1.7-(z-dz))*.36);
  const bridge=block(cx,-2.87,2.08,3.26,22.38,'controlDesk',20);
  bridge.topAt=(x,z)=>Math.min(22.38,21.86+Math.max(0,-1.74-(z-dz))*.17);
  w.switch=block(cx,-1.01,1.32,.78,21.81,'controlDesk',20.4);
  w.switch.reject=0;
  w.button={x:w.switch.x,y:20,z:dz-.78,height:1.145,promptLift:2.02};
  const inFront=(p,reach)=>p.z>=w.button.z&&Math.abs(p.x-w.button.x)<=1.12&&
    Math.hypot(p.x-w.button.x,p.z-w.button.z)<reach;
  // The expanded obstacle ends .32 past the face (.16 overhang + .16 body).
  // Allow a little rounding at contact so a flush approach always works.
  w.canPress=p=>inFront(p,2.35)&&p.z-w.button.z>=.319&&Math.abs(p.y-w.button.y)<=.1;
  pressureLine(w,d,block);
  const ladder=w.ladder={x:O+53,z:dz+.5,nx:-1,nz:0,half:.85,y0:8,y1:20,lip:1.35,enabled:false};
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
    block(x,15,1.32,1.54,9.18,'terminal',8);
    block(x,5.4,1.54,1.32,9.18,'terminal',8);
    // Turn the four-light cable boxes toward the west entrance.
    const unit={x,id:i+1,bank,outlet,bankYaw:-Math.PI/2,cableLength:11,cableFloor:8,cablePosts:[],cableBlockers:[],cableReach:(p,q)=>d.cableReach(p,q),
      seatedLead({exit,mate}){
        // Leave the new west-facing grommet and turn inside the same pump bay.
        return [exit,{x:bank.x-1.36,y:8.32,z:bank.z-.17},
          {x:bank.x-1.40,y:8.095,z:bank.z-1.09},
          {x:bank.x-.36,y:8.095,z:bank.z-2.68},
          {x:outlet.x,y:8.1,z:outlet.z+2.08},mate.tail];
      },
      battery:{...bank},installed:true,land:true,rope:[],sharedHands:true,stillCable:true,
      get carrying(){return w.held===unit?d.carrying:null},
      set carrying(value){w.held=value?unit:null;d.carrying=value;d.plugFrom=value?'pump':null},
      // One pair of hands: the plug-in animation plays through d's transfer.
      get transfer(){return d.transfer},set transfer(value){d.transfer=value},
      get waterAt(){return d.waterAt},
      set message(value){d.message=value},set notice(value){d.notice=value},
      onSeat(p){
        if(count()===6&&!w.tripped){
          w.tripped=true;w.fault=1.45;
          w.surge={id:unit.id,x:p.x,y:p.y,z:p.z,face:p.face};
          notice('Overload! Coolant empty','overload');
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
    w.resetLine();w.shot=w.fault=0;w.surge=null;w.fill=w.online?1:0;sync();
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
  w.selectLead=p=>w.held||w.units.filter(a=>!a.connected&&a.canTake(p)).sort((a,b)=>a.grabGap(p)-b.grabGap(p))[0];
  w.interact=p=>{
    if(!d.turbineOn||w.tripped||d.carrying&&!w.held)return false;
    if(d.transfer?.kind==='insert'&&w.units.includes(d.transfer.owner))return true;
    // An end or reel beats a point partway along another lead (grabGap), so no stealing.
    const u=w.selectLead(p);
    if(!u)return false;
    u.interact(p);
    return true;
  };
  w.guard.onDefeat=()=>{
    if(!w.tripped||!d.turbineOn)return;
    w.cleared=true;sync();d.parkSave.save();notice('Control room unlocked');
  };
  w.spin=(p,rockerOnly=false)=>{
    if(!rockerOnly&&w.chase?.spin(p))return true;
    if(Math.abs(p.y-w.button.y)>.98||!inFront(p,1.85))return false;
    if(!w.cleared||!d.turbineOn){if(!w.switch.reject)w.switch.reject=.46;return true}
    if(!w.online){
      w.switch.reject=0;w.online=true;w.shot=5.6;w.fill=0;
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
    w.fault=Math.max(0,w.fault-dt);if(!w.fault)w.surge=null;
    if(w.shot>0){
      w.shot=Math.max(0,w.shot-dt);w.fill=Math.min(1,(5.6-w.shot)/1.65);
      if(w.fill===1&&!w.units[0].running){sync();globalThis.sound?.('boost')}
      if(!w.shot){sync();notice('West ladder deployed')}
    }
  };
}

// Maintenance line. The low and high dwells leave time to board and
// dismount. The striped heads close quickly after a lit warning.
// v0.414 Filter Works breach and catwalk chase, milestone 2 (sim side). The guard-room door, the hinged
// rail-edge grating, the transfer pipe's OUT end cap, the arena gate and its torn frame are plain state and
// colliders here; works-chase.js owns the crawler, timing and scripted control. Only `done` is saved
// (repairs.breach), when control returns inside the arena: the clean bridge to milestone 3.
function worksBreach(w,d,block){
  const B=w.breach={done:false,doorOpen:false,lock:false,capOff:false,gateOpen:false,torn:false,panels:[],deployed:0,frozen:false};
  // v0.415 milestone 3: the arena fight's coolant bay sits on its own pad frame (works-chase.js): across
  // centre z-20, bay end at x174.6, slam stop x161.95. The frozen hull's colliders match chase.js frozenTop.
  const F=B.finale={ZC:-20,botZ:174.6,stopZ:174.6-12.65};
  const {dx:sdx,dz:sdz}=w.site,O0=d.origin+sdx;
  // Keep the upright foot and torn shell solid after the hit.
  B.reservoir=block(99,-12.86,1.94,1.94,23.68,'cooler',20);
  B.reservoir.broken=true;
  B.oilRest={front:-12.86,back:-15.15};
  B.hull=[block(F.stopZ+.09,F.ZC,5.15,5.76,23.06,'frozenHull',20),block(F.stopZ+1.255,F.ZC,2.19,2.5,24.37,'frozenHull',23.06)];
  for(const b of B.hull){b.arenaPart=true;b.broken=true;b.noClimb=false}
  // Four regular patrols wait on the arena's upper deck and jump down through its three openings.
  B.encounter=worksDeckCrew(w,d,O0,sdz);
  B.arrivals=B.encounter.guards;
  B.loader={home:{x:O0+116,z:sdz-9.43,w:32,d:4.4,h:20},tankCrew:true,range:.64,phase:0,dx:0,lane:0,
    dead:true,defeatedAt:-Infinity,hunts:true,entrance:{progress:e=>e.turn},turn:0};
  d.sentries.push(...B.arrivals,B.loader);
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
    B.reservoir.broken=done?undefined:true;
    B.reservoir.z=sdz+(done?B.oilRest.back:B.oilRest.front);
    if(!done)B.frozen=false;
    for(const b of B.hull)b.broken=B.frozen?undefined:true;
    // The crew only exists during a live fight; a finished or legacy room has none. A saved, unfinished
    // fight shows them already on the deck.
    B.encounter.restore(null,true);
    if(done&&!B.frozen&&!w.cleared)B.encounter.stage();
    // The guard sentry came out with the crawler: once the breach has happened there is no duplicate guard.
    w.guard.dead=w.cleared||done;
    for(const b of B.panels)B.setPanel(b,done?1:0);
    const A=w.arena413;
    if(A){A.gateBlock.broken=done?true:undefined;for(const b of A.tear.pieces)b.broken=done?true:undefined}
    w.arena.broken=w.tripped&&B.doorOpen?true:undefined;
    w.chase?.reset?.();
  };
  B.openGate=()=>{B.encounter.stage();B.gateOpen=true;w.arena413.gateBlock.broken=true};
  B.tearFrame=()=>{B.torn=true;for(const b of w.arena413.tear.pieces)b.broken=true};
  B.finish=()=>{
    B.done=true;B.lock=false;w.guard.dead=true;d.parkSave.save();
  };
  // v0.415: the real completion. Frozen by its own burst coolant: control unlocks (the old guard step).
  B.freeze=()=>{
    B.frozen=true;for(const b of B.hull)b.broken=undefined;
    w.cleared=true;w.guard.dead=true;w.control.broken=true;w.guard.cleared=true;
    // Only the real coolant clear ends the roster: floor, deck, midair and every wave not yet released.
    B.encounter.clear(B.defeat);
    if(!B.loader.dead)B.defeat?.(B.loader);
    d.parkSave.save();
  };
  B.startArrivals=()=>B.encounter.release();
  // The live chase, when the browser (or a test) has loaded works-chase.js. Never created in other maps.
  w.chaseTick=(dt,env)=>{
    if(!w.tripped&&!B.done)return;
    B.defeat=env.defeat;
    w.chase??=globalThis.createWorksChase?.(d,w);
    w.chase?.tick(dt,env);
    B.encounter.tick(dt,env);
  };
  return B;
}
// v0.612 arena deck crew. Four patrols stand on the elevated gallery, pace at their openings and jump in one at
// a time: never more than two in the fight. Each one hunts Joelbot across the whole room, round the machinery
// and the crawler, and stops at the torn doorway. Nothing here is saved. clear() is the only mass defeat.
function worksDeckCrew(w,d,ox,oz){
  const DECK=27.6,FLOOR=20,A=w.arena413,T=1,DROP=24,CROUCH=.55,PACE=4.3;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hyp=Math.hypot;
  // Openings in the rail, their run-up on the deck and the painted floor in front of them (room space).
  const gates=[{x:157.2,z:-31.35,land:[157.2,-25.2]},{x:163.2,z:-31.35,land:[163.4,-25.2]},{x:174.25,z:-16.4,land:[168.7,-16.2],east:true}];
  A.gates=gates;
  const posts=[[157.2,0],[-16.4,2],[163.2,1],[160.2,0]];
  let staged=false,released=false,closed=true,next=0,clock=0,since=0,time=0;
  const entrance={crew:true,progress:e=>e.job?.phase==='jump'?Math.min(1,e.job.age/T):0};
  const guards=posts.map(([at,gate],i)=>({kind:undefined,tankCrew:true,deckCrew:true,hunts:true,range:1,phase:0,dx:0,lane:0,turn:0,
    dead:true,cleared:true,defeatedAt:-Infinity,home:{x:ox+160.3,z:oz-20,w:29,d:24,h:FLOOR},entrance,at,gate,slot:i,
    onDefeat(){this.cleared=true;this.entering=false;this.landing=null;since=0}}));
  const live=e=>!e.dead&&!e.cleared;
  const place=(e,x,y,z)=>{e.x=ox+x;e.z=oz+z;e.y=y};
  // Solid footprints a patrol walks round, grown by its body.
  const body=.56,rects=[...A.units,...A.planters,...A.tanks,A.post].map(b=>({x0:b.x-ox-b.w/2-body,x1:b.x-ox+b.w/2+body,z0:b.z-oz-b.d/2-body,z1:b.z-oz+b.d/2+body}));
  const X0=146.05,X1=174.62,Z0=-31.72,Z1=-8.28;
  const inside=(r,x,z,e=0)=>x>r.x0-e&&x<r.x1+e&&z>r.z0-e&&z<r.z1+e;
  function enter(r,x,z,u,v){
    let lo=0,hi=1;
    for(const [o,q,a,b] of [[x,u-x,r.x0,r.x1],[z,v-z,r.z0,r.z1]]){
      if(Math.abs(q)<1e-9){if(o<=a||o>=b)return Infinity;continue}
      const s=(a-o)/q,t=(b-o)/q;lo=Math.max(lo,Math.min(s,t));hi=Math.min(hi,Math.max(s,t));
    }
    return hi-lo>1e-6?lo:Infinity;
  }
  // Nearest open floor to a point: against a wall or a housing this is still inside contact range.
  function open(x,z){
    x=clamp(x,X0,X1);z=clamp(z,Z0,Z1);
    for(let n=0;n<3;n++)for(const r of rects)if(inside(r,x,z)){
      const best=[[x-r.x0,r.x0,z],[r.x1-x,r.x1,z],[z-r.z0,x,r.z0],[r.z1-z,x,r.z1]]
        .filter(o=>o[1]>=X0&&o[1]<=X1&&o[2]>=Z0&&o[2]<=Z1).sort((a,b)=>a[0]-b[0])[0];
      if(best){x=best[1];z=best[2]}
    }
    return [x,z];
  }
  const blocked=(x,z,u,v)=>rects.some(r=>enter(r,x,z,u,v)<1);
  // Walking routes: corners of the blocks (their sight lines never change) plus a ring round the crawler.
  const corners=[];
  for(const r of rects)for(const cx of [r.x0-.03,r.x1+.03])for(const cz of [r.z0-.03,r.z1+.03])
    if(cx>=X0&&cx<=X1&&cz>=Z0&&cz<=Z1&&!rects.some(q=>inside(q,cx,cz)))corners.push([cx,cz]);
  const sight=corners.map(a=>corners.map(b=>!blocked(...a,...b)));
  // Passing in front of a hauling crawler means being herded along with it, so that side costs more.
  const haul={x:0,z:0,px:0,pz:0};
  const toll=(n,hull)=>{const x=n[0]-(hull?.x||0),z=n[1]-(hull?.z||0),q=hyp(x,z);
    return hull&&q<hull.r*1.2?1.6*Math.max(0,(x*haul.x+z*haul.z)/Math.max(.1,q)):0};
  // Does a leg pass within r of the hull? A patrol already closer than that may still walk away from it.
  function brushes(hull,a,b){
    if(!hull)return false;
    const da=hyp(a[0]-hull.x,a[1]-hull.z),r=Math.min(hull.r,da,hyp(b[0]-hull.x,b[1]-hull.z))-.01;
    const dx=b[0]-a[0],dz=b[1]-a[1],k=clamp(((hull.x-a[0])*dx+(hull.z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);
    return hyp(a[0]+dx*k-hull.x,a[1]+dz*k-hull.z)<r;
  }
  function plan(from,goal,hull){
    if(!blocked(...from,...goal)&&!brushes(hull,from,goal))return {points:[goal],cost:hyp(goal[0]-from[0],goal[1]-from[1])};
    const nodes=[from,goal,...corners.filter(c=>!hull||hyp(c[0]-hull.x,c[1]-hull.z)>=hull.r)],known=nodes.slice(2).map(c=>corners.indexOf(c));
    if(hull)for(let i=0;i<12;i++){
      const a=i*Math.PI/6,R=hull.r/Math.cos(Math.PI/12)+.04,x=hull.x+R*Math.sin(a),z=hull.z+R*Math.cos(a);
      if(x>=X0&&x<=X1&&z>=Z0&&z<=Z1&&!rects.some(q=>inside(q,x,z)))nodes.push([x,z]);
    }
    // Squeezing past along a wall, when the hull stands close to one.
    if(hull)for(const s of [-2.4,2.4])for(const [x,z] of [[hull.x+s,Z0],[hull.x+s,Z1],[X0,hull.z+s],[X1,hull.z+s]])
      if(x>=X0&&x<=X1&&z>=Z0&&z<=Z1&&hyp(x-hull.x,z-hull.z)>=hull.r&&!rects.some(q=>inside(q,x,z)))nodes.push([x,z]);
    const cost=nodes.map(()=>Infinity),back=[],done=new Set();cost[0]=0;
    for(;;){
      let i=-1;
      for(let j=0;j<nodes.length;j++)if(!done.has(j)&&cost[j]<Infinity&&(i<0||cost[j]<cost[i]))i=j;
      if(i<0||i===1)break;
      done.add(i);
      for(let j=1;j<nodes.length;j++){
        if(done.has(j))continue;
        const c=cost[i]+hyp(nodes[j][0]-nodes[i][0],nodes[j][1]-nodes[i][1])+(j>1?toll(nodes[j],hull):0);
        if(c>=cost[j])continue;
        const a=known[i-2],b=known[j-2];
        if((a!==undefined&&b!==undefined?!sight[a][b]:blocked(...nodes[i],...nodes[j]))||brushes(hull,nodes[i],nodes[j]))continue;
        cost[j]=c;back[j]=i;
      }
    }
    // Sealed off for now: wait at the reachable spot nearest to him.
    let end=1;
    if(cost[1]===Infinity){
      end=0;const gap=n=>hyp(n[0]-goal[0],n[1]-goal[1]);
      for(const j of done)if(gap(nodes[j])<gap(nodes[end])-.05)end=j;
    }
    const points=[];for(let j=end;j;j=back[j])points.unshift(nodes[j]);
    return {points:points.length?points:[from],cost:cost[end],sealed:end!==1};
  }
  // Keep a chosen way round until it closes or another is clearly shorter, so nobody dithers behind the hull.
  function follow(e,x,z,goal,hull,dt){
    const at=[x,z];let r=e.route;
    if(r)while(r.points.length>1&&hyp(r.points[0][0]-x,r.points[0][1]-z)<.03)r.points.shift();
    let cost=0,good=!!r&&!r.sealed;
    if(good){
      r.points[r.points.length-1]=goal;
      let a=at;for(const b of r.points){if(blocked(...a,...b)||brushes(hull,a,b)){good=false;break}cost+=hyp(b[0]-a[0],b[1]-a[1])+(b===goal?0:toll(b,hull));a=b}
    }
    e.routeAge=(e.routeAge||0)+dt;
    if(!good&&(!r?.sealed||e.routeAge>.1)||e.routeAge>.25){
      e.routeAge=0;const fresh=plan(at,goal,hull);
      if(!good||!fresh.sealed&&fresh.cost<cost*.85)e.route=fresh;
    }
    return e.route.points[0];
  }
  const crawler=()=>{const M=w.chase,b=M?.st?.boss;return b&&M.st.active?{x:b.z,z:M.frame.ZC-b.x,r:3.45}:null};
  const face=(e,x,z)=>{const a=Math.atan2(x-(e.x-ox),z-(e.z-oz));e.heading=a};
  // The crawler hauls faster than a patrol walks. It pushes him aside, along a wall or housing if one is behind him.
  function shoved(x,z,hull,dt){
    if(!hull||hyp(x-hull.x,z-hull.z)>=hull.r)return [x,z];
    const a=Math.atan2(x-hull.x,z-hull.z);
    for(let n=0;n<=12;n++)for(const side of [1,-1]){
      const u=hull.x+(hull.r+.002)*Math.sin(a+side*n*.08),v=hull.z+(hull.r+.002)*Math.cos(a+side*n*.08);
      if(u<X0||u>X1||v<Z0||v>Z1||rects.some(r=>inside(r,u,v)))continue;
      const d=hyp(u-x,v-z),k=Math.min(1,14*dt/Math.max(1e-6,d));
      return open(x+(u-x)*k,z+(v-z)*k);
    }
    // Pinned in a nook: press back into it until the hull moves on.
    return open(x+7*dt*Math.sin(a),z+7*dt*Math.cos(a));
  }
  function hunt(e,p,dt){
    const x=e.x-ox,z=e.z-oz,px=p.x-ox,pz=p.z-oz;
    // Joelbot beyond the torn wall: hold the threshold, never follow him out.
    let [u,v]=px<145.4?open(X0+.35,clamp(pz,-16.2,-9.9)):open(px,pz);
    const hull=crawler();
    if(hull){const q=hyp(u-hull.x,v-hull.z);if(q<hull.r){const k=hull.r/Math.max(.01,q);[u,v]=open(hull.x+(u-hull.x)*k,hull.z+(v-hull.z)*k)}}
    const goal=hyp(u-x,v-z);
    face(e,px,pz);
    e.alert=Math.max(0,(e.alert||0)-dt);
    if(e.alert||goal<.04)return;
    const [tx,tz]=follow(e,x,z,[u,v],hull,dt);
    let dx=tx-x,dz=tz-z;const len=hyp(dx,dz);dx/=len||1;dz/=len||1;
    const step=Math.min(len,PACE*dt);let nx=x+dx*step,nz=z+dz*step;
    for(const q of guards)if(q!==e&&live(q)&&q.job?.phase==='floor'){
      const sx=nx-(q.x-ox),sz=nz-(q.z-oz),s=hyp(sx,sz);
      if(s<1.35){const k=Math.min(.5*(1.35-s),2.2*dt)/Math.max(.05,s);nx+=(s<.05?(e.slot<q.slot?-.05:.05):sx)*k;nz+=sz*k}
    }
    [nx,nz]=open(nx,nz);
    if(hyp(nx-x,nz-z)>.002)e.heading=Math.atan2(nx-x,nz-z);
    e.travel=(e.travel||0)+hyp(nx-x,nz-z);place(e,nx,FLOOR,nz);
  }
  // Deck duty: pace at the opening, close on Joelbot if he climbs up, or walk to the next free opening.
  function patrol(e,p,dt){
    const g=gates[e.gate],east=!!gates[posts[e.slot][1]].east,along=east?e.z-oz:e.x-ox;
    const px=p.x-ox,pz=p.z-oz,near=p.y>DECK-.3&&(east?px>173.2:pz<-30.3);
    let to=e.at+.34*Math.sin(time*1.25+e.slot*1.9);
    if(e.job.phase==='walk')to=east?g.z:g.x;
    else if(near)to=east?clamp(pz,-29.5,-10.3):clamp(px,146.2,172.8);
    const other=guards.find(q=>q!==e&&live(q)&&q.job.phase!=='floor'&&!q.entering&&q.home.h===DECK&&
      !!gates[posts[q.slot][1]].east===east&&Math.sign((east?q.z-oz:q.x-ox)-along)===Math.sign(to-along)&&Math.abs((east?q.z-oz:q.x-ox)-along)<1.2);
    const step=other?0:clamp(to-along,-3.2*dt,3.2*dt);
    if(east)place(e,g.x,DECK,along+step);else place(e,along+step,DECK,-31.35);
    e.travel=(e.travel||0)+Math.abs(step);
    if(e.job.phase==='walk'&&Math.abs(step)>.001)e.heading=east?(step>0?0:Math.PI):(step>0?Math.PI/2:-Math.PI/2);
    else face(e,px,pz);
    if(e.job.phase==='walk'&&Math.abs(to-along-step)<.02){e.job.phase='crouch';e.job.age=0}
  }
  // A landing must be clear of Joelbot, the crawler, the machinery and the others already down.
  function spot(e,p){
    const [lx,lz]=gates[e.gate].land,hull=crawler();
    for(const [a,b] of [[0,0],[1.9,.4],[-1.9,.4],[0,2.2],[2.8,1.8],[-2.8,1.8],[0,4.4],[3.6,3.8],[-3.6,3.8]]){
      const x=lx+(gates[e.gate].east?-b:a),z=lz+(gates[e.gate].east?a:b);
      if(x<X0||x>X1||z<Z0||z>Z1||rects.some(r=>inside(r,x,z))||hull&&hyp(x-hull.x,z-hull.z)<hull.r+.87||
        hyp(x-p.x+ox,z-p.z+oz)<2.1||guards.some(q=>q!==e&&live(q)&&q.job?.phase==='floor'&&hyp(q.x-ox-x,q.z-oz-z)<1.7))continue;
      return [x,z];
    }
    return null;
  }
  for(const e of guards)e.trackDeck=(p,dt)=>{
    if(!e.job)return true;
    e.hunting=released;e.returning=false;
    if(!dt){home(e);return true}
    if(e.job.phase==='floor')hunt(e,p,dt);
    else if(e.job.phase!=='crouch')patrol(e,p,dt);
    else face(e,...(e.job.to||gates[e.gate].land));
    return true;
  };
  function home(e){
    const g=gates[posts[e.slot][1]];e.home.h=DECK;
    if(g.east)place(e,g.x,DECK,e.at);else place(e,e.at,DECK,g.z);
    face(e,160,-18);
  }
  const crew={guards,gates,
    get released(){return released},get staged(){return staged},get age(){return clock},get waiting(){return closed?0:guards.length-next},
    snapshot(){return {released,cleared:guards.map(e=>!!e.cleared)}},
    // complete: nobody on the deck and nothing pending.
    restore(state,complete=false){
      staged=released=false;closed=true;next=0;clock=since=0;
      for(const e of guards)Object.assign(e,{dead:true,cleared:true,entering:false,landing:null,job:null,defeatedAt:-Infinity,defeatBreak:null});
      if(!complete)this.stage();
    },
    stage(){
      if(staged)return;
      staged=true;released=false;closed=false;next=0;clock=since=0;
      for(const e of guards){
        Object.assign(e,{dead:false,cleared:false,entering:false,landing:null,job:{phase:'post',age:0},route:null,routeAge:0,gate:posts[e.slot][1],
          stun:0,brace:0,laugh:0,alert:0,turn:0,travel:0,hunting:false,returning:false,safeUntil:0,launchX:0,launchZ:0,
          defeatedAt:-Infinity,defeatBreak:null,generation:(e.generation||0)+1});
        home(e);
      }
    },
    release(){if(released)return false;this.stage();released=true;clock=since=0;return true},
    tick(dt,env){
      if(!dt||closed)return;
      time+=dt;
      const M=w.chase,held=M?.holding,ice=M?.arena?.state==='freeze',p=env.player;
      const hull=ice?null:crawler();
      if(hull){
        const k=1-Math.exp(-dt/.7),far=hyp(hull.x-haul.px,hull.z-haul.pz)>1;
        haul.x+=((far?0:(hull.x-haul.px)/dt)-haul.x)*k;haul.z+=((far?0:(hull.z-haul.pz)/dt)-haul.z)*k;haul.px=hull.x;haul.pz=hull.z;
      }
      for(const e of guards){
        const j=e.job;if(!live(e)||!j)continue;
        // On this clock so a stunned or freshly landed patrol is pushed aside as well.
        if(j.phase==='floor'&&hull){const [x,z]=shoved(e.x-ox,e.z-oz,hull,dt);place(e,x,FLOOR,z)}
        if(j.phase==='jump'){
          // A jump already in the air always finishes, also while the coolant shot owns the clock.
          const t=Math.min(T,j.age+=dt),u=t/T,up=(FLOOR-DECK)/T+DROP*T/2;
          place(e,j.x+(j.to[0]-j.x)*u,DECK+up*t-DROP*t*t/2,j.z+(j.to[1]-j.z)*u);
          e.turn=.045*Math.sin(Math.PI*u);
          if(t>=T){
            e.y=FLOOR;e.turn=0;e.entering=false;e.landing=null;j.phase='floor';e.generation++;
            e.safeUntil=env.time+.95;e.stun=.24;e.alert=.12;env.sound('land');
          }
        }else if(j.phase==='crouch'&&!held&&!ice){
          j.age+=dt;
          if(j.age>=CROUCH&&(j.to=spot(e,p))){
            Object.assign(j,{phase:'jump',age:0,x:e.x-ox,z:e.z-oz});
            e.entering=true;e.home.h=FLOOR;e.landing={x:ox+j.to[0],y:FLOOR,z:oz+j.to[1]};
            face(e,...j.to);env.sound('jet');since=0;
          }
        }
      }
      if(!released||held||ice)return;
      clock+=dt;since+=dt;
      while(next<guards.length&&!live(guards[next]))next++;       // knocked off the deck before their turn
      if(next>=guards.length)return;
      const down=guards.filter(e=>live(e)&&e.job.phase!=='post').length;
      if(down>=2||clock<2.2||since<(next<2?1.9:2.8))return;
      guards[next++].job.phase='walk';since=0;
    },
    // One time only: the standard breakup for everyone still up, and no more waves.
    clear(kill){
      if(closed)return 0;
      closed=true;
      const last=guards.filter(live);
      for(const e of last){if(kill)kill(e);else e.dead=true}
      for(const e of guards)Object.assign(e,{cleared:true,entering:false,landing:null,job:null});
      return last.length;
    }
  };
  return crew;
}
// v0.413 Filter Works boss arena, milestone 1: layout blockout only (no chase, tear, enemies or finale).
// Room space (works-local). Joel's marked footprint, registered against the v411 atlas:
// outer X143.94..176.73, Z-33.84..-6.17; clear interior X145.45..175.23, Z-32.33..-7.67.
// It reuses the gallery east wall (x143..145) and the pressure bay's north (z-8..-6) and east walls,
// so the transfer pipe, its intake, riser, drain and every route stay exactly where they were.
// The old full-height east wall is split around the breakable transfer wall.
function worksArena(w,d,block){
  const A={outer:[143.94,176.73,-33.84,-6.17],inner:[145.45,175.23,-32.33,-7.67],floor:20,roof:33,parts:[]};
  const part=b=>{b.arenaPart=true;A.parts.push(b);return b};
  // Centre the removable slab on the existing drain. The blind end to
  // the north stays solid, including the former pedestrian opening.
  const G=A.gate={z:-13,width:8.2,height:7.24,x:144};
  const T0=A.tear={z0:G.z-G.width/2,z1:G.z+G.width/2,top:20+G.height,pieces:[]};
  block(144,(-22+T0.z0)/2,2,T0.z0+22,33);
  block(144,(T0.z1-8)/2,2,-8-T0.z1,33);
  block(G.x,G.z,2,G.width,20);
  block(G.x,G.z,2,G.width,33,'pumpWall',T0.top);
  w.bossGate=A.gateBlock=part(block(G.x,G.z-G.width/4,2,G.width/2,T0.top,'bossGate',20));
  T0.pieces.push(part(block(G.x,G.z+G.width/4,2,G.width/2,T0.top,'bossGate',20)));
  // Paired with the two torn steel meshes. The strips sit inside the
  // intact leaves and remain solid after the centre plates come away.
  T0.profiles=[[[0,0.72],[0.46,1.09],[1.17,0.54],[1.61,0.82],[2.34,0.15],[3.05,0.46],[3.36,0.19],[4.21,0.53],[4.62,0.19],[5.41,1.26],[5.7,1.03],[6.34,1.9],[7.24,2.44]],[[0,1.24],[0.48,0.89],[0.76,1.11],[1.28,0.23],[2.2,0.52],[2.54,0.23],[3.16,1.05],[3.46,0.53],[4.32,1.3],[4.6,0.79],[5.67,1.91],[6.03,1.6],[7.24,2.74]],[[0,0.86],[0.84,1.22],[1.56,0.72],[2.01,1.38],[2.55,0.4],[3.37,0.65],[4.1,0.15]],[[0,1.17],[0.92,1.65],[1.8,1.22],[2.3,1.47],[3.05,0.52],[3.36,1.02],[4.1,0.15]]];
  T0.edge=(i,u)=>{
    const line=T0.profiles[i];
    const j=Math.max(1,line.findIndex(([v])=>v>=u));
    const [a,h]=line[j-1],[b,k]=line[j];
    return h+(k-h)*(u-a)/(b-a);
  };
  for(let i=0;i<4;i++){
    const sign=i%2?-1:1,side=i<2;
    const z=i%2?T0.z1:T0.z0;
    const profile=T0.profiles[i];
    for(let n=1;n<profile.length;n++){
      const [a,ha]=profile[n-1],[b,hb]=profile[n];
      const pieces=Math.max(1,Math.ceil(Math.abs(ha-hb)/.34));
      const length=(b-a)/pieces;
      for(let j=0;j<pieces;j++){
        const u=a+(j+.5)*length,h=T0.edge(i,u);
        if(side)part(block(G.x,z+sign*h/2,2,h,20+u+length/2,'pumpWall',20+u-length/2));
        else part(block(G.x,z+sign*u,2,length,T0.top,'pumpWall',T0.top-h));
      }
    }
  }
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
  A.post=part(block(152,-21.8,.62,.62,32,'arenaColumn',A.floor));
  // Serviceable side elements along the back (north) wall and the east wall, out of the fighting floor.
  A.units=[[151,-30.6],[169,-30.6]].map(([x,z])=>part(block(x,z,5.2,3.3,24.2,'arenaUnit',A.floor)));
  A.planters=[[147.6,-30.9,3.2,2],[173.4,-30.4,2.4,3],[173.4,-12.2,2.4,3.4]].map(([x,z,wd,dp])=>part(block(x,z,wd,dp,21.05,'arenaPlanter',A.floor)));
  // Paired coolant vessels against the north and east walls. The middle of the room stays open.
  A.tanks=[[160,-31.7,9.4,1.06],[174.6,-26.2,1.06,4.2]].map(([x,z,wd,dp])=>part(block(x,z,wd,dp,22.1,'arenaTank',A.floor)));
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
  const ease=t=>t*t*(3-2*t);
  const {dx,dz}=w.site,O=d.origin+dx;
  block(153,12,20,36,8,'works');
  block(153,31,20,2,33);
  // The piston landing ends flush with the opening. Both ends of the
  // partition have proper returns, including the low water main penetration.
  const partition=block(164,11.65,2,23.3,40);
  block(164,26.45,2,6.3,24.5);
  block(164,30.8,2,2.4,40);
  block(164,-6.5,2,3,40);
  block(164,-2.5,2,5,20.4);
  const lintel=block(164,-2.5,2,5,40,'pumpWall',25.4);
  // The room drops past the hall floor into a machinery pit on three tiers.
  // Raised press and gear shelves stand over a deep channel that winds between
  // them. The slab is only the closed bottom. Joelbot meets each bay's own
  // machines first, so no tier is a place to stand.
  const pit={floor:-11.4,brink:-.7,bays:[]};
  {
    const tier={U:-3.6,M:-7.4,D:pit.floor},reach={G:1.9,R:2.3,P:2.2,V:1.9};
    const tiers=['UDUM','MDDU','UMDD','MDDU','UDUM'],kinds=['GRPV','PVGR','RGVP','VPRG','GRPV'];
    tiers.forEach((row,j)=>[...row].forEach((t,i)=>{
      const kind=kinds[j][i],floor=tier[t];
      pit.bays.push({i,j,kind,floor,contact:floor+reach[kind],x0:165+7*i,x1:172+7*i,z0:-6+7.2*j,z1:1.2+7.2*j});
    }));
  }
  pit.bay=(i,j)=>i<0||i>3||j<0||j>4?null:pit.bays[j*4+i];
  pit.bayAt=(x,z)=>pit.bay(Math.max(0,Math.min(3,Math.floor((x-165)/7))),Math.max(0,Math.min(4,Math.floor((z+6)/7.2))));
  // Below the shelf tops the taller neighbours are walls. Ease him clear of
  // them rather than letting him pass through or snap up onto a shelf.
  pit.guide=(p,fall,dt)=>{
    const x=p.x-O,z=p.z-dz,next=pit.bayAt(x,z);
    if(!fall.bay||next.contact<=p.y+.4)fall.bay=next;
    const b=fall.bay,higher=(i,j)=>{const n=pit.bay(b.i+i,b.j+j);return n&&n.floor>b.floor?.8:n?-1:0};
    const ease=(v,lo,hi)=>{const to=Math.max(lo,Math.min(hi,v));return v+Math.max(-9*dt,Math.min(9*dt,to-v))};
    p.x=O+Math.max(b.x0-1,Math.min(b.x1+1,ease(x,b.x0+higher(-1,0),b.x1-higher(1,0))));
    p.z=dz+ease(z,b.z0+higher(0,-1),b.z1-higher(0,1));
    return b;
  };
  block(179,12,28,36,pit.floor,'works',pit.floor-.5);
  for(const z of [-7,31])block(179,z,28,2,40);
  block(194,12,2,40,40);
  // Upper storey. The same four walls carried up from the old capping course.
  for(const z of [-7,31])block(179,z,28,2,62,'pumpWall',40);
  for(const x of [164,194])block(x,12,2,40,62,'pumpWall',40);

  const decks=[],lifts=[];
  function deck(x,z,width,depth,h,rise=0,delay=0){
    const b=block(x,z,width,depth,h,'pumpWalk',h-.46);
    b.gallery=true;decks.push(b);
    if(rise)lifts.push(Object.assign(b,{lo:h,hi:h+rise,delay,previousH:h}));
    return b;
  }
  const first=deck(169,26.45,5,4.7,24.5);
  // Drop to the purge trench. The swing cradle and pressure well reverse the run
  // twice on the east wall, with a full jump's clearance between storeys.
  const descent=deck(175,26.45,3.9,4.7,19.45,5);
  // The south run ducks under a hung panel into a climbing shaft. Its two
  // cleated faces look along the lane, 3.7 apart, so each wall kick carries
  // straight across to the other. The raised cap is grip-coated on the
  // shaft side and shares the pier's logical wall; alternating kicks can
  // re-grab it, but a single wall cannot reset its own grip.
  const shelf=deck(180.7,26.45,6.4,4.7,17.45);
  deck(186.9,26.45,1.6,4.7,17.45);
  const shaft={x0:180.2,x1:183.9,floor:17.45,cap:23.4};
  // Park blocks default to noClimb. Only these two faces opt back in.
  // Cap before pier: it stands .08 proud and must win a shared contact.
  shaft.lip=Object.assign(block(184.01,26.45,.38,4.7,25.2,'climbCap',shaft.cap),{gallery:true,noClimb:false,wallGripGroup:'filterShaftPier',wallGripNX:-1});
  shaft.pier=Object.assign(block(185,26.45,2.2,4.7,25.2,'climbPier',16.2),{gallery:true,noClimb:false,wallGripGroup:'filterShaftPier'});
  shaft.panel=Object.assign(block(180,26.45,.4,4.8,33,'climbPanel',19.85),{gallery:true,noClimb:false});
  // The lift side of the panel is plain plate, not a way round.
  shaft.back=Object.assign(block(179.65,26.45,.3,4.8,33,'climbPanel',19.85),{gallery:true,noClimb:true});
  const turn1=deck(190.35,26.45,5.3,5.3,14.5);
  // A parked cradle leaves too little headroom to jump up the old
  // step. Run up under it and turn on the flat, clear of its lip.
  const incline=deck(190.35,4.5,4.6,3.2,15.95);
  const trench=deck(190.35,14.95,4.6,17.7,14.5);
  const lower=deck(190.35,1.495,4.6,2.81,15.95);
  incline.flight=true;
  incline.run=incline.d-.2; // flat overlap for the .16 boot at the dock
  incline.topAt=(x,z)=>trench.h+(lower.h-trench.h)*Math.max(0,Math.min(1,(incline.z+incline.d/2-z)/incline.run));
  // The deck stays level on a pair of parallel trailing arms. Its low
  // point clears the steam and leaves the trench walkable underneath.
  const shuttle=Object.assign(deck(190.35,6.55,4.6,3.2,17.4),{
    pivotZ:6.55,pivotY:26.05,armLength:8.65,swing:0
  });
  // Stop rising jumps under the cradle at its current height.
  shuttle.bottomAt=()=>shuttle.h-shuttle.thickness;
  const returnEnd=deck(190.35,17.8,4.6,2.8,21);
  const well=deck(190.35,21.55,4.6,4.4,21);
  const jet={charge:0,age:2};
  const line=deck(190.35,9.675,4.6,19.05,27.5);
  // Solid end stops keep the switchbacks in the same plane.
  block(190.35,-.25,4.6,.65,25.7,'pumpWall',pit.floor);
  block(190.35,24.14,4.6,.65,27.9,'pumpWall',20.45);
  const kickPlate=Object.assign(block(190.35,24.14,4.6,.65,32.8,'pumpWall',27.9),{noClimb:false});
  const vents=[17.7,10.1].map((z,i)=>({z:z+dz,delay:i*1.85,warn:false,jet:0}));
  // The corner is a relief valve. A dive bleeds both grates and calls
  // the empty cradle. Walking off the pier leaves both cycles alone.
  let cycleStart=0;
  turn1.strikePlate=()=>{
    turn1.reliefAt=w.clock;shuttle.called=true;
    globalThis.joelAudio?.parkAt(d,'works_vent_burst',turn1.x,turn1.h-1,turn1.z,14,.43);
  };
  // A bulkhead closes the press deck behind the second ram. It stands .8
  // below that ram's raised tread and past an ordinary jump chain.
  const bulkhead=Object.assign(block(190.35,4.65,4.6,.5,33.2,'pumpWall',27.04),{gallery:true,noClimb:true});
  const turn2=deck(190.35,-2.5,5.3,5.3,27.5);
  // Intake shaft. Drop off the north bend, slide under the hanging baffle and
  // ride the express lift back up past the bend to the pipe. A standing body
  // meets the baffle; only an actual slide fits. It hangs higher than any
  // jump from the bend, and the closed ends keep a long slide on the floor.
  const pocket=deck(183.425,-2.5,8.45,4.8,19.2);
  const hoist=deck(177.05,-2.5,4,4.8,19.2,25.8);
  const baffle=block(183.1,-2.5,.6,4.8,34,'slideBaffle',20.42);
  baffle.base=20.42;baffle.stand=1.44;baffle.gallery=true;baffle.noClimb=true;
  for(const [x,top] of [[187.95,27],[174.75,29.9]])
    Object.assign(block(x,-2.5,.5,4.8,top,'pumpWall',18.6),{noClimb:true});
  // The west end stop runs on up beside the lift, so the shaft only opens
  // on to the upper floor and not on to the intake ledge halfway.
  Object.assign(block(174.75,-2.5,.5,4.8,60,'pumpWall',29.9),{noClimb:true});
  // A held footfall starts the lift. It gathers speed, brakes just short of
  // the stops and lets go of the rider with the speed that is left.
  const express=hoist.express={phase:'ready',age:0,charge:0,up:.9,top:17,brake:.42,out:7.2};
  express.climb=t=>{
    const e=express,s=u=>u*u*u-u*u*u*u/2,run=e.up*e.top/2,stop=e.brake*(e.top+e.out)/2;
    const cruise=(hoist.hi-hoist.lo-run-stop)/e.top;
    e.time=e.up+cruise+e.brake;
    if(t<e.up)return e.up*e.top*s(t/e.up);
    if(t<e.up+cruise)return run+e.top*(t-e.up);
    const u=Math.min(1,(t-e.up-cruise)/e.brake);
    return run+e.top*cruise+e.brake*(e.top*u-(e.top-e.out)*s(u));
  };
  express.climb(0);
  const runExpress=(p,dt)=>{
    const e=express,b=hoist,oldH=b.h;let aboard=d.aboard(p,b),toss=false;
    b.previousH=oldH;
    e.age+=dt;
    if(e.phase==='ready'){
      e.charge=aboard&&Math.abs(p.x-b.x)<1.8?Math.min(1,e.charge+dt/.45):Math.max(0,e.charge-dt/.2);
      if(e.charge===1){e.phase='rise';e.age=0}
    }else if(e.phase==='rise'){
      b.h=Math.min(b.hi,b.lo+e.climb(e.age));
      // The deck outruns a jump. Meet the boots from below, never pass them.
      if(!aboard&&Math.abs(p.x-b.x)<b.w/2+.16&&Math.abs(p.z-b.z)<b.d/2+.16&&p.y>=oldH-.02&&p.y<=b.h){
        aboard=true;p.vy=Math.max(p.vy,0);
      }
      if(e.age>=e.time){b.h=b.hi;e.phase='top';e.age=e.charge=0;toss=aboard}
    }else if(e.phase==='top'){
      // Wait for the landing. The deck never leaves from under a rider.
      if(aboard)e.age=Math.min(e.age,.6);
      if(e.age>1.5){e.phase='return';e.age=0}
    }else{
      const u=Math.min(1,e.age/2.8);
      b.h=b.hi-(b.hi-b.lo)*ease(u);
      if(u===1){e.phase='ready';e.age=e.charge=0}
    }
    if(aboard)p.y=b.h;
    motionCue(b,e.phase==='rise'||e.phase==='return');
    return toss;
  };
  const last=deck(172.6,-2.5,4.8,4.8,30.5);
  // Upper floor. East along the north wall, south on the gantry carriage,
  // west over the treadwheel and north down the opposed hoists, back to
  // a ledge squarely above the intake. `rig` names each piece's wall gear.
  const crown=deck(183.1,-2.5,6,4.8,45.3),cornerN=deck(190.35,-2.5,5.3,5.3,47.5);
  const carriage=Object.assign(deck(190.35,2.85,4.6,5.2,47.5),{rig:'carriage',from:2.85,to:21.1,v:0,age:0,idle:0,rode:false,goal:2.85});
  const beams=[Object.assign(block(190.5,8.9,5,.6,48.35,'pumpWall',47.62),{noClimb:true})];
  const duct=Object.assign(block(191.28,16.4,3.44,1.14,57,'slideBaffle',48.72),{base:48.72,stand:1.44,noClimb:true,gallery:true});
  const cornerS=deck(190.35,26.45,5.3,5.3,47.5);
  // A great gear turns against the south wall with four level treads pinned
  // to its rim. They rise past the corner, cross over the top and sink past
  // the spout. Ride one over, or hop tread to tread. Never stops, never tips.
  const wheel={x:181.25,y:47.2,z:29.05,r:3.3,rate:.62,angle:0,pads:[]};
  for(let k=0;k<4;k++){
    const a=k*Math.PI/2,h=wheel.y+wheel.r*Math.sin(a);
    wheel.pads.push(Object.assign(deck(wheel.x+wheel.r*Math.cos(a),26.45,2.6,4.7,h),{rig:'gear',previousH:h,vx:0}));
  }
  // The sump under it. The lowest tread clears a standing head and scoops
  // him back up to the corner; the tray is a jump away on the other side.
  const sump=deck(182,26.45,11,4.7,41.7);
  wheel.turn=(t,dt=0)=>{
    wheel.angle=wheel.rate*t;
    wheel.pads.forEach((b,k)=>{
      const a=wheel.angle+k*Math.PI/2,x=O+wheel.x+wheel.r*Math.cos(a);
      b.vx=dt?(x-b.x)/dt:0;b.x=x;
      b.previousH=b.h;b.h=wheel.y+wheel.r*Math.sin(a);
      if(!dt)b.previousH=b.h;
    });
  };
  // Three water jets carry him from the treadwheel round the last corner.
  // The spout throws him up past a sideways nozzle, which knocks him west
  // over the gap. A wall nozzle above the loft turns him north, down on to
  // the first hoist. The loft is out of reach of a double jump from below;
  // it catches a short second leg.
  const spout=deck(172.9,26.45,3.8,4.7,46.8);
  const loft=deck(167.2,26.45,3.6,4.7,52.3);
  // A short flight, or one blown back past the spout, comes down here, one
  // climb below it and not at the foot of the whole room. The hoist stays
  // out of reach from it.
  const tray=deck(168.2,26.45,5.4,4.7,43.8),trayEast=deck(173.65,26.45,5.5,4.7,43.8);
  // `box` is the forgiving catch volume for the feet, x0 x1 y0 y1 z0 z1.
  const cascade={spout,tray,trayEast,jet:{charge:0,age:2},rest:0,lift:20.2,out:null,flow:{speed:30,drag:4,grav:20,life:.85},streams:[
    {x:175.35,y:54.4,z:26.45,dx:-1,dz:0,length:6.7,rise:.5,drop:1.3,age:2,prime:0,turn:0,slugs:[{t:9,end:0,lat:0,up:0},{t:9,end:0,lat:0,up:0}],
      box:[169.7,175.3,52.6,55.4,23.9,29],push:{vx:-9,vy:7.5,vz:0,keep:.15,kick:.2}},
    {x:167.9,y:54.8,z:29.3,dx:0,dz:-1,length:7.8,rise:.6,drop:3.3,age:2,prime:0,turn:0,slugs:[{t:9,end:0,lat:0,up:0},{t:9,end:0,lat:0,up:0}],
      box:[165.3,168.8,52.85,56.4,24.9,29.3],push:{vx:0,vy:6.5,vz:-9,keep:.12,kick:.3}}
  ]};
  // Where a body on this arc first meets a catch volume, up to .62 s ahead.
  const forecast=(p,s)=>{
    const [x0,x1,y0,y1,z0,z1]=s.box,x=p.x-O,z=p.z-dz;
    for(let t=0;t<.63;t+=.02){
      const u=x+p.vx*t,v=z+p.vz*t,h=p.y+p.vy*t-12*t*t;
      if(u>x0-.45&&u<x1+.45&&v>z0-.45&&v<z1+.45&&h>y0-.2&&h<y1+.2)
        return {t,x:Math.max(x0,Math.min(x1,u)),y:h,z:Math.max(z0,Math.min(z1,v)),vy:p.vy-24*t};
    }
    return null;
  };
  const reach=t=>cascade.flow.speed*(1-Math.exp(-cascade.flow.drag*t))/cascade.flow.drag;
  // Open the valve just ahead of him, aimed at the meeting point.
  const openStream=(s,at)=>{
    const q=s.slugs[1-s.turn];if(q.t<q.end+cascade.flow.life)return;
    const x=at.x-s.x,z=at.z-s.z,far=Math.max(1.2,x*s.dx+z*s.dz),clamp=(v,n)=>Math.max(-n,Math.min(n,v));
    const a=-Math.log(1-Math.min(.9,far*cascade.flow.drag/cascade.flow.speed))/cascade.flow.drag;
    s.turn=1-s.turn;q.t=0;q.end=99;
    q.lat=clamp((z*s.dx-x*s.dz)/far,.6);
    q.up=clamp((at.y+.85+clamp(at.vy*.06,.65)-s.y+cascade.flow.grav*a*a/2)/far,.3);
    globalThis.joelAudio?.parkAt(d,'works_jet_launch',s.x+O,s.y,s.z+dz,18,.6);
  };
  const runStreams=(p,dt)=>{
    const c=cascade,able=!p.ghost&&p.y>46.5&&!d.aboard(p,loft);
    for(const s of c.streams){
      for(const q of s.slugs)if(q.t<9)q.t+=dt;
      const at=able&&p.vy&&s.age>=.7?forecast(p,s):null;
      let q=s.slugs[s.turn],open=q.end===99;
      if(open&&(q.t>1.2||q.t>.34&&(s.age<.7?s.age>.2:!at))){q.end=q.t;open=false}
      if(!open&&at&&at.t<=.2)openStream(s,at);
      const near=s.age>=.7&&(at||able&&(s===c.streams[0]?c.jet.charge>.15||c.jet.age<.45:c.streams[0].age<.6));
      const goal=near||s.slugs[s.turn].end===99?1:0;
      s.prime=goal?Math.min(1,s.prime+dt/.3):Math.max(0,s.prime-dt/.35);
    }
  };
  const runCascade=(p,dt)=>{
    const c=cascade,j=c.jet;
    j.age=Math.min(2,j.age+dt);c.rest=Math.max(0,c.rest-dt);
    for(const s of c.streams)s.age=Math.min(2,s.age+dt);
    runStreams(p,dt);
    const standing=!c.rest&&j.age>1.1&&d.aboard(p,spout)&&Math.hypot(p.x-spout.x,p.z-spout.z)<1.5;
    j.charge=standing?Math.min(1,j.charge+dt/.52):0;
    if(j.charge===1){
      j.age=j.charge=0;c.out={vx:0,vy:c.lift,vz:0,keep:.2,kick:0};
      globalThis.joelAudio?.parkAt(d,'works_jet_launch',spout.x,spout.h,spout.z,18,.76);
      return true;
    }
    // Any airborne body in a catch volume is pushed once the water has
    // reached it; boots on the loft stay under the stream.
    if(p.ghost||p.y<52||d.aboard(p,loft))return false;
    const x=p.x-O,z=p.z-dz;
    for(const s of c.streams){
      const [x0,x1,y0,y1,z0,z1]=s.box;
      if(s.age<.9||x<x0||x>x1||p.y<y0||p.y>y1||z<z0||z>z1)continue;
      const q=s.slugs[s.turn];
      if(q.end!==99||reach(q.t)<(x-s.x)*s.dx+(z-s.z)*s.dz-.8)continue;
      s.age=0;c.out=s.push;
      return true;
    }
    return false;
  };
  // The impact platen winds up the opposite carrier and retracts a
  // roller shutter. Hold the passage while anyone is inside or beyond.
  const drops=[deck(168,19.9,4.6,4.1,46.5,4),deck(168,13.65,4.6,3.9,42,4)];
  for(const b of drops)b.rig='west';
  const seal=Object.assign(block(168,16.72,5,.46,57,'pumpWall',39),{gallery:true,noClimb:true});
  const pressLink={age:-1,stroke:0,open:0,seal};
  drops[0].strikePlate=()=>{if(pressLink.age<0)pressLink.age=0};
  function linkage(p,dt){
    const a=pressLink,[first,second]=drops;
    const rider=p&&(d.aboard(p,first)?first:d.aboard(p,second)?second:null);
    if(a.age>=0){
      const ahead=p&&p.x<O+171.2&&p.z<seal.z+(a.age<3.4?.82:.39)&&p.y>37;
      if(ahead&&a.age>1)a.age=Math.min(2,a.age);
      else a.age+=dt;
      if(a.age>=5)a.age=-1;
    }
    const t=a.age;
    a.stroke=unit(t/.68)*unit((5-t)/1.1);
    a.open=unit((t-.08)/.57)*unit((3.95-t)/.78);
    seal.thickness=18-14.5*a.open;
    for(const b of drops){
      b.previousH=b.h;b.h=b===first?b.hi-4*a.stroke:b.lo+4*a.stroke;
      if(b===rider)p.y=b.h;
      if(dt)motionCue(b,Math.abs(b.h-b.previousH)>.000001);
    }
  }
  const brink=Object.assign(deck(168,7.4,4.6,5.4,43.5),{rig:'ledge'});
  const upperRest=()=>{
    Object.assign(carriage,{z:dz+carriage.from,v:0,age:0,idle:0,rode:false,goal:carriage.from,audioMoving:false});
    pressLink.age=-1;linkage(null,0);carriage.ridden=false;carriage.hopBeam=null;
    wheel.turn(0);wheel.ridden=null;
  };
  const upperRun=(p,dt,sliding)=>{
    linkage(p,dt);
    // The carriage answers a footfall and crosses once. Left alone it comes
    // back to whichever dock is nearer, so neither end is ever stranded.
    const c=carriage,aboard=d.aboard(p,c),at=c.z-dz,home=v=>Math.abs(v-c.from)<Math.abs(v-c.to)?c.from:c.to;
    c.idle=aboard?0:c.idle+dt;if(c.idle>.3&&c.v===0)c.rode=false;
    const parked=c.v===0&&Math.abs(at-c.goal)<.001;
    c.age=parked&&aboard?c.age+dt:0;
    if(c.age>(c.rode?2.2:.4)){c.goal=c.goal===c.from?c.to:c.from;c.rode=true;c.age=0}
    else if(c.idle>2.2&&p.y>38&&p.x>O+165)c.goal=home(p.z-dz);
    // Slower than a run. A hop over a beam comes down on the same deck.
    const gap=c.goal-at,want=Math.sign(gap)*Math.min(4.4,Math.sqrt(2*8*Math.abs(gap)));
    c.v+=Math.max(-9*dt,Math.min(9*dt,want-c.v));
    let move=c.v*dt;
    if(Math.abs(gap)<.03&&Math.abs(c.v)<.8||move*gap>gap*gap){move=gap;c.v=0}
    c.z+=move;
    // Leaving the grating by a jump keeps the carriage's own speed, so a
    // hop on the spot comes down on the spot.
    if(c.ridden&&!aboard&&p.vy>1){
      p.vz+=c.v;
      c.hopBeam=beams.find(b=>(b.z-p.z)*c.v>0);
    }
    // The beam can stop a rising hop. Restore only the lost deck speed
    // once the boots clear the face, while still above the grating.
    const beam=c.hopBeam;
    if(beam&&(p.vy<=0||p.y>=beam.h)){
      const ahead=(beam.z-p.z)*Math.sign(c.v);
      if(p.vy>0&&Math.abs(p.vz)<.001&&ahead>0&&ahead<=beam.d/2+.26&&
         Math.abs(p.z-c.z)<c.d/2&&Math.abs(p.x-c.x)<c.w/2)p.vz=c.v;
      c.hopBeam=null;
    }
    c.ridden=aboard;
    if(aboard&&move){
      let next=p.z+move;
      // The fixed beams scrape a standing rider back along the grating.
      for(const b of beams){
        const reach=b.d/2+.26,side=Math.sign(p.z-b.z)||-1;
        if(p.y<b.h-.05&&(next-b.z)*side<reach)next=b.z+side*Math.max(reach,Math.min(Math.abs(p.z-b.z),reach));
      }
      if(!sliding&&Math.abs(next-duct.z)<duct.d/2+.18)next=duct.z+(Math.sign(p.z-duct.z)||-1)*(duct.d/2+.18);
      p.z=next;
    }
    motionCue(c,c.v!==0);
    // The gear follows the line clock. A rider is carried round with his
    // tread, and a jump keeps its sideways speed like the carriage.
    const tread=wheel.pads.find(b=>d.aboard(p,b)),from=tread?.x,quarter=Math.floor(wheel.angle/(Math.PI/2));
    if(wheel.ridden&&!tread&&p.vy>1)p.vx+=wheel.ridden.vx;
    wheel.turn(w.clock,dt);wheel.ridden=tread||null;
    if(tread){p.x+=tread.x-from;p.y=tread.h}
    // A clunk as each tread comes level with the corner.
    if(Math.floor(wheel.angle/(Math.PI/2))!==quarter)
      globalThis.joelAudio?.parkAt(d,'works_platform_stop',O+wheel.x+wheel.r,wheel.y,dz+26.45,18,.4);
    // The dive finishes inside the intake collar, never behind it.
    if(diving(p))p.z=Math.max(p.z,dz-3.7);
  };
  const diving=p=>p.x>O+165&&p.x<O+171.2&&p.z>=north-3.5&&p.z<dz+4.9&&p.y>30.52&&!w.pipe;
  // Project onto a rounded centreline. A wider, concentric easing zone
  // turns the camera before the feet enter each quarter circle.
  const south=turn1.z,north=turn2.z,east=line.x,r=2.35;
  // Read-only fall state for the camera, pose and the queued chasm scream.
  // joelbot:works-fall fires start, then either recover, or impact and reset.
  let falls=0;
  const fallCue=(phase,p)=>globalThis.dispatchEvent?.(new CustomEvent('joelbot:works-fall',
    {detail:{phase,id:track.fall.id,x:p.x,y:p.y,z:p.z}}));
  // Could the present arc, with ordinary air steering, still meet a platform?
  const catchable=p=>[...decks,shaft.pier,w.mouth].some(b=>{
    const drop=p.y-b.h;if(drop<-.2)return false;
    const t=(p.vy+Math.sqrt(p.vy*p.vy+48*Math.max(0,drop)))/24;
    return Math.abs(p.x+p.vx*t-b.x)<b.w/2+.8&&Math.abs(p.z+p.vz*t-b.z)<b.d/2+.8;
  });
  // The south-west corner and the west wall, which only the upper floor uses.
  // Same rounded centreline as the other corners. Past the last ledge the
  // lens swings round to the north view while he drops to the intake.
  const unit=u=>ease(Math.max(0,Math.min(1,u)));
  const westLane=p=>{
    const X=p.x-O,Z=p.z-dz,x=X-168,z=south-p.z,high=p.y>31;
    if(X>=179||X>=174.6&&z>2.4)return null;
    if(Z<4.7){if(!high||X>171.2&&p.y<37)return null}
    else if(!high&&(z<=2.4||X>171.2))return null;
    const h=Math.max(unit((p.y-31)/8),unit((z-2.4)/3));
    const angle=x>=r?0:z>=r?Math.PI/2:Math.atan2(r-x,r-z);
    const arc=unit(.5+(z-x)/15)*Math.PI/2*h;
    const near=1-.5*unit((8.5-Z)/9),keep=Math.max(unit((p.y-32)/8),unit(Z/4.7));
    // From the spout, frame both crossing jets before he leaves the deck.
    const lookUp=unit((174.6-X)/1.6)*unit((X-170.2)/1.1)*unit((p.y-43)/2.5)*unit((52-p.y)/5)*unit((3-z*z)/1.5);
    return {lookUp,yaw:Math.PI-arc-Math.PI/2*(1-near*keep),tx:Math.cos(angle),tz:Math.sin(angle),
      lookDown:unit((25-Z)/4)*(1+3.1*unit((14-Z)/6))*unit((p.y-31)/11),
      intakeLook:unit((14-Z)/6)*unit((p.y-31)/11),
      error:x>=r?-z:z>=r?-x:Math.hypot(r-x,r-z)-r,
      blend:1-(1-Math.min(1,Math.max(0,X-165.1)/3))*(1-h)};
  };
  const track=w.perimeter={cascade,crown,cornerN,carriage,beams,cornerS,wheel,sump,bulkhead,loft,drops,brink,pit,fall:null,cuts:0,partition,lintel,decks,lifts,first,turn1,turn2,last,line,trench,lower,well,jet,hoist,pocket,baffle,express,duct,pressLink,kickPlate,returnEnd,shuttle,vents,shelf,shaft,
    endFall(p){if(!track.fall)return;fallCue('reset',p);track.fall=null;track.cuts++},
    sample(p){
      const fall=track.fall;
      if(!w.tripped||w.pipe||p.x<O+165.1||p.x>east+2.7||p.z<north-3.5||p.z>south+3.55||p.y<(fall?pit.floor-4:10))return null;
      const west=westLane(p);if(west)return west;
      const low=unit((40-p.y)/6);
      const upper=p.z<(north+south)/2,side=upper?-1:1;
      const x=east-p.x,z=side*((upper?north:south)-p.z);
      const angle=x>=r?0:z>=r?Math.PI/2:Math.atan2(r-x,r-z);
      const turn=upper?Math.PI-angle:angle;
      const k=Math.max(0,Math.min(1,.5+(z-x)/15));
      // On the two lower runs the north dock is a stop, not a turn.
      // Once across the north bend, the deep hoist belongs to the
      // intake wall even when its deck is below the upper press run.
      const mix=x>=r?1:Math.max(0,Math.min(1,((fall?fall.y0:p.y)-22)/4));
      const arc=(1-(1-k*k*(3-2*k))*(upper?mix*mix*(3-2*mix):1))*Math.PI/2;
      const depth=x>=r?-z:z>=r?-x:Math.hypot(r-x,r-z)-r;
      // Between the climbing walls the lens levels out, looks up
      // and stays centred on the shaft, so neither wall hides him.
      const near=(a,b)=>ease(Math.max(0,Math.min(1,(p.x-O-a)/(b-a))));
      const climb=upper?0:low*near(177.6,179.9)*(1-near(184.1,186.3));
      // See the foot of the 10.7 m drop from the pier. Leave the kick
      // faces, corner bearing and steering tangent where they were.
      const dropView=near(shaft.x1,185.75)*unit((p.y-turn1.h)/(shaft.pier.h-turn1.h))*unit((p.z-south+4)/3);
      const southLook=Math.max(0,Math.min(1,(p.z-south+3)/3))*(Math.max(0,Math.min(1,(east-p.x)/5))*(1-climb)-.35*climb);
      return {yaw:Math.PI+(upper?Math.PI-arc:arc)+climb*(p.x-O-(shaft.x0+shaft.x1)/2)/12,tx:Math.cos(turn),tz:-Math.sin(turn),
        lookDown:low*(upper?
          // Show the shaft floor before the drop, then level out for the slide.
          1.5*Math.max(0,Math.min(1,(O+190-p.x)/1.8))*Math.max(0,Math.min(1,(p.x-O-183)/1.2))*Math.max(0,Math.min(1,(p.y-20.6)/5)):
          southLook+(3.1-southLook)*dropView),
        error:depth,blend:upper?1:Math.min(1,(p.x-O-165.1)/3)};
    }
  };

  block(153,-7,20,2,33);worksArena(w,d,block);
  const piston=(x,z,lo,hi,delay)=>{
    const b=block(x,z,5.6,5.6,lo,'piston',8);
    return Object.assign(b,{lo,hi,delay,previousH:lo});
  };
  // Pistons 1 and 2 lead to the press runway at the north
  // end, south through the jaws, pistons 3 and 4 up at the south end onto a landing in the back
  // (east) wall, through the aperture, around the upper machinery gallery and
  // a hop onto the pipe's IN branch. Piston 4 is low while piston 3 is high (a 1.5 step across);
  // its low top (20) is 5.4 over the runway, past the 5.04 chain. A grounded crank drives it.
  w.pistons=[piston(134,8,8.65,11.8,0),piston(141,8,11.4,14.6,2.5),piston(150,25.5,14.55,18.5,1),piston(156.5,25.5,20,24.5,4.3)];
  w.crank=block(156.5,19.4,2.4,6.4,14,'crank',8);
  w.landing=block(161.25,26.45,3.5,6.9,24.5,'pumpWall');
  d.ladders=[];
  // The first ram is one to dodge. The second has a flat tread on a thin
  // head: it slams, rests on the deck, then lifts a rider over the bulkhead.
  w.rams=[Object.assign(block(190.35,14.5,4.6,3,34.1,'ram',32.1),{lo:27.5,hi:32.1,offset:0,warn:false,previousH:34.1}),
    Object.assign(block(190.35,6.5,4.6,3,34,'ram',33),{lo:27.5,hi:33,offset:1.1,warn:false,previousH:34,ride:true,board:false})];
  // The ram housings are solid from above: the upper carriage passes over them.
  for(const b of w.rams){
    const z=b.z-dz;
    Object.assign(block(190.35,z,5.3,3.4,38.1,'pumpWall',36.8),{gallery:true,noClimb:true});
    Object.assign(block(190.35,z,2.2,2.2,41.2,'pumpWall',38.1),{gallery:true,noClimb:true});
  }
  const runway=w.runway=block(150,14.5,6,16,14.6,'pumpWalk',8);
  for(const x of [139,161])block(x,14,3.9,4.8,18.8,'pressBase',8);
  w.jaws=[-1,1].map(side=>Object.assign(block(150+side*6,14,6,3.8,18.6,'press',14.6),{side}));
  // Transfer pipe (Joel's 21:21 sketch): a water-filled trunk comes out of the bay's east wall and
  // runs west past a short TOP-mounted IN branch; Joelbot drops in there. The trunk rises, crosses
  // over the gallery edge and elbows down into an OUT nozzle above a grated drain on the deck.
  // The horizontal trunk and the riser are solid; the IN rim is a landing ring like the old inlet.
  w.trunk=block(154.5,-2.5,27,2.6,24.2,'pipeRun',21.6);
  w.riser=block(140,-2.5,2.6,2.6,31.3,'pipeRun',21.6);
  w.mouth=block(168,-2.5,4.4,4.4,30.5,'intake',24.2);
  {const b=w.mouth,radius=b.w/2;b.contains=(x,z)=>Math.hypot(x-b.x,z-b.z)<radius+.15}
  // The drain sits flush in the gallery deck under the nozzle; the deck stays solid under its grate.
  w.drain={x:O+140,y:20,z:dz-13,w:7,d:7};
  // One route for the ride and the view, sampled like the slide (lands.js shortFlumePath).
  // Tangent entry and exit around a 2.5 m centreline bend. The shell
  // and current sweep these same controls in local XYZ order.
  w.route=[[168,-2.5,30.9],[168,-2.5,26.4],
    ...Array.from({length:5},(_,i)=>[165.5+2.5*Math.cos(i*Math.PI/8),-2.5,25.4-2.5*Math.sin(i*Math.PI/8)]),
    [164.5,-2.5,22.9],[161,-2.5,22.9],[153,-2.5,22.9],[146,-2.5,22.9],[141.6,-2.5,23.6],[140.2,-2.5,26.6],
    [140,-3.8,29.4],[140,-7,30],[140,-10.4,29.4],[140,-12.6,27.2],[140,-13,25.2]];
  // Heading from which the whole swan neck reads side on: its rise, crossing and
  // outlet. The pipe lens swings here and the drain landing keeps it.
  w.outletYaw=-.86;
  w.flow=shortFlumePath(w.route.map(([x,z,y])=>[x+O,z+dz,y]));
  const stroke=t=>t<1.1?0:t<3.1?ease((t-1.1)/2):t<4.65?1:t<5?1-((t-4.65)/.35)**2:0;
  w.resetLine=()=>{
    // A miss through the opening returns to the piston landing until the first deck is reached.
    track.safe=w.landing;track.footing=w.landing.h;
    w.clock=0;w.pipe=null;w.outletCloseAge=Infinity;w.warning=false;w.jawOpen=true;track.fall=null;track.cuts++;w.crushAt=w.crushKind=null;shuttle.z=dz+shuttle.pivotZ;shuttle.h=shuttle.previousH=17.4;shuttle.swing=0;jet.age=2;jet.charge=0;
    cascade.jet.age=2;cascade.jet.charge=cascade.rest=0;for(const s of cascade.streams){s.age=2;s.prime=0;for(const q of s.slugs){q.t=9;q.end=0}}
    for(const b of lifts){b.h=b.previousH=b.lo;b.audioMoving=false}
    express.phase='ready';express.age=express.charge=0;shuttle.audioMoving=false;upperRest();
    turn1.reliefAt=-Infinity;cycleStart=0;shuttle.called=false;
    for(const v of vents){v.warn=false;v.jet=0;v.clock=v.delay}
    for(const b of w.pistons){b.h=b.previousH=b.lo;b.thickness=b.h-8;b.warn=false}
    for(const b of w.jaws)b.x=runway.x+b.side*6;
    for(const b of w.rams){b.h=b.previousH=b.hi+b.thickness;b.warn=b.board=b.caution=false}
  };
  // One shot per mechanical start and dock, not per animation frame.
  const motionCue=(b,moving)=>{
    if(moving!==!!b.audioMoving){
      globalThis.joelAudio?.parkAt(d,moving?'works_platform_start':'works_platform_stop',b.x,b.h,b.z,18,moving?.42:.55);
      b.audioMoving=moving;
    }
  };
  w.moveLine=(p,dt,sliding=false)=>{
    if(!w.tripped)return;
    w.clock+=dt;
    if(Number.isFinite(w.outletCloseAge))w.outletCloseAge=Math.min(2,w.outletCloseAge+dt);
    const riding=d.aboard(p,shuttle),oldZ=shuttle.z;
    // Dwell at each hydraulic stop, accelerate through the trough.
    // Finish a moving stroke. Only take time out of the high dwell,
    // then hold low until boarded or timed out. Keep the usual .46 s
    // to settle on board and the full dismount window at the far end.
    const relief=w.clock-turn1.reliefAt;
    let cycle=(w.clock-cycleStart)%6;
    if(riding||relief>=6)shuttle.called=false;
    if(shuttle.called){
      if(!shuttle.swing||cycle>=5.54){cycle=0;cycleStart=w.clock}
      else if(cycle>=2.54&&cycle<3.46){cycle=3.46;cycleStart=w.clock-cycle}
    }
    shuttle.swing=.957*unit((Math.min(cycle,6-cycle)-.46)/2.08);
    shuttle.previousH=shuttle.h;
    shuttle.z=dz+shuttle.pivotZ+shuttle.armLength*Math.sin(shuttle.swing);
    shuttle.h=shuttle.pivotY-shuttle.armLength*Math.cos(shuttle.swing);
    if(riding){p.z+=shuttle.z-oldZ;p.y=shuttle.h}
    motionCue(shuttle,Math.abs(shuttle.z-oldZ)>.000002);
    // The pressure valve needs a continuous footfall. Stepping off,
    // crossing below or jumping over it cannot queue a later launch.
    jet.age=Math.min(2,jet.age+dt);
    const standing=jet.age>1.32&&d.aboard(p,well)&&Math.hypot(p.x-well.x,p.z-well.z)<1.68;
    jet.charge=standing?Math.min(1,jet.charge+dt/.52):0;
    const toss=runExpress(p,dt);
    upperRun(p,dt,sliding);
    for(const b of lifts){
      if(b===hoist||b.rig==='west')continue;
      const aboard=d.aboard(p,b),oldH=b.h,t=(w.clock+b.delay)%4.8;
      // Foot crossing is relative to the previous and current moving deck.
      b.previousH=oldH;
      b.h=b.lo+(b.hi-b.lo)*unit((Math.min(t,4.8-t)-.56)/1.28);
      if(aboard)p.y=b.h;
      motionCue(b,Math.abs(b.h-oldH)>.000002);
    }
    // Pressure builds under each grate before the visible blow-off.
    for(const v of vents){
      // Refill in order down the header. A negative clock holds the
      // second valve shut, then both get their full .70 s warning.
      v.clock=Number.isFinite(relief)?relief-v.delay:w.clock+v.delay;
      const t=v.clock%3.7;
      v.warn=t>=1.95&&t<2.65;
      const oldJet=v.jet;
      v.jet=Math.max(0,Math.min(1,(t-2.65)*8,(3.7-t)*6));
      if(!oldJet&&v.jet>0)globalThis.joelAudio?.parkAt(d,'works_vent_burst',east,trench.h,v.z,14,.43);
      if(v.jet>.1&&Math.abs(p.x-east)<2.42&&Math.abs(p.z-v.z)<1.04&&
        p.y>=trench.h-.1&&p.y<trench.h+v.jet*2.9){
        w.crushKind='steam';w.crushAt={x:east,y:trench.h,z:v.z+3.3};return 'crush';
      }
    }
    if(p.x>O+165&&p.x<east+3&&p.z>=north-3.5&&p.z<south+3.55&&!w.pipe){
      for(const b of [first,shelf,shaft.pier,turn1,lower,returnEnd,turn2,pocket,last,crown,cornerN,cornerS,spout,loft,brink])if(d.aboard(p,b))track.safe=b;
      // Once on the hoists a miss goes back to the loft, not through the jets.
      if(drops.some(b=>d.aboard(p,b)))track.safe=loft;
      for(const b of [...decks,shaft.pier])if(d.aboard(p,b))track.footing=b.h;
      // A miss stays an ordinary fall, all the way to the machinery.
      // Once below the shelf tops the drop is committed, even on a late air jump.
      const missed=p.y<pit.brink||!diving(p)&&p.vy<=0&&(track.fall?p.y<8||!catchable(p):p.y<8||p.vy<-6&&p.y<track.footing-1.8&&!catchable(p));
      if(missed&&!track.fall){track.fall={id:++falls,age:0,y0:p.y,hit:false};fallCue('start',p)}
      else if(track.fall&&!missed){fallCue('recover',p);track.fall=null}
      if(track.fall)track.fall.age+=dt;
      if(p.y<8){
        p.x=Math.max(O+165.6,Math.min(O+192.4,p.x));
        p.z=Math.max(dz-5.4,Math.min(dz+29.4,p.z));
      }
      const bay=track.fall&&p.y<pit.brink?pit.guide(p,track.fall,dt):null;
      if(bay&&p.y<=bay.contact&&p.vy<=0){
        p.y=bay.contact;track.fall.hit=true;fallCue('impact',p);
        const b=track.safe;w.crushKind='pit';cascade.rest=1.2;w.crushAt={x:b.x,y:b.h,z:b.z};return 'crush';
      }
    }else if(track.fall&&!p.ghost){fallCue('recover',p);track.fall=null}
    for(const b of w.pistons){
      const rider=d.aboard(p,b),t=(w.clock+5-b.delay)%5;
      b.previousH=b.h;b.warn=t>=4&&t<4.65;
      b.h=b.lo+(b.hi-b.lo)*stroke(t);b.thickness=b.h-8;
      if(rider)p.y=b.h;
      if(b.previousH===b.lo&&b.h>b.lo)globalThis.joelAudio?.parkAt(d,'works_piston_up',b.x,b.lo,b.z,21,.42);
      if(b.h===b.lo&&b.previousH>b.lo)globalThis.joelAudio?.parkAt(d,'works_piston_drop',b.x,b.lo,b.z,23,.69);
    }
    for(const b of w.rams){
      // up: raised dwell, shake: lit warning, slam, down: rest on the deck, rise.
      const [up,shake,slam,down,rise]=b.ride?[1.3,.5,.16,1.3,1.44]:[1.9,.5,.15,.35,.5];
      const t=(w.clock+b.offset)%(up+shake+slam+down+rise),ease2=u=>u*u*(3-2*u),fall=up+shake,foot=fall+slam,lift=foot+down;
      const bottom=t<up?b.hi:t<fall?b.hi+.12*Math.sin((t-up)*40):t<foot?b.hi-(b.hi-b.lo)*((t-fall)/slam)**2:t<lift?b.lo:b.lo+(b.hi-b.lo)*ease2((t-lift)/rise);
      // A standing start on the press deck needs about 1 s to clear the first ram.
      b.caution=!b.ride&&t>=up-.4&&t<up;
      b.warn=t>=up&&t<foot;b.board=!!b.ride&&t>=foot&&t<lift;
      b.previousH=b.h;
      const before=b.h-b.thickness,riding=d.aboard(p,b);b.h=bottom+b.thickness;if(riding)p.y=b.h;
      if(bottom===b.lo&&before>b.lo)globalThis.joelAudio?.parkAt(d,'works_ram_drop',b.x,b.lo,b.z,24,.67);
      if(bottom<before&&Math.abs(p.x-b.x)<b.w/2+.16&&Math.abs(p.z-b.z)<b.d/2+.16&&p.y>=b.lo-.05&&p.y<bottom+.05&&p.y+1.6>bottom){
        w.crushKind='ram';w.crushAt={x:b.x,y:b.lo,z:b.z+b.d/2+1.6};return 'crush';
      }
    }
    const t=w.clock%4,old=w.jaws[1].x-runway.x-3;
    w.warning=t>=2.35&&t<3.05;
    const gap=t<3.05?3:t<3.35?3*(1-((t-3.05)/.3)**2):t<3.6?0:3*ease((t-3.6)/.4);
    // One state drives both the approach lamps and the existing hint. The
    // warning ends as the jaws begin to slam, not as the lane becomes safe.
    // Only show green for the open dwell or at the very end of reopening.
    w.jawOpen=t<2.35||t>=3.6&&gap>=2.9;
    const x=p.x-runway.x,z=p.z-dz-14;
    if(old>0&&!gap)globalThis.joelAudio?.parkAt(d,'works_jaw_contact',runway.x,runway.h,dz+14,25,.78);
    for(const b of w.jaws){
      const riding=d.aboard(p,b),next=runway.x+b.side*(gap+3);
      if(riding)p.x+=next-b.x;
      b.x=next;
    }
    if(Math.abs(z)<2.06&&p.y>=runway.h-.01&&p.y<18.6&&Math.abs(x)<=old+.17&&gap<old){
      if(gap<.32){w.crushKind='jaws';w.crushAt={x:runway.x,y:runway.h,z:dz+8.2};return 'crush'}
      p.x=runway.x+Math.sign(x)*Math.min(Math.abs(x),gap-.17);
    }
    if(jet.charge===1){
      globalThis.joelAudio?.parkAt(d,'works_jet_launch',well.x,well.h,well.z,18,.76);
      jet.age=jet.charge=0;
      return 'pressureJet';
    }
    if(toss)return 'liftToss';
    if(runCascade(p,dt))return 'waterChain';
  };
  // Ride the pipe's route at the water's pace, easing in from the point of contact, and leave the
  // OUT nozzle falling straight down onto the drain grate ('pour').
  w.transport=(p,dt)=>{
    const m=w.mouth;
    if(!w.pipe){
      if(!w.tripped||d.carrying||p.vy>0||p.y<m.h-.01||p.y>m.h+.1||Math.hypot(p.x-m.x,p.z-m.z)>1.9)return false;
      w.outletCloseAge=Infinity;w.pipe={age:0,x:p.x,y:p.y,z:p.z};globalThis.sound?.('splash');
    }
    const r=w.pipe,duration=2.4,t=r.age=Math.min(duration,r.age+dt);
    const u=ease(t/duration),at=w.flow.path(u),blend=ease(Math.min(1,t/.3));
    p.x=at.x+(r.x-w.flow.track[0].x)*(1-blend);p.z=at.z+(r.z-w.flow.track[0].z)*(1-blend);p.y=at.y+(r.y-w.flow.track[0].y)*(1-blend);
    // The ride curve locates the centre of the bore. The player origin
    // is at the feet, 0.65 below the tumble pivot. Ease out at the nozzle.
    p.y-=.65*blend*ease(Math.min(1,(duration-t)/.36));
    p.face=at.face;
    if(t>=duration){w.pipe=null;w.outletCloseAge=0;return 'pour'}
    return 'pipe';
  };
}

// Canyon Passage landing. u runs from the plaza centre out to the pad,
// v across the opening. The renderer uses the same frame and hinge angle.
function canyonGateway(d,bed,shaped,hubZ,polygonBands){
  const boundedTerrainShape=(...args)=>{const b=shaped(...args);b.footprintBox='authored-terrain-bounds';return b};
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
    const start=46.5,end=49.8,v=side*(half+1.8);
    gate.walls.push({side,start,end,v});
    block((start+end)/2,v,3.6,end-start,roof,(u,w)=>u>=start&&u<=end&&Math.abs(w-v)<1.88);
  }
  // Widen the floor where the removed decorative wall extensions stood.
  // The old route still owns its heightAt; shoulders use exactly the same
  // ramp function and meet the original Canyon fan without a drop or step.
  const shoulders=gate.shoulders={start:49.75,end:61.15,inner:5.93,negative:9.26,positive:15.2};
  gate.apronWidth=v=>v<0?shoulders.negative:shoulders.positive;
  gate.openApron=(u,v)=>u>49.8&&u<=shoulders.end&&Math.abs(v)<=9.26;
  gate.shoulderSurfaces=[];
  // The entire new walkable apron uses the identical longitudinal path grade.
  // No crosswise rise: each horizontal physics tick sees exactly the same
  // height moving sideways. Only the far dirt-to-cliff fringe gently blends
  // up to the original 9.5m contour, outside the newly opened walking area.
  gate.floorAt=(u,v)=>{
    if(u>=61||u<46.5)return pad.h;
    const w=gate.apronWidth(v),t=Math.max(0,Math.min(1,(Math.abs(v)-w)/6)),f=t*t*(3-2*t);
    const blend=Math.max(0,Math.min(1,(u-46.5)/(shoulders.start-46.5)));
    return pad.h-(pad.h-height(u))*(1-f)*blend;
  };
  for(const side of [-1,1]){
    const outer=gate.apronWidth(side),mid=(shoulders.inner+outer)/2;
    const shoulder=block((shoulders.start+shoulders.end)/2,side*mid,outer-shoulders.inner,shoulders.end-shoulders.start,pad.h,
      (u,v)=>u>=shoulders.start&&u<=shoulders.end&&side*v>=shoulders.inner&&side*v<=outer);
    shoulder.topAt=(X,z)=>gate.floorAt(along(X-O,z),across(X-O,z));
    gate.shoulderSurfaces.push(shoulder);
  }
  // The old hub ring was built before Canyon: keep every point except the
  // newly exposed apron behind the retained jamb.
  if(d.berm?.contains){
    const original=d.berm.contains;
    d.berm.contains=(X,z)=>!gate.openApron(along(X-O,z),across(X-O,z))&&original(X,z);
  }
  const north=gate.north=[
    [-165,38,22],[-155,46,26],[-144,54,29],[-127,57,31],[-116,54,27],
    [-107,49,33],[-99,46,36],[-88,40,30],[-79,33,38],[-66,30,32],
    [-57,28,29],[-49,30,21],[-43,34,21],[...point(53,-7.8),20]
  ];
  // The southern return dies into the ticket mountain. Only the collision
  // follows its existing mine face; no second wall in front of the tram.
  const survey=gate.returnSurvey=[[-39,88,25],[-47,93,32],[-59,92,28],[-74,84,24],
    [-88,71,31],[-99,60,34],[-102,52,28],north[6]];
  // Push only the dry return along the gate axis. Every transverse
  // slice remains one interval, including the original approach and grade.
  const [a,b,knee,e]=survey.slice(2,6).map(([x,z])=>across(x,z));
  gate.reach=v=>v>=a||v<=e?0:v>b?25*(a-v)/(a-b):v>knee?24+(v-knee)/(b-knee):24*(v-e)/(knee-e);
  const outer=gate.outer=survey.map(([x,z,h])=>{
    const r=gate.reach(across(x,z));
    return [x+nx*r,z+nz*r,h];
  });
  const toe=[[...point(61,7.3),20],[-34,60,22],[-37,66,28],[-42,73,30],[-43,81,30],outer[0]];
  const fan=gate.fan=[...north.slice(6),point(61,-7.3),...toe,...outer.slice(1,-1)];
  // The original pad remains the launch and save target. A shaped slab
  // extends its support without changing the pad's centre or dimensions.
  const xs=fan.map(p=>p[0]),zs=fan.map(p=>p[1]);
  const left=Math.min(...xs),right=Math.max(...xs),near=Math.min(...zs),far=Math.max(...zs);
  gate.ground=boundedTerrainShape((left+right)/2,(near+far)/2,right-left,far-near,pad.h,'canyon',polygonBands(fan));
  gate.ground.topAt=(X,z)=>gate.floorAt(along(X-O,z),across(X-O,z));
  function border(line,radius){
    for(let i=1;i<line.length;i++){
      // Shear narrows the visible toe perpendicular to the two side cuts.
      const r=line===outer&&(i===3||i===5)?1.19:radius;
      const [x,z,h]=line[i-1],[X,Z,H]=line[i],dx=X-x,dz=Z-z,l=dx*dx+dz*dz;
      const b=boundedTerrainShape((x+X)/2,(z+Z)/2,Math.abs(dx)+2*r,Math.abs(dz)+2*r,Math.max(h,H),'canyon',(a,c)=>{
        if(a<Math.min(x,X)-r||a>Math.max(x,X)+r||c<Math.min(z,Z)-r||c>Math.max(z,Z)+r)return false;
        if(gate.openApron(along(a,c),across(a,c)))return false;
        const f=Math.max(0,Math.min(1,((a-x)*dx+(c-z)*dz)/l));
        return (a-x-f*dx)**2+(c-z-f*dz)**2<=r*r;
      });
      b.camera=true;
    }
  }
  border(north,1.94);border(outer,1.94);border(toe,1);
  // Shut timber leaves bedded into the two side cuts. No triggers.
  gate.sideGates=[[2,.47],[4,.48]].map(([i,t])=>{
    const [x,z]=outer[i],[X,Z]=outer[i+1],yaw=Math.atan2(z-Z,X-x);
    const s=Math.sin(yaw),c=Math.cos(yaw),cx=x+t*(X-x)+2.9*s,cz=z+t*(Z-z)+2.9*c;
    const solid=boundedTerrainShape(cx-.95*s,cz-.95*c,9.6*Math.abs(c)+3.5*Math.abs(s),
      9.6*Math.abs(s)+3.5*Math.abs(c),pad.h+7.6,'canyon',(u,v)=>{
        const dx=u-cx,dz=v-cz,w=Math.abs(dx*c-dz*s),r=dx*s+dz*c;
        return w<=4.8&&r>=-2.7&&r<=(w>3.46?.8:.43);
      },7.6);
    solid.camera=true;
    return {x:cx,z:cz,yaw,solid};
  });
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
  gate.rocker=bed(sw.x-O,sw.z,1.6,2.4,pad.h+2.8,'rocker',2.8);
  // Share the same pad bearing with the opening, retry and capture camera.
  gate.arrivalYaw=-.56;
  const yaw=.105,sin=Math.sin(yaw),cos=Math.cos(yaw);
  const shop=gate.souvenirs={yaw,x:pad.x-O+13*sin,z:pad.z+13*cos};
  // A closed concession. Allow shoulder room around the projecting shelves,
  // but keep the front boardwalk and both runs around the building walkable.
  function shopPart(halfWidth,front,rear,bottom,top){
    const mid=(rear-front)/2,width=2*halfWidth,depth=front+rear;
    const part=boundedTerrainShape(shop.x+mid*sin,shop.z+mid*cos,width*cos+depth*sin,
      depth*cos+width*sin,pad.h+top,'canyon',(x,z)=>{
        const dx=x-shop.x,dz=z-shop.z,back=sin*dx+cos*dz;
        return Math.abs(cos*dx-sin*dz)<halfWidth&&back>-front&&back<rear;
      },top-bottom);
    part.camera=true;
    return part;
  }
  shop.wall=shopPart(5.94,1.12,4.66,0,3.16);
  // Keep the original sill and ground footprint. The upper floor is
  // set back behind the sign, with a stepped parapet above the roof.
  shop.fascia=shopPart(5.86,1.04,.96,3.16,4.26);
  shop.loft=shopPart(5.64,-.4,4.52,3.16,7.48);
  shop.crown=shopPart(5.68,-.27,1.05,7.48,9.06);
  shop.crown.topAt=(X,z)=>{
    const w=Math.abs(cos*(X-O-shop.x)-sin*(z-shop.z));
    return pad.h+(w<2.45?9.06:w<3.4?8.56:8.04);
  };
  // Beyond the southwest runout. The trestle has a walk-through opening.
  const frame=gate.preview={x:-74.8,z:76.3,yaw:Math.atan2(16.8,-13.3),scale:.69};
  const k=frame.scale,c=Math.cos(frame.yaw),s=Math.sin(frame.yaw);
  for(const side of [-6.12,6.12]){
    const post=bed(frame.x+c*side*k,frame.z-s*side*k,.55*k,.6*k,pad.h+9.84*k,'canyon',9.84*k);
    post.camera=true;
  }
  const board=boundedTerrainShape(frame.x,frame.z,9,12,pad.h+9.24*k,'canyon',(x,z)=>{
    const dx=x-frame.x,dz=z-frame.z;
    return Math.abs(c*dx-s*dz)<6.8*k&&Math.abs(s*dx+c*dz+.13*k)<.38*k;
  },7.29*k);
  board.camera=true;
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
    gate.inside=d.aboard(p,pad)||d.aboard(p,gate.ground)||gate.shoulderSurfaces.some(b=>d.aboard(p,b))||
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
      gate.open=true;d.notice=3;d.message='Canyon Passage open';
      globalThis.sound?.('motor');d.parkSave.save();
    }
    return true;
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
  bowl.advance=(p,dt,r,axis,approach,tail,jumpHeld=false)=>{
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
    approach.fly(r,dt,jumpHeld,ride.distance-line.throat);
    const lift=r.lift||0;
    p.y+=lift;
    if(rig.ride){
      r.cam=bowl.cam=bowl.follow(ride,approach,tail);
      r.cam.ey+=.58*lift;r.cam.ly+=.7*lift;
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

// Three-way rest deck. One plan for the walk polygon, its rails, the
// furniture colliders and the fitted timber.
function restPavilion(){
  const h=24.2;
  const outline=[[95.6,-68.53],[95.6,-76.2],[97.4,-78],[109.4,-78],[111.2,-76.2],[111.2,-69.4],[109.22,-66],[97.353,-66]];
  const [a,b,c,d,e,f,g,i]=outline;
  return {h,outline,tree:{x:103.9,z:-72.1,r:1.8,seat:.48},
    plants:[['Fern',103.1,-72.8,.46],['Bloom',104.75,-71.35,.62],['Aroid',104.7,-72.9,.44],['Fern',103,-71.4,.42],['Bloom',103.05,-72.1,.55]],
    tables:[{x:98.05,z:-74.75},{x:109,z:-75.3}],
    // Stair mouths stay fully open: southwest and southeast facets, and the north flight.
    guards:[[a,b],[b,c],[c,[99.86,-78]],[[102.94,-78],d],[d,e],[e,f],[g,i]].map(([a,b])=>({a,b}))};
}

// Surveyed dry boardwalks. Stations are metres along straight runs, never
// elevations sampled from turf. The Blender exporter reads these same bays.
function canopyDeckBays(){
  const routes=[],cells=new Map();
  function run(id,path,start,flights=[],head,tail,apron){
    const dirs=[],cuts=[],bays=[];
    let length=0;
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],dx=path[i][0]-x,dz=path[i][1]-z,L=Math.hypot(dx,dz);
      dirs.push({x,z,u:length,a:dx/L,b:dz/L});
      length+=L;
    }
    const cut=(x,z,u,nx,nz,h)=>cuts.push({u,h,l:[x+nx*1.4,z+nz*1.4],r:[x-nx*1.4,z-nz*1.4]});
    // Bisect each corner so adjoining level bays share an entire end face.
    dirs.forEach(({x,z,u,a,b},i)=>{
      const p=dirs[i-1]||dirs[i],k=1+p.a*a+p.b*b;
      cut(x,z,u,-(p.b+b)/k,(p.a+a)/k);
    });
    const end=dirs.at(-1);
    cut(...path.at(-1),length,-end.b,end.a);
    for(const [first,going,count,rise] of flights)for(let j=0;j<count;j++){
      const u=first+going*j,{x,z,a,b,u:s}=dirs.findLast(p=>p.u<=u);
      cut(x+a*(u-s),z+b*(u-s),u,-b,a,rise);
    }
    // The terminal cuts match the receiving deck normal, including
    // skewed junctions. Both collision and the exported boards use these.
    cuts.sort((a,b)=>a.u-b.u);
    for(const [end,n] of [[cuts[0],head],[cuts.at(-1),tail]])if(n){
      const x=(end.l[0]+end.r[0])/2,z=(end.l[1]+end.r[1])/2;
      end.l=[x+n[0],z+n[1]];end.r=[x-n[0],z-n[1]];
    }
    let height=start;
    for(let i=1;i<cuts.length;i++){
      const p=cuts[i-1],q=cuts[i];
      height+=p.h||0;
      const corners=[p.l,p.r,q.r,q.l];
      // The final level bay can widen around a bridge corner. First
      // field is the edge to split, followed by the additional vertices.
      if(apron && i===cuts.length-1)corners.splice(apron[0],0,...apron.slice(1));
      index(bays,{corners,height,length:q.u-p.u});
    }
    routes.push({id,bays});
  }
  function index(bays,bay){
      const {corners}=bay;
      bays.push(bay);
      const xs=corners.map(p=>p[0]),zs=corners.map(p=>p[1]);
      for(let x=Math.floor(Math.min(...xs));x<=Math.max(...xs);x++)
        for(let z=Math.floor(Math.min(...zs));z<=Math.max(...zs);z++){
          const k=x*512+z;
          if(!cells.has(k))cells.set(k,[]);
          cells.get(k).push(bay);
        }
  }
  // Scribed polygons use the same full-width cuts as the exported timber.
  function landing(id,corners,height){
    const bays=[];index(bays,{corners,height});routes.push({id,bays});
  }
  // [first riser, tread depth, riser count, signed rise]. Landings span turns.
  // Walks 02 and 03 and the north flight all meet the pavilion at 24.20.
  // 03 runs straight on to a landing cut square to the east bridge.
  run('03',[[110.21,-67.7],[120,-62],[140,-52],[160.534,-45.227]],24.2,
    [[20.19,.87,6,-.20],[27.59,.74,4,-.20],[42.39,.74,3,-.17333]],null,[-.3404,1.3612]);
  // Five equal risers climb from the pier edge itself, square to it.
  run('02',[[82,-35],[82,-38.2],[86,-60],[96.476,-67.265]],22.796,
    [[.68,.68,4,.196],[16.94,.92,3,.20667]]);
  run('01',[[50.276,-72.485],[54,-104]],21.7,[[.66,.58,4,.20],[8,.64,1,.17]]);
  run('04',[[169.329,-64.725],[176.39,-64.725]],21.66,[[.9,.7,3,.19333]],[-.3501,1.4]);
  run('05',[[186.80,-97.73],[184,-106],[178.236,-117.528]],22.37,
    [[.6,.6,1,.16],[13,.6,1,.16]]);
  // Four equal risers down the south face of the lagoon junction.
  run('spur',[[177.79,-63.325],[177.79,-61.285]],22.075,[[.68,.68,2,-.165]]);
  const spur=routes.pop();
  // Infill only on the banks. No new span crosses either source sill.
  run('orchard',[[54,-104],[60,-116],[74,-122],[88,-122],[94,-121]],22.67,
    [[43.6,.78,5,-.20]],[1.39,.164], [0,1.4]);
  run('pavilionNorth',[[101.4,-78],[101,-93.34],[93.8713,-97.3424]],24.2,
    [[7.02,.54,13,-.2015]],[1.4,0],[1.75,.96],[2,[91.18,-95.52]]);
  const rest=restPavilion();
  landing('pavilion',rest.outline,rest.h);
  // One wide throat between the two bridges. No sliver of walkable infill.
  landing('junction',[[94,-124],[95,-125],[105,-125],[106,-124],[106,-117],
    [106.9,-113],[108.6,-113],[108.6,-110],[105.7,-110],[104.11615,-112.5299],
    [101.13326,-114.16137],[99.2,-117],[95,-117],[94,-118]],21.635);
  // Square the two turns on the stone side. Put the first riser clear of the bend.
  run('stoneSill',[[127.4,-111.5],[128.7,-111.5]],21.59,[],[0,1.5],[0,1.5]);
  landing('stoneFoot',[[128.7,-113],[131.5,-113],[131.5,-110.4],[131.1,-110],[128.7,-110]],21.78);
  run('stoneRun',[[130.1,-113],[130.1,-118.25]],21.78);
  const sx=133.38,sz=-120-(sx-132)*2/9;
  run('arch',[[sx,sz],[150,-124],[176,-122],[178.236,-117.528]],21.96,
    [[.83,.83,4,.18]],null,[-1.252198,.626099]);
  const arch=routes.at(-1).bays,foot=arch[0].corners;
  landing('stoneHead',[[128.7,-118.25],[128.7,-120.35],[129.6,-121.25],foot[1],foot[0],[131.5,-118.25]],21.78);
  run('lookout',[[154,-122.288],[154,-115.5]],22.52,[[.84,.83,5,-.19]],[-1.4,-.108]);
  // Project the stair feet onto the actual through-walk edges.
  const [,bank,tip]=arch[4].corners;
  const verge=x=>bank[1]+(x-bank[0])*(tip[1]-bank[1])/(tip[0]-bank[0]);
  landing('westStair',[[141.177,-125.4124],[144.223,-125.9876],[144.48,-125.18],
    [145.62,verge(145.62)],[140.66,verge(140.66)],[141.14,-124.47]],22.62);
  // The eastern flight runs almost parallel to the lower walk. Give
  // it a full step-off bay instead of projecting a needle onto that edge.
  const outside=routes[4].bays.at(-1).corners[0],edgeX=z=>outside[0]+.5*(z-outside[1]);
  landing('eastStair',[[181.21032,-114.84022],[183.78968,-116.55978],
    [185.08,-114.624],[184.91,-113.774],[edgeX(-112.06),-112.06],[edgeX(-114.8),-114.8]],22.63);
  // Both direction changes happen on level half-landings. The five equal
  // risers run square to the side beams between them.
  const elbow=routes[4].bays[0].corners;
  landing('lagoonBend',[elbow[1],elbow[0],[191.55,-98.179],[192.45,-97.279],
    [192.45,-95.05],[189.65,-95.05],[189.65,-95.39]],22.37);
  run('lagoonSteps',[[191.05,-95.05],[191.05,-91.55]],22.19,[[.7,.7,4,-.18]]);
  landing('lagoonToe',[[189.65,-91.55],[192.45,-91.55],[192.45,-90.55],
    [190.8966,-88.385],[188.4371,-90.103]],21.47);
  // Lagoon junction: one level landing. The west arm, the stair south and
  // the inlet arm all leave it at full width and share its outside edges.
  landing('junctionEast',[[176.39,-66.125],[176.39,-63.325],[181.48,-63.325],[181.48,-66.125]],22.24);
  run('inletWalk',[[180.08,-66.125],[180.08,-74.6]],22.24,[[6.2,.57,4,-.16]]);
  landing('inlet',[[181.48,-74.6],[178.68,-74.6],[179.10313,-76.73997],[181.56313,-75.02197]],21.60);
  // Both east bridge landings are true rectangles in the bridge's own axes.
  landing('east',[[165.29112,-64.24027],[168.97758,-63.31835],[169.68112,-66.13164],[165.99466,-67.05356]],21.66);
  run('outlet',[[177.79,-61.285],[177.79,-60.2],[185.93036,-52.12979]],21.58,[],null,[-1.427,.461]);
  landing('cove',[[160.89742,-46.68163],[164.58388,-45.75975],[163.86821,-42.89796],[160.18175,-43.81984]],21.68);
  const links=routes.splice(5);
  function at(x,z){
    const list=cells.get(Math.floor(x)*512+Math.floor(z));
    if(list)for(const bay of list){
      // A bridge elbow can have a re-entrant corner. Use the same
      // polygon as the cut planks, including points on shared edges.
      const p=bay.corners;
      let inside=false;
      for(let i=0,j=p.length-1;i<p.length;j=i++){
        const [ax,az]=p[j],[bx,bz]=p[i];
        if(Math.abs((bx-ax)*(z-az)-(bz-az)*(x-ax))<1e-7 &&
           (x-ax)*(x-bx)+(z-az)*(z-bz)<=1e-7)return bay.height;
        if((az>z)!==(bz>z)&&x<ax+(z-az)*(bx-ax)/(bz-az))inside=!inside;
      }
      if(inside)return bay.height;
    }
    return null;
  }
  return {routes,at,spur,links};
}

// Scrub Bruiser is a single hub-local ground agent. The nav is cached on
// first chase; it is neither a new collider nor another gameplay floor.
// Local plaza coordinates. The models are walk-through decoration; only
// Bruiser navigates around them. No new walls or floors for the player.
function plazaSalvage(d,invalidate){
  const sites=[];
  function site(kind,x,z,yaw,r){
    const q={kind,x,z,yaw,r,bit:1<<sites.length,parts:[],age:2,hit:0};
    const c=Math.cos(yaw),s=Math.sin(yaw);
    q.add=(a,b,w,h=0)=>q.parts.push({x:x+c*a+s*b,z:z+c*b-s*a,w,h,c,s});
    sites.push(q);return q;
  }
  for(const [x,z] of [[-14,-2],[-12.7,17.8],[7.5,21]]){
    const q=site('bench',x,z,Math.atan2(-x,8-z),2.21);
    q.add(0,0,1.13,.34);q.add(0,-.59,.065);
    for(const side of [-1,1])q.add(side*1.62,.14,.405);
  }
  const r=d.reserves.find(v=>v.kind==='stalls');
  for(const [x,z] of [[-1.9,2.7],[1.9,2.4]]){
    const q=site('table',r.x+x,r.z+z,0,1.11);
    q.add(0,0,.46);
    for(let i=0;i<3;i++)q.add(.78*Math.cos(.5+i*2.09),.78*Math.sin(.5+i*2.09),.20);
  }
  for(const [x,z,yaw] of [[-2.5,-2.3,.28],[2.5,-2.5,-.28]]){
    site('kiosk',r.x+x,r.z+z,yaw,1.78).add(0,0,1.27,.84);
  }
  // The two loose pots at the concessions keep separate bits after the
  // seven furniture sites, so existing damaged pads load unchanged.
  for(const x of [-4.1,4.1])site('pot',r.x+x,r.z-2.2,0,.4).add(0,0,.38);
  // Roller axes span .064..1.354 on each side. Project their swept
  // rectangles against rotated seats/counters and round supports. The
  // canopy's overhang isn't a target. Coordinates are at the END of ds.
  function contact(p,x,z,u,v,ds){
    const A=p.x-x,C=p.z-z,F=A*u+C*v-1.658+ds*.5,L=A*v-C*u;
    const along=.495+ds*.5,across=.645;
    if(!p.h){
      const i=Math.max(0,Math.abs(F)-along),j=Math.max(0,Math.abs(Math.abs(L)-.709)-across);
      return i*i+j*j<=p.w*p.w;
    }
    const c=p.c*v+p.s*u,s=p.c*u-p.s*v,a=Math.abs(c),b=Math.abs(s);
    if(Math.abs(F)>along+b*p.w+a*p.h)return false;
    for(let k=-1;k<=1;k+=2){
      const l=L-k*.709;
      if(Math.abs(l)<=across+a*p.w+b*p.h&&Math.abs(l*c+F*s)<=p.w+a*across+b*along&&
         Math.abs(F*c-l*s)<=p.h+a*along+b*across)return true;
    }
    return false;
  }
  const all=(1<<sites.length)-1;
  let lastX=NaN,lastZ=NaN;
  return {
    sites,mask:0,crew:false,
    snapshot(){return this.mask?{broken:this.mask,crew:this.crew||undefined,impact:sites.map(q=>this.mask&q.bit?q.hit:null)}:undefined},
    restore(s){
      this.mask=Number.isInteger(s?.broken)&&s.broken>0&&s.broken<=all?s.broken:0;
      this.crew=!!this.mask&&s.crew===true;
      for(const [i,q] of sites.entries()){
        const a=s?.impact?.[i];q.hit=Number.isFinite(a)&&Math.abs(a)<=Math.PI?a:Math.sin(i*4.23)*2.4;
      }
      this.reset();invalidate();
    },
    reset(){lastX=lastZ=NaN;for(const q of sites)q.age=2},
    sweep(b,u,v,ds){
      if(!(ds>0)||b.phase!=='rush'||Math.abs(b.y-d.heights.plaza)>.15)return false;
      let broke=0; // 1 = loose ceramic only, 2 = furniture (including a simultaneous hit)
      for(const q of sites){
        if(this.mask&q.bit||Math.abs(q.x-b.x)>5+ds||Math.abs(q.z-b.z)>5+ds)continue;
        for(const p of q.parts)if(contact(p,b.x,b.z,u,v,ds)){
          q.age=0;q.hit=Math.atan2(u*Math.cos(q.yaw)-v*Math.sin(q.yaw),v*Math.cos(q.yaw)+u*Math.sin(q.yaw));
          this.mask|=q.bit;
          broke=Math.max(broke,q.kind==='pot'?1:2);
          break;
        }
      }
      if(broke){invalidate();d.parkSave.save()}
      return broke;
    },
    landed(){
      if(this.mask&&!this.crew){this.crew=true;d.parkSave.save()}
    },
    tick(p,dt){
      if(!this.mask)return;
      for(const q of sites)if(q.age<2)q.age=Math.min(2,q.age+dt);
      // Accept actual outward travel at the open public shutter or the
      // west service window, never a restore/warp into the plaza.
      const w=d.works,x=p.x,z=p.z;
      if(w.online&&!w.shot&&lastX>x&&lastX-x<1&&Math.abs(z-lastZ)<1){
        const door=w.shutter.broken&&lastX>=w.shutter.x&&x<w.shutter.x&&
          Math.abs(z-w.shutter.z)<w.shutter.d/2&&p.y>=7.8&&p.y<16;
        const west=w.window.broken&&lastX>=w.window.x&&x<w.window.x&&
          Math.abs(z-w.window.z)<2.5&&p.y>=19.9&&p.y<25;
        if(door||west){this.restore();d.parkSave.save();return}
      }
      lastX=x;lastZ=z;
    }
  };
}

function scrubEncounter(d,win,burst){
  const startX=-41,startZ=1,homeY=d.heights.plaza;
  const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
  const angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
  const paved=(x,z)=>d.plaza.contains(x+d.origin,z)||d.bayPaving.contains(x+d.origin,z);
  const hub=(x,z)=>paved(x,z)||d.recess.path.contains(x+d.origin,z);
  // Keep permanent scenery and physical walls in every travel query.
  const scenery=[{x:0,z:8,r:6.35,kind:'fountain'},...d.reserves.filter(e=>e.kind!=='stalls').map(({x,z,r,kind})=>({x,z,r,kind})),
    // The wide machine drives around the splash hoops. Small bots only avoid the real posts.
    ...d.splashPad.plan.keepout.map(([x,z,r])=>({x,z,r,kind:'splash'}))];
  let colliders,nav=null,leaving=0;
  const routeJobs=new Map();
  const salvage=d.salvage=plazaSalvage(d,()=>{nav=null;leaving=0;paths.fill(0);links.fill(0);for(const [e,q] of routeJobs){if(q.kind==='starter')e.goal=null;else e.routeDue=0}routeJobs.clear()});
  // Fixed circle centres and radii. Bin in authored order, including the
  // wider dry-ground test. Breakage and clearance rules stay live per point.
  function circleBands(items,pad){
    const band=x=>Math.floor(x/4);
    const first=Math.min(...items.map(q=>band(q.x-q.r-pad-1e-7)));
    const last=Math.max(...items.map(q=>band(q.x+q.r+pad+1e-7)));
    const bins=Array.from({length:last-first+1},()=>[]),empty=[];
    for(const q of items){
      const end=band(q.x+q.r+pad+1e-7);
      for(let i=band(q.x-q.r-pad-1e-7);i<=end;i++)bins[i-first].push(q);
    }
    return x=>{const i=band(x);return i>=first&&i<=last?bins[i-first]:empty};
  }
  const sceneryAt=circleBands(scenery,0),sitesAt=circleBands(salvage.sites,.75);
  function plazaColliders(){
    // Local attached floor, gate jambs/panels, portal walls, slide columns,
    // children's steps, terrace/elevator structures. Unrelated terrain
    // farther from the hub never enters the hot list. Broken flags stay live.
    return colliders??=d.platforms.filter(q=>q.h>homeY+.15&&q.h-(q.thickness||1.6)<homeY+3.2&&
      Math.abs(q.x-d.origin)<q.w/2+70&&Math.abs(q.z-8)<q.d/2+58&&!q.oneWay&&q.car===undefined);
  }
  // Conservative broad phase for a complete footprint or swept corridor.
  // Include the exact per-point collider margin; the original shape
  // tests and live broken flags still decide every collision.
  function nearPlaza(x,z,X=x,Z=z,r=0){
    const left=Math.min(x,X)+d.origin-r-.041,right=Math.max(x,X)+d.origin+r+.041;
    const near=Math.min(z,Z)-r-.041,far=Math.max(z,Z)+r+.041;
    return plazaColliders().filter(p=>p.x+p.w/2>=left&&p.x-p.w/2<=right&&p.z+p.d/2>=near&&p.z-p.d/2<=far);
  }
  function obstruction(x,z,low,high,face=false,nearby=plazaColliders(),onPaving=false){
    const X=x+d.origin;
    for(const p of nearby){
      // Both paving predicates imply negative hubSdf and exclude the
      // back wall. The recess path alone gives no such guarantee.
      if(onPaving&&p===d.berm)continue;
      if(p.broken||Math.abs(X-p.x)>p.w/2+.04||Math.abs(z-p.z)>p.d/2+.04)continue;
      if((p.topAt?p.topAt(X,z):p.h)<=low||undersideAt(p,X,z)>=high)continue;
      if(inBounds(p,X,z,0))return face?p.kind:p.kind||'wall';
    }
    return '';
  }
  function hazard(x,z,clearance='walk',nearby){
    const onPaving=paved(x,z);
    if(!onPaving&&!d.recess.path.contains(x+d.origin,z)){
      const p=d.pools.runout;
      if(Math.abs(x-p.cx)<=p.w/2+.20&&Math.abs(z-p.cz)<=p.d/2+.20)return 'runout';
      if(d.pools.wave.contains(x,z))return 'wave';
      return 'rim';
    }
    // Leave a playable margin to the closed west entrance. A full path
    // around the hub never follows Joelbot into the flumes or through a nave.
    if(x<-47.5)return 'gate';
    for(const q of sceneryAt(x))if((x-q.x)**2+(z-q.z)**2<q.r*q.r&&!(q.kind==='splash'&&clearance==='small'))return q.kind;
    // A committed run and its skid need the real hard limits, not a
    // pre-emptive stop at an umbrella canopy. Only rush travel breaks it.
    if(clearance!=='hard'&&b.phase!=='rush'&&b.phase!=='spinout'){
      for(const q of sitesAt(x)){
        if((salvage.mask|leaving)&q.bit)continue;
        if(clearance==='lane'&&q.kind==='pot')continue;
        if((x-q.x)**2+(z-q.z)**2<q.r*q.r)return q.kind;
      }
    }
    return obstruction(x,z,homeY+.15,homeY+2.36,false,nearby,onPaving);
  }
  const hull=[[-1.53,-1.58],[0,-1.77],[1.53,-1.58],[-1.60,-.55],[1.60,-.55],
    [-1.61,.68],[1.61,.68],[-1.54,1.65],[1.54,1.65],[-1.27,2.21],[0,2.28],[1.27,2.21],[0,0]];
  // A turn needs more space than a straight skid. Only a sweep of the
  // actual housing into a solid vertical face can trigger the wall reaction.
  const walls=new Set(['wall','berm','bermWall','recessWall','terraceWall','rock']);
  function strikeFace(x,z,X,Z,u,v){
    for(const [side,fore] of hull){
      const a=v*side+u*fore,c=v*fore-u*side;
      const kind=obstruction(X+a,Z+c,homeY+.15,homeY+2.36,true);
      if(walls.has(kind)&&!obstruction(x+a,z+c,homeY+.15,homeY+2.36))
        return {kind,side:side/1.61};
    }
    return null;
  }
  const circle=Array.from({length:12},(_,i)=>[Math.cos(i*Math.PI/6)*2.55,Math.sin(i*Math.PI/6)*2.55]);
  function blockedBody(x,z,u,v,clearance='walk',nearby=nearPlaza(x,z,x,z,2.65)){
    for(const [side,fore] of hull){const hit=hazard(x+v*side+u*fore,z-u*side+v*fore,clearance,nearby);if(hit)return hit}
    return '';
  }
  // Steering needs every corner of the rotating housing to clear the
  // planted stone islands, even between the coarse navigation probes.
  const pivotRing=Array.from({length:32},(_,i)=>[Math.cos(i*Math.PI/16)*2.59,Math.sin(i*Math.PI/16)*2.59]);
  // A broad skid sweeps both bristle ends between the navigation
  // ring's samples. Only the skid needs this denser clearance test.
  const tyreRing=Array.from({length:72},(_,j)=>[Math.sin(j*Math.PI/36)*2.62,Math.cos(j*Math.PI/36)*2.62]);
  function spinClear(x,z,nearby){
    return safeCentre(x,z,'walk',nearby)&&tyreRing.every(([a,b])=>!hazard(x+a,z+b,'walk',nearby));
  }
  function safeCentre(x,z,clearance='walk',nearby=nearPlaza(x,z,x,z,2.65)){
    if(hazard(x,z,clearance,nearby))return false;
    for(const [a,b] of pivotRing)if(hazard(x+a,z+b,clearance,nearby))return false;
    return true;
  }
  function clearLine(x,z,X,Z,mode=0){
    const dx=X-x,dz=Z-z,L=Math.hypot(dx,dz),count=Math.max(1,Math.ceil(L/(mode?.45:.82)));
    const nearby=nearPlaza(x,z,X,Z,mode?2.65:0);
    for(let i=1;i<=count;i++){
      const k=i/count,a=x+k*dx,c=z+k*dz;
      if(mode){if(!safeCentre(a,c,'walk',nearby))return false}
      else if(!hub(a,c)||obstruction(a,c,homeY+.50,homeY+2.21,false,nearby)||
        (a*a+(c-8)**2<4.05**2&&L>3.5))return false;
    }
    return true;
  }
  function makeNav(){
    const x0=-48,z0=-39,s=2.5,w=47,h=38;
    // Survey only the cells this search reaches. A fresh route after
    // a charge or broken prop should not sample the entire plaza at once.
    const cells=new Int8Array(w*h),pos=i=>[x0+(i%w)*s,z0+Math.floor(i/w)*s];
    function passable(i){
      if(!cells[i]){
        const [x,z]=pos(i);
        // The ring reaches 2.59 and obstruction adds .04 of padding.
        // Cull once here, then run the original point tests on the subset.
        const X=x+d.origin,near=plazaColliders().filter(p=>
          Math.abs(X-p.x)<=p.w/2+2.65&&Math.abs(z-p.z)<=p.d/2+2.65);
        cells[i]=safeCentre(x,z,'walk',near)?1:-1;
      }
      return cells[i]>0;
    }
    return {x0,z0,s,w,h,passable,pos};
  }
  function route(x,z,X,Z){
    nav??=makeNav();
    const {x0,z0,s,w,h,passable,pos}=nav;
    const nearest=(a,b,source)=>{
      const i=Math.round((a-x0)/s),j=Math.round((b-z0)/s),out=[];
      for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++){
        const cx=i+dx,cz=j+dz,id=cz*w+cx;
        if(cx<0||cx>=w||cz<0||cz>=h||!passable(id))continue;
        const [nx,nz]=pos(id);out.push([id,(nx-a)**2+(nz-b)**2,nx,nz]);
      }
      out.sort((l,r)=>l[1]-r[1]);
      return source?out.find(([, ,nx,nz])=>clearLine(a,b,nx,nz,1))?.[0]:out[0]?.[0];
    };
    const a=nearest(x,z,true),b=nearest(X,Z,false);
    if(a==null||b==null)return [];
    const prev=new Int16Array(w*h);prev.fill(-2);prev[a]=-1;
    const fifo=new Uint16Array(w*h);fifo[0]=a;let head=0,tail=1;
    const moves=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
    while(head<tail&&prev[b]===-2){
      const id=fifo[head++],cx=id%w,cz=(id/w)|0;
      for(const [ox,oz] of moves){
        const ax=cx+ox,az=cz+oz,i=az*w+ax;
        if(ax<0||ax>=w||az<0||az>=h||prev[i]!==-2||!passable(i)||
           ox&&oz&&(!passable(cz*w+ax)||!passable(az*w+cx)))continue;
        prev[i]=id;fifo[tail++]=i;
      }
    }
    // A walkable player shoreline may be too narrow for the machine.
    // Use the closest *connected* approach, not an isolated destination.
    let at=b;
    if(prev[b]===-2){
      let best=Infinity;at=a;
      for(let j=0;j<tail;j++){
        const id=fifo[j],[u,v]=pos(id),score=(u-X)**2+(v-Z)**2;
        if(score<best){at=id;best=score}
      }
    }
    const points=[];
    for(let i=at;i>=0;i=prev[i])points.push(pos(i));
    return points.reverse();
  }
  const timings=[
    {speed:4.55,aim:.95,lock:.22,charge:1.41,top:16.72,close:13.8},
    {speed:5.65,aim:.74,lock:.17,charge:1.23,top:19.90,close:15.2},
    {speed:6.75,aim:.57,lock:.14,charge:1.12,top:24.95,close:16.6}
  ];
  const backup=['basic','spring','basic','basic'].map(kind=>({
    kind,scrubDrop:true,home:{x:d.origin,y:homeY,h:homeY,z:0,w:22,d:22},
    hunts:true,dead:true,defeatedAt:-100,generation:0,range:.52,dx:0,lane:0,phase:0,trail:[],direct:false,routeDue:0,
    entrance:{progress:e=>clamp((e.dropAge-.32)/.66)}
  }));
  function retire(){
    for(const e of backup)Object.assign(e,{dead:true,entering:false,hunting:false,defeatBreak:null,defeatedAt:-100,trail:[],direct:false,routeDue:0,anchor:null,stuck:0});
  }
  // Reject the entire footprint and descent column, including overhead scenery.
  const ceiling=d.platforms.filter(q=>q.h>homeY+.15&&q.h-(q.thickness||1.6)<homeY+7.7&&
    Math.abs(q.x-d.origin)<q.w/2+75&&Math.abs(q.z-8)<q.d/2+68);
  const padRing=[[0,0],...circle.map(([a,c])=>[a*.29,c*.29])];
  function clearPad(X,z,fall=false,nearby=nearPlaza(X-d.origin,z,X-d.origin,z,.74)){
    for(const [a,c] of padRing){
      const x=X+a,Z=z+c;
      if(hazard(x-d.origin,Z,'small',nearby)||d.waterAt({x,z:Z,y:homeY+.02})?.surface>=homeY-.1)return false;
      if(fall&&ceiling.some(q=>!q.broken&&inBounds(q,x,Z)&&undersideAt(q,x,Z)<homeY+7.7&&
        (q.topAt?q.topAt(x,Z):q.h)>homeY+.15))return false;
    }
    return true;
  }
  // Starters and dropped bots share this walk grid. Cells and edges
  // are surveyed lazily on dry plaza ground, never across a pool or gate.
  const width=85,height=77,spacing=1.4,N=width*height;
  const cellX=i=>d.origin-49+i%width*spacing,cellZ=i=>-42+Math.floor(i/width)*spacing;
  let paths=new Int8Array(N),links=new Int16Array(N);
  const dirs=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]];
  function dry(x,z,nearby){
    const local=x-d.origin;
    for(const q of sitesAt(local))if(!(salvage.mask&q.bit)&&(local-q.x)**2+(z-q.z)**2<(q.r+.75)**2)return false;
    return clearPad(x,z,false,nearby);
  }
  function walkable(x,z,X,Z){
    const n=Math.max(1,Math.ceil(Math.hypot(X-x,Z-z)/.17));
    const nearby=nearPlaza(x-d.origin,z,X-d.origin,Z,.74);
    for(let k=1;k<=n;k++)if(!dry(x+(X-x)*k/n,z+(Z-z)*k/n,nearby))return false;
    return true;
  }
  function pass(i){
    if(!paths[i])paths[i]=dry(cellX(i),cellZ(i))?1:-1;
    return paths[i]>0;
  }
  function* seek(e,p){
    const startX=Math.round((e.x-cellX(0))/spacing),startZ=Math.round((e.z-cellZ(0))/spacing);
    let start=-1,best=Infinity;
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
      yield;
      const x=startX+i,z=startZ+j,k=x+z*width;
      if(x<0||z<0||x>=width||z>=height)continue;
      const r=(cellX(k)-e.x)**2+(cellZ(k)-e.z)**2;
      if(r<best&&pass(k)&&walkable(e.x,e.z,cellX(k),cellZ(k))){best=r;start=k}
    }
    if(start<0)return [];
    const prev=new Int16Array(N),cost=new Float32Array(N),open=[start],queued=new Uint8Array(N);
    prev.fill(-1);prev[start]=start;cost.fill(Infinity);cost[start]=0;
    const range=i=>Math.hypot(cellX(i)-p.x,cellZ(i)-p.z);
    // Exact tie order is the current linear open-array index. Maintain that
    // index when the old swap-pop moves its last entry, and key decreased
    // costs using the original Float32 value and original range function.
    let heap=null,slots,order,scores;
    const useHeap=Number.isFinite(p.x)&&Number.isFinite(p.z);
    const before=(a,b)=>scores[a]<scores[b]||scores[a]===scores[b]&&order[a]<order[b];
    const swap=(i,j)=>{const a=heap[i],b=heap[j];heap[i]=b;heap[j]=a;slots[a]=j+1;slots[b]=i+1};
    function up(i){while(i>0){const p=(i-1)>>1;if(!before(heap[i],heap[p]))break;swap(i,p);i=p}}
    function down(i){for(;;){let j=i*2+1;if(j>=heap.length)break;if(j+1<heap.length&&before(heap[j+1],heap[j]))j++;if(!before(heap[j],heap[i]))break;swap(i,j);i=j}}
    function insert(i,k){scores[i]=cost[i]+range(i);order[i]=k;slots[i]=heap.length+1;heap.push(i);up(heap.length-1)}
    function activate(){heap=[];slots=new Uint16Array(N);order=new Uint16Array(N);scores=new Float64Array(N);for(let j=0;j<open.length;j++)insert(open[j],j)}
    function removeMin(){const i=heap[0],last=heap.pop();slots[i]=0;if(heap.length){heap[0]=last;slots[last]=1;down(0)}return i}
    let end=start,near=range(start);
    while(open.length){
      yield;
      if(useHeap&&!heap&&open.length>=32)activate();
      let m=0;
      if(heap)m=order[removeMin()];
      else{
        let value=Infinity;
        for(let j=0;j<open.length;j++){
          const i=open[j],score=cost[i]+range(i);
          if(score<value){m=j;value=score}
        }
      }
      const i=open[m],last=open[open.length-1];open[m]=last;open.pop();queued[i]=2;
      if(heap&&last!==i){order[last]=m;up(slots[last]-1)}
      const r=range(i);
      if(r<near){end=i;near=r}
      if(r<1.42)break;
      for(let j=0;j<8;j++){
        yield;
        const [u,v]=dirs[j],x=i%width+u,k=i+u+width*v;
        if(x<0||x>=width||k<0||k>=N||queued[k]===2)continue;
        const step=cost[i]+spacing*(j>3?Math.SQRT2:1);
        if(step>=cost[k]||!pass(k))continue;
        const flag=1<<j;
        if(!(links[i]&flag)){
          links[i]|=flag;
          if(walkable(cellX(i),cellZ(i),cellX(k),cellZ(k)))links[i]|=flag<<8;
        }
        if(!(links[i]&(flag<<8)))continue;
        cost[k]=step;prev[k]=i;
        if(!queued[k]){open.push(k);queued[k]=1;if(heap)insert(k,open.length-1)}
        else if(heap){scores[k]=cost[k]+range(k);up(slots[k]-1)}
      }
    }
    const path=[];
    for(let i=end;;i=prev[i]){
      path.push([cellX(i),cellZ(i)]);
      if(i===start)break;
    }
    return path;
  }
  // The route itself uses the identical cells, edges, A* order and clearance.
  // Only planning is incremental. Keep a bot's already valid route until its
  // replacement is ready, and cancel obsolete jobs on visibility/reset.
  function* planRoute(from,goal,kind,e){
    const path=yield* seek(from,goal);
    if(kind==='backup')while(path.length>1){
      yield;
      const q=path[path.length-2];
      if(!walkable(e.x,e.z,q[0],q[1]))break;
      path.pop();
    }
    // While waiting, the bot is allowed to take individually safe strides.
    // Rejoin a reachable nearby waypoint instead of backing up to its old
    // starting cell. Do not shortcut any obstacle or floor boundary.
    if(Math.hypot(e.x-from.x,e.z-from.z)>.2){
      for(let i=Math.max(0,path.length-4);i<path.length-1;i++){
        yield;
        if(walkable(e.x,e.z,path[i][0],path[i][1])){path.length=i+1;break}
      }
    }
    return path;
  }
  function requestRoute(e,p,kind='starter'){
    if(routeJobs.has(e))return false;
    const from={x:e.x,z:e.z},goal={x:p.x,z:p.z};
    routeJobs.set(e,{gen:e.generation,kind,goal,job:planRoute(from,goal,kind,e)});
    return true;
  }
  function cancelRoute(e){routeJobs.delete(e)}
  function routePending(e){return routeJobs.has(e)}
  function advanceRoutes(replayOps){
    // Normal play and recording keep the time budget. Only isolated replay
    // can repeat a measured slice at its original simulation boundary.
    const end=performance.now()+2;let ops=0;
    while(routeJobs.size&&ops<256&&(replayOps==null?performance.now()<end:ops<replayOps)){
      ops++;
      const [e,q]=routeJobs.entries().next().value;
      routeJobs.delete(e);
      if(e.dead||e.generation!==q.gen||
         (q.kind==='starter'&&(!e.hunting||!e.starterIndirect))||
         (q.kind==='return'&&!e.returning)||
         (q.kind==='backup'&&(!e.hunting||e.direct)))continue;
      const result=q.job.next();
      if(result.done){
        e.trail=result.value;
        // The actor may have walked along a previous segment while the
        // plan ran. Only discard passed waypoints when safely reachable.
        if(e.trail.length>1&&Math.hypot(e.x-e.trail.at(-1)[0],e.z-e.trail.at(-1)[1])<.08)e.trail.pop();
      }else routeJobs.set(e,q);
    }
    return ops;
  }
  function redeploy(e,p){
    // A blocked landing or stranded bot keeps its identity and health.
    // Use the same marked descent and spawn grace period as the first drop.
    for(let i=0;i<176;i++){
      const a=i*2.39996,r=6.6+Math.floor(i/16)*1.3;
      const x=p.x+r*Math.sin(a),z=p.z+r*Math.cos(a);
      if(!clearPad(x,z,true)||!dry(x,z)||Math.hypot(x-d.origin-b.x,z-b.z)<3.1||
        d.sentries.some(o=>o!==e&&!o.dead&&Math.hypot(x-o.x,z-o.z)<2.6))continue;
      Object.assign(e.home,{x,z});
      Object.assign(e,{x,z,y:homeY+6.4,dropAge:0,entering:true,stuck:0,hunting:false,routeDue:0,
        generation:e.generation+1,trail:[],direct:false,anchor:null,stun:0,brace:0,laugh:0,travel:0,alert:0,heading:a+Math.PI});
      cancelRoute(e);
      return true;
    }
    return false;
  }
  function follow(e,p,dt){
    // An indirect first chase may be waiting for its incremental route.
    // Every slot has an empty trail until the job commits; recover old state too.
    e.trail??=[];
    if(!e.hunting){e.hunting=true;e.alert=.32;e.routeDue=0;e.anchor=null;e.stuck=0}
    e.alert=Math.max(0,e.alert-dt);if(e.alert)return;
    const dist=Math.hypot(p.x-e.x,p.z-e.z);
    e.routeDue-=dt;
    if(e.routeDue<=0){
      const direct=walkable(e.x,e.z,p.x,p.z);
      e.direct=direct;e.routeDue=direct?.25:.65;
      if(direct){e.trail=[];cancelRoute(e)}
      else requestRoute(e,p,'backup');
    }
    const q=e.direct?[p.x,p.z]:e.trail.at(-1)??(routePending(e)?[p.x,p.z]:null);
    if(q){
      const dx=q[0]-e.x,dz=q[1]-e.z,len=Math.hypot(dx,dz);
      if(!e.direct&&len<.001)e.trail.pop();
      else if(len>.0001){
        const step=Math.min(len,dt*(dist>12?4.8:3.15));
        let x=e.x+step*dx/len,z=e.z+step*dz/len;
        // Spread a closing pair across the lane when there is room.
        // Do not stop the lead bot or push a follower into a wall.
        if(b.hits===3)for(const other of backup){
          if(other===e||other.dead||other.entering)continue;
          const gap=Math.hypot(other.x-x,other.z-z);
          if(gap>=1.14)continue;
          const side=backup.indexOf(e)<backup.indexOf(other)?1:-1;
          const n=side*dt*2.15*clamp((1.14-gap)*3);
          if(dry(x+n*dz/len,z-n*dx/len)){x+=n*dz/len;z-=n*dx/len}
        }
        e.heading=Math.atan2(dx,dz);
        if(dry(x,z)){e.travel+=Math.hypot(e.x-x,e.z-z);e.x=x;e.z=z}
        else {
          e.direct=false;e.routeDue=.35;
          requestRoute(e,p,'backup');
        }
      }
    }
    if(dist<2.1||!e.anchor||Math.hypot(e.x-e.anchor[0],e.z-e.anchor[1])>1.25){
      e.stuck=0;e.anchor=[e.x,e.z];
    }else if((e.stuck+=dt)>3.6&&hub(p.x-d.origin,p.z)&&Math.abs(p.y-homeY)<1.7){
      if(!redeploy(e,p))e.stuck=2.8;
    }
  }
  // One drop per spinout recovery: 1, 2 or 4 bots after 0, 1 or 2 hits.
  // The four reusable slots stay the limit on living bots.
  function reinforce(env){
    const p=env.player,wanted=[1,2,4][b.hits]??0;
    let count=0;
    for(let i=0;i<128&&count<wanted;i++){
      const e=backup.find(e=>e.dead&&env.time-e.defeatedAt>.6);
      if(!e)break;
      // Joelbot can still be turning away after a spin. Search the
      // visible flanks first, then sweep around if either is obstructed.
      const a=env.dropBearing()+(i%2?-1:1)*(.79+Math.floor(i/2)%8*.37),r=6.1+Math.floor(i/16)*1.12;
      const x=p.x+r*Math.sin(a),z=p.z+r*Math.cos(a);
      if(Math.hypot(x-d.origin-b.x,z-b.z)<4.15||
        d.sentries.some(q=>!q.dead&&Math.hypot(q.x-x,q.z-z)<3.1)||
        !clearPad(x,z,true)||!clearLine(x-d.origin,z,p.x-d.origin,p.z))continue;
      Object.assign(e.home,{x,z});
      Object.assign(e,{x,z,y:homeY+6.4,heading:a+Math.PI,dropAge:-count*.17,entering:true,dead:false,
        generation:e.generation+1,stun:0,travel:0,alert:0,brace:0,laugh:0,launchX:0,launchZ:0,
        defeatBreak:null,path:0,hunting:false,returning:false,trail:[],direct:false,routeDue:0,anchor:null,stuck:0});
      cancelRoute(e);
      count++;
    }
    if(count)env.sound('scrubDrop');
  }
  const b={backup,clearPad,follow,redeploy,starterWalk:walkable,starterRoute:requestRoute,cancelRoute,routePending,advanceRoutes,
    fragmentRoom(x,z,nearby){
      return hub(x,z)&&!obstruction(x,z,homeY+.04,homeY+3.8,false,nearby)&&!d.waterAt({x:d.origin+x,z,y:homeY+.02});
    },
    fragmentColliders(x,z,X,Z,r){
      // Each ring sample lies inside this swept rectangle. Use live
      // dimensions here, and keep the original shapes and broken flags
      // when checking each point.
      const left=Math.min(x,X)+d.origin-r-.041,right=Math.max(x,X)+d.origin+r+.041;
      const near=Math.min(z,Z)-r-.041,far=Math.max(z,Z)+r+.041;
      return plazaColliders().filter(p=>p.x+p.w/2>=left&&p.x-p.w/2<=right&&p.z+p.d/2>=near&&p.z-p.d/2<=far);
    },
    get remaining(){return this.restoreMask||backup.reduce((n,e,i)=>e.dead?n:n|(1<<i),0)},
    get cleanup(){return this.phase==='cleanup'},
    // A final hit can land after tick() and before a save or checkpoint retry.
    get retryPending(){return this.pending||(this.cleanup&&this.remaining!==0)},
    get target(){return backup.find(e=>!e.dead)||{x:d.origin,y:homeY,z:8}},
    x:startX,z:startZ,y:homeY,yaw:Math.PI/2,phase:'off',age:0,hits:0,roll:0,
    axle:0,openFor:4.70,gateDelay:2,chargeIndex:0,jabSide:0,jabSerial:0,chargeSerial:0,lastHitSpin:-1,
    get pending(){return !this.cleanup&&this.phase!=='off'&&this.phase!=='won'},
    // The drop ends on contact. The chassis settles in 'climb' a little longer.
    get introInAir(){return this.phase==='climb'&&this.y>homeY+1e-6},
    get fighting(){return this.pending&&this.phase!=='climb'&&this.phase!=='ready'&&this.phase!=='explode'},
    blocks(p,x,z){
      if(!this.pending||this.phase==='climb'||this.phase==='explode'||p.y<homeY-.15||p.y>homeY+2.46)return false;
      const a=d.origin+this.x,c=this.z,r=(x-a)**2+(z-c)**2;
      return r<1.82**2&&r<(p.x-a)**2+(p.z-c)**2;
    },
    reset(on=false,intro=false){
      retire();routeJobs.clear();leaving=0;nav=null;this.restoreMask=0;this.rushSpeed=this.shear=0;this.entrySpeed=timings[0].top;
      Object.assign(this,{x:startX,z:startZ,y:homeY,yaw:Math.PI/2,hits:0,roll:0,chargeIndex:0,jabSide:0,jabSerial:0,chargeSerial:0,lastHitSpin:-1,
        jabWait:0,routeAt:0,goal:null,path:[],tactic:null,tacticAge:0,jabReach:4.01,struck:false,edgeName:'',journey:0,stalled:0,detourLeft:0,wallHit:null,axle:0});
      this.set(on?(intro?'climb':'ready'):'off');
      if(intro)this.enter();
    },
    set(phase){
      // A dodge can leave a tyre inside the old oversized keep-out circle
      // without either brush touching the prop. Let the chassis pull free.
      if(phase==='turn'||phase==='caught'){
        leaving=0;
        for(const q of salvage.sites)if(!(salvage.mask&q.bit)&&
          (q.x-this.x)**2+(q.z-this.z)**2<(q.r+2.64)**2)leaving|=q.bit;
        nav=null;
      }
      this.phase=phase;this.age=0;if(phase!=='spinout')this.wallHit=null;
    },
    enter(){
      const t=this.age,load=ease((t-.18)/.32),lift=ease((t-.50)/.64);
      const launch=ease((t-.91)/.85),fall=clamp((t-1.56)/.98);
      this.y=21.91-.25*load+1.11*lift+.56*ease((t-1.14)/.42)-15.33*fall*fall;
      this.x=-47.02+1.92*lift+4.10*launch;
      this.z=-8.1+9.1*ease((t-1.12)/1.42);
      this.yaw=Math.PI/2-1.10*ease((t-1.02)/.72)+1.10*ease((t-2.03)/.66);
    },
    edge(x,z,u,v){return blockedBody(x,z,u,v)},
    steer(want,dt,speed=4.75){
      const diff=angle(want,this.yaw),cap=Math.min(speed,5.9);
      const y=this.yaw+Math.sign(diff)*Math.min(cap*dt,Math.abs(diff)*(1-Math.exp(-15*dt)));
      if(!blockedBody(this.x,this.z,Math.sin(y),Math.cos(y))){this.yaw=y;return}
      // If a corner catches during a tight turn, back the whole chassis
      // into its own free track before trying the same turn again.
      if(this.phase==='pursue'){
        for(const sign of [-1,1]){
          const ds=sign*dt*1.95,x=this.x+Math.sin(this.yaw)*ds,z=this.z+Math.cos(this.yaw)*ds;
          if(safeCentre(x,z)&&this.move(ds)){this.goal=null;break}
        }
      }
    },
    move(ds){
      const u=Math.sin(this.yaw),v=Math.cos(this.yaw),x=this.x+u*ds,z=this.z+v*ds;
      const nearby=nearPlaza(x,z,x,z,2.65);
      const hit=blockedBody(x,z,u,v,'walk',nearby)||(!(this.phase==='rush'&&this.journey>1?
        spinClear(x,z,nearby):safeCentre(x,z,'walk',nearby))&&'clearance');
      if(hit){this.edgeName=hit;return false}
      this.x=x;this.z=z;this.roll+=ds/.47;this.axle+=ds/.466;return true;
    },
    runway(want,L=12,x=this.x,z=this.z,clearance='lane'){
      const u=Math.sin(want),v=Math.cos(want),nearby=nearPlaza(x,z,x+L*u,z+L*v,2.65);
      for(let n=0;n<L;n+=.28)if(blockedBody(x+n*u,z+n*v,u,v,clearance,nearby)||!safeCentre(x+n*u,z+n*v,clearance,nearby))return Math.max(0,n-.30);
      return L;
    },
    firingMark(X,Z){
      const yaw=Math.atan2(this.x-X,this.z-Z);
      let best=null,score=Infinity;
      for(const a of [.55,-.55,.88,-.88,1.22,-1.22,1.58,-1.58,2.1,-2.1]){
        const h=yaw+a;
        for(const ring of [5.6,7.2]){
          const x=X+ring*Math.sin(h),z=Z+ring*Math.cos(h);
          if(!safeCentre(x,z)||!clearLine(x,z,X,Z)||this.runway(h+Math.PI,4,x,z)<3.1)continue;
          const d=Math.hypot(x-this.x,z-this.z)+Math.abs(a)*.8+(clearLine(this.x,this.z,x,z,1)?0:6);
          if(d<score){best=[x,z];score=d}
        }
      }
      return best;
    },
    extension(){
      const t=this.age;
      return Math.max(0,this.jabReach-2.38)*ease(t/.135)*(1-ease((t-.21)/.23));
    },
    jawLimit(side){
      const u=Math.sin(this.yaw),v=Math.cos(this.yaw),A=this.x+v*.709*side,C=this.z-u*.709*side;
      for(let r=2.38;r<4.02;r+=.09)for(const l of [-.73,0,.73])if(hazard(A+u*r+v*l*side,C+v*r-u*l*side))return Math.max(2.10,r-.12);
      return 4.02;
    },
    // Fuse centres are at local -Z 1.802. The target and hit test
    // stay on that axis even when the skid ends across the original lane.
    get rearOffset(){return this.phase==='caught'?1.802:0},
    get rushLength(){const c=timings[Math.min(2,this.hits)];return c.top*c.charge*.87},
    // Sweep the two actual front cylinders through this accepted piece of
    // travel. A stopped body, an airborne drop or a side pass cannot crush.
    sweepRollers(env,u,v,ds){
      for(const e of d.sentries){
        if(e.dead||e.cleared||e.entering||e.escort||e.starter||e.station||
           !['basic','spring','helmet','armour','spike','bulwark'].includes(e.kind))continue;
        const dx=e.x-d.origin-this.x,dz=e.z-this.z,dy=e.y+.46-this.y-.503;
        const ahead=dx*u+dz*v-1.658,side=Math.abs(dx*v-dz*u);
        const gap=Math.max(.064-side,side-1.354,0);
        const fore=Math.max(-ds-ahead,ahead,0);
        const axial=Math.max(0,Math.hypot(fore,dy)-.495);
        if(gap*gap+axial*axial<.38*.38&&clearLine(this.x,this.z,e.x-d.origin,e.z))
          env.scrubCrush(e,this.yaw);
      }
    },
    aim(C){
      this.tell=C.aim;this.struck=false;this.edgeName='';this.tactic=null;this.set('aim');
    },
    track(X,Z,dt,C){
      const dist=Math.hypot(X-this.x,Z-this.z);
      const direct=dist<22&&clearLine(this.x,this.z,X,Z,1);
      let goal=[X,Z];
      if(!direct){
        this.routeAt-=dt;
        if(!this.goal||this.routeAt<=0&&((X-this.goal[0])**2+(Z-this.goal[1])**2>3.4**2||!this.path.length)){
          this.goal=[X,Z];this.routeAt=.53;this.path=route(this.x,this.z,X,Z);
        }
        while(this.path.length&&Math.hypot(this.x-this.path[0][0],this.z-this.path[0][1])<.76)this.path.shift();
        if(!this.path.length){
          // The closest connected cell may be underneath the chassis. Face
          // the visible target instead of waiting for a nonexistent waypoint.
          this.steer(Math.atan2(X-this.x,Z-this.z),dt);
          return;
        }
        let i=0;
        for(let n=Math.min(6,this.path.length-1);n>0;n--){
          const q=this.path[n];if(Math.hypot(this.x-q[0],this.z-q[1])<11&&clearLine(this.x,this.z,q[0],q[1],1)){i=n;break}
        }
        if(i)this.path.splice(0,i);
        goal=this.path[0];
      }else this.path=[];
      const dx=goal[0]-this.x,dz=goal[1]-this.z,want=Math.atan2(dx,dz),L=Math.hypot(dx,dz);
      if(L<.10)return;
      this.steer(want,dt);
      if(Math.abs(angle(want,this.yaw))>.32)return;
      // At a tight corner the short chord of a turn can clip the bank
      // even if the line between waypoints is clear. Test the next wheel
      // position and finish turning toward free space before advancing.
      const step=Math.min(dt*C.speed,L);
      if(!this.move(step)){
        for(const offset of [.22,-.22,.44,-.44,.72,-.72,1.1,-1.1,1.48,-1.48]){
          const bearing=want+offset;
          let clear=true;
          for(const r of [step,.12,.25,.46,.72]){
            if(!safeCentre(this.x+r*Math.sin(bearing),this.z+r*Math.cos(bearing))){clear=false;break}
          }
          if(!clear)continue;
          this.detour=bearing;this.detourLeft=.53;break;
        }
        this.stalled+=dt;
        if(this.stalled>.30){this.goal=null;this.routeAt=.15;this.stalled=0}
      }else this.stalled=0;
    },
    finishRush(){
      if(this.hits===2&&this.chargeIndex<2){
        this.chargeIndex++;this.struck=false;this.set('turn');
      }else{
        this.chargeIndex=0;this.lostYaw=this.yaw;this.slip=this.chargeSerial%2?1:-1;this.skid=0;
        this.entrySpeed=this.rushSpeed||timings[this.hits].top;
        // Commit a single unwrapped arc at release. A short run sheds
        // more rotation, while a long, fast run carries it farther. The
        // slight left/right bias follows the loaded outside brush.
        const run=clamp(this.journey/this.rushLength),speed=clamp((this.entrySpeed-15)/10);
        this.arc=(279+22*run+12*speed+5*this.slip)*Math.PI/180;
        this.shear=0;this.turnSpace=0;this.driftAge=0;this.brakeAt=0;this.wallHit=null;
        // Only delay steering for a wall in the initial brake stroke.
        // This selects a path, never a reaction: the sweep must still hit.
        const u=Math.sin(this.yaw),v=Math.cos(this.yaw);
        this.straightBrake=!!strikeFace(this.x,this.z,this.x+u*.80,this.z+v*.80,u,v);
        this.set('spinout');
      }
    },
    tick(dt,env,spin,spinSerial){
      if(!dt||this.phase==='off'||!env.health())return;
      const p=env.player,X=p.x-d.origin,Z=p.z;
      if(leaving)for(const q of salvage.sites)if((leaving&q.bit)&&
        (q.x-this.x)**2+(q.z-this.z)**2>(q.r+2.73)**2){leaving&=~q.bit;nav=null}
      this.age+=dt;this.jabWait=Math.max(0,(this.jabWait||0)-dt);
      const t=this.age;
      this.roll+=dt*({jabTell:10,jab:19,aim:16,rush:9,pursue:3,turn:5}[this.phase]||0);
      if(this.phase==='won'){if(t>1.18)this.set('off');return}
      if(this.phase==='stall'){
        this.roll+=dt*12*(1-ease(t/.74))*Math.sin(t*19);
        if(t>.76){this.set('alarm');env.sound('scrubAlarm')}
        return;
      }
      if(this.phase==='alarm'){
        if(t>=.32&&t-dt<.32||t>=.60&&t-dt<.60)env.sound('scrubAlarm');
        if(t>.89){
          // The blast confirms the kill. Cleanup or a restored remaining
          // mask can hold the gate, but must never replay this accent.
          this.set('explode');env.sound('scrubBlast');env.sound('scrubDefeat');
          burst(this,p);
        }
        return;
      }
      if(this.phase==='explode'){
        if(t>=this.gateDelay){
          if(this.remaining){this.set('cleanup');this.lastMask=this.remaining;d.parkSave.save()}
          else {this.set('won');win()}
        }
        return;
      }
      if(this.cleanup){
        if(this.restoreMask){
          for(const [i,e] of backup.entries())if(this.restoreMask&(1<<i)){
            if(redeploy(e,p)||redeploy(e,{x:d.origin,z:24})){
              e.dead=false;e.defeatBreak=null;e.dropAge-=.15*i;this.restoreMask&=~(1<<i);
            }
          }
          if(this.restoreMask)return;
        }
        if(!this.remaining){this.set('won');win()}
        else if(this.lastMask!==this.remaining){this.lastMask=this.remaining;d.parkSave.save()}
        return;
      }
      if(this.phase==='climb'){
        this.enter();
        if(t>=.18&&t-dt<.18)env.sound('scrubGrip');
        if(t>=.47&&t-dt<.47)env.sound('scrubWind');
        if(t>=2.54&&t-dt<2.54)env.sound('scrubSlam');
        if(t>3.38)this.set('ready');
        return;
      }
      const C=timings[this.hits],dx=X-this.x,dz=Z-this.z,D=Math.hypot(dx,dz),want=Math.atan2(dx,dz);
      // A player on a balcony, in a pool or across the gap cannot pull this
      // ground encounter off the hub. Direct attacks also require a clear ray.
      const target=p.y>=homeY-.12&&p.y<homeY+2.65&&D<108&&hub(X,Z);
      const visible=target&&D<C.close+2.5&&clearLine(this.x,this.z,X,Z);
      const u=Math.sin(this.yaw),v=Math.cos(this.yaw),ahead=dx*u+dz*v,lateral=dx*v-dz*u,
        attackLevel=p.y>=homeY-.08&&p.y<homeY+1.02&&hub(X,Z);
      if(this.phase==='ready'){
        if(target&&t>.31){this.goal=null;this.set('pursue')}
        return;
      }
      if(this.phase==='pursue'){
        if(!target){if(t>.64)this.set('ready');return}
        if(this.detourLeft>0){
          this.detourLeft-=dt;
          this.steer(this.detour,dt);
          if(Math.abs(angle(this.detour,this.yaw))<.025)this.move(dt*C.speed);
          this.goal=null;return;
        }
        if(!this.tactic&&visible&&D<C.close&&Math.abs(angle(want,this.yaw))>.45&&
            (this.runway(want,2)>=1.14||D<4.12&&this.hits&&this.jabWait<=0&&!this.chargeIndex)){
          this.tactic=null;this.steer(want,dt);return;
        }
        if(this.hits>=1&&this.chargeIndex===0&&this.jabWait<=0&&visible&&D<4.15&&Math.abs(angle(want,this.yaw))<1.27&&
           ahead>.45&&Math.abs(lateral)<2.65){
          this.jabSide=Math.abs(lateral)>.24?Math.sign(lateral):this.jabSide===1?-1:1;
          this.jabSerial++;this.jabReach=this.jawLimit(this.jabSide);this.struck=false;this.set('jabTell');env.sound('scrubWind');return;
        }
        if(!this.tactic&&visible&&!(this.hits&&this.jabWait<=0&&!this.chargeIndex&&t<1.65&&D>3.1&&clearLine(this.x,this.z,X,Z,1))&&D<C.close&&D>1.71&&Math.abs(angle(want,this.yaw))<.48&&this.runway(want,Math.min(3,D+.4))>=1.14){
          this.aim(C);env.sound('scrubWind');return;
        }
        // Don't drive the slow housing into the player's capsule. It can
        // still close the final clear metre if the player is backing away.
        // If the player hugs a bench or wall, rolling straight down the
        // line would deadlock. Move around them to a legal charge approach.
        this.tacticAge-=dt;
        if(this.tactic&&Math.hypot(this.x-this.tactic[0],this.z-this.tactic[1])<.78){
          this.tactic=null;this.steer(want,dt,5.4);return;
        }
        if(!this.tactic&&D<C.close+1.8&&t>.48&&this.tacticAge<=0&&
           (!visible||D<1.8||this.runway(want,3)<1.14)){
          this.tactic=this.firingMark(X,Z);this.tacticAge=.72;this.goal=null;
        }
        if(this.tactic){
          this.track(this.tactic[0],this.tactic[1],dt,C);
          if(this.tacticAge< -1.8){this.tactic=null;this.goal=null}
        }
        else if(D>3.08)this.track(X,Z,dt,C);
        else this.steer(want,dt,4.32);
        return;
      }
      if(this.phase==='aim'){
        if(!target&&t<this.tell-C.lock){this.set('ready');return}
        if(visible&&t<this.tell-C.lock){
          this.steer(want,dt,this.hits===2?12:7.3);
          // Against the edge, load the rush in reverse. Take space
          // back on the existing tyre track, then commit on the locked yaw.
          if(Math.abs(angle(want,this.yaw))<.46&&D<C.close&&this.runway(this.yaw,3.6)<3.4)
            this.move(-dt*6.3*ease(t/.085));
        }
        if(t>=this.tell){
          const run=this.runway(this.yaw,this.rushLength,this.x,this.z,'hard');
          if(run<3){
            // A late dodge can leave the locked line pointing into a corner.
            // Reposition instead of spending a rush (or spinning in place).
            this.goal=null;this.tactic=this.firingMark(X,Z);this.tacticAge=.92;
            this.set('pursue');return;
          }
          this.limit=run;this.journey=0;this.struck=false;this.chargeSerial++;
          this.set('rush');env.sound('scrubDrive');
        }
        return;
      }
      if(this.phase==='rush'){
        const pace=C.top*(.51+.49*ease(t/.19)),
          step=Math.max(0,Math.min(dt*pace,this.limit-this.journey));
        if(!this.struck&&attackLevel&&Math.abs(lateral)<1.66&&ahead>.52&&ahead<2.45&&visible){
          this.struck=true;env.damage(d.origin+this.x,this.z);
        }
        this.rushSpeed=pace;
        if(step>0&&this.move(step)){
          this.journey+=step;
          this.sweepRollers(env,u,v,step);
          const impact=salvage.sweep(this,u,v,step);
          if(impact){
            env.sound('snap');
            if(impact===2&&this.hits<2){this.finishRush();env.sound('scrubSkid');return}
          }
        }
        else if(step>0)this.limit=this.journey;
        if(t>=C.charge||this.journey>=this.limit-.00001){
          this.finishRush();env.sound('scrubSkid');
          // The last accepted sweep may end partway through the frame.
          // Spend only the unused fraction on the newly released tyres.
          const remaining=dt-step/pace;
          if(this.phase==='spinout'&&remaining>1e-7)this.tick(remaining,env,spin,spinSerial);
        }
        return;
      }
      if(this.phase==='turn'){
        if(!target){this.set('ready');return}
        this.steer(want,dt,9.7);
        if(visible&&D<C.close&&Math.abs(angle(want,this.yaw))<.46&&this.runway(this.yaw,3.6)<3.4)
          this.move(-dt*5.8*ease(t/.13));
        if(t>.37&&(Math.abs(angle(want,this.yaw))<.24||t>.66)){
          if(!visible||D>C.close+1.3||this.runway(this.yaw,2)<.72&&this.runway(this.yaw+Math.PI,2)<1.0){this.goal=null;this.set('pursue')}
          else {this.aim(C);env.sound('scrubWind')}
        }
        return;
      }
      if(this.phase==='spinout'){
        // Carry momentum down the locked line. The first fraction is a
        // straight brake stroke; don't confuse pivot clearance with contact.
        const U=Math.sin(this.lostYaw),V=Math.cos(this.lostYaw),before=this.skid;
        // Preserve the incoming tangent. Tyres scrub off most of the speed
        // early, then the sliding axle carves sideways under diminishing load.
        const h=Math.max(0,t-dt*.5),v=this.entrySpeed;
        const ds=v*dt*(.915*Math.exp(-5.8*h)+.085)*(1-ease((h-.45)/1.04));
        const straight=this.straightBrake&&!this.brakeAt&&this.skid<.8;
        const slip=straight?0:this.slip*Math.min(.96,h*2.45);
        const push=straight?Math.min(.8-this.skid,ds):ds*Math.cos(slip);
        const slide=ds*Math.sin(slip);
        if(!this.brakeAt&&ds>0){
          const x=this.x+U*push+V*slide,z=this.z+V*push-U*slide;
          const nearby=nearPlaza(x,z,x,z,2.65);
          if(straight&&blockedBody(x,z,U,V,'walk',nearby)){
            let lo=0,hi=push;
            for(let i=0;i<10;i++){
              const mid=(lo+hi)/2;
              if(blockedBody(this.x+U*mid,this.z+V*mid,U,V))hi=mid;else lo=mid;
            }
            const contact=strikeFace(this.x,this.z,this.x+U*hi,this.z+V*hi,U,V);
            if(contact)this.wallHit={...contact,at:t};
            this.x+=U*lo;this.z+=V*lo;this.skid+=lo;this.brakeAt=t;
          }else{
            const room=spinClear(x,z,nearby);
            // Do not sweep an unbroken stool or kiosk into a spinning body.
            const crowded=salvage.sites.some(q=>!(salvage.mask&q.bit)&&q.parts.some(p=>{
              const r=2.57+Math.hypot(p.w,p.h),old=(this.x-p.x)**2+(this.z-p.z)**2;
              return (x-p.x)**2+(z-p.z)**2<Math.min(old,r*r);
            }));
            if(straight||room&&!crowded&&!blockedBody(x,z,Math.sin(this.yaw),Math.cos(this.yaw),'walk',nearby)){
              this.x=x;this.z=z;this.skid+=push;this.shear+=slide;
              if(room)this.turnSpace=this.skid;
            }else this.brakeAt=t;
          }
        }
        // Start yaw on the first moving step. A genuine wall collision
        // must unload into its clear track before the bristles can pass.
        if(!straight&&this.skid<=this.turnSpace+.00001){
          this.driftAge+=dt;
          const a=.16,b=.78,c=1.55,h=Math.min(c,this.driftAge);
          const ramp=.65*a;
          const travel=h<a?.3*h+.35*h*h/a:h<b?ramp+h-a:ramp+b-a+(h-b)-(h-b)**2/(2*(c-b));
          const next=this.lostYaw+this.slip*this.arc*travel/(ramp+b-a+(c-b)/2);
          if(!blockedBody(this.x,this.z,Math.sin(next),Math.cos(next)))this.yaw=next;
          else this.driftAge-=dt;
        }
        // Unload in the free tyre tracks before rotating near a boundary.
        if(this.brakeAt&&t>this.brakeAt&&this.skid>this.turnSpace){
          const back=Math.min(this.skid-this.turnSpace,dt*8*(1-ease((t-this.brakeAt)/.43)));
          this.skid-=back;this.x-=U*back;this.z-=V*back;
        }
        this.axle+=(this.skid-before)*Math.cos(this.yaw-this.lostYaw)/.466;
        this.roll+=dt*(this.entrySpeed/.47)*(1-ease(t/1.45));
        if(this.driftAge>=1.61||t>2.24)this.set('caught');
        return;
      }
      if(this.phase==='caught'){
        if(t<=this.openFor&&(env.pulseHit?.(this)||(spin&&spinSerial!==this.lastHitSpin&&
           ahead<-.94&&Math.hypot(ahead+this.rearOffset,lateral)<1.60&&Math.abs(p.y-homeY-.44)<1.21&&
           clearLine(this.x-u*1.22,this.z-v*1.22,X,Z)))){
          this.lastHitSpin=spinSerial;this.hits++;this.jabWait=this.hits<3?0:2;this.chargeIndex=0;
          env.sound('scrubDent');env.scrubStrike?.();
          if(this.hits<3)reinforce(env);
          this.set(this.hits===3?'stall':'recoil');
        }else if(t>this.openFor+.25){reinforce(env);this.goal=null;this.set('pursue')}
        return;
      }
      if(this.phase==='recoil'){
        if(t>.32&&t-dt<=.32)env.sound('scrubFatigue');
        if(t>.72){this.goal=null;this.set('pursue')}
        return;
      }
      if(this.phase==='jabTell'){
        if(t<.24&&visible)this.steer(want-Math.asin(Math.min(.78,.709/Math.max(.94,D)))*this.jabSide,dt,3.1);
        if(t>=.48){this.jabReach=this.jawLimit(this.jabSide);this.struck=false;if(this.jabReach<2.8){this.jabWait=1.3;this.set('jabRecover');return}this.set('jab');env.sound('scrubRam')}
        return;
      }
      if(this.phase==='jab'){
        const side=this.jabSide,centre=1.658+this.extension();
        if(!this.struck&&visible&&attackLevel&&t>=.035&&t<.33&&
           Math.abs(lateral-.709*side)<.88&&Math.abs(ahead-centre)<.73){
          env.sound('scrubContact');
          this.struck=true;env.damage(d.origin+this.x+v*side*.61,this.z-u*side*.61);
        }
        if(t>=.44){this.jabWait=this.hits===2?2.9:2.55;this.set('jabRecover')}
        return;
      }
      if(this.phase==='jabRecover'&&t>=.50){this.goal=null;this.set('pursue')}
    }
  };
  return b;
}


// A single Canopy-only walking graph for the nine reusable bay slots.
// Nodes are sampled lazily. A bridge top and the river under it are
// different nodes even where they have the same map coordinates.
// `room` options reuse it for a plain rectangular area: which colliders matter, the highest walkable
// top, water to refuse and a search cap. Without them it is the Canopy court exactly as before.
function canopyPursuit(C,O,platforms,works,room={}){
  const land=C.geom,inside=(x,z)=>land.onPlateau(x-O,z)||
    x>=C.exit.door.x+C.exit.door.w/2&&x<O+39&&Math.abs(z-C.exit.door.z)<1.5;
  const deck=room.keep?()=>true:b=>b.kind==='canopyBridge'||b===C.pier||b===C.deck;
  const top=room.top??Infinity,limitNodes=room.limit??5600;
  const court=p=>works.online&&p.y>=C.levels.lagoonBed-.65&&inside(p.x,p.z);
  const cell=(x,z)=>Math.floor(x/6)*1024+Math.floor(z/6);
  const bins=new Map(),graph=new Map(),empty=[];
  let epoch='',count=-1,stamp=-1,budget=0;
  let intros,mask,broken,full;
  function refresh(){
    // Avoid building the same epoch string for every active unit.
    // Retain both the original key and the platform count check.
    const i=C.intros,m=C.mask,b=!!C.exit?.door?.broken,f=C.fill===1;
    if(count===platforms.length&&i===intros&&m===mask&&b===broken&&f===full)return;
    intros=i;mask=m;broken=b;full=f;
    const id=i+'/'+m+'/'+b+'/'+f;
    if(id===epoch&&count===platforms.length)return;
    count=platforms.length;epoch=id;bins.clear();graph.clear();
    for(const b of platforms){
      if(room.keep?!room.keep(b):b===C.floor||b.oneWay||b.h<18||b.x+b.w/2<O+30||b.z-b.d/2>6||b.z+b.d/2< -136)continue;
      const x0=Math.floor((b.x-b.w/2-.7)/6),z0=Math.floor((b.z-b.d/2-.7)/6);
      for(let i=x0;i<=(b.x+b.w/2+.7)/6;i++)for(let j=z0;j<=(b.z+b.d/2+.7)/6;j++){
        const k=i*1024+j;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(b);
      }
    }
  }
  const nearby=(x,z)=>bins.get(cell(x,z))||empty;
  function covers(b,x,z,r){
    if(b.broken||Math.abs(b.x-x)>b.w/2+r||Math.abs(b.z-z)>b.d/2+r)return false;
    if(!b.contains)return !b.radius||Math.hypot(x-b.x,z-b.z)<b.radius+r;
    return b.contains(x,z)||r>0&&(b.contains(x+r,z)||b.contains(x-r,z)||b.contains(x,z+r)||b.contains(x,z-r)||
      b.contains(x+r*.71,z+r*.71)||b.contains(x+r*.71,z-r*.71)||b.contains(x-r*.71,z+r*.71)||b.contains(x-r*.71,z-r*.71));
  }
  // Pick the nearest supporting surface below the feet. Approaching
  // stairs can step up one riser, never from the bed onto a high span.
  function surface(x,z,limit,probe){
    let y=x<O+39&&Math.abs(z-C.exit.door.z)<1.5?C.exit.floor.h:C.floor.topAt(x,z);
    let next=Infinity;
    for(const b of nearby(x,z))if(deck(b)){
      // A flat deck outside the permitted height interval cannot change
      // this supporting surface, regardless of its horizontal footprint.
      if(!b.topAt){
        if(b.h<=y)continue;
        if(b.h>limit){if(b.h<next)next=b.h;continue}
      }
      if(!covers(b,x,z,0))continue;
      const h=b.topAt?b.topAt(x,z):b.h;
      if(h<=limit&&h>y)y=h;
      else if(h>limit&&h<next)next=h;
    }
    // A higher limit below next cannot admit a new deck. Flat decks
    // count even when their footprint was skipped above.
    if(probe)probe.next=next;
    return y;
  }
  function floor(p){
    const y=surface(p.x,p.z,p.y+.28);
    return C.fill&&C.river.contains(p.x,p.z)?Math.max(y,C.river.surface):y;
  }
  function blocked(x,y,z,h,r,vision=false){
    for(const b of nearby(x,z)){
      if(b.h<=y+.015||b.h-(b.thickness||1.6)>=y+h||!covers(b,x,z,r))continue;
      const top=b.topAt?b.topAt(x,z):b.h;
      if(top<=y+.015||!vision&&deck(b)&&top<=y+.29)continue;
      return true;
    }
    return false;
  }
  // Check both vision and the ballistic arc from the actual scoop to
  // the locked floor mark. A valid chase target need not be a legal shot.
  function clear(from,p,height){
    const n=Math.ceil(Math.hypot(p.x-from.x,p.z-from.z)/.26),eye=from.y+height;
    for(let i=1;i<=n;i++){
      const k=i/n,x=from.x+(p.x-from.x)*k,z=from.z+(p.z-from.z)*k,y=eye+(p.y+.61-eye)*k;
      if(C.floor.topAt(x,z)>y||blocked(x,y,z,.03,0))return false;
    }
    return true;
  }
  // All three carriers sample Joelbot's torso and current upper silhouette.
  // Only a sand crest can earn a second look. A rail, wall or raised deck
  // on the original line still screens the target, even under a legal lob.
  function carrierSight(b,p,head,site){
    const dx=p.x-b.x,dz=p.z-b.z,d=Math.hypot(dx,dz),n=Math.ceil(d/.16);
    const eye=b.y+3.95,high=b.y+site.scopeTop;
    let torso=true,visor=head>.61,over=d>8&&head>1;
    for(let i=1;i<=n;i++){
      const k=i/n,x=b.x+dx*k,z=b.z+dz*k;
      const low=eye+(p.y+.61-eye)*k;
      const y=low+(head-.61)*k+.25*(1-k);
      const top=high+(p.y+head-high)*k;
      const sand=C.floor.topAt(x,z);
      if(sand>low)torso=false;
      if(visor&&sand>y)visor=false;
      if(over&&sand>top)over=false;
      // The three vision rays share this sample's horizontal footprint.
      // Walk its existing ordered bin once; retain the exact individual
      // height tests (including the over-ray's original FP expression).
      for(const q of nearby(x,z)){
        const bottom=q.h-(q.thickness||1.6);
        const lo=!(q.h<=low+.015)&&!(bottom>=low+.03);
        const upper=!(q.h<=y+.015);
        const vi=visor&&upper&&!(bottom>=y+.03);
        const ov=over&&upper&&!(bottom>=y+(top-y+.03));
        if(!(lo||vi||ov)||!covers(q,x,z,0))continue;
        const h=q.topAt?q.topAt(x,z):q.h;
        if(lo&&!(h<=low+.015))return false;
        if(!(h<=y+.015)){if(vi)visor=false;if(ov)over=false;}
      }
      if(!torso&&!visor&&!over)return false;
    }
    if(torso||visor)return true;
    if(!over||blocked(b.x,b.y+4.75,b.z,site.scopeTop-4.6,.18,true))return false;
    site.raiseSight=true;
    return b.scope===1;
  }
  function arc(o,p,t,r){
    const dest=floor(p)+r,n=Math.max(16,Math.ceil(Math.hypot(p.x-o.x,p.z-o.z)/.29));
    for(let i=1;i<n;i++){
      const k=i/n,x=o.x+(p.x-o.x)*k,z=o.z+(p.z-o.z)*k;
      const y=o.y+(dest-o.y)*k+8.5*t*t*k*(1-k);
      if(C.floor.topAt(x,z)>y-r+.025||blocked(x,y-r,z,2*r,r*.84))return false;
    }
    return true;
  }
  function open(x,y,z){
    return inside(x,z)&&!blocked(x,y+.035,z,1.42,.38)&&!room.wet?.(x,y,z);
  }
  function step(x,z,y,probe){
    const h=surface(x,z,y+.31,probe);
    return Math.abs(y-h)<=.31&&open(x,h,z)?h:null;
  }
  function link(a,b){
    const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),n=Math.max(1,Math.ceil(d/.115));
    let y=a.y;
    // Match the first stride at a corner. A rail end can clip just
    // the start of an otherwise unobstructed segment.
    if(d>.026&&step(a.x+dx*.026/d,a.z+dz*.026/d,y)==null)return false;
    for(let j=1;j<=n;j++){
      y=step(a.x+dx*j/n,a.z+dz*j/n,y);
      if(y==null)return false;
    }
    return Math.abs(y-b.y)<.32;
  }
  const used=(e,x,z)=>C.outlets.some(o=>{
    const b=o.station.boss;
    if(!o.station.active)return false;
    const d=Math.hypot(x-b.x,z-b.z);
    return d<b.r+.51&&(!e||d<Math.hypot(e.x-b.x,e.z-b.z));
  });
  const delta=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  function nodes(x,z){
    const key=x*1024+z;
    if(graph.has(key))return graph.get(key);
    const list=[];graph.set(key,list);
    if(!inside(x,z))return list;
    const lo=C.floor.topAt(x,z),hi=surface(x,z,top);
    if(lo>-50&&open(x,lo,z))list.push({x,y:lo,z});
    if(hi>lo+.03&&open(x,hi,z))list.push({x,y:hi,z});
    return list;
  }
  function edges(a){
    if(a.edges)return a.edges;
    const next=[];
    for(const [u,v]of delta)for(const b of nodes(a.x+u,a.z+v)){
      if(Math.abs(a.y-b.y)>1.55||!link(a,b))continue;
      next.push(b);
    }
    return a.edges=next;
  }
  const metric=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z,(a.y-b.y)*1.5);
  function nearest(p,start,reach){
    const x=Math.round(p.x),z=Math.round(p.z);
    let best=null,d=Infinity;
    for(let r=0;r<=3&&d>r-.52;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
      if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;
      for(const q of nodes(x+i,z+j)){
        const cost=metric(p,q);
        if(cost<d&&!used(start?p:null,q.x,q.z)&&(!start||link(p,q))&&(!reach||closeBy(p,q,cost))){d=cost;best=q}
      }
    }
    return best;
  }
  // Budgeted weighted A*. Keep the last safe path while replanning.
  // There is no work on a dormant map and no per-frame scene raycast.
  function search(e,dest,reach){
    // A roster bot prefers a node on the player's own side of a terminal or corner.
    const from=nearest(e,true),goal=reach&&nearest(dest,false,true)||nearest(dest,false);
    if(!from||!goal)return null;
    const heap=[],seen=new Map();
    let closest;
    function push(p,g,prev){
      if(seen.has(p)&&seen.get(p).g<=g+.001)return;
      const h=metric(p,goal),v={p,g,h,prev,f:g+1.22*h};
      if(!closest||closest.h>h)closest=v;
      seen.set(p,v);
      let n=heap.length;
      while(n&&heap[(n-1)>>1].f>v.f){const up=(n-1)>>1;heap[n]=heap[up];n=up}
      heap[n]=v;
    }
    push(from,0,null);
    return ()=>{
      let quota=room.quota??5;
      while(heap.length&&seen.size<limitNodes){
        if(!quota--||budget<=0)return;
        budget--;
        const v=heap[0],last=heap.pop();
        if(heap.length){
          let n=0;
          while(n*2+1<heap.length){
            let k=n*2+1;
            if(k+1<heap.length&&heap[k+1].f<heap[k].f)k++;
            if(heap[k].f>=last.f)break;
            heap[n]=heap[k];n=k;
          }
          heap[n]=last;
        }
        if(v.p===goal){closest=v;break}
        if(seen.get(v.p)!==v)continue;
        for(const p of edges(v.p))if(!used(null,p.x,p.z))push(p,v.g+metric(v.p,p),v);
      }
      const path=[];
      for(let v=closest;v;v=v.prev)path.push(v.p);
      path.short=closest.p!==goal;
      return path.reverse();
    };
  }
  // Roster bots stop inside game.js's .65 body-contact ring. Boss escorts keep their wider stand-off.
  const CONTACT=.56;
  // The last stride to a player tucked beside a terminal or wall, where the full walking shell
  // cannot reach the exact spot. Same level, and nothing solid on the line between them.
  function closeBy(a,b,d){
    if(d>1.7||Math.abs(a.y-b.y)>.31)return false;
    for(let i=1,n=Math.ceil(d/.05);i<n;i++)
      if(blocked(a.x+(b.x-a.x)*i/n,Math.max(a.y,b.y)+.02,a.z+(b.z-a.z)*i/n,1,0))return false;
    return true;
  }
  function follow(e,p,dt,time,peers,foot){
    if(time!==stamp){stamp=time;budget=room.budget??48}
    let n=e.nav;
    const departing=!n&&e.hunting;
    if(!n||n.epoch!==epoch||n.hunt!==e.hunting)n=e.nav={epoch,hunt:e.hunting,path:[],retry:0,scan:0,stall:0};
    n.pass=Math.max(0,(n.pass||0)-dt);n.retry-=dt;n.scan-=dt;n.safe=Math.max(0,(n.safe||0)-dt);
    const strike=e.roster&&e.hunting&&e.kind!=='thrower';
    // Between scans a patrol waiting for retry has no route work.
    // A hunter can still lunge or set departing, and jobs must tick.
    if(!e.hunting&&n.scan>0&&!n.direct&&!n.job&&n.retry>0&&!n.path.length)return;
    // Between scans, only a new search, lunge, firing or contact
    // decision needs the target height. A direct non-thrower outside
    // the one-metre square cannot meet either contact threshold.
    const flat=foot&&n.scan>0&&(n.direct?
      e.kind!=='thrower'&&(Math.abs(p.x-e.x)>1||Math.abs(p.z-e.z)>1):
      !strike&&(n.job||n.retry>0));
    const target=flat?p:{x:p.x,z:p.z,y:surface(p.x,p.z,p.y+.28)};
    const start={x:e.x,y:surface(e.x,e.z,e.y+.28,foot),z:e.z};
    if(foot&&e.y+.32<foot.next)foot.support=start.y;
    const d=flat?Infinity:metric(target,start);
    if(n.scan<=0){
      n.scan=.14;
      n.direct=!n.safe&&d<9&&link(start,target);
      if(n.direct)for(const o of C.outlets){
        const b=o.station.boss,dx=p.x-e.x,dz=p.z-e.z,k=Math.min(1,Math.max(0,((b.x-e.x)*dx+(b.z-e.z)*dz)/(dx*dx+dz*dz||1)));
        if(o.station.active&&k>0&&Math.hypot(e.x+k*dx-b.x,e.z+k*dz-b.z)<b.r+.56)n.direct=false;
      }
      if(n.direct){n.job=null;n.path=[];n.goal=null}
    }
    let goal=target;
    const lunge=strike&&!n.direct&&closeBy(start,target,d);
    if(lunge){n.job=null;n.path=[];n.goal=null}
    else if(!n.direct){
      if(!n.job&&n.retry<=0&&(!n.path.length||!n.goal||metric(n.goal,target)>Math.min(7,1+d*.13))){
        n.job=search(start,target,strike);n.goal=target;n.retry=.32;
      }
      if(n.job){
        const path=n.job();
        if(path){
          // Skip the grid origin if we can already reach the next node.
          if(n.departing&&path.length>1&&link(start,path[1]))path.shift();
          n.departing=false;n.path=path;n.job=null;
          // Another islet or the far side of a fence: hold the nearest edge, look again later.
          n.retry=room.keep&&path.short?2.4:path.length>1?.21:1}
      }
      while(n.path.length&&Math.hypot(e.x-n.path[0].x,e.z-n.path[0].z)<.002&&Math.abs(start.y-n.path[0].y)<.32)n.path.shift();
      if(!n.safe&&n.path.length>1&&n.scan===.14){
        // Round a corner only when the whole shortcut can be walked.
        for(let i=Math.min(3,n.path.length-1);i>0;i--){
          if(link(start,n.path[i])){n.path.splice(0,i);break}
        }
      }
      if(n.path.length)goal=n.path[0];
      else {
        // Start toward the live target while the first budgeted search
        // runs. Each stride still passes the terrain, shell and peer tests.
        if(departing)n.departing=true;
        if(!n.departing||!n.job||!e.hunting||n.safe)return;
      }
    }
    const dx=goal.x-e.x,dz=goal.z-e.z,len=Math.hypot(dx,dz);
    const F=e.kind==='thrower',fire=F&&e.hunting&&n.direct&&d<=6&&e.shotClear;
    const turn=Math.atan2(dx,dz)-e.heading;
    if(len>.01)e.heading+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-10*dt));
    if(e.alert||len<.01||fire&&d>3||(n.direct||lunge)&&d<(strike?CONTACT:.8)&&!F)return;
    const stride=Math.min(len,dt*(e.hunting?e.chase||3.15:2)),yaw=Math.atan2(dx,dz)+(fire?Math.PI:0);
    const sign=e.slot===0?-1:1;
    for(const a of n.direct||lunge?[0,.54,-.54,1.06,-1.06,1.67,-1.67]:[0]){
      const x=e.x+stride*Math.sin(yaw+a*sign),z=e.z+stride*Math.cos(yaw+a*sign),y=step(x,z,start.y,foot);
      if(y==null||used(e,x,z))continue;
      if(lunge&&Math.hypot(x-p.x,z-p.z)>len-stride*.2)continue;
      if(!n.pass&&peers.some(v=>{
        if(v===e||v.dead||!(Math.abs(v.y-e.y)<1.25))return false;
        if(Math.abs(x-v.x)>1||Math.abs(z-v.z)>1)return false;
        const d=Math.hypot(x-v.x,z-v.z);
        return d<(n.direct||lunge?.84:.71)&&d<Math.hypot(e.x-v.x,e.z-v.z);
      })){
        if(!n.direct&&!lunge){if((n.stall+=dt)>.45){n.pass=.54;n.stall=0}return}
        continue;
      }
      // Only an accepted stride replaces the stationary support. The
      // final limit is now relative to the selected step, not start.y.
      if(foot)foot.support=y+.32<foot.next?y:undefined;
      e.travel+=stride;e.x=x;e.z=z;e.y=y;n.stall=0;return;
    }
    if(lunge)return;
    if((n.stall+=dt)>.15){n.scan=n.retry=n.stall=0;n.path=[];n.job=null;n.safe=1.4;n.direct=false}
  }
  return {refresh,court,clear,carrierSight,arc,floor,follow,surface,step,open,blocked,within:inside,search};
}
