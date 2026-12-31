import {tightStaticFrustum} from './works-occlusion.js?v=0.1494.0-dev';
import {ROCK,stoneSkin,bakeStone,rockPart} from './splash-sandstone.js?v=0.1513.0-dev';
import {pavingUV} from './sandstone-paving.js?v=0.655.0-dev';
import {wheelEastRock} from './wheel-east-rock.js?v=0.1513.0-dev';
import * as T from './vendor/three.module.min.js';
import {outletFaces,partOutletFronds} from './gap-outlet-collar.js?v=0.1517.0-dev';
import {indexStaticStone,indexSmallFixed} from './exact-static-index.js?v=0.1610.0-dev';
import {group,part,box,rod,bake} from './models.js?v=0.1610.0-dev';

function matte(g){
  const m=bake(g);
  m.material.shininess=9;
  m.material.specular.setHex(0x131313);
  return m;
}

// A square-cut rail follows each inclined bay. Keep the pickets plumb.
function ironwork(parent,exit){
  const fixed=group(parent), hinge=group(parent,...exit.pivot);
  const iron=0x191b21,post=0x28292c,cap=0x464549,H=exit.height,leafH=exit.door.thickness;
  function bay(g,a,b,leaf=false,H=exit.height){
    const [x,z,y]=a,dx=b[0]-x,dy=b[2]-y,dz=b[1]-z,L=Math.hypot(dx,dz);
    const yaw=Math.atan2(dx,dz),slope=-Math.atan2(dy,L);
    const bar=(t,h,w,d,v,c)=>{const m=box(g,c,x+t*dx,y+dy*t+v,z+t*dz,w,h,d);m.rotation.y=yaw;return m};
    const span=Math.hypot(L,dy),n=Math.round(L/.198);
    for(const v of [.17,H-.075])bar(.5,.14,.125,span,v,post).rotation.set(slope,yaw,0,'YXZ');
    for(let i=1;i<n;i++)bar(i/n,H-.30,.066,.058,H/2+.045,iron);
    if(leaf)for(const t of [.022,.978])bar(t,H-.10,.16,.14,H/2+.05,post);
  }
  for(const run of exit.pickets){
    run.forEach(([x,z,y],i)=>{
      const jamb=Math.abs(z+44)<2;
      const w=jamb ? .34 : .255;
      box(fixed,post,x,y+H/2,z,w,H+.16,w);
      box(fixed,cap,x,y+.06,z,w+.18,.13,w+.16);
      box(fixed,iron,x,y+.21,z,w+.07,.22,w+.07);
      box(fixed,cap,x,y+H+.085,z,w+.14,.105,w+.14);
      box(fixed,post,x,y+H+.17,z,w+.05,.08,w+.05);
      if(i)bay(fixed,run[i-1],run[i]);
    });
  }
  // Light projecting sill on both sides of the hinge, kept below walking height.
  for(const run of exit.pickets)for(let i=1;i<run.length;i++){
    const [x,z,y]=run[i-1],[u,v,h]=run[i],dx=u-x,dz=v-z;
    const block=box(fixed,0xc58b5e,(x+u)/2-.15,(y+h)/2-.084,(z+v)/2,.64,.22,Math.hypot(dx,dz,h-y)+.07);
    block.rotation.set(Math.atan2(y-h,Math.hypot(dx,dz)),Math.atan2(dx,dz),0,'YXZ');
  }
  const L=exit.door.d;
  bay(hinge,[0,.018,0],[0,L-.018,0],true,leafH);
  const [x,y,z]=exit.pivot;
  bay(fixed,[x,z,y+leafH],[x,z+L,y+leafH],false,H-leafH);
  box(fixed,post,x,y+leafH+.095,z+L/2,.24,.19,L+.06);
  // Three straps carry the taller leaf. Keep the latch within reach.
  for(const h of [.49,leafH/2,leafH-.46]){
    rod(fixed,cap,exit.pivot[0]+.105,exit.pivot[1]+h,exit.pivot[2],.085,.43);
    for(const s of [-1,1]){
      box(hinge,0x595451,s*.097,h,.285,.05,.24,.57);
      for(const u of [.11,.46])box(hinge,0xaf9467,s*.13,h,u,.032,.066,.066);
    }
  }
  box(hinge,post,0,1.49,L/2,.096,.12,L-.16);
  for(const s of [-1,1]){
    box(hinge,cap,s*.108,1.52,L-.161,.085,.56,.31);
    box(hinge,0xbf9359,s*.18,1.61,L-.305,.09,.11,.47);
    box(hinge,iron,s*.158,1.38,L-.154,.02,.108,.045);
  }
  const bolt=box(parent,0xb78d52,exit.pivot[0],exit.pivot[1]+1.49,exit.pivot[2]+L,.09,.09,.35);
  indexSmallFixed(matte(fixed),'West terrace ironwork');matte(hinge);
  return ()=>{
    const open=!!exit.door.broken;
    hinge.rotation.y=open?Math.PI/2:0;
    bolt.visible=!open;
  };
}

