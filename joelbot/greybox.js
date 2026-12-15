'use strict';
// Splash Heights (Greybox) v2 · Basin Plaza crossing and Palm River slice.
// Seed coordinates are local (north is -z). The shell sits clear of both existing maps.
// Two pumps fill the gap in two stages. Floats ride the water. Stage one is visibly
// part-full but leaves the far bank out of reach; stage two lines the floats up.
function createGreybox(){
  const key='joelbot.greybox-v2.splash.v1',origin=320;
  const platforms=[];
  const clamp=t=>Math.max(0,Math.min(1,t));
  function bed(x,z,w,d,h,kind,thickness=h+8){
    const b={x:x+origin,z,w,d,h,kind,thickness,noClimb:true,demo:true};
    platforms.push(b);return b;
  }
  // Heights. The plaza walk is 8. Max controller reach is about 5.04 up (double jump,
  // dash, jump), so the bank lip at 9 is 6 above part-full floats and unreachable.
  const PLAZA=8,BANK=9,FLOAT=1.2;
  const LEVELS=[0,2.9,7.9]; // dry, pump 1, pump 2 water surface over the gap floor (0)
  // Round helpers. game.js's inBounds honours b.contains(x,z) for any platform, so the
  // plaza paving and pool edges follow their rendered footprints.
  const hyp=Math.hypot;
  function shaped(x,z,w,d,h,kind,contains,thickness){
    const b=bed(x,z,w,d,h,kind,thickness);b.contains=(X,Z)=>contains(X-origin,Z);return b;
  }
  // Basin Plaza: a ground-supported circle. Radius is a greybox hypothesis (90–100 across).
  // The north chord at z -22 is the unchanged gap seam with its recovery steps.
  const R=48,CX=0,CZ=8,SEAM=-22;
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
  // middle lane and two inactive stubs (visual only). x0 = apron west edge.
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
  const openings={south:(x,z)=>Math.abs(x)<7&&z>40,west:(x,z)=>x< -40&&Math.abs(z-1)<4,
    east:(x,z)=>x>40&&z>20&&z<30,
    wave:(x,z)=>x>0&&Math.atan2(z-CZ,x)>=angles[0]&&Math.atan2(z-CZ,x)<=angles.at(-1)};
  const berm=shaped(CX,CZ,2*R+12,2*R+12,20,'berm',(x,z)=>{
    if(inWall(x,z))return true;
    const s=hubSdf(x,z);
    return s>=0&&s<4&&x>=bay.back&&!inTunnel(x,z)&&!(z<SEAM&&Math.abs(x)<39)&&!Object.values(openings).some(f=>f(x,z));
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
  // v0.82: the drop-in is 1.6, more than one jump from the water. Two stepped exits (6.7 then 7.4, each an
  // ordinary jump, then up to the paving) keep every swimmer able to climb out; the beach is always open too.
  const poolSteps=[];
  {
    const o=pools.wave,edge=(x,from,to)=>{let z=from;while(Math.abs(z-to)>.02&&o.contains(x,z))z+=Math.sign(to-from)*.02;return z-Math.sign(to-from)*.02};
    // v0.84: the north (left) stairs are removed; the south (right) stairs and the beach remain.
    const zs=edge(40,10,20);
    o.steps=[[40,zs-1.5,4,3],[40,zs-.75,4,1.5]];
    o.steps.forEach(([x,z,w,d],i)=>poolSteps.push(bed(x,z,w,d,i%2?7.4:6.7,'poolStep',2)));
    // v0.84 safety rails along the poolside lip of the deep sections: north bank x 26..41 and south bank from
    // just past the stairs (x 43) to where the water meets the rear wall. Solid (1.5 high, no climb) on the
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
    poolSteps.reverse().forEach(b=>{platforms.splice(platforms.indexOf(b),1);platforms.unshift(b)});
  }
  const path=crest.map(at=>at(-.36)),[fx,fz]=path[6];
  const waterfall={x:fx,z:fz,w:path.slice(1).reduce((l,[x,z],i)=>l+hyp(x-path[i][0],z-path[i][1]),0),
    top:20,anchor:{x:wallLine[6][0],y:20,z:wallLine[6][1]},lip:20.4,path,wall:wallLine,impact:crest.map(at=>at(-1.5))};
  pools.wave.waterfall=waterfall;
  // Surfaces 0.1 below the paving: the same hop-out as full gap water onto the floats.
  const water2=(o,kind)=>({x:origin+o.cx,z:o.cz,w:o.w??2*o.r,d:o.d??2*o.r,h:4,surface:o.surface??PLAZA-.1,kind,contains:(X,Z)=>poolContains(o,X-origin,Z)});
  const runout=water2(pools.runout,'runout'),wave=water2(pools.wave,'wave');
  runout.floorAt=(X,Z)=>pools.runout.floorAt(X-origin);
  // v0.74: the wave pool's zero-entry shore uses the runout's shelving-floor walk-out (no step, no hop).
  wave.floorAt=(X,Z)=>pools.wave.depth(X-origin,Z);
  // v0.75 waves: a few soft parallel crests run from the straight deep head toward the shore on one
  // shared clock (the game's water clock), fading in off the head wall and dying out on the beach.
  // Game (shoreward drift) and view (crests, foam, rings) both read these, so they always agree.
  {
    const o=pools.wave,W=o.waves={speed:2.1,spacing:6,start:o.head-.6,end:o.waterU+.3,width:1.5};
    // v0.86: the hub waves, shore wash and waterfall only run once the cleared Canopy river is full and spilling; before
    // that the pool is swimmable flat water. o.gate.canopy is set when Canopy Court is built.
    o.gate={canopy:null};W.on=()=>o.gate.canopy?.open===true&&o.gate.canopy.fill>=1;
    W.count=Math.ceil((W.start-W.end)/W.spacing);
    W.length=W.spacing*W.count;
    // Longitudinal coordinate of crest k at time t, and its strength (0 at the head and at the shore, 1 between).
    W.crest=(k,t)=>{const u=((W.speed*t+k*W.spacing)%W.length+W.length)%W.length,x=W.start-u;
      const s=x<W.end?0:Math.min(1,(W.start-x)/2.2)*Math.min(1,(x-W.end)/3);return [x,s]};
    // v0.82: crest size tapers continuously from 1 at the back wall to .12 (small ripples) at the beach.
    W.amp=x=>{const q=clamp((W.start-x)/(W.start-W.end));return .12+.88*(1-q)**1.4};
    // Crest elevation above the still surface (view and rings share it).
    W.rise=(x,t)=>W.influence(x,t)*(.2+1.8*W.amp(x));
    // v0.83 shoreline wash. Every arriving crest hands off to a thin sheet that runs UP the real beach ramp
    // (the wetted edge leaves the waterline at o.waterU and climbs toward the shore), peaks, then drains back
    // DOWN to the waterline before the next crest. Phase 0 is a crest reaching W.end. The edge never goes
    // within 4 of the paving (u shore), so dry paving is never wetted. Game and view share this.
    W.runUp=4.6;W.upShare=.38;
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
    // wanders slowly, and its whole ring (radius .62) always stays inside the pool.
    W.rings=[[34,-4,0xff7aa8],[37,8,0xffd84a],[35,-13,0x2fd49c],[45,-3,0xf16d45],[53,-8,0x3fa9f5],[60,-5,0xffd84a]].map(([x,z,c],i)=>({x,z,color:c,seed:i*1.7}));
    W.ringR=.62;
    W.ringAt=(i,t)=>{const r=W.rings[i],sway=Math.sin(t*.37+r.seed),ru=o.along(r.x,r.z),surge=W.influence(ru,t)*(.4+.6*W.amp(ru)),rise=W.rise(ru,t);
      let x=r.x+o.waveDir[0]*.55*surge+.35*Math.sin(t*.23+r.seed*2),z=r.z+o.waveDir[1]*.55*surge+.45*sway;
      const ok=(x,z)=>[[0,0],[W.ringR,0],[-W.ringR,0],[0,W.ringR],[0,-W.ringR]].every(([a,b])=>poolContains(o,x+a,z+b));
      if(!ok(x,z)){x=r.x;z=r.z}
      return {x,z,y:o.surface+.05+.85*rise,tilt:.2*surge}};
  }
  // Open central fountain: a low round rim the controller steps onto, so the direct
  // route across the plaza is a straight line.
  const fountain=bed(CX,CZ,7,7,PLAZA+.8,'fountain',1.2);fountain.radius=3.5;
  // Arrival from the south, with the flume channel alongside behind a low parapet.
  const arrival=bed(0,66,14,28,PLAZA,'entry');
  bed(-7.6,66,1.2,28,9.2,'parapet');bed(-11,66,5.6,28,PLAZA,'channel');
  bed(-16,66,4.4,30,21,'wall');bed(10,66,6,30,21,'wall');bed(0,82,36,4,23,'wall');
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
  const floor=bed(0,-36.25,66,28.5,0,'gap');
  // The last gap is 1.5 so a single jump climbs the 1.0 lip at full water.
  const bank=bed(0,-68.25,66,35.5,BANK,'bank');
  // Recovery steps along the near edge, far from the bank. Flat tops only: one sits just
  // above the part-full waterline (3.0) and the plaza edge sits just above full water (8),
  // so a swimmer always has a hop-out. Each rise is an ordinary jump.
  const steps=[1.2,2.1,3,4.25,5.5,6.75].map((h,i)=>bed(15.3+2.6*i,-24,2.6,4,h,'step'));
  // The top step runs to the side wall so an overshoot can't drop into a corner.
  steps.push(bed(31.5,-24,3,4,PLAZA,'step'));
  // Gap side walls run north from the seam; the berm closes the plaza around them.
  bed(-36,-54,6,64,24,'wall');
  // v0.85: the east wall (x 33..39) carries the future gated exit passage at z -44 (y 20 floor): the wall is
  // split there, the passage floor and the locked door are built with the Canopy interior below.
  const eastWall=bed(36,-54,6,64,24,'wall');
  eastWall.contains=(X,Z)=>Math.abs(X-origin-36)<=3&&Math.abs(Z+54)<=32&&Math.abs(Z+44)>1.5;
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
  // Palm River route (topology from the redrawn hub map, not its scale): west under the
  // flume, north up a slope, onto the Palm River deck. A hill holds the flume tunnel.
  // The southern dock is beyond a full chained sprint/hover from either
  // parked car. Keep the checkpoint, gate and slide attached to the dock.
  const dockZ=0,dockX=-140;
  const palm={
    path:bed(-56,1,18,8,PLAZA,'path'),
    ramp:bed(-69,-6,8,22,12,'path'),
    deck:bed(-70,-27,20,20,12,'palm'),
    hill:bed(-54.5,-26,11,36,24,'hill'),
    pad:bed(dockX+4,dockZ+11,3.8,3,22,'slidepad',1)
  };
  palm.ramp.topAt=(x,z)=>PLAZA+4*clamp((-3-z)/12);
  // While the slide is dry a frame covers its start pad.
  palm.gate=bed(dockX+4,dockZ+11,4,3,25.5,'gate',3.5);
  // The old lower deck remains safe for older checkpoints. The pump is upstairs.
  // Extend the west bank and move the entire feed upstream together.
  const intake=-130,flatStart=intake+6.5,east=-100,span=east-intake,mid=(intake+east)/2;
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
    // v0.46: the rock's southern end (x -95..-84, z -18..-9) is lowered to trail grade as the
    // service nook (the gully is its floor). A 2-wide west wall stays and returns south to the
    // staff gate, and a 1-wide east lip stays, so the nook opens only south onto the approach.
    // Its remaining north part stands 22.5: from the ledge (16.4, a 4.4 climb from the landing) a
    // chain peaks near 21.4, which cleared the old 20 into the meadow once the gate made it backstage.
    rock:bed(-90,-31.5,14,27,22.5,'rock'),
    rockWest:bed(-96,-12.2,2,11.6,20,'rock'),
    rockEast:bed(-83.5,-13.5,1,9,20,'rock'),
    landing:bed(-70.1,-50,20.2,26,12,'palm'),
    // Low gully at trail height inside the switchback: a slip off the slope, rock or deck
    // lands back on walkable ground, not in the void. It stops short of the slide line.
    gully:bed(-89.75,-20,20.5,34,PLAZA,'trail'),
    parapet:bed(-86.5,5.4,27,.8,PLAZA+1.1,'parapet'),
    // Service chute bed (v0.31: deeper under the flat crossing) and the grates at each end:
    // the intake the rafts rise from and the run-off they leave by. The grates stand 6
    // above the rafts, past the 5.04 jump chain, so nobody walks along them to skip it.
    chuteBed:bed(mid,centerZ,span,3*pitch,6.5,'chuteBed'),
    grates:[bed(intake-1.7,centerZ,3.4,3*pitch,18,'grate'),bed(-98.3,centerZ,3.4,3*pitch,18,'grate')],
    // v0.31 raft-only outlet: a heavy housing over the chute's east end whose underside
    // sits 0.35 above the rafts. Joelbot's body is 1 tall walking, sliding or diving, so
    // its face stops him while the raft slips through beneath.
    housing:bed(-102,centerZ,4,3*pitch,18,'housing',18-12.35),
    // Railings along both banks beside the roller feed and the outlet, low enough to hop.
    railings:[[(intake+flatStart)/2,6.5],[-102,4]].flatMap(([x,w])=>[nearZ+.15,farZ-.15].map(z=>bed(x,z,w,.3,13,'railing',1)))
  };
  hillside.slope.topAt=(x,z)=>PLAZA+4*clamp((-3-z)/14);
  // Invisible ceiling where the trail passes under the slide, so a jump can't reach it.
  hillside.underSlide=bed(-77,1,4,8,12.6,'ceiling',2.2);hillside.underSlide.riverPart=true;hillside.underSlide.base=10.4;
  // One-way drops from the terrace to the old deck's landing: 5.6 then 4.4. The first is
  // past the 5.04 jump chain, so the lift stays the only way up.
  hillside.ledge=bed(-90.1,-59.5,19.8,9,16.4,'ledge');
  // The lift rises from the far bank's south edge to the terrace once the cable is plugged in.
  const lift=bed(-112,-47,4,4,12,'lift',1);Object.assign(lift,{low:12,high:22,goal:12,dwell:0,idle:0,armed:true});
  hillside.lift=lift;
  // v0.47 Palm River guest area and Staff Only route (Joel's revision of the v0.46 layout).
  // The meadow is split by a wall in line with the staff gate (z -6.2): south is the guest area
  // (steps up from the trail, a wide winding path, the slide stairs), north is staff only (the
  // raft-cable reel by the chute). Approach side: trail, slope foot, gully, nook, Palm deck and
  // the guest meadow. Every edge where a jump chain (5.04 up, ~35 across) from there could reach
  // staff ground is a no-climb wall above the chain; 18 also passes under the gondola (cabin ~21.5).
  const staff={open:false};
  // Blue: the staff gate across the slope's throat, the same height as the dividing wall it lines up with.
  staff.gate=bed(-103,-6.2,16,.4,18,'staffGate');
  staff.walls=[
    bed(-130.7,-6.2,39.4,.4,18,'fence'),    // dividing wall: guest meadow | staff meadow, in line with the gate
    bed(-150.2,-13.7,.4,15.4,18,'fence'),   // staff meadow's open west edge
    bed(-140.2,-21.2,20.4,.4,18,'fence'),   // and its open north edge to the near bank
    bed(-130.2,-24,.4,6,18,'fence'),        // near bank's west end, to the intake grate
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
      bed(-131.3,9.45,5.4,5.9,22,'stairs',th)
    ];
    staff.top=staff.stairs[5];
    staff.tower=[
      bed(-131.3,-3.2,6.2,.4,18,'wireFence'),   // north
      bed(-128.4,6.9,.4,11.8,18,'wireFence'),   // east, beside flight A and the landings
      bed(-131.1,12.6,6.2,.4,18,'wireFence'),   // south
      bed(-134.2,4.6,.4,16,18,'wireFence')      // west, under the pump deck's edge
    ];
    staff.stairGate=bed(-128.4,-1,.4,4,18,'stairGate');
  }
  // Purple: the service nook's short cable (its own supply, separate from the raft cable) and the
  // switch it powers. Plugging in only powers the switch; using the powered switch opens the gate.
  staff.reel={x:origin-86.4,y:PLAZA,z:-10.8};
  staff.socket={x:origin-93.6,y:PLAZA,z:-16.6};
  staff.switch={x:origin-90.2,y:PLAZA,z:-16.9,reject:0};
  // A solid base for the rocker housing, as slide-park.js gives its rockers.
  {const b=bed(-90.2,-16.9,1.94,1.94,PLAZA+2.42,'rocker',2.42);b.radius=.97;staff.rocker=b}
  staff.nook={x:origin-90,z:-12};
  // Chute (v0.31, ride-maintenance layout): rafts rise out of the west intake up an incline
  // of big metal rollers, float east through a flat, deeper transfer section (the only
  // crossing, bank to bank) and slip out under the low outlet housing. Three lanes run at
  // different speeds; the water itself runs faster. Rafts are only platforms on the flat.
  const chute={x0:intake,x1:east,z0:farZ,z1:nearZ,pitch,top:12,surface:11.55,span:span+3,
    feed:{x0:intake,x1:flatStart,low:7,high:10.6},flat:{x0:flatStart,x1:-104},outlet:{x0:-104,x1:-100,clear:12.35},
    lanes:[{z:centerZ+pitch,v:1.6,flow:4.4},{z:centerZ,v:1.1,flow:3.6},{z:centerZ-pitch,v:1.8,flow:4.8}],rafts:[],clock:0};
  // The cover slopes down towards the water, opposite the roller bed.
  // The metal deck is walkable from the open end. Only the bank sides have rails.
  chute.coverAt=x=>13.05+1.15*clamp((flatStart-x)/(flatStart-intake));
  const cover=chute.cover=bed((intake+flatStart)/2,centerZ,flatStart-intake,
    nearZ-farZ,chute.coverAt(intake),'rollerCover',chute.coverAt(intake)-chute.surface);
  cover.topAt=X=>chute.coverAt(X-origin);
  for(const r of hillside.railings)if(r.x-origin<flatStart){
    r.extraRail=.85;
    r.topAt=X=>cover.topAt(X)+r.extraRail;
    r.h=r.topAt(origin+intake);r.thickness=r.h-chute.top;
  }
  chute.dividers=[-1,1].map(side=>bed((flatStart+chute.outlet.x0)/2,
    centerZ+side*pitch/2,chute.outlet.x0-flatStart,.15,12.22,'railing',1.55));
  // Height of a raft's underside on the incline (the roller line).
  chute.ramp=x=>{const f=chute.feed;return f.low+(f.high-f.low)*clamp((x-f.x0)/(f.x1-f.x0))};
  chute.tilt=Math.atan2(chute.feed.high-chute.feed.low,chute.feed.x1-chute.feed.x0);
  const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
  // The mesh pivots at deck height. Offset the sloping deck so its
  // underside stays tangent to the rollers, then round both ends of the
  // path. Integrating the eased slope keeps pitch and rise in sync.
  const slope=Math.tan(chute.tilt),rollerRadius=.42;
  const roundedRamp=(x,width)=>{
    const t=clamp(x/width+.5);
    return x>=width/2?x:width*t*t*t*(1-t/2);
  };
  chute.lanes.forEach((lane,i)=>{
    // Keep the wait between rafts short even on the wider transfer stretch.
    for(const phase of [0,.25,.5,.75]){
      const raft=bed(0,lane.z,2.8,2.8,chute.top,'raft',1.4);
      raft.radius=raft.w/2;
      raft.lead=(raft.thickness+rollerRadius)*Math.tan(chute.tilt/2);
      raft.heave=raft.heaveSpeed=0;raft.loaded=false;
      // Apply the impact immediately, even if a rebound leaves the raft
      // before the next support tick. Avoid a second ordinary landing kick.
      raft.pound=()=>{raft.heaveSpeed=-6.6;raft.loaded=true};
      raft.lane=lane;raft.phase=(phase+i*.31)%1;chute.rafts.push(raft);
    }
  });
  chute.place=(dt=0,rider=null)=>chute.rafts.forEach(r=>{
    const u=(r.phase*chute.span+r.lane.v*chute.clock)%chute.span,local=chute.x0-1.5+u,f=chute.feed;
    r.x=origin+local;
    // Fade out vertical motion over the hull radius where the rollers
    // or outlet constrain the raft. The horizontal lane clock never changes.
    const width=1.2*r.radius,foot=local+r.lead-f.x0,crest=local+r.lead-f.x1;
    const afloat=crest-width/2;
    // Start damping early enough for the leading handles to clear the lintel.
    const free=ease(Math.min(afloat/(r.radius+r.lead-width/2),(chute.outlet.x0-local)/(r.radius+.5)));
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
      r.tilt=Math.atan(slope*(ease(foot/width+.5)-ease(crest/width+.5)));
    }else{
      r.h=chute.top+free*(wave+r.heave);
      r.tilt=0;
    }
    // Standable only once it is wholly off the rollers, and until it is under the housing.
    r.broken=local<chute.flat.x0+r.radius||local>chute.outlet.x0+r.w/2+.16;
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
    ()=>parkSave.save()
  );
  hillside.reeds=reeds;
  // A platform over the meadow, tied into a solid hillside at its south end.
  // Leave the reel at the open west edge and the patrol and trail clear below.
  // Low ground under the extended span leads back to the meadow. No
  // intermediate rooftops between the chute and the pump.
  hillside.grove=bed((dockX-10-114)/2,(dockZ+17-11)/2,-114-dockX+10,dockZ+28,12,'meadow');
  // v0.47: the 4-wide strip beside the guest steps, either side of them.
  bed(-112,-8.5,4,5,12,'meadow');bed(-112,11,4,12,12,'meadow');
  bed((dockX-10-124)/2,-16,-124-dockX+10,10,12,'meadow');
  const overlook=bed(dockX,dockZ+6.5,12,13,22,'terrace',1);
  Object.assign(overlook,{riverPart:true,base:21});
  bed(dockX,dockZ+15,12,4,22,'rock');
  const car=bed(-117.5,-46,5,6,22,'gondola',.5);
  Object.assign(car,{oneWay:true,goal:car.z,dwell:0,idle:0,armed:true});
  const station={seat:{x:origin-121.5,y:22,z:-53},pad:{x:car.x,z:-51,w:5,d:4,h:22},
    car,overlook,start:car.z,end:overlook.z-overlook.d/2-car.d/2,
    startX:car.x,endX:overlook.x+3.5,duration:4.5,rampTime:1.15};
  hillside.station=station;
  // A forgiving patrol on the broad meadow wing: no hunting. After a defeat it is back once
  // the player has left the area (game.js revives patrols more than 24 away).
  hillside.sentry={home:hillside.meadow,range:3.2,phase:.4,dx:2,lane:0};
  const works={site,hall:bed(58+site.dx,hallZ,14,10,PLAZA,'works'),shutter:shutters[0],entrance:corridor.entrance};
  bed(0,-89,78,6,28,'wall');
  // Floats: zig-zag pontoons, 3 apart (an ordinary single jump), level with the plaza at full water.
  const floats=[[-2,-28],[2,-37],[-2,-46]].map(([x,z])=>{
    const b=bed(x,z,6,6,FLOAT,'float',FLOAT);b.rest=FLOAT;return b;
  });
  const water={x:origin,z:floor.z,w:floor.w,d:floor.d,h:0,surface:0,kind:'gapWater'};
  // Pump 1 is the real Palm River pump; pump 2 (v0.58) is in Canopy Court and must be primed first.
  const valves=[{x:origin+dockX-3,y:22,z:dockZ+7,n:1,name:'Pump 1 · Palm River'},{x:origin+137,y:8,z:-76,n:2,name:'Pump 2 · Canopy Court'}];
  // Pump 1's feed: over the hill, down the gap's west wall, out of a spout.
  const feed={spout:{x:-32.4,y:6,z:-31}};
  // Turbine on the gap's east wall. Stage-one water turns it; it lifts the Filter Works shutter.
  const turbine={x:30.8,y:5,z:-33,r:4,spin:0}; // top above the plaza lip; stage-one water wets the lower paddles
  // Keep the last span tangent to the long axis of the splashdown pool.
  const route=[[dockX+4,palm.pad.z,22.12],[dockX+9,dockZ+16,21.6],[-126,dockZ+24,20.8],
    [-121,31,20],[-105,34,19],[-94,25,17.8],
    [-90,10,16.7],[-93,-2,16],[-85,-6,15.1],
    [-79,-5,12.8],[-77,1,11.95],[-75,8,11.1],[-69,12.6,10.8],
    [-60,14,10.4],[-56,14,9.55],[-51,14,8.65],[-48,14,8.04],[-46,14,runout.surface+.05]];
  const slide={...shortFlumePath(route.map(([x,z,y])=>[x+origin,z,y])),
    short:true,widthScale:.72,shellColor:0x009688,waterColor:0x42e2e3,
    speed:15,skimTime:1.95,ready:()=>d.pumps>=1,
    get ride(){return d.sliding?d.sliding.s/this.length:0}};
  // Two inactive flume-end stubs (v0.43) in the outer lanes of the same pool: the shared short-flume
  // sampler and mesh only, dry and capped. They carry no ride: no speed, pad or conduit, and ready()
  // is always false, so only the teal slide (palm.pad) can start a ride.
  const stubs=[bay.lanes[0],bay.lanes[2]].map(z=>({...shortFlumePath([[-52.4,z,9.1],[-51,z,8.9],[-49.5,z,8.7],[-47.8,z,8.5]].map(([x,zz,y])=>[x+origin,zz,y])),
    short:true,stub:true,widthScale:.55,shellColor:0xa9b0b5,ready:()=>false,lane:z}));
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

  const d={greybox:true,land:true,origin,bay,bayPaving,stubs,staff,platforms,floats,water,runout,wave,pools,berm,fountain,kids,reserves,bridge,npcLoop,openings,
    round:{x:CX,z:CZ,r:R,seam:SEAM},valves,flume,steps,bank,plaza,floor,mouths,shutters,corridor,recess,
    palm,works,feed,turbine,slide,transit:null,sliding:null,washing:null,zapping:null,zap:0,hillside,sentries:[hillside.sentry,...chuteWave.guards],
    levels:LEVELS,heights:{plaza:PLAZA,bank:BANK,float:FLOAT},posts:[],tokens:[],count:0,total:0,
    pumps:0,level:0,notice:0,message:'',reject:0};
  // The cable reel, outlet and rope reuse slide-park.js's attachSupply: the reel is its
  // powered bank (installed from the start), so E takes the cable straight away.
  // attachSupply reads park.bank once; d.bank stays the gap's far-bank platform.
  // v0.47: beside the chute, straight across the flat crossing from the lift outlet (same 0.65 slack).
  const reel={x:origin-116.5,y:12,z:-23.4};
  const outlet={x:origin-116.5,y:12,z:-43.4};
  const cableLength=Math.hypot(outlet.x-reel.x,outlet.z-reel.z)+.65;
  Object.assign(d,{cableFloor:12,cableLength,cablePosts:[],reel,bank:reel,outlet,
    installed:true,connected:false,rope:[],carrying:null,transfer:null,queuePlug:false,taut:false});
  d.battery={x:reel.x,y:12,z:reel.z};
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
  Object.assign(cell,{cableFloor:22,cableLength:4,cablePosts:[],bank:station.seat,outlet:station.seat,
    battery:{...reeds.pedestal},installed:false,connected:false,rope:[],slack:4,taut:false,
    // A dropped battery stays where Joelbot stands; game.js only allows E on the ground.
    district:{drop:p=>({x:p.x,y:p.y,z:p.z})}});
  attachSupply(cell);
  function batteryHome(){Object.assign(cell.battery,reeds.pedestal);d.toss=null}
  // The service nook's short cable reuses attachSupply a third time with its own reel, socket,
  // length, rope and plugged-in state. Only the hands (what Joelbot carries) and the on-screen
  // message are shared with d; d.plugFrom says which cable a held plug belongs to.
  const service=d.service=Object.create(d,{
    carrying:{get:()=>d.plugFrom==='staff'?d.carrying:null,set:v=>{d.carrying=v;d.plugFrom=v==='plug'?'staff':null}},
    notice:{get:()=>d.notice,set:v=>{d.notice=v}},
    message:{get:()=>d.message,set:v=>{d.message=v}}
  });
  Object.assign(service,{cableFloor:PLAZA,cableLength:Math.hypot(staff.socket.x-staff.reel.x,staff.socket.z-staff.reel.z)+1.4,cablePosts:[],
    bank:staff.reel,outlet:staff.socket,battery:{...staff.reel},installed:true,connected:false,rope:[],slack:0,taut:false,transfer:null,queuePlug:false,
    land:true,progress:[1]});
  attachSupply(service);
  d.plugFrom=null;
  function staffOpen(announce){
    staff.open=true;staff.gate.broken=true;
    if(announce){d.notice=3;d.message='Staff gate open · Backstage route to the meadow';globalThis.sound?.('heart');parkSave.save()}
  }
  function staffReset(){
    staff.open=false;staff.gate.broken=undefined;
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
      const was=service.connected;service.interact(p);
      if(service.connected&&!was){d.notice=3;d.message='Switch powered · Spin it to open the staff gate';parkSave.save()}
      return true;
    }
    if(d.carrying)return false;
    if(!service.connected&&Math.abs(p.y-PLAZA)<.65&&Math.hypot(p.x-staff.reel.x,p.z-staff.reel.z)<2.75){
      service.interact(p);
      if(d.carrying==='plug'){d.notice=2.2;d.message='Short cable · Plug it into the switch socket'}
      return true;
    }
    return false;
  }
  let stop='entry',available=true;
  const spawns={canopy:{x:origin+54,y:21.5,z:-43},coolant:{x:origin+133+site.dx,y:20,z:-10+site.dz},works:{x:works.hall.x,y:8,z:works.hall.z},entry:{x:origin,y:PLAZA,z:74},hub:{x:origin,y:PLAZA,z:20},palm:{x:origin-70,y:12,z:-24},meadow:{x:origin-106,y:12,z:-25},outlet:{x:origin-108,y:12,z:-40},overlook:{x:station.endX,y:22,z:dockZ+3},terrace:{x:origin-112,y:22,z:-60},bank:{x:origin,y:BANK,z:-60}};
  // Test starts seed the same state as a played checkpoint. Keep the real
  // checkpoint in memory as well, including when browser storage is disabled.
  let savedRun=null,testing=null;
  const connected={cable:true},seated={...connected,gondola:true};
  const pumped={...seated,pumps:1},trip={...pumped,repairs:{mask:63}};
  const restored={...pumped,repairs:{mask:63,cleared:true,online:true}};
  // [recovery stop, progress, optional local position, camera yaw]
  const starts={
    entrance:['entry',{}],plaza:['hub',{}],
    staff:['hub',{},[-87,8,1]],rafts:['meadow',{},[-116.5,12,-21.6]],
    lift:['outlet',connected,null,.52],pond:['terrace',connected],
    gondola:['terrace',seated,[-117.5,22,-52],Math.PI],
    pump:['overlook',seated,null,2.14],
    slide:['overlook',pumped,[-136,22,7],Math.PI],
    works:['works',pumped,null,-Math.PI/2],
    climb:['works',trip,site.point(134,8,15)],gallery:['coolant',trip,site.point(133,20,-10),Math.PI/2],
    guard:['coolant',trip,site.point(77,20,-11),Math.PI/2],
    control:['coolant',{...pumped,repairs:{mask:63,cleared:true}},site.point(62,20,0),-Math.PI/2],
    powered:['hub',restored,[16.5,8,41.8],Math.atan2(-3.05,-6.3)],
    canopy:['canopy',restored,null,Math.PI],
    floats:['hub',{...restored,pumps:2},[0,8,-17]],bank:['bank',{...restored,pumps:2}]
  };
  d.inPlaza=p=>inHub(p.x-origin,p.z)||inRecess(p.x-origin,p.z);
  d.aboard=(p,b)=>(b.contains?b.contains(p.x,p.z):b.radius?Math.hypot(p.x-b.x,p.z-b.z)<b.radius+.16:Math.abs(p.x-b.x)<b.w/2+.16&&Math.abs(p.z-b.z)<b.d/2+.16)&&
    Math.abs(p.y-(b.topAt?b.topAt(p.x,p.z):b.h))<.012&&p.vy===0;
  pumpGallery(d,bed);
  // The turbine turns only once stage-one water has actually reached it.
  Object.defineProperty(d,'turbineOn',{get:()=>d.pumps>=1&&d.level>=LEVELS[1]-.01});
  function settle(level){
    d.level=level;water.surface=level;
    for(const b of floats)b.h=Math.max(b.rest,level+.1);
    palm.gate.broken=d.pumps<1?undefined:true;
    if(staff.stairGate)staff.stairGate.broken=palm.gate.broken;
    works.shutter.broken=d.turbineOn?true:undefined;
  }
  // Preserve the final Canopy crossing. The intermediate lip still
  // stands above the best unassisted jump chain from the pontoons.
  d.target=()=>d.pumps===1&&works.online?(works.shot>3.25?LEVELS[1]:3.75):LEVELS[d.pumps];
  function snapshot(){return JSON.stringify({stop,repairs:works.snapshot(),pumps:d.pumps,cable:d.connected,gondola:cell.installed,pond:chuteWave.snapshot(),staffCable:service.connected,staffGate:staff.open,canopy:{open:canopy.open}})}
  const parkSave=d.parkSave={
    get testing(){return testing},
    skip(id){
      if(!Object.hasOwn(starts,id))return;
      if(!testing)savedRun=snapshot();
      testing=id;
      const [stop,state]=starts[id];
      this.load(JSON.stringify({stop,pumps:0,...state}));
    },
    resumeSave(){
      if(!testing)return;
      testing=null;this.load(savedRun);savedRun=null;
    },
    load(raw){
      if(raw===undefined)try{raw=localStorage.getItem(key)}catch{available=false;return}
      chuteWave.restore();
      works.restore();stop='entry';d.pumps=0;unplug();cell.installed=false;batteryHome();staffReset();canopyReset();
      // Earlier selector checkpoints stored a bare string.
      if(raw==='hub'||raw==='entry')stop=raw;
      else{
        let s;try{s=JSON.parse(raw)}catch{s=null}
        if(s&&spawns[s.stop]&&[0,1,2].includes(s.pumps)&&!(s.stop==='bank'&&s.pumps<2)){
          stop=s.stop;d.pumps=s.pumps;
          if(d.pumps)works.restore(s.repairs);
          else if(stop==='works')stop='hub';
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
          if(d.pumps>=2||s.canopy?.open===true){canopy.open=true;canopy.fill=1;canopy.culvert.jam=1}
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
      if(d.aboard(p,hillside.meadow)||d.aboard(p,hillside.near))this.mark('meadow');
      if(d.connected&&d.aboard(p,hillside.far))this.mark('outlet');
      if(d.connected&&d.aboard(p,hillside.terrace))this.mark('terrace');
      if(cell.installed&&d.aboard(p,overlook))this.mark('overlook');
      if(works.tripped&&d.aboard(p,works.deck))this.mark('coolant');
      if(d.turbineOn&&d.aboard(p,works.hall))this.mark('works');
      if(d.aboard(p,bank))this.mark('bank');
      if(works.online&&d.aboard(p,canopy.deck))this.mark('canopy');
    },
    get stop(){return stop},
    get label(){return {canopy:'Canopy Court',coolant:'Coolant gallery',works:'Filter Works',entry:'Greybox entrance',hub:'Greybox plaza',palm:'Greybox Palm River',meadow:'Greybox chute meadow',outlet:'Greybox chute far bank',overlook:'Greybox pump deck',terrace:'Greybox upper terrace',bank:'Greybox far bank'}[stop]+(available?'':' · Session only')}
  };
  // A cable in hand is never saved: a reset or reload reels it back in. A plugged-in
  // cable stays plugged.
  function unplug(){Object.assign(d,{connected:false,rope:[],carrying:null,transfer:null,queuePlug:false,taut:false})}
  function reelIn(){
    if(d.plugFrom==='staff'){d.carrying=null;d.plugFrom=null;if(!service.connected)service.rope=[]}
    if(d.carrying==='battery'||d.toss)batteryHome();
    if(!d.connected)unplug();else{d.carrying=d.transfer=null}
  }
  function parkLift(){
    car.x=stop==='overlook'?station.endX:station.startX;
    car.z=car.goal=stop==='overlook'?station.end:station.start;
    car.elapsed=car.dwell=car.idle=0;car.armed=true;car.passenger=false;
    lift.h=lift.goal=lift.low;lift.dwell=lift.idle=0;lift.armed=true}
  d.clear=()=>{canopyReset();chuteWave.restore();works.restore();stop='entry';d.pumps=0;unplug();cell.installed=false;batteryHome();staffReset();d.notice=d.zap=0;d.sliding=d.washing=d.zapping=d.transit=null;settle(0);parkLift();parkSave.save()};
  d.placeTestStart=p=>{
    const [,,position,yaw=0]=starts[testing];
    if(position){const [x,y,z]=position;Object.assign(p,{x:origin+x,y,z})}
    return yaw;
  };
  d.reset=function(p,active){
    works.release();chuteWave.settle();
    this.active=active;d.pumps=Math.min(d.pumps,2);settle(d.target());d.notice=d.zap=0;d.sliding=d.washing=d.zapping=d.transit=null;reelIn();parkLift();
    if(active)Object.assign(p,spawns[stop]);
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
    d.message=n===1?'Pump 1 on · Slide running · Gap part-filling':'Pump 2 on · Floats rising · Return via the tower';
    palm.gate.broken=true;staff.stairGate.broken=true;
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
      const seated=cell.installed;cell.interact(p);
      if(d.carrying==='battery'&&chuteWave.release())globalThis.sound?.('rail');
      if(cell.installed&&!seated){d.notice=3;d.message='Battery seated · Gondola powered';parkSave.save()}
      return;
    }
    const was=[d.carrying,d.connected,d.notice];
    supplyInteract(p);
    if(d.connected&&!was[1]){
      d.notice=3;d.message='Cable plugged in · Lift powered';parkSave.save();return;
    }
    if(d.carrying===was[0]&&d.connected===was[1]&&d.notice===was[2])useValve(p);
  };
  d.spin=p=>{if(!works.spin(p)&&!spinSwitch(p))useValve(p)};
  {
    const raftLimit=d.limitCable;
    d.limitCable=(p,dt)=>works.held?works.held.limitCable(p,dt):d.plugFrom==='staff'?service.limitCable(p,dt):raftLimit(p,dt);
  }
  const inside=(w,p)=>(w.contains?w.contains(p.x,p.z):Math.abs(p.x-w.x)<=w.w/2&&Math.abs(p.z-w.z)<=w.d/2)&&p.y>=w.h-.001;
  d.waterAt=p=>water.surface>.05&&inside(water,p)?water:inside(runout,p)?runout:inside(wave,p)?wave:inside(reeds.water,p)?reeds.water:null;
  // Let the current carry the player downstream before the reel takes up slack.
  const mix=(a,b,t)=>a+(b-a)*t;
  const ch=hillside.chute;
  function inChute(p){const x=p.x-origin;return x>ch.flat.x0&&x<ch.x1&&p.z>ch.z0&&p.z<ch.z1&&p.y<ch.top-.5&&
    !ch.rafts.some(r=>r.loaded&&!r.broken&&d.aboard(p,r))}
  function wash(p,dt){
    if(!d.washing){
      const x=p.x-origin,lane=ch.lanes.reduce((a,l)=>Math.abs(l.z-p.z)<Math.abs(a.z-p.z)?l:a);
      const tether=d.carrying==='plug';
      const drift=.68;
      const downstream=Math.min(ch.outlet.x0-.55,x+lane.flow*drift);
      const shore=ch.z1+1.9;
      const towardReel=(shore-p.z)/(reel.z-p.z);
      const land=tether?mix(downstream,reel.x-origin,towardReel):downstream;
      d.washing={x:p.x,y:p.y,z:p.z,t:0,tether,drift,duration:drift+.64,
        downstream:origin+downstream,land:origin+Math.min(ch.flat.x1-1.5,land),shore};
      globalThis.sound?.('splash');
    }
    const w=d.washing;
    w.t=Math.min(w.duration,w.t+dt);
    ch.clock+=dt;ch.place(dt);
    if(w.t<w.drift){
      p.x=mix(w.x,w.downstream,w.t/w.drift);
      p.y=mix(w.y,ch.surface-.32,ease(w.t/.2));
    }else{
      if(w.t-dt<w.drift&&w.tether)globalThis.sound?.('rail');
      const t=(w.t-w.drift)/(w.duration-w.drift);
      const pull=w.tether?1-(1-t)**3:ease(t);
      p.x=mix(w.downstream,w.land,pull);
      p.z=mix(w.z,w.shore,pull);
      p.y=mix(ch.surface-.32,ch.top,pull)+4*2.55*t*(1-t);
      p.face=Math.atan2(w.land-(w.downstream),w.shore-w.z);
    }
    if(w.tether){
      d.limitCable(p,dt);
      // Reel in the loose loops for the tug, then pay them out again on shore.
      const tension=ease((w.t-.38)/.3)*ease((w.duration-w.t)/.22);
      if(tension)for(let i=1;i<d.rope.length-1;i++){
        const n=d.rope[i],u=i/(d.rope.length-1);
        n.px=n.x=mix(n.x,mix(reel.x,p.x,u),tension);
        n.py=n.y=mix(n.y,mix(reel.y+.82,p.y+.8,u),tension);
        n.pz=n.z=mix(n.z,mix(reel.z,p.z,u),tension);
      }
    }
    if(w.t>=w.duration)d.washing=null;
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
    const b=cell.battery,h=reeds.pedestal,low=reeds.water.surface-.77;
    if(t.age<.18){
      b.y=mix(t.y,low,ease(t.age/.18));b.x=t.x;b.z=t.z;
    }else if(t.age<.52){
      b.x=t.x+.105*Math.sin(t.age*104);b.z=t.z+.08*Math.sin(t.age*86);
      b.y=low+.07*Math.sin(t.age*96);
    }else{
      const u=clamp((t.age-.52)/.82);
      b.x=mix(t.x,h.x,ease(u));b.z=mix(t.z,h.z,ease(u));
      b.y=mix(low,h.y,u)+4.7*4*u*(1-u);
      if(u===1)batteryHome();
    }
    d.zap=ease((t.age-.1)/.1)*ease((.82-t.age)/.36);
  }
  function zap(p,dt){
    if(!d.zapping){
      d.zapping={t:0,x:p.x,y:p.y,z:p.z,to:closestDry(p)};
      d.toss={x:p.x,y:p.y+.32,z:p.z,age:0};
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
  d.conduit=(p,dt)=>{
    const transport=works.transport(p,dt);
    if(transport)return transport;
    if(d.zapping||!d.sliding&&!d.washing&&d.active&&d.carrying==='battery'&&inReeds(p))return zap(p,dt);

    if(d.washing||!d.sliding&&d.active&&inChute(p))return wash(p,dt);
    if(!d.sliding){
      if(!(d.active&&d.pumps>=1&&d.aboard(p,palm.pad)))return false;
      // The original plunge owns demo.ride. Palm exposes its own ride to the same camera.
      globalThis.sound?.('skim');
      d.sliding={s:0,x:p.x,y:p.y,z:p.z};d.transit={slide:true,arrived:true,spill:true,age:5};
    }
    const r=d.sliding;
    const speed=slide.speed*(.42+.58*clamp(r.s/22));
    r.s=Math.min(slide.length,r.s+speed*dt);
    const at=slide.path(slide.ride);
    // Ease from the actual point of contact to the middle of the trough.
    const blend=clamp(r.s/3);
    const entry=1-blend*blend*(3-2*blend);
    const start=slide.track[0];
    p.x=at.x+(r.x-start.x)*entry;p.y=at.y+(r.y-start.y)*entry;p.z=at.z+(r.z-start.z)*entry;
    p.face=at.face;
    if(r.s>=slide.length){d.sliding=d.transit=null;return 'skim'}
    return true;
  };
  d.liftLock=()=>true;
  d.advance=(p,dt)=>{
    d.notice=Math.max(0,d.notice-dt);d.reject=Math.max(0,d.reject-dt);
    const goal=d.target(),wasOn=d.turbineOn;
    if(d.level!==goal){
      const next=d.level<goal?Math.min(goal,d.level+dt*(works.shot ? .38 : 1.6)):Math.max(goal,d.level-dt*1.6);
      const carried=floats.filter(b=>d.aboard(p,b));
      settle(next);
      for(const b of carried)p.y=b.h;
    }
    if(!wasOn&&d.turbineOn){
      d.notice=3;d.message='Turbine spinning · Filter Works open (east)';globalThis.sound?.('heart');
    }
    if(d.turbineOn)turbine.spin+=dt*1.8;
    if(d.turbineOn){
      works.advance(p,dt);
      if(works.moveLine(p,dt)==='crush')return 'crush';
    }
    chuteWave.tick(dt);
    tossBattery(dt);
    d.updateSupply(p,dt);
    if(service.connected)service.updateSupply(p,dt);
    staff.switch.reject=Math.max(0,staff.switch.reject-dt);
    // Rafts drift in their lanes; a rider moves with the raft under them.
    const raft=ch.rafts.find(r=>!r.broken&&d.aboard(p,r)),before=raft?.x;
    ch.clock+=dt;ch.place(dt,raft);
    // The outlet housing stops a rider at its face: the raft slips on beneath it and out
    // from under him, and the fall washes him back. A raft that just wrapped carries no one.
    if(raft){
      const step=raft.x-before,next=p.x+step-origin;
      if(!raft.broken)p.y=raft.h;
      if(Math.abs(step)<1&&next>ch.flat.x0+.4&&next<ch.outlet.x0-.5)p.x+=step;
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
        if(d.pumps>=2)return ['Pump 2 on · Back to the entry deck and down the apron to the hub lift',entry];
        if(C.fill>=1)return [Math.hypot(p.x-valves[1].x,p.z-valves[1].z)<2.4?'Spin · Pump 2':'River full · Cross the west arch to the island pavilion and spin Pump 2',valves[1]];
        if(C.open)return ['Culvert cleared · The river is filling…',C.culvert];
        // v0.87: both walking routes (A outer bank, B island) meet at the north junction; the guards hold the culvert.
        const left=C.guards.filter(e=>!e.cleared);
        if(!left.length)return ['Culvert clearing…',C.culvert];
        if(left.length===3&&d.aboard(p,C.deck))return ['Canopy Court · The river is dry · Bank path or island bridges to the north junction',junction];
        if(Math.hypot(p.x-junction.x,p.z-junction.z)>16&&p.y>C.levels.ground-.5)return ['Canopy Court · Head for the north junction and the choked culvert',junction];
        return ['PLACEHOLDER · Clear the culvert guards ('+(3-left.length)+'/3) · Shared by both routes',C.culvert];
      }
    }
    if(d.sliding)return ['Palm River · Splashdown ahead',null];
    const inGap=p.y<PLAZA-.5&&p.z< -22&&p.z> -50.5&&Math.abs(p.x-origin)<40;
    if(inGap){
      if(d.pumps===2)return ['Hop onto a float',floats[0]];
      const riding=floats.some(b=>d.aboard(p,b));
      const text=riding?'Floats too low · Back via the yellow steps':d.level>.05?'Swim to the yellow steps · Hop out':'Climb the yellow steps';
      return [text,{x:origin+20.5,z:-24}];
    }
    if(d.aboard(p,bank)||p.z< -50.5&&Math.abs(p.x-origin)<40)return ['Far bank · Aqueduct path is the next slice',null];
    const local=p.x-origin;
    // The new dry path reaches past the hall's west edge, still on the plaza side.
    const inApproach=p.x>works.shutter.x&&p.y<19&&(Math.abs(p.z-mouthZ)<5&&local<leg.x1||local>=leg.x0&&local<hallEdge&&p.z>=mouthZ&&p.z<hallZ+5);
    if(inApproach||local>=hallEdge&&p.y<19.5&&p.z>-1&&!inRecess(local,p.z))return works.hint(p);
    if(inside(runout,p)&&p.y<PLAZA-.2)return [p.y>6.5?'Wade up the shallows to the plaza':'Swim to the shallows · Wade out or hop out',null];
    if(inside(wave,p)&&p.y<wave.surface-.3)return ['Wave pool · Swim to the beach or hop out',null];
    // Lower Palm River ascent, west of the short path.
    const H=hillside,onRaft=ch.rafts.some(r=>!r.broken&&d.aboard(p,r));
    if(d.washing)return [d.washing.tether?'Cable reeling in · Hold on!':'Washed back to the start bank',null];
    if(d.aboard(p,car)&&!d.aboard(p,overlook)&&!d.aboard(p,H.terrace)){
      if(!cell.installed)return ['Gondola needs a battery · Return to the terrace',station.pad];
      if(car.z!==car.goal)return ['Gondola · Cross above the rafts',null];
      if(!car.armed)return car.z===station.end?['Step off toward Pump 1',valves[0]]:['Step off onto the terrace',station.pad];
      return ['Gondola · Stand to ride',null];
    }
    if(onRaft&&p.x-origin>ch.flat.x1-3.5)return ['Low clearance ahead · Hop off the raft',null];
    if(d.carrying==='battery'){
      if(Math.hypot(p.x-station.seat.x,p.z-station.seat.z)<2.6&&p.y>21.5)return ['E · Seat the battery',station.seat];
      return [(reeds.water.contains(p.x,p.z)||p.z< -65?'Keep it dry · Stones back to the terrace':'Carry the battery to the gondola')+' · Single jump while carrying',station.seat];
    }
    if(p.y>17&&p.z< -64.6&&local< -99){
      if(cell.installed)return ['Gondola powered · Back to the terrace',station.pad];
      if(Math.hypot(p.x-cell.battery.x,p.z-cell.battery.z)<1.96&&Math.abs(p.y-cell.battery.y)<.55)return ['E · Pick up the battery',cell.battery];
      return [p.y<21.9?'Reed pool · Swim or hop to the battery':'Reed pool · Hop the stones to the battery',cell.battery];
    }
    if(d.carrying==='plug'&&d.plugFrom!=='staff'){
      if(Math.hypot(p.x-d.outlet.x,p.z-d.outlet.z)<1.85)return ['E · Plug in the cable',d.outlet];
      if(d.taut)return ['Cable taut · Not that way',d.outlet];
      return [(onRaft?'Raft to raft · Lift outlet on the far bank':'Carry the cable across the flat section')+' · Single jump while carrying',d.outlet];
    }
    if(d.aboard(p,lift))return d.connected?['Lift · Hold still to ride',null]:['Lift needs power · Bring the cable across',d.reel];
    if(d.aboard(p,overlook)||local< -108&&p.y>=22&&p.z>dockZ-1){
      return d.pumps?['Slide running · Ride back to the plaza',palm.pad]:['Palm River · Spin the pump',valves[0]];
    }
    if(local< -96&&p.y>21.5){
      if(cell.installed)return car.z===station.start?['Gondola powered · Step aboard',car]:['Gondola returning · Wait at the edge',station.pad];
      if(Math.hypot(p.x-cell.battery.x,p.z-cell.battery.z)<1.96)return ['E · Pick up the battery',cell.battery];
      return [cell.battery.z< -64?'Gondola needs a battery · Reed pool to the south':'Gondola needs a battery · Bring it back',cell.battery];
    }
    // Guest meadow (south of the dividing wall): the slide stairs and, before them, the staff route.
    if(local< -108&&p.z>-6&&p.y>11.9&&p.y<18){
      if(d.pumps>=1)return ['Palm Slide stairs open · Up to the slide',staff.stairGate];
      return staff.open?['Slide stairs closed · Staff route up the slope',H.slope]:['Slide stairs closed · Staff Only route via the service nook',staff.nook];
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
      if(local< -84&&local> -96&&p.z< -8.5)return Math.hypot(p.x-staff.reel.x,p.z-staff.reel.z)<2.75?['E · Take the short cable',staff.reel]:['Service nook · Take the short cable',staff.reel];
      return ['Staff Only · Power the gate from the service nook',staff.nook];
    }
    if(local< -73&&p.y<12.5&&!d.aboard(p,palm.deck)&&!(p.z<ch.z0))return ['Palm River trail · Follow the hillside',p.z>-3?H.slope:H.meadow];
    if(local< -50&&p.y>11.9){
      return ['Back down the slope · Follow the trail west',{x:origin-69,z:1}];
    }
    if(d.pumps===0)return ['Dry gap · Pump 1 is west at Palm River',local< -50?H.slope:{x:origin-48,z:1}];
    if(d.pumps===1){
      if(!d.turbineOn)return ['Gap filling…',null];
      if(works.online)return d.pumps>=2?['Hub gap full · Cross on the floats',floats[0]]:['Hub lift powered · Ride up to Canopy Court',canopy.lift];
      return ['Part full · Floats too low · Filter Works open (east)',corridor.entrance]; // v0.72: the south-corridor mouth
    }
    return ['Floats up · Cross the gap',floats[0]];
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
  // v0.73 Canopy terrace: a low wall-backed shelf at the berm top (20) round the east rim, from the lift
  // (about 62°) to the Canopy opening (about -27°). The section follows Joel's sketch: the retaining wall
  // is the berm face (r 48); the shelf runs back to r 52, where a tall upper wall (20-28) stands; a
  // 3.5 lip is cantilevered over the plaza (to r 44.5) with a low rail. The slab is 1 thick, so the
  // Filter Works mouth, corridor and signs stay clear beneath it. An end cap past the lift keeps the
  // rest of the berm top out of reach. One low railed ramp (20 to 22) runs from the terrace's north
  // end to the existing tower; the old high span and its pylons are gone.
  const T0=-27,T1=66,deg=Math.PI/180,polar=(x,z)=>[Math.hypot(x-CX,z-CZ),Math.atan2(z-CZ,x-CX)/deg];
  const inLift=(x,z,m=0)=>Math.abs(x-lift2.x+origin)<2.5+m&&Math.abs(z-lift2.z)<2.5+m;
  const sector=(r0,r1,a0,a1)=>(x,z)=>{const [r,a]=polar(x,z);return r>=r0&&r<=r1&&a>=a0&&a<=a1};
  const box=[14,-18,66,71],bw=box[2]-box[0],bd=box[3]-box[1],bx=(box[0]+box[2])/2,bz=(box[1]+box[3])/2;
  // The rear sector starts beyond the Filter Works south wall (z 32).
  const backStart=29,backRadius=64;
  const onTerrace=sector(44.5,52,T0,T1),onBack=sector(52,backRadius,backStart,T1);
  // v0.74 ORANGE: a round landing bulges out over the plaza at the lift (same height, lift unchanged).
  const landing=canopy.landing={x:CX+41.5*Math.cos(58*deg),z:CZ+41.5*Math.sin(58*deg),r:6.5};
  const inLanding=(x,z,m=0)=>Math.hypot(x-landing.x,z-landing.z)<=landing.r+m;
  canopy.terrace=shaped(bx,bz,bw,bd,PLAZA+12,'terrace',(x,z)=>(onTerrace(x,z)||onBack(x,z)||inLanding(x,z))&&!inLift(x,z),1);
  Object.assign(canopy.terrace,{r0:44.5,r1:52,backStart,backRadius,a0:T0,a1:T1,lip:48,cx:CX,cz:CZ});
  const lipRail=sector(44.5,44.75,T0,T1);
  // Retain the lift and deck height. Open the outside edge above the water.
  const railSpan=canopy.span={start:T0,end:14};
  const outerRail=sector(51.75,52,railSpan.start,railSpan.end);
  const landingRail=(x,z)=>{const d=Math.hypot(x-landing.x,z-landing.z);return d>=landing.r-.25&&d<=landing.r&&Math.hypot(x-CX,z-CZ)<44.6};
  canopy.terraceRail=shaped(bx,bz,bw,bd,PLAZA+13.2,'bridgeRail',(x,z)=>(outerRail(x,z)||lipRail(x,z)&&!inLanding(x,z,-.05)||landingRail(x,z))&&!inLift(x,z,.3),1.4);
  canopy.terraceRail.noClimb=true;canopy.rails.push(canopy.terraceRail);
  // Share the wall sectors with the renderer, including the two radial returns.
  function terraceWall(r0,r1,a0,a1,base=20){
    const wall=shaped(bx,bz,bw,bd,28,'terraceWall',sector(r0,r1,a0,a1),28-base);
    return Object.assign(wall,{r0,r1,a0,a1,base,camera:true});
  }
  canopy.upperWall=terraceWall(52,53,railSpan.end,backStart);
  canopy.endCap=terraceWall(48,backRadius+1,T1,T1+4,8);
  canopy.wallsAbove=[canopy.upperWall,terraceWall(53,backRadius+1,backStart-1.5,backStart),
    terraceWall(backRadius,backRadius+1,backStart,T1),canopy.endCap];
  // Carry the full width of the terrace tangent to the retaining wall
  // (x 33..39, z <= -22). Only the opening on the far side turns uphill.
  // The y24 wall top would be a walkable bypass of Pump 2 from this
  // landing. Continue the solid retaining face above jump reach here.
  bed(36,-35,6,26,34,'wall',10);
  // v0.87 (Canopy Court V2): the high ramp and the tower are gone. The terrace flat opens north onto a broad graded
  // apron (20 at the flat, 21.6 at the entry deck) that is part of the court landform. Lift and terrace unchanged.
  const join=r=>[CX+r*Math.cos(T0*deg),CZ+r*Math.sin(T0*deg)];
  const outline=[join(44.5),[35,-22],[39,-22],[39,-25],[44,-25],[44,-20.05],join(52)];
  const flat=shaped(41,-19,13,15,20,'hubBridge',(x,z)=>inPoly(outline,x,z),1);
  flat.outline=outline;flat.guards=[];
  // Low guards on the two exposed sides (the plaza side and the pool recess side). The court and wall back the rest.
  for(const i of [0,5]){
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
  const LV=canopy.levels={lip:FALL.top,ground:21.4,bed:18.9,water:20.7,sheen:18.98,apron:19.9,deck:21.5,lagoonBed:19.7,shelf:5.5};
  const smoothT=t=>t*t*(3-2*t);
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
    [52,-132,'rim'],[47,-126,'rim'],[47,-86,'rim'],[38.9,-86,'rim'],[38.9,-48,'open'],[38.9,-25,'open'],[44,-25,'open']];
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
  function lagoonEdge(x,z,c){
    if(x<185||x>231||z< -93||z> -34)return 1e9;
    const dist=Math.min(6,shoreDistance(c).d);
    return inPoly(LAG.shore,x,z)?-dist:dist;
  }
  // Lagoon: calm and shallow (about 1 deep at the middle), shelving gently all round so anyone can walk out.
  const lagProf=q=>q<.45?LV.lagoonBed:q<1?LV.lagoonBed+(LV.ground-LV.lagoonBed)*smoothT((q-.45)/.55):LV.ground;
  // South-west entry zone: the terrace flat (20) rises east to the entry deck (21.6), blended into the bank.
  const entryH=x=>20+(LV.deck-20)*smoothT(clamp((x-44)/7));
  function terrainExact(x,z,c){
    const L=fL(c),S=fS(c),I=fI(c),Q=fO(c),eG=lagoonEdge(x,z,c);
    const eL=L.d-(L.f+LV.shelf),eS=S.d-(S.f+LV.shelf),eI=I.d-(I.f+LV.shelf),eQ=Q.d-(Q.f+LV.shelf);
    const e=Math.min(eL,eS,eI,eQ,eG);
    let h,chan=0,flow=L;
    if(e<0){
      h=Math.min(prof(L.d,L.f),prof(S.d,S.f),prof(I.d,I.f),prof(Q.d,Q.f),lagProf(1+eG/6));
      if(e===eL)chan=1;else if(e===eS){chan=2;flow=S}else if(e===eG)chan=5;else if(e===eI){chan=6;flow=I}else{chan=7;flow=Q}
    }else{const island=inPoly(LOOP,x,z);h=LV.ground+(island?2.6*smoothT(clamp((e-1)/10)):1.1*smoothT(clamp((e-1)/9)))}
    if(e>=0&&x<58&&z>-58){const w=clamp((z+58)/8)*clamp((58-x)/6);if(w>0)h+=(entryH(x)-h)*w}
    for(const p of PADS){const ox=Math.max(p.x0-x,0,x-p.x1),oz=Math.max(p.z0-z,0,z-p.z1),dist=p.outline?(ox>3||oz>3?Infinity:inPoly(p.outline,x,z)?0:deckDistance(c).d):Math.hypot(ox,oz);
      const w=1-clamp(dist/p.blend);if(w>0&&e>=0)h+=(p.h-h)*smoothT(w)}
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
  // ---- Culvert and the shared placeholder encounter. All three guards hold the culvert approach (the one place A
  // and B both lead), so either route reaches the same clear; nothing waits on a route the player skipped.
  canopy.culvert={x:origin+118,z:-126.6,y:LV.bed,r:3.2,jam:0};
  canopy.boss={x:origin+118,z:-121,r:6.5};  // clearance reserved for the later Canopy boss (the culvert basin)
  canopy.worksReserve={x0:74,x1:150,z0:site.dz+34,z1:site.dz+59};  // Filter Works' 76 × 25 future boss space, on the south side to keep the north strip clear
  const home=(x,z,w,dd)=>({x:origin+x,z,w,d:dd,h:LV.bed});
  canopy.beats=[{x:origin+LOOP[15][0],z:LOOP[15][1],name:'west reach'},{x:origin+canopy.junction[0],z:canopy.junction[1],name:'north junction'},
    {x:origin+canopy.culvertApproach[0],z:canopy.culvertApproach[1],name:'culvert approach'},{x:origin+118,z:-119,name:'culvert'}];
  canopy.guards=[{home:home(115.5,-117,3,4),range:1.6,phase:0,dx:0,lane:0},{home:home(120.5,-115.5,3,3),range:1.4,phase:1,kind:'spring',dx:0,lane:0},
    {home:home(118,-121.5,7,6),range:1.8,phase:.5,hunts:true,dx:0,lane:0}];
  canopy.encounter=patrolEntrance({x:origin+118,y:LV.bed,z:-126},canopy.guards,()=>parkSave.save());
  canopy.encounter.shared='All three culvert guards (shared by routes A and B) must be down for the clear';
  d.sentries.push(...canopy.guards);
  // Log jam in the source bed below the culvert (visible with the pipe's jam); the flood washes it out.
  canopy.debris=[bed(118,-104.5,5.4,1.3,LV.bed+1.05,'canopyLog',1.5),bed(116.5,-102.6,3,1.2,LV.bed+.7,'canopyLog',1.2)];
  // A few separated low puddles on the exposed bed before the clear (view only: no water object, no current).
  canopy.puddles=[[2,.5,1.6],[5,.4,1.3],[9,.6,1.8],[14,.3,1.4],[18,.7,1.5],[22,.4,1.3]].map(([s,t,r])=>{const k=Math.round((s+t)*LPER)%LOOP.length;return {x:LOOP[k][0]+.6,z:LOOP[k][1]-.4,r}});
  // River water object: physically present only once the jam is cleared (fill > 0); rises from the dry bed.
  canopy.river=canopy.basin={x:origin+(PL.x0+PL.x1)/2,z:(PL.z0+PL.z1)/2,w:PL.x1-PL.x0,d:PL.z1-PL.z0,h:LV.bed-.4,surface:LV.sheen,kind:'canopyBasin',contains:(X,Z)=>wet(X-origin,Z),floorAt:(X,Z)=>groundAt(X-origin,Z)};
  // Current: the loop and source for swimmers and waders; a gentle .35 into the inlet, .6 down the outlet back to the
  // loop (nothing gets stranded); the lagoon and apron are calm.
  canopy.flow=(X,Z,y)=>{
    if(canopy.fill<=0)return null;const x=X-origin;if(!wet(x,Z)||y>canopy.river.surface+.05)return null;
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
    if(kind==='rim'){const piece=shaped(cx,cz,w,dd,RIM,'canopyRim',(x,z)=>edgeNear(a,b,x,z)<.3,RIM-10);Object.assign(piece,{a,b});canopy.rim.push(piece);return}
    let lo=1e9,hi=-1e9;for(let t=0;t<=1;t+=.05){const g=groundAt(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);lo=Math.min(lo,g);hi=Math.max(hi,g)}
    const piece=shaped(cx,cz,w,dd,hi+1.3,'bridgeRail',(x,z)=>edgeNear(a,b,x,z)<.22,hi+1.3-lo+2);
    piece.topAt=(X,Z)=>groundAt(X-origin,Z)+1.3;Object.assign(piece,{a,b,lowRim:true,noClimb:true});canopy.rails.push(piece);canopy.edgeRails.push(piece)});
  // Culvert headwall: the north rim notch behind the pipe.
  canopy.rim.push(Object.assign(bed(118,-128.2,16,.6,RIM,'canopyRim',RIM-10),{a:[110,-128],b:[126,-128]}));
  // The brown wall's lower top (24) is within a jump of the low west walk: keep it out of reach north of the passage.
  canopy.rim.push(Object.assign(bed(39.4,-67,.4,38,RIM,'canopyRim',RIM-14),{a:[39.2,-86],b:[39.2,-48]}));
  canopy.southRail=canopy.edgeRails[0];
  // FUTURE GATED EXIT (Joel's 10:54 markup) at the same brown-wall location: the low west walk (y 20) leads straight
  // to the locked door; passage and railed landing stub at y 20 unchanged.
  canopy.exit={trail:{a:[44,-44],b:[39.5,-44],half:1.5,h0:20,h1:20,L:4.5,topAt:()=>20},
    floor:bed(36,-44,6,3,20,'wall',28),
    door:bed(38.6,-44,.8,3,24,'returnGate',4),
    stub:bed(31.2,-44,3.6,3.4,20,'canopyBridge',2),label:'FUTURE EXIT'};
  canopy.exit.door.exitDoor=true;
  const landingRails=canopy.rails.length;
  for(const side of [-1,1])canopy.rails.push(bed(31.2,-44+side*1.85,3.6,.2,21.2,'bridgeRail',1.4));
  canopy.rails.push(bed(29.5,-44,.2,3.4,21.2,'bridgeRail',1.4));
  canopy.rails.forEach(r=>r.noClimb=true);
  // The court-side door still opens on clear. The gap-side shutter and
  // landing use the Pump 2 flag, so the locked exit cannot serve as a step.
  canopy.returnGate=bed(33.2,-44,.4,3,34,'returnGate',14);
  // Return the existing solid passage wall above the recovery stairs. A
  // late second jump can otherwise clear the entire gap around its corner.
  bed(30,-22.6,6,1.2,34,'wall',16);
  const exitLanding=[canopy.exit.stub,...canopy.rails.slice(landingRails)];
  // Pump 2 stands on the island pavilion pad (4).
  {const [px,pz]=padC('pavilion');Object.assign(valves[1],{x:origin+px,y:groundAt(px,pz),z:pz});canopy.pavilion={x:origin+px,z:pz,w:10,d:8,h:valves[1].y}}
  // First-match order: spans, grate, debris and screens are tested before the landform beneath them.
  for(const b of [...canopy.hedges,canopy.grate,...canopy.debris,...allPieces,pier].reverse()){platforms.splice(platforms.indexOf(b),1);platforms.unshift(b)}
  function canopyReset(){canopy.open=false;canopy.fill=0;canopy.culvert.jam=0;canopy.encounter.restore();canopySettle()}
  function canopySettle(){
    const B=canopy.river;B.surface=LV.sheen+(LV.water-LV.sheen)*canopy.fill;
    if(canopy.open&&canopy.guards.some(e=>!e.cleared))canopy.encounter.restore(null,true);
    for(const b of canopy.debris)b.broken=canopy.open?true:undefined;
    canopy.exit.door.broken=canopy.open?true:undefined;
    canopy.returnGate.broken=d.pumps>=2?true:undefined;
    for(const b of exitLanding)b.broken=!canopy.returnGate.broken;
  }
  // Provisional victory: the guards are down, the jam bursts, the river fills, then spills to the hub fall.
  function canopyClear(){
    canopy.open=true;canopy.culvert.jam=.001;d.notice=3.4;d.message='PLACEHOLDER clear · The jam bursts · The river is filling';globalThis.sound?.('heart');parkSave.save();
  }
  function canopyTick(p,dt){
    canopy.encounter.tick(dt);
    if(!canopy.open&&canopy.guards.every(e=>e.cleared))canopyClear();
    if(canopy.culvert.jam>0&&canopy.culvert.jam<1)canopy.culvert.jam=Math.min(1,canopy.culvert.jam+dt/1.6);
    if(canopy.open&&canopy.fill<1){
      // The fill starts once the logs are out of the pipe.
      if(canopy.culvert.jam>=.6)canopy.fill=Math.min(1,canopy.fill+dt/7);canopySettle();
      if(canopy.fill===1){d.notice=3.2;d.message='River full · It spills to the hub waterfall · Pump 2 is ready';globalThis.sound?.('heart');parkSave.save()}
    }else canopySettle();
  }
  {
    const baseWater=d.waterAt,inBasin=p=>canopy.fill>0&&canopy.river.contains(p.x,p.z)&&p.y>=canopy.river.h-.001;
    d.waterAt=p=>inBasin(p)?canopy.river:baseWater(p);
  }
  {
    const baseReset=d.reset;
    d.reset=function(p,active){baseReset.call(this,p,active);canopySettle();lift2.h=lift2.goal=lift2.low;lift2.dwell=lift2.idle=0;lift2.armed=true};
  }
  settle(0);canopySettle();
  return d;
}

// The level supplies the mouth, patrol routes and entrance timings. Allocate
// each enemy once so reloads and retries cannot add a second wave.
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
      if(released)return false;
      released=true;clock=0;save();return true;
    },
    tick(dt){
      if(!released||!Number.isFinite(clock))return;
      clock+=dt;
      for(const e of guards){
        if(!e.delay||e.cleared||!e.dead||clock<e.delay)continue;
        e.dead=false;e.entering=true;e.path=e.phase;e.travel=0;e.generation=(e.generation||0)+1;
        globalThis.sound?.('jet');
      }
    },
    // The patrol is already posed at its first step. Blend it out of the
    // chute to that exact spot, then let normal movement take over.
    launch(e){
      const u=Math.min(1,(clock-e.delay)/e.duration);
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
  block(58,1,14,6,19.5);block(58,17,14,6,25);
  block(104,9,78,10,8,'works');
  block(104,22,78,16,8,'works');block(104,-1,78,10,8,'works');
  block(104,31,82,2,33);
  block(104,-23,82,2,33);block(59,-23,12,2,33);
  block(54,-9,2,26,32);block(64,22,2,16,29);block(64,1,2,6,19.5);
  w.deck=block(99,-14,88,16,20,'pumpDeck');
  block(69.5,-1,9,10,20,'pumpDeck');
  block(60,-1,10,10,20,'pumpDeck');
  // A glass-walled control cabin looks down the line. Its south door
  // opens over the original entry hall for a short one-way drop.
  glass(74,-1,1,10);glass(69,4,10,1);glass(56,4,2,1);
  w.exit=gate(60.5,4,7,1);
  block(69.5,-6,10,1,31);block(57,-6,4,1,31);
  w.control=gate(61.75,-6,5.5,1);
  block(74,-18,1,8,31);block(74,-7,1,2,31);
  w.arena=gate(74,-11,1,6);
  w.tank=block(80,-17.5,7,7,28,'tank');
  w.switch=block(70,-2,2.6,1.65,23.5,'rocker',20);
  w.switch.reject=0;
  pressureLine(w,d,block);
  w.guard={home:{x:O+64,z:dz-15,h:20,w:12,d:10},phase:.4,range:3,hunts:true};
  d.sentries.push(w.guard);
  w.units=Array.from({length:6},(_,i)=>{
    const x=87+8*i;
    block(x,0,4.6,7,10.75,'motor',8);
    block(x,-3.5,2,2,19.9,'feedTube',8);
    block(x,-18,5,6,24,'cooler',20);
    const bank={x:O+x,y:8,z:dz+15},outlet={x:O+x,y:8,z:dz+5.4};
    for(const a of [bank,outlet])block(x,a.z-dz,1.54,1.32,9.18,'terminal',8);
    const unit={x,id:i+1,bank,outlet,cableLength:11,cableFloor:8,cablePosts:[],
      battery:{...bank},installed:true,land:true,rope:[],transfer:null,
      get carrying(){return w.held===unit?d.carrying:null},
      set carrying(value){w.held=value?unit:null;d.carrying=value;d.plugFrom=value?'pump':null},
      set message(value){d.message=value},set notice(value){d.notice=value}};
    attachSupply(unit);
    return unit;
  });
  const count=()=>w.units.filter(u=>u.connected).length;
  function sync(){
    w.arena.broken=w.tripped;
    w.control.broken=w.cleared;w.exit.broken=w.online&&!w.shot;
    w.guard.cleared=w.cleared;
    for(const u of w.units)u.running=u.connected&&(!w.tripped||w.online);
  }
  w.release=()=>{
    if(w.held){w.held.rope=[];w.held.carrying=null}
    w.resetLine();w.shot=w.fault=0;w.fill=w.online?1:0;sync();
  };
  w.snapshot=()=>({mask:w.units.reduce((m,u,i)=>m|(Number(u.connected)<<i),0),cleared:w.cleared,online:w.online});
  w.restore=save=>{
    const legacy=save?.pressure&&save.fuse;
    const mask=legacy?63:Number.isInteger(save?.mask)?save.mask:0;
    for(const [i,u] of w.units.entries()){
      u.connected=i%2===0||!!(mask&(1<<i));u.rope=[];u.taut=false;
      if(u.connected)u.restoreCable();
    }
    w.tripped=count()===6;
    w.cleared=w.tripped&&(!!legacy||save?.cleared===true);
    w.online=w.cleared&&(!!legacy||save?.online===true);
    w.guard.dead=w.cleared;w.switch.reject=0;w.release();
  };
  w.restore();
  w.interact=p=>{
    if(!d.turbineOn||w.tripped||d.carrying&&!w.held)return false;
    if(w.held&&Math.abs(p.y-8)>.65){
      w.held.rope=[];w.held.carrying=null;return true;
    }
    const u=w.held||w.units.find(a=>!a.connected&&Math.hypot(p.x-a.bank.x,p.z-a.bank.z)<2.75);
    if(!u)return false;
    u.interact(p);
    if(u.connected){
      if(count()===6){
        w.tripped=true;w.fault=1.45;
        notice('Overload! Coolant empty · Ride the pistons','overload');
      }else notice('Pump '+u.id+' online · '+count()+' / 6');
      sync();d.parkSave.save();
    }
    return true;
  };
  w.guard.onDefeat=()=>{
    if(!w.tripped||!d.turbineOn)return;
    w.cleared=true;sync();d.parkSave.save();notice('Control room unlocked');
  };
  w.spin=p=>{
    if(Math.abs(p.y-20)>1.5||Math.hypot(p.x-w.switch.x,p.z-w.switch.z)>3.1)return false;
    if(!w.cleared||!d.turbineOn){w.switch.reject=.46;return true}
    if(!w.online){
      w.online=true;w.shot=5.6;w.fill=0;
      d.notice=0;d.parkSave.save();globalThis.sound?.('boost');
    }
    return true;
  };
  w.advance=(p,dt)=>{
    w.fault=Math.max(0,w.fault-dt);w.switch.reject=Math.max(0,w.switch.reject-dt);
    if(w.shot>0){
      w.shot=Math.max(0,w.shot-dt);w.fill=Math.min(1,(5.6-w.shot)/1.65);
      if(w.fill===1&&!w.units[0].running){sync();globalThis.sound?.('boost')}
      if(!w.shot){sync();notice('Pumps running · Take the green exit to Basin Plaza')}
    }
  };
  w.hint=p=>{
    if(!d.turbineOn)return ['Restore Palm River first',w.shutter];
    if(w.online)return [p.y>17?'Pumps running · Green exit':'Return to Basin Plaza',p.y>17?w.exit:p.x>w.hall.x+7?w.hall:w.entrance];
    if(w.held)return ['E · Connect pump '+w.held.id,w.held.outlet];
    if(!w.tripped){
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
    if(p.x>O+74)return ['Follow the coolant line to the tank',w.arena];
    return w.cleared?['Spin the coolant switch',w.switch]:['Clear the guard to unlock control',w.guard.home];
  };
}

// Maintenance line. The low and high dwells leave time to board and
// dismount. The striped heads close quickly after a lit warning.
function pressureLine(w,d,block){
  const {dx,dz}=w.site,O=d.origin+dx;
  block(153,12,20,36,8,'works');
  block(153,31,20,2,33);block(164,12,2,40,33);
  block(153,-7,20,2,33);block(144,-15,2,14,33);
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