// The paving runs on under the first timber tread of walk 01. Each verge
// curves in from the plaza rim and dies against the side of that tread.
// Flush with the deck, so the riser and its collision are unchanged.
function stairLanding(ld,cn){
  const [[r,s],[l,m]]=cn.walks.routes.find(w=>w.id==='01').bays[0].corners;
  const width=Math.hypot(r-l,s-m),ax=(r-l)/width,az=(s-m)/width; // along the riser, east
  const from=([x,z],across,along)=>[x+ax*across+az*along,z+az*across-ax*along];
  // The rim's north face, east to west, shared vertex for vertex.
  const seam=ld.outline.filter(([x,z])=>z<-70.9&&x>47);
  const sweep=(a,b,c,d)=>Array.from({length:11},(_,i)=>{
    const t=i/10,k=1-t;
    return [0,1].map(j=>k*k*k*a[j]+3*k*k*t*b[j]+3*k*t*t*c[j]+t*t*t*d[j]);
  });
  const e=seam[0],w=seam.at(-1);
  const east=sweep(e,[e[0],e[1]-.5],from([r,s],.15,-.45),from([r,s],.15,.34));
  const west=sweep(from([l,m],-.15,.34),from([l,m],-.15,-.45),[w[0]+.8,w[1]-.34],w);
  const rim=ld.outline.slice(ld.outline.indexOf(w)+1).filter(([x,z])=>x>40.3&&z<-67);
  return {east,west:[...west,...rim],
    floor:[...east,from([r,s],-.05,.34),from([l,m],.05,.34),...west,...seam.slice(1,-1).reverse()]};
}

// Shared world projection keeps grout aligned on the sill, bridge join and fan treads.
function paving(parent,ld,cut,cn,pavers){
  const mat=pavers.material.clone();
  mat.name='West sandstone';
  mat.polygonOffset=true;mat.polygonOffsetFactor=-1;mat.polygonOffsetUnits=-4;mat.side=T.DoubleSide;
  mat.vertexColors=true;mat.color.multiply(new T.Color(0xe7b482));
  const P=[],uv=[],index=[];
  function add(geo,landing=false){
    const {position:p,normal:n}=geo.attributes,flat=new Map();
    for(let i=0;i<p.count;i++){
      // Spend only the buried underside of the entry slab on the sill. Keep
      // the perimeter returns, the side walls and every stair face intact.
      if(landing&&i%3===0&&n.getY(i)<-.99&&[i,i+1,i+2].every(j=>p.getX(j)>40&&p.getZ(j)<-21)){
        i+=2;continue;
      }
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      // Flat caps share their corners so the colour stream fits in the
      // original batch budget. The arrises still have separate normals.
      if(Math.abs(n.getY(i))===1){
        const key=x+','+y+','+z;
        if(flat.has(key)){index.push(flat.get(key));continue}
        flat.set(key,P.length/3);
      }
      index.push(P.length/3);
      P.push(x,y,z);
      if(Math.abs(n.getY(i))>.6)uv.push(...pavingUV(x,z));
      else uv.push(...pavingUV(x*n.getZ(i)-z*n.getX(i),19.72-y));
    }
    geo.dispose();
  }
  function slab(outline,base,top){
    const shape=new T.Shape(outline.map(([x,z])=>new T.Vector2(x,-z)));
    add(new T.ExtrudeGeometry(shape,{bevelEnabled:false,depth:top-base}).rotateX(-Math.PI/2).translate(0,base,0),outline===ld.outline);
  }
  for(let i=0;i<ld.N;i++)slab([...ld.riser(i),...ld.riser(i+1.03).reverse()],19.6,ld.top(i));
  slab(ld.outline,19.6,ld.h);
  const foot=stairLanding(ld,cn);
  add(new T.ShapeGeometry(new T.Shape(foot.floor.map(([x,z])=>new T.Vector2(x,-z)))).toNonIndexed().rotateX(-Math.PI/2).translate(0,ld.h,0));
  // Existing wall top is level all the way to the curved cut.
  slab([[33,-48],[38.6,-48],[38.6,-34.3],...cut.pts.slice().reverse().map(([x,z])=>[x-.15,Math.min(-22,z)]),[33,-22]],ld.h-.13,ld.h);
  // Use the deck's actual top and segment stations. Stop at the first shop bay.
  const tr=cn.terrace,bridge=cn.bridges[0],deckY=bridge.h+.03;
  const arc=(r,n)=>Array.from({length:n+1},(_,i)=>{
    const a=(tr.a0+(tr.marketStart-tr.a0)*i/n)*Math.PI/180;
    return [tr.cx+r*Math.cos(a),tr.cz+r*Math.sin(a)];
  });
  // The bridge and market now use their original slab tops directly.

  // A flared apron fans out at the timber span. Both sides share the exact
  // edge vertices of the landing, then turn onto the graded bridge foot.
  const J=ld.join;
  const margins=[ld.outline.filter(([x,z])=>x>=48&&z>=J.z1),
                 ld.outline.filter(([x,z])=>x>51&&z<=J.z0&&z>=-71.1)];
  const span=cn.spans.west.segs[0];
  const toe=v=>[span.a[0]+span.ux*span.r0-span.uz*v,span.a[1]+span.uz*span.r0+span.ux*v];
  const grade=(x,z)=>{
    const u=span.along(x,z);
    const t=T.MathUtils.clamp((u+1.02)/(span.r0+1.02),0,1);
    return ld.h+.005+(span.profile(0)-ld.h)*t*t*(3-2*t);
  };
  // Return each verge to its own end post, tangent to the plank direction.
  for(const [i,path] of margins.entries()){
    if(!i)path.reverse();
    const start=toe((i?-1:1)*(span.half+.12)),tip=path[0];
    path.splice(0,5);
    const tail=path[0];
    for(let j=11;j>=0;j--){
      const t=j/12,k=(1-t)**2;
      path.unshift(start.map((v,d)=>k*v+2*t*(1-t)*tip[d]+t*t*tail[d]));
    }
  }
  margins[1].push(...foot.east.slice(1));
  // The posts start .8 m into the bridge. Only the cheeks run out that
  // far. Across the walk the stone stops at the first cedar bevel.
  const [south,north]=margins,W=span.half,colors=new Array(P.length).fill(255);
  const at=(u,v,h)=>[span.a[0]+u*span.ux-v*span.uz,span.a[1]+u*span.uz+v*span.ux,h];
  const tint=new T.Color();
  function face(points,col=0xffffff){
    const start=P.length/3;
    tint.setHex(col);
    for(const [x,z,y=grade(x,z),tile=pavingUV(x,z)] of points){
      P.push(x,y,z);uv.push(...tile);
      colors.push(Math.round(255*tint.r),Math.round(255*tint.g),Math.round(255*tint.b));
    }
    for(let i=2;i<points.length;i++)index.push(start,start+i-1,start+i);
  }
  function field(path){
    const plan=path.map(([x,z])=>new T.Vector2(x,-z));
    for(const tri of T.ShapeUtils.triangulateShape(plan,[]))face(tri.map(i=>path[i]));
  }
  // Fan the cuts out to the two different tangents of the plaza. The
  // last running bond and the dressed stones share the same curved seam.
  const nCut=6,sCut=7;
  const back=[north[nCut],at(-1.47,-1.83),at(-1.59,-1.06),at(-1.62,-.43),
    at(-1.57,.42),at(-1.42,1.15),at(-1.16,1.98),south[sCut]];
  const front=[-W,-1.59,-.94,-.4,.38,1.02,1.61,W+.24].map(v=>at(-.22,v));
  field([...south.slice(sCut+1,13).reverse(),...back.slice().reverse(),...north.slice(nCut+1,13),[54,J.z0],[54,J.z1]]);
  const blocks=[0xe8c096,0xffefd2,0xeecba8,0xfff8de,0xf5d9b5,0xe6b88e,0xffe8c3];
  const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  for(const [i,tone] of blocks.entries()){
    // Keep each block inside one existing sandstone swatch. Bed the
    // bevels in a narrow dark joint, shallower over the level plaza.
    function ring(end,side,recess){
      return [[end,side],[end,1-side],[1-end,1-side],[1-end,side]].map(([t,s])=>{
        const [x,z]=mix(mix(back[i],back[i+1],s),mix(front[i],front[i+1],s),t);
        const depth=recess ? .0015+.0017*t : 0;
        return [x,z,grade(x,z)-depth,pavingUV(i*1.8+.1+1.6*t,.1+.92*s)];
      });
    }
    const edge=ring(0,0,false),bed=ring(.017,.023,true),top=ring(.047,.071,false);
    for(let j=0;j<4;j++){
      const k=(j+1)%4;
      face([edge[j],edge[k],bed[k],bed[j]],0x99684b);
      face([bed[j],bed[k],top[k],top[j]],[0xd49668,0xfff9ec,0xffe7ae,0xc78a60][j]);
    }
    face(top,tone);
  }
  // Recessed iron expansion strip with a brass arris. Turn the ends
  // into the original curved verges. The lip tucks under the plank.
  const y=span.profile(0);
  const profile=[[-.196,y-.005,0x603e2b],[-.17,y+.003,0x3f9dad],
    [-.082,y+.003,0x247b96],[-.041,y+.003,0xffbf49],[-.017,y,0x286781],[.008,y-.025,0x443733]];
  const left=[front[0]],right=[front.at(-1)];
  for(const [u,h,col] of profile){
    const a=at(u,-W,h),b=at(u,W+.24*Math.min(1,(.008-u)/.125),h);
    const row=left.length===1?front:[left.at(-1),right.at(-1)];
    face([a,...row,b].map(p=>[...p,pavingUV(.9,.5)]),col);
    left.push(a);right.push(b);
  }
  // Each cheek shares every edge of the folded strip. Keep the short
  // collinear cuts out of the plan triangulator.
  for(const [path,end,v,last] of [[north,left,-W,nCut],[south,right,W,sCut]]){
    field([...path.slice(3,last+1),end[0]]);
    face([path[3],...(v<0?end:end.slice().reverse())]);
    field([...path.slice(0,4),end.at(-1),toe(v)]);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new T.Uint8BufferAttribute(colors,3,true));geo.setIndex(index);geo.computeVertexNormals();
  part(parent,geo,mat).castShadow=false;
  // Chamfered limestone noses swept along the same curves used to define the steps.
  const trim=group(parent);
  function edge(points,y,w,h,col){
    const data=[];
    let prev;
    for(let i=0;i<points.length;i++){
      const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
      const row=[[-w,.014],[.028,.014],[.057,-.014],[.057,-h+.026],[.032,-h],[-w,-h]].map(([u,v])=>[points[i][0]-u*dz/l,y+v,points[i][1]+u*dx/l]);
      if(prev)for(let j=0;j<5;j++)data.push(...prev[j],...row[j],...row[j+1],...prev[j],...row[j+1],...prev[j+1]);
      prev=row;
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data,3));g.computeVertexNormals();part(trim,g,col);
  }
  // Slim flush soldier course between grass and paving, including both
  // rounded corners at the wooden bridge. A shallow skirt closes the grade.
  function border(path,level,half){
    let prev;
    const data=[];
    path.forEach(([x,z],i)=>{
      const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];
      const dx=b[0]-a[0],dz=b[1]-a[1],r=half/Math.hypot(dx,dz);
      const row=[-1,1].map(k=>{
        const u=x+k*r*dz,v=z-k*r*dx;
        return [u,level(u,v)+.018,v];
      });
      for(const p of [row[1],row[0]])row.push([p[0],p[1]-.16,p[2]]);
      if(prev)for(let k=0;k<3;k++)data.push(...prev[k],...row[k],...row[k+1],...prev[k],...row[k+1],...prev[k+1]);
      prev=row;
    });
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data,3));g.computeVertexNormals();part(trim,g,0xc1895b);
  }
  for(const path of margins)border(path,(x,z)=>x>55.3&&z>-35.5&&z<-26.5?grade(x,z):ld.h,.135);
  border(foot.west,(x,z)=>x<49&&z<-71.5?Math.max(ld.h,cn.geom.groundAt(x,z)):ld.h,.135);
  for(const [r,i] of [[tr.r0+.28,0],[tr.r1-.28,1]]){
    const rail=arc(r,96),end=bridge.guards[i][i?0:1];
    border([[end[0]+(i?-.28:.28),end[1]],...rail],()=>deckY,.10);
  }
  for(let i=0;i<=ld.N;i++)edge(ld.riser(i),ld.top(i),.16,.092,0xffda9e);
  for(let i=0;i<20;i++)box(trim,i%3?0xd49868:0xedb980,33.095,21.39,-47.35+i*1.3,.61,.26,1.29);
  const stone=matte(trim);stone.material.side=T.DoubleSide;
  if(stone.geometry.attributes.position.count===14844){stone.userData.exactTightFixture='West terrace stone trim';tightStaticFrustum(stone);indexStaticStone(stone,100000,160000);}
}

export function westTerrace(parent,d,pavers){
  paving(parent,d.canopy.landing2,d.eastWall.cut,d.canopy,pavers);
  sandstone(parent,d);
  return ironwork(parent,d.canopy.exit);
}

// Weathered face above the fitted east wall: every block lies on the lowest open bed, so beds step and
// end where rocks meet instead of ruling five level lines along the whole terrace view.
// Returns [first z, last z, bed y, height]. Seed picked offline for short beds and broken joints.
export function weatheredBeds(seed=28666791){
  const rand=()=>((seed=seed*16807%2147483647)/2147483647),out=[];
  const CELLS=104,STEP=51.8/CELLS,crest=29.88;
  // The north end still steps back in terraces, as the old courses did.
  const cap=i=>Math.min(crest,23.1+i*STEP*.95);
  const sky=Array.from(Array(CELLS),(_,i)=>21.02+.2*Math.sin(i*.17+1)*Math.sin(i*.061+2));
  for(let guard=0;guard<200;guard++){
    let low=-1;
    for(let i=0;i<CELLS;i++)if(sky[i]<cap(i)-.3&&(low<0||sky[i]<sky[low]))low=i;
    if(low<0)break;
    let a=low,b=low;
    const base=sky[low],open=i=>i>=0&&i<CELLS&&sky[i]<cap(i)-.3&&sky[i]-base<.26;
    while(open(a-1))a--;
    while(open(b+1))b++;
    const room=b-a+1,pick=rand();
    let l,h;
    if(pick<.27){l=4.6+2.9*rand();h=2.5+.9*rand()}
    else if(pick<.72){l=3.1+2.5*rand();h=1.35+.8*rand()}
    else{l=3.2+2.8*rand();h=.72+.35*rand()}
    let cells=Math.min(room,Math.round(l/STEP));
    if(room-cells<5)cells=room>17?Math.ceil(room/2):room;
    const from=rand()<.5?a:b-cells+1,to=from+cells;
    let bed=-9;for(let i=from;i<to;i++)bed=Math.max(bed,sky[i]);
    const beside=[from?sky[from-1]:99,to<CELLS?sky[to]:99];
    if(cells<5)h=Math.max(.6,Math.min(2.4,Math.min(...beside)-bed));
    // No slivers: close up to a neighbour or to the rim when nearly there.
    for(const t of beside)if(Math.abs(t-bed-h)<.3&&t-bed>.5)h=t-bed;
    const roof=cap(from+cells/2);
    if(roof-bed-h<.75)h=Math.max(.4,roof-bed);
    for(let i=from;i<to;i++)sky[i]=bed+h;
    out.push([-100+from*STEP,-100+to*STEP,bed,h]);
  }
  return out;
}

// Recess the joints behind the old west face so the ledges never consume plaza space.
// Sloping, chamfered courses and folded leaves share one local vertex-colour batch.
function sandstone(parent,d){
  let seed=9937;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const P=[],C=[],K=[],tint=new T.Color();
  let kind=0;
  function tri(a,b,c,col,shade){
    P.push(...a,...b,...c);
    tint.setHex(col).multiplyScalar(shade);
    for(let i=0;i<3;i++){C.push(tint.r,tint.g,tint.b);K.push(kind)}
  }
  function rock(front,rear,z,len,y,h,col,tilt){
    kind=y<12?ROCK.wet:ROCK.natural;
    const path=[[.20,-.50],[.05,-.41],[.01,-.17],[0,.26],[.08,.45],[.25,.50],[.86,.47],[1,.32],[1,-.40],[.8,-.49]];
    const corners=path.map(([u,v])=>[u+.045*(rand()-.5),v+.046*(rand()-.5),rand()*.11,rand()*.06]);
    let prev;
    const rings=[[.02,.73,.88,.54],[.12,.92,.99,.74],[.24,1,1,1],[.79,.985,1,.97],[.94,.92,.956,1.23],[1,.71,.86,1.29]];
    for(const [v,width,length,light] of rings){
      const row=corners.map(([u,t,dy,dr])=>[
        front+(rear-front)*(.5+(u-.5)*width+(v-.5)*dr),
        y+h*(v+dy*(.65-v))+tilt*t,
        z+len*length*t]);
      if(prev)for(let i=0;i<row.length;i++){
        const j=(i+1)%row.length,k=light*(.93+.12*rand());
        tri(prev[i],prev[j],row[i],col,k);tri(row[i],prev[j],row[j],col,k);
      }
      prev=row;
    }
    for(let i=2;i<prev.length;i++)tri(prev[0],prev[i-1],prev[i],col,1.23);
    kind=0;
  }
  function plant(x,y,z,r,trail=0,flower=false){
    const colors=[0x347544,0x5c982e,0x7caf31,0x286040,0x90b634];
    function leaf(X,Y,Z,angle,lift,reach,drop,w,c){
      const dx=Math.cos(angle),dz=Math.sin(angle);
      let prev;
      for(let i=0;i<=4;i++){
        const t=i/4,span=Math.sin(t*Math.PI)*w,h=Y+t*lift-drop*t*t;
        const row=[-1,0,1].map(s=>[X+t*reach*dx-s*span*dz,h-(s?span*.35:0),Z+t*reach*dz+s*span*dx]);
        if(prev)for(let j=0;j<2;j++){
          const k=(.58+.15*i)*(j ? .88 : 1.04);
          if(i>1)tri(prev[j],prev[j+1],row[j],c,k);
          if(i<4)tri(row[j],prev[j+1],row[j+1],c,k);
        }
        prev=row;
      }
    }
    for(let i=0;i<16;i++){
      const v=rand();
      leaf(x,y,z,i*2.4,r*(1.1+v*1.2),r*(1.55-v),r*(1.56-v*.7),r*(.2+rand()*.14),colors[i%5]);
    }
    if(flower)for(let j=0;j<3;j++)for(let i=0;i<6;i++)
      leaf(x-r*.31,y+r*(.54+.18*j),z+r*(j-1)*.37,i*1.047,r*.5,r*.31,r*.32,r*.135,i%2?0xff4f28:0xff9322);
    if(!trail)return;
    for(let j=0;j<3;j++){
      const len=trail*(j===1?1:.54+rand()*.33);
      for(let i=0;i<len/.23;i++){
        const t=.23*i/len,sz=r*(1-.46*t);
        leaf(x-.68*r+.12*Math.cos(7*t),y-i*.23,z+(j-1)*r*.66+.19*Math.sin(7*t+j),
          Math.PI+(i%2?1.19:-1.19),.24*sz,.52*sz,.89*sz,.22*sz,colors[(i+j)%5]);
      }
    }
  }
  const palette=[0xd08954,0xda9961,0xbb7044,0xe2a166,0xc78251,0xce865b];
  // Plaza side of the terrace, on the left as you come in. Mixed blocks on
  // uneven beds: some stand through two courses, some split into thin ledges.
  // Visual only. Nothing reaches past the old slabs (x 39.677), so the rim
  // collider still stops the player short of the stone.
  function entryFace(){
    let s=6173;
    const R=()=>((s=s*16807%2147483647)/2147483647);
    const north=-86.55,south=-48,rear=38.1,limit=39.67;
    const beds=[20.95,22.62,23.48,25.12,25.98,27.55,28.62,30.24],set=[-.20,-.24,-.02,-.22,-.04,-.16,.06],last=beds.length-1;
    const level=(j,z)=>beds[j]+(j?.13*Math.sin(z*.47+j*2.3)+.08*Math.sin(z*1.13-j*1.7):0);
    // [height, setback, light]: shadowed underside, square belly, chamfered lip
    const profile=[[0,.66,.46],[.11,.20,.66],[.25,.02,.93],[.70,0,1],[.88,.11,1.17],[1,.40,1.27]];
    function block(z0,z1,low,high,front,col){
      const tilt=.20*(R()-.5),twist=.26*(R()-.5),lean=.12*(R()-.5),tone=.92+.15*R();
      const a=.09+.10*R(),b=.80+.11*R(),nose=[.26+.30*R(),.26+.30*R()],mid=.36+.28*R(),swell=.10*R();
      let prev;
      [0,a,mid,b,1].forEach((u,i)=>{
        const end=i===0||i===4,z=z0+(z1-z0)*u,lo0=low(z)+tilt*(u-.5),hi0=high(z)+tilt*(u-.5),h=hi0-lo0;
        const lo=lo0+(end?.10*h:0),hi=hi0-(end?.15*h:i===2?0:.03*h);
        const face=front+twist*(u-.5)-(end?nose[i?1:0]:0)+(i===2?swell:0);
        const row=profile.map(([v,back,light])=>[Math.min(limit,face-back+lean*(v-.5)),lo+(hi-lo)*v,
          z+(end?(i?-1:1)*.10*Math.abs(2*v-1):0),light*(end?.80:1)]);
        row.push([rear,hi+.03,z,1.2]);
        const root=[rear,lo,z];
        if(prev)for(let k=1;k<row.length;k++){
          const p=prev[k-1],q=prev[k],r=row[k-1],t=row[k],light=tone*(p[3]+q[3]+r[3]+t[3])/4;
          tri(p.slice(0,3),q.slice(0,3),r.slice(0,3),col,light);
          tri(r.slice(0,3),q.slice(0,3),t.slice(0,3),col,light);
        }
        if(end)for(let k=1;k<row.length;k++){
          const p=row[k-1].slice(0,3),q=row[k].slice(0,3);
          if(i)tri(root,p,q,col,.66*tone);else tri(root,q,p,col,.66*tone);
        }
        prev=row;
      });
    }
    kind=ROCK.natural;
    let blocked=[];
    for(let j=0;j<last;j++){
      const next=[];
      let z=north;
      for(const [from,to] of [...blocked,[south,south]]){
        while(from-z>.05){
          let L=1.55+3.5*Math.pow(R(),1.25);
          if(from-z-L<1.35)L=from-z;
          if(L>5.4)L*=.56;
          const tall=j<last-1&&L>1.7&&L<3.7&&R()<.27&&(!next.length||z-next.at(-1)[1]>1.8);
          const k=tall?j+2:j+1,z0=Math.max(north,z-.13),z1=Math.min(south,z+L+.13);
          const front=39.62+set[j]-.30*R()+(tall?.10:0),col=palette[Math.floor(6*R())],rise=k===last?.30*(R()-.5):.10*R();
          const low=v=>level(j,v)-.14,high=v=>level(k,v)+rise;
          if(!tall&&beds[k]-beds[j]>1.2&&L>2.1&&R()<.46){
            // A split bed: the thinner ledge steps back or oversails.
            const cut=.40+.24*R(),seam=v=>low(v)+(high(v)-low(v))*cut,step=(R()<.5?-1:1)*(.13+.13*R());
            block(z0,z1,low,seam,front,col);
            block(z0+.22*R(),z1-.30*R(),v=>seam(v)-.07,high,front+step,palette[Math.floor(6*R())]);
          }else block(z0,z1,low,high,front,col);
          if(tall)next.push([z+.10,z+L-.10]);
          z+=L;
        }
        z=to;
      }
      blocked=next;
    }
    kind=0;
  }
  const house=d.canopy.hydro.house;
  const pockets=[-93,-81,-74,-64.4];
  wheelEastRock(parent,house,pockets);
  // The seed the old level courses left behind, so everything below keeps its shape.
  seed=1769928203;
  // Set the weathered face back in terraces, finishing at the rim forest.
  const levels=[21.22,23.57,24.45,26.34,27.74,29.88],courses=P.length;
  for(const [z0,z1,bed,h] of weatheredBeds()){
    const x=33.38+.168*(bed-21.02)+rand()*.69;
    rock(x,39.52,(z0+z1)/2,z1-z0+.95,bed-.25,h+.53,palette[Math.floor(6*rand())],.5*(rand()-.5));
  }
  // Beds wander together, settling level at the foot and under the rim forest.
  for(let i=courses;i<P.length;i+=3){
    const y=P[i+1],z=P[i+2],ease=Math.max(0,Math.min(1,(y-21)/1.5,(29.6-y)/1.5));
    P[i+1]+=ease*(.17*Math.sin(.31*z+.4*y)+.08*Math.sin(.83*z-.5*y+1));
  }
  // Hand on the seed the five level courses left behind: return, planting and turbine end stay put.
  seed=1939749487;
  // Return the stone around the end of the old rim, clear of the gate's swing.
  for(let j=0;j<5;j++){
    rock(33.93+j*.24,39.51,-49.99,3.66+rand()*.52,levels[j]-.3,levels[j+1]-levels[j]+.58,palette[(j+3)%6],-.24);
  }
  // Hold the plaza side of these courses behind the fitted face below. The
  // outward side and every vertex count stay as they were.
  for(let i=courses;i<P.length;i+=3)if(P[i]>38)P[i]-=1.25;
  entryFace();
  // A recessed continuous core behind the fractured joints closes the return.
  const core=group(parent);
  rockPart(box(core,0x915337,36.8,25.12,-67.4,3.4,7.7,38.6),ROCK.natural);
  bakeStone(core,'West terrace rock joint backing').castShadow=false;
  for(const z of [-96,-90,-83,-76,-67,-61,-54,-49.3]){
    const first=P.length;
    plant(33.44,21.43,z,.95+.25*Math.cos(z),2.5+rand()*2,z>-62);
    // This one trails down behind the wall into the Canopy outlet's tunnel. Part those leaves round the pipe.
    if(z===-49.3)partOutletFronds(P,first,outletFaces(d.feed).canopy);
    if(z>-90)plant(34.98,29.70,z-1.5,1.19+.24*Math.sin(z),3.14+.93*Math.cos(z),z<-72);
  }
  for(const z of [-89,-75,-65,-56.4,-49.4])plant(34.09,24.62,z,1.2,2.5,true);
  for(const z of [-83,-78,-68,-58,-52.4]){
    plant(39.08,21.48,z,1.01,0,true);
    plant(39.18,27.73,z+.48,1.06);
  }
  for(const z of pockets){
    rock(32.83,34.3,z,4.1,15.17,.52,0xe79b5c,-.32);
    plant(33.05,15.61,z,.91,2.6,true);
  }
  plant(34.55,29.91,-49.35,1.57,3.4,true);
  plant(36.35,29.91,-48.22,1.29,2.7);
  plant(33.66,26.16,-50.04,1.13,2.81);
  // Small planted pockets outside the public rail, never on the west sill.
  for(const [x,z,s,h] of [[33,-41.1,1,3.4],[33.25,-36.6,1.16,4.3],[33,-30,.9,2.2],[33.37,-24.4,.74,2.8]]){
    rock(x-.68,x+1.34,z,3.52,20.35,1.22,0xce8c51,.11);
    plant(x,21.58,z,s,h,z<-34);
  }
  // Low tufts soften the stair cheeks. The borrowed seed is handed back so
  // every existing course and plant below keeps its shape.
  const keep=seed;
  for(const [x,z,s,flower] of [[48.17,-72.42,.19,false],[48.42,-73.5,.23,true],[48.5,-74.75,.18,false],
    [52.5,-72.6,.17,false],[52.42,-73.72,.22,true],[52.6,-75,.18,false]])
    plant(x,d.canopy.geom.groundAt(x,z)-.02,z,s,0,flower);
  seed=keep;
  // Return onto the exposed end of the back wall above the turbine.
  const start=P.length;
  for(let j=0;j<5;j++){
    for(let i=0;i<3;i++)rock(-.6-.46*rand(),1.48,26.6+i*5.03+.36*Math.sin(j+i),6.1,20.7+j*2.27,2.76,palette[(2*i+j)%6],rand()-.61);
  }
  for(const x of [25.3,31,37])plant(-.83,32.07,x,1.43,3.9,true);
  for(let i=start;i<P.length;i+=3){
    const u=P[i];P[i]=P[i+2];P[i+2]=-119-u;
  }
  // Tuck the visible return behind the turbine house, out of the wheel and pipe envelope.
  for(let j=0;j<4;j++)
    rock(33.36+j*.31,39.22,-113.98,10.2-j*.69,21.28+2.07*j,2.48,palette[j],-.33);
  plant(34.95,29.67,-111.82,1.55,3.9,true);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('color',new T.Float32BufferAttribute(C,3));geo.computeVertexNormals();
  const m=part(parent,geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  // Only the final 15 rear and four turbine courses plus their own planting.
  // Publish the first vertex so an accepted replacement can stop the draw here.
  m.userData.turbineStart=start/3;
  m.name='West terrace · planted sandstone';m.castShadow=false;
  stoneSkin(m,K,'West terrace and turf-edge abutment / drowned rock',undefined,.86,true);
}
