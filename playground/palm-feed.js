// Palm River roof transfer. Static rollers, transfer table and hangers share
// one batch. The caller owns all lane timing and all boats on the slides.
import * as T from './vendor/three.module.min.js';
import {returnCase} from './palm-boathouse.js?v=0.1731.0-dev';
import {indexStaticStone} from './exact-static-index.js?v=0.1731.0-dev';
import {box,part,group,bake} from './models.js?v=0.1731.0-dev';
import {finishShader} from './park-finishes.js?v=0.1731.0-dev';
// The seatless dispatch shell uses bit-identical tuple indexing; keep bounds lazy for translated guest clones.
function indexOpenRing(g){
  const N=g?.attributes.position?.count,attrs=Object.entries(g?.attributes??{});
  if(N!==3168||g.index||N%3||g.groups.length||g.drawRange.start!==0||g.drawRange.count!==Infinity||
     Object.keys(g.morphAttributes).length||attrs.some(([,a])=>a.isInterleavedBufferAttribute||a.isInstancedBufferAttribute||a.count!==N||a.array.BYTES_PER_ELEMENT!==4))return g;
  const A=attrs.map(([key,a])=>({key,a,raw:new Uint32Array(a.array.buffer,a.array.byteOffset,a.array.length),stride:a.itemSize}));
  let size=1;while(size<N*1.5)size<<=1;
  const table=new Int32Array(size),rep=new Uint32Array(N),ids=new Uint16Array(N);let n=0;
  for(let v=0;v<N;v++){
    let h=2166136261;
    for(const {raw,stride} of A)for(let k=0;k<stride;k++)h=Math.imul(h^raw[v*stride+k],16777619);
    let slot=h&(size-1);
    for(;;){
      const hit=table[slot];
      if(!hit){table[slot]=n+1;rep[n]=v;ids[v]=n++;break}
      const u=rep[hit-1];let same=true;
      for(const {raw,stride} of A){for(let k=0;k<stride;k++)if(raw[v*stride+k]!==raw[u*stride+k]){same=false;break}if(!same)break}
      if(same){ids[v]=hit-1;break}slot=(slot+1)&(size-1);
    }
  }
  if((N-n)*A.reduce((sum,{stride})=>sum+stride*4,0)<=ids.byteLength)return g;
  for(const {key,a,raw,stride} of A){
    const copy=new a.array.constructor(n*stride),dst=new Uint32Array(copy.buffer);
    for(let i=0;i<n;i++)for(let k=0;k<stride;k++)dst[i*stride+k]=raw[rep[i]*stride+k];
    const next=new T.BufferAttribute(copy,stride,a.normalized);next.name=a.name;next.usage=a.usage;next.gpuType=a.gpuType;g.setAttribute(key,next);
  }
  g.setIndex(new T.BufferAttribute(ids,1));return g;
}

const navy=0x183953, steel=0x93b5c5, amber=0xffb827, cream=0xffefc8;

// Five pitches of enamel on the host face. Across / along swap on the
// feed's -Z face, reversing winding too. Six quads per pitch retain the
// exact shell, service bay and rack bake counts used by static indexing.
export function safetyBand(parent,paint,x,y,face,width,pitch,thickness,angle,feed=false){
  const rim=[],ink=[],gold=[],glint=[];
  const outer=width/2,w=outer-.022,rise=w*Math.tan(angle),half=thickness/(2*Math.cos(angle));
  function quad(out,l,r,a,b,c,d){
    for(const [u,v] of [[l,a],[r,b],[r,c],[l,a],[r,c],[l,d]])
      out.push(feed?v:u,feed?u:v,0);
  }
  for(let i=-2;i<=2;i++){
    const lo=(i-.5)*pitch,hi=(i+.5)*pitch;
    const a=i*pitch-rise-half,b=i*pitch+rise-half,c=b+2*half,d=a+2*half;
    quad(rim,-outer,-w,lo,lo,hi,hi);
    quad(rim,w,outer,lo,lo,hi,hi);
    quad(ink,-w,w,lo,lo,b,a);
    quad(gold,-w,w,a,b,c-.025,d-.025);
    quad(glint,-w,w,d-.025,c-.025,c,d);
    quad(ink,-w,w,d,c,hi,hi);
  }
  for(const [points,color] of [[rim,steel],[ink,navy],[gold,paint],[glint,cream]]){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.computeVertexNormals();
    part(parent,geo,color,x,y,face+(feed?-.004:.004));
  }
}

// Shorter than the flat crossing rafts to fit the swept trough. Pivot is
// the course centreline, so held and riding copies share their handoff.
let template,openRing,guestGeometry,guestFinish;
function width(mesh,s){
  mesh.scale.set(s,1,s);
}

export function palmRaft(parent,scale=.83){
  if(template){const m=template.clone();width(m,scale);parent.add(m);return m}
  const g=group(parent);

  for(const [y,c,r,t] of [[.29,navy,.73,.2],[.36,0xffc21a,.75,.23],[.31,cream,.97,.018]])
    part(g,new T.TorusGeometry(r,t,t<.03?4:8,24),c,0,y,0).rotation.x=Math.PI/2;
  for(const sign of [-1,1]){
    // Rear quarters leave both lateral arm rests clear during the stroke.
    const a=sign*.64,c=Math.cos(a),s=Math.sin(a);
    function grip(z,y,h,d){
      box(g,navy,sign*.75*c+z*s,y,-sign*.75*s+z*c,.09,h,d).rotation.y=a;
    }
    grip(0,.66,.085,.43);
    for(const z of [-.17,.17])grip(z,.59,.17,.085);
    box(g,cream,0,.58,sign*.75,.21,.045,.27);
  }
  // Keep an open centre for the guest swim and overhead lift. The
  // removable seat is underwater when the guest begins to swim.
  const ringParts=[...g.children];
  part(g,new T.CylinderGeometry(.74,.65,.14,18),navy,0,.145,0);
  part(g,new T.CylinderGeometry(.61,.61,.05,18),cream,0,.22,0);
  const mesh=bake(g);
  const hollow=new T.Group();
  hollow.add(...ringParts);
  // Index once before sharing. Tint and vinyl depend only on baked colour.
  openRing=indexOpenRing(bake(hollow).geometry);
  // Keep the .36 grip axis fixed, including on tilted drag poses. Preserve
  // the tray seat and lower contact patch so rollers don't need new offsets.
  mesh.userData.raftHull=true;
  width(mesh,scale);
  mesh.castShadow=false;
  parent.add(mesh);parent.remove(g);template=mesh.clone();
  return mesh;
}

// One instanced draw per basin. Use the actual open dispatch shell, centred
// on its tube axis. Tint only the yellow vinyl, keeping grips and piping.
export function guestRings(parent,palette){
  if(!guestGeometry){
    if(!openRing)palmRaft(new T.Group());
    guestGeometry=openRing.clone().translate(0,-.36,0);
    const colors=guestGeometry.getAttribute('color'),vinyl=new Float32Array(colors.count);
    for(let i=0;i<colors.count;i++)vinyl[i]=Number(colors.getX(i)>.99&&colors.getZ(i)<.1);
    guestGeometry.setAttribute('vinyl',new T.BufferAttribute(vinyl,1));
    guestFinish=template.material.clone();
    guestFinish.onBeforeCompile=shader=>{
      shader.vertexShader='attribute float vinyl;\n'+shader.vertexShader.replace('#include <color_vertex>',
        'vColor = mix(color, instanceColor, vinyl);');
    };
    guestFinish.customProgramCacheKey=()=>'guest-vinyl-1';
  }
  const mesh=new T.InstancedMesh(guestGeometry,guestFinish,palette.length);
  palette.forEach((c,i)=>mesh.setColorAt(i,new T.Color(c)));
  mesh.castShadow=mesh.receiveShadow=mesh.userData.dynamicRafts=true;
  parent.add(mesh);
  return mesh;
}

// The lift animation changes posture and the seat, never the boat diameter.
// Each free-tube colour shares the shell, normals, piping and material.
const spareColors=new Map();
function tintedShell(color){
  if(!spareColors.has(color)){
    const geo=new T.BufferGeometry(),paint=new T.Color(color);
    for(const [key,attr] of Object.entries(openRing.attributes))geo.setAttribute(key,attr);
    geo.setIndex(openRing.index);
    const c=geo.attributes.color.clone();
    for(let i=0;i<c.count;i++)if(c.getX(i)>.99&&c.getZ(i)<.1)c.setXYZ(i,paint.r,paint.g,paint.b);
    geo.setAttribute('color',c);spareColors.set(color,geo);
  }
  return spareColors.get(color);
}
export function fitSwimRing(mesh,r){
  mesh.geometry=r.zone&&r.color?tintedShell(r.color):openRing;
  const dry=r.mounted?1-r.seat:Number(!r.afloat&&(!r.zone||r.parked));
  mesh.position.y+=r.ringFit*dry*(r.mounted?-.24:-.03);
}

export function palmFeed(live,SF,O,adult=.83,finishAsset){
  const rack=group(live), trays=SF.trays;
  const X=trays.map(b=>b.x-O), left=X[0]-1.37,right=X[2]+1.37;
  // Extend the last tangent of the existing return to a cross-transfer
  // table. Its raised turn discs send boats to one of three sloped lanes.
  const y=34.2, cross=4.65, roller=new T.CylinderGeometry(.18,.18,2.38,16);
  // Keep the original upper contact faces on the sloped lanes. Refine
  // the exposed lower half and use the cylinder's smooth radial normals.
  const slopeRoller=roller.clone(),slopePosition=slopeRoller.attributes.position;
  const chord=Math.cos(Math.PI/8);
  for(let i=0;i<slopePosition.count;i++){
    const x=slopePosition.getX(i),z=slopePosition.getZ(i);
    if(x>0&&Math.round(Math.atan2(x,z)*8/Math.PI)%2){
      slopePosition.setX(i,x*chord);slopePosition.setZ(i,z*chord);
    }
  }
  const rubber=0x597389,probe=finishAsset?.existingProbe?.()??null;
  const surface=new T.MeshStandardMaterial({vertexColors:true,envMap:probe,envMapIntensity:.83});
  surface.onBeforeCompile=finishShader;
  surface.customProgramCacheKey=()=>'park-mr-1';

  function bakeHardware(parts){
    // bake expands indexed corners in child order and consumes the parts.
    // Capture their finishes first, then append MR before exact indexing.
    const spans=parts.children.map(({geometry,material})=>[
      geometry.index?.count??geometry.attributes.position.count,material.color.getHex()
    ]);
    const mesh=bake(parts),p=mesh.geometry.attributes.position;
    const mr=new Uint8Array(p.count*2);
    let at=0;
    for(const [count,color] of spans){
      const metalness=color===steel?(probe ? .78 : .48):0;
      const roughness=color===rubber?.83:color===steel?.38:color===navy?.46:.36;
      const m=Math.round(255*metalness),r=Math.round(255*roughness);
      for(let i=0;i<count;i++){mr[at++]=m;mr[at++]=r}
    }
    mesh.geometry.setAttribute('parkMR',new T.BufferAttribute(mr,2,true));
    mesh.material=surface;
    return mesh;
  }
  function beam(x,Y,z,u,V,w,c,d,h=d){
    const a=u-x,b=V-Y,e=w-z;
    const m=box(rack,c,(x+u)/2,(Y+V)/2,(z+w)/2,d,h,Math.hypot(a,b,e));
    m.rotation.set(-Math.atan2(b,Math.hypot(a,e)),Math.atan2(a,e),0,'YXZ');
  }
  box(rack,navy,(left+right)/2,y-.26,cross,right-left,.42,2.9);
  {
    // Keep the table side open for boats travelling to the two west forks.
    const x=-138.5+1.05,z=2.9-1.04;
    beam(x,y-.08,z,x+1.3,y-.08,z+1.32,navy,.19,.38);
    beam(x,y+.14,z,x+1.3,y+.14,z+1.32,amber,.2,.1);
  }
  for(let j=1;j<=3;j++)
    part(rack,roller,steel,-138.5+j*.33,y,2.9+j*.335).rotation.set(0,Math.PI/4,Math.PI/2,'YXZ');
  for(let x=left+.2;x<right;x+=.42)
    part(rack,roller,steel,x,y,cross).rotation.x=Math.PI/2;
  for(const end of [left,right]){
    box(rack,navy,end,y,cross,.15,.6,2.95);
    box(rack,amber,end,y+.3,cross,.16,.1,2.95);
  }
  for(const z of [cross+1.57,10.9]){
    box(rack,navy,-140,36.05,z,11.65,.25,.26);
    for(const x of [-145.8,-134.2])box(rack,steel,x,36.03,z,.38,.39,.37);
  }
  const hold=32.93;
  const boats=[],brackets=new T.Group();
  box(brackets,navy,0,.04,0,.18,.34,2.34);
  box(brackets,amber,0,.22,0,.2,.085,2.38);
  for(const dz of [-.68,.68])box(brackets,steel,-.33,-.022,dz,.66,.13,.24);
  const jaw=bakeHardware(brackets);
  const clamps=new T.InstancedMesh(jaw.geometry,jaw.material,6);
  const matrix=new T.Matrix4();
  live.add(clamps);
  const channels=trays.map((tray,i)=>{
    const x=X[i],z=tray.z,c=[0x339aea,0x71e5c3,0x0ebab1][i];
    const turn=new T.CylinderGeometry(1.2,1.2,.13,16);
    part(rack,turn,navy,x,y+.2,cross);
    part(rack,new T.CylinderGeometry(1.04,1.04,.05,16),steel,x,y+.27,cross);
    for(const side of [-1,1])
      beam(x+.52*side,y+.31,cross-.19,x,y+.31,cross+.38,navy,.14,.04);
    const start=cross+1.25,end=z-1.2;
    for(let j=0;j<10;j++){
      const t=(j+.5)/10;
      part(rack,slopeRoller,j%3?steel:rubber,x,y+(hold-.12-y)*t,start+(end-start)*t).rotation.z=Math.PI/2;
    }
    for(const side of [-1,1]){
      const sx=x+side*1.32;
      beam(sx,y-.1,start,sx,hold-.2,end,navy,.18,.46);
      beam(sx,y+.16,start,sx,hold+.06,end,amber,.17,.085);
      for(const [Z,H] of [[start+.32,y-.1],[z,hold]]){
        box(rack,steel,sx,(36+H)/2,Z,.14,36-H,.16);
        box(rack,navy,sx,H+.31,Z,.31,.55,.35);
        box(rack,amber,sx,H+.31,Z,.33,.18,.37);
      }
      box(rack,navy,sx,hold+.22,z,.2,.43,2.62);
      box(rack,c,sx,hold+.42,z,.22,.12,2.61);
    }
    box(rack,navy,x,hold+.24,z+1.2,2.65,.43,.16);
    box(rack,c,x,hold+.24,z+1.3,1.65,.18,.055);
    box(rack,navy,x,hold+.2,z-1.22,2.65,.26,.16);
    safetyBand(rack,amber,x,hold+.2,z-1.22-.16/2,.26,.38,.18,.4,true);
    const boat=palmRaft(live,adult);
    boats.push(boat);
    boat.position.set(x,hold,z);
    return {x,z,target:tray.h+.12,open:-1};
  });
  const staticRack=bakeHardware(rack);staticRack.castShadow=false;
  if(staticRack.geometry.attributes.position.count===16188)indexStaticStone(staticRack,100000,160000);
  function update(i,drop,visible){
    const lane=channels[i],boat=boats[i];
    boat.visible=visible;
    boat.position.y=hold+(lane.target-hold)*drop;
    // Slide the paired catch forks clear before the raft crosses their plane.
    const open=visible?Math.min(1,drop*34):1;
    if(lane.open===open)return;
    lane.open=open;
    for(let j=0;j<2;j++){
      const sign=j?1:-1;
      matrix.makeRotationY(j?0:Math.PI);
      matrix.setPosition(lane.x+sign*(.99+.62*open),hold,lane.z);
      clamps.setMatrixAt(i*2+j,matrix);
    }
    clamps.instanceMatrix.needsUpdate=true;
  }
  for(let i=0;i<3;i++)update(i,0,true);
  clamps.computeBoundingSphere();clamps.boundingSphere.radius+=.7;
  update.boats=boats;
  return update;
}

// Turntable centres are also the joints used by the static roller rack.
export function returnBelt(cz){
  const joints=[[-133.3,12.2,cz],[-149,22.4,cz],[-149,24,-14],
    [-145.8,34.2,-4.5],[-138.5,34.2,2.9]];
  // Rollers meet the level edge of each table, not the centre beneath it.
  const runs=joints.slice(1).map(([X,Y,Z],i)=>{
    const [x,y,z]=joints[i],len=Math.hypot(X-x,Z-z),dx=(X-x)/len,dz=(Z-z)/len;
    const start=i?1.54:0,end=i===joints.length-2?0:1.54;
    return [[x+dx*start,y,z+dz*start],[X-dx*end,Y,Z-dz*end]];
  });
  return {joints,runs};
}

const climbTime=8,sortTime=3,journey=climbTime+sortTime;
const up=new T.Vector3(0,1,0);
export function returnPose(belt,trayX){
  const points=[];
  for(const [i,[a,b]] of belt.runs.entries()){
    if(i)points.push(belt.joints[i]);
    points.push(a,b);
  }
  const path=new T.CurvePath();
  for(let i=1;i<points.length;i++)path.add(new T.LineCurve3(new T.Vector3(...points[i-1]),new T.Vector3(...points[i])));
  const length=path.getLength(),before=new T.Vector3(),after=new T.Vector3(),normal=new T.Vector3();
  const ease=t=>t*t*(3-2*t);
  return (boat,age)=>{
    if(age<climbTime){
      const t=age/climbTime;
      path.getPoint(Math.max(0,t-.75/length),before);
      path.getPoint(Math.min(1,t+.75/length),after);
      path.getPoint(t,boat.position);
      // Span the pitch transition with the hull so its bow clears the rollers.
      const dx=after.x-before.x,dz=after.z-before.z,grade=(after.y-before.y)/(dx*dx+dz*dz);
      normal.set(-grade*dx,1,-grade*dz).normalize();
      boat.quaternion.setFromUnitVectors(up,normal);
      boat.position.y=(t<.75/length?boat.position.y:Math.max(boat.position.y,(before.y+after.y)*.5))+.17/normal.y;
      return;
    }
    const u=(age-climbTime)/sortTime;
    boat.quaternion.identity();
    if(u<.2){
      const t=u/.2;
      boat.position.set(-138.5+1.5*t,34.37+.02*t,2.9+1.75*t);
    }else if(u<.58){
      boat.position.set(-137+(trayX+137)*ease((u-.2)/.38),34.39,4.65);
    }else{
      const t=ease((u-.58)/.42);
      const f=Math.max(0,Math.min(1,(t*6.35-1.25)/3.9));
      boat.position.set(trayX,34.39-1.46*f,4.65+6.35*t);
      boat.rotation.x=.365*Math.min(1,f*6,(1-f)*6);
    }
  };
}

// Reserve one return per empty fork. Stagger the uphill loads so only
// one boat can occupy the transfer table, even after three quick launches.
export function palmDispatch(){
  const lanes=Array.from({length:3},()=>({stock:true,held:true,drop:0,clear:0,deliveries:0,age:-1}));
  // Dropped tubes have priority over replacement stock. One may climb
  // before a fork is free, then wait at the head of the lift.
  const pending=[];
  let spacing=0,lifting=null,age=0;
  function take(i){
    const lane=lanes[i],boat=lane.trayRing;
    lane.trayRing=null;
    return boat;
  }
  function tick(dt,running,occupied,depart){
    if(!running){pending.length=0;lifting=null;age=0}
    for(let i=0;i<3;i++){
      const l=lanes[i];
      l.arrived=l.landed=l.accepted=false;
      if(!running){
        l.stock=l.held=true;l.clear=l.drop=l.deliveries=0;
        spacing=0;l.age=-1;l.cargo=l.forkRing=l.trayRing=null;continue;
      }
      if(depart[i]&&l.stock){l.stock=false;l.clear=0}
      if(l.stock||!l.held)continue;
      if(occupied[i]){
        // If a player jumps beneath a releasing fork, arrest the drop
        // and take it back up rather than putting a second hull on them.
        l.clear=0;l.drop=Math.max(0,l.drop-dt*2.8);continue;
      }
      l.clear+=dt;
      if(l.clear<.24)continue;
      l.drop=Math.min(1,l.drop+dt/.72);
      if(l.drop===1){
        l.trayRing=l.forkRing;l.forkRing=null;
        l.landed=true;l.stock=true;l.held=false;l.clear=l.drop=0;l.deliveries++;
      }
    }
    spacing=Math.max(0,spacing-dt);
    if(lifting)age=Math.min(climbTime,age+dt);
    if(!lifting&&pending.length&&spacing===0){
      lifting=pending.shift();age=0;spacing=sortTime+.15;
    }
    for(const l of lanes){
      if(l.held)continue;
      if(l.age<0){
        if(lifting){
          l.accepted=true;l.cargo=lifting;l.age=age;lifting=null;
        }else{
          if(spacing>0)continue;
          l.age=0;spacing=sortTime+.15;
        }
      }else if((l.age+=dt)>=journey){
        l.forkRing=l.cargo;l.cargo=null;
        l.arrived=true;l.held=true;l.age=-1;
      }
    }
  }
  return {lanes,tick,take,enqueue(b){pending.push(b)},get lifting(){return lifting},get liftAge(){return age},reset(){tick(0,false,null,null)},get transfer(){return lanes.findIndex(l=>l.age>=climbTime)}};
}

// Flush return rollers, with the final raft length completely inside a
// hood. The covered handoff feeds the existing uphill return.
function runoutReturn(parent,b,finishAsset){
  const g=group(parent,0,b.height,b.z),length=b.start-b.end;
  returnCase(g,b,finishAsset);
  // One draw for the rotating rack. The drum axis is local Z, so a
  // positive rotation sends the upper surface towards the western hood.
  const count=Math.ceil(length/.24),pitch=length/count,radius=.107;
  const drum=new T.CylinderGeometry(radius,radius,2*b.halfWidth,16,1,true).rotateX(Math.PI/2);
  const station=new T.InstancedBufferAttribute(new Float32Array(count),1);
  drum.setAttribute('station',station);
  // Share the park's existing reflection cards. Keep steel legible when
  // the rack builds before those cards are available.
  const probe=finishAsset?.existingProbe?.()??null;
  const finish=new T.MeshStandardMaterial({
    color:steel,metalness:probe ? .78 : .48,roughness:.38,envMap:probe,envMapIntensity:.83
  });
  finish.customProgramCacheKey=()=>'palm-return-drums-pbr-1';
  finish.onBeforeCompile=s=>{
    s.vertexShader='attribute float station; varying vec4 drumPoint;\n'+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n drumPoint=vec4(position,station);');
    s.fragmentShader='varying vec4 drumPoint;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        // Paint in cylinder space. Separate slices line up at top dead
        // centre and pass under the rollers together, never a floating decal.
        float along=drumPoint.w-drumPoint.x;
        float across=abs(drumPoint.z);
        float d=abs(mod(along+.85*across+.52,2.855)-1.4275);
        float edge=max(.009,fwidth(d)*.55);
        float mark=(1.-smoothstep(.105-edge,.105+edge,d))*
          (1.-smoothstep(.67,.70,across))*smoothstep(-.012,.024,drumPoint.y);
        float grain=dot(drumPoint.xy,vec2(5.,7.));
        diffuseColor.rgb*=.88+.16*grain;
        if(across>.93)diffuseColor.rgb*=.36;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.51,.024),mark);
      `)
      .replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        // The dark end bands read as rubber. The rotating safety paint
        // also stays dielectric, using the exact same mask as its colour.
        float collar=across>.93?1.:0.;
        metalnessFactor*=1.-max(collar,mark);
        roughnessFactor=mix(mix(roughnessFactor,.83,collar),.39,mark);
      `);
  };
  const rack=new T.InstancedMesh(drum,finish,count),matrix=new T.Matrix4();
  rack.name='Palm return drums';rack.receiveShadow=true;
  rack.instanceMatrix.setUsage(T.DynamicDrawUsage);
  for(let i=0;i<count;i++)station.setX(i,(i+.5)*pitch);
  let phase=0;
  function rotate(){
    // Modest cadence for readable paint at gameplay distances. Stagger
    // adjacent arrow groups so the whole row never flashes in unison.
    for(let i=0;i<count;i++){
      const u=station.getX(i);
      matrix.makeRotationZ(phase-Math.floor((u+.52)/2.855)*1.26);
      matrix.setPosition(b.start-u,-radius,0);
      rack.setMatrixAt(i,matrix);
    }
    rack.instanceMatrix.needsUpdate=true;
  }
  rotate();
  g.add(rack);
  // One sliding shutter. It rises before the bow reaches the opening,
  // closes behind the stern and only then releases the pooled mesh.
  const shutter=group(g,b.hood-.04,.95,0);
  box(shutter,0x152d45,0,-.48,0,.065,.98,2.14);
  for(let i=1;i<=5;i++)box(shutter,0x33546b,.035,-i*.16,0,.02,.035,2.14);
  box(shutter,amber,.04,-.91,0,.02,.05,2.14);
  bake(shutter).castShadow=false;
  return (open,dt)=>{
    shutter.scale.y=Math.max(.015,1-open);
    if(dt>0){phase=(phase+dt*4.2)%(2*Math.PI);rotate()}
  };
}

export function palmStationView(live,d,player,finish){
  const {staff,palm,origin:O}=d,adult=palm.ringScale(false),showFork=palmFeed(live,staff,O,adult,finish);
  const flow=palmDispatch(),stock=staff.trays.map(()=>palmRaft(live,adult));
  // Transient presentation state, never part of the saved pump flags.
  palm.dispatch=flow;
  const belt=returnBelt((d.hillside.chute.z0+d.hillside.chute.z1)/2);
  const supply=staff.trays.map(()=>palmRaft(live,adult)),poses=staff.trays.map(t=>returnPose(belt,t.x-O));
  for(let i=0;i<3;i++)supply[i].name='Palm return '+i;
  let hero=palmRaft(live,adult),unassigned=null;
  const guests=staff.trays.map(()=>palmRaft(live,adult));
  const occupied=[false,false,false],depart=[false,false,false];
  const queue=palm.queue,lastGuest=[null,null,null];
  const shutter=runoutReturn(live,queue.belt,finish);
  // Each boat stays with its rider even when another dispatch uses the
  // same lane. Recycle only after the boat has rolled under the hood.
  const returning=new Map(),spares=[];
  for(const m of guests)m.visible=false;
  let clock=null,lastRide=null,heroLoaded=false;
  const follow=(m,x,y,z,heading)=>{
    m.visible=true;
    m.position.set(x,y-.08,z);
    m.rotation.y=heading;
  };
  return (time,shutdownAge,hideSlides=false)=>{
    const dt=clock===null?0:Math.min(.1,Math.max(0,time-clock));clock=time;
    const running=d.slide.ready(),ride=running&&d.sliding?.course?d.sliding:null;
    const lane=ride?(ride.course===d.slide?2:palm.leads.indexOf(ride.course)):-1;
    queue.tick(dt,player,time);
    hero.visible=false;
    // The actor can become tray stock again, including after a map reset.
    if(!palm.raft?.ringFit&&hero.geometry===openRing){
      hero.geometry=template.geometry;
      width(hero,adult);
    }
    let opening=0,guestX=queue.sweptX;
    for(const [a,m] of returning){
      const at=running&&(a.phase==='pool'||a.phase==='walk')&&queue.raftAt(a,a.pose());
      if(!at){
        m.visible=m.castShadow=false;m.geometry=template.geometry;
        width(m,adult);spares.push(m);returning.delete(a);continue;
      }
      if(a.phase==='pool'&&a.age>1.25)m.geometry=openRing;
      m.position.set(at[0],at[1],at[2]);m.rotation.set(at[4]||0,at[3],at[5]||0,'YXZ');
      if(a.phase==='walk'&&a.walk>=queue.rollAt){
        guestX=Math.min(guestX,at[0]);
        const u=Math.max(0,Math.min(1,(queue.belt.hood+2.65-at[0])/1.5,1-(a.walk-queue.hiddenAt)/.34));
        opening=Math.max(opening,u*u*(3-2*u));
      }
    }
    if(running&&d.spares?.rollPalm)
      opening=Math.max(opening,d.spares.rollPalm(dt,queue.belt,flow,guestX));
    shutter(queue.sweepShutter(opening),running?dt:0);
    for(let i=0;i<3;i++){
      const t=staff.trays[i],a=queue.riders[i];
      occupied[i]=queue.atMouth(i)||Math.abs(player.x-t.x)<1.65&&Math.abs(player.z-t.z)<1.44&&Math.abs(player.y-t.h)<4;
      depart[i]=false;
      const rider=lastGuest[i];
      if(rider?.phase==='pool'&&running){
        const boat=guests[i],at=queue.raftAt(rider,rider.pose());
        returning.set(rider,boat);
        boat.visible=boat.castShadow=true;
        boat.position.set(at[0],at[1],at[2]);boat.rotation.y=at[3];
        guests[i]=spares.pop()||palmRaft(live,adult);
      }
      if(a&&a!==lastGuest[i]){
        depart[i]=true;
        const tmp=guests[i];guests[i]=stock[i];stock[i]=tmp;
      }
      lastGuest[i]=a;
      guests[i].visible=!!a;
      if(a){
        width(guests[i],palm.ringScale(a.kid));
        const pose=a.pose();
        if(pose.z<13.2&&pose.y>27)occupied[i]=true;
        follow(guests[i],pose.x,pose.y-.12,pose.z,pose.h);
        guests[i].visible=!hideSlides;
      }
    }
    if(ride&&ride!==lastRide){
      // A bare jump neither consumes nor restarts a pending delivery.
      heroLoaded=!!palm.raft?.mounted&&flow.lanes[lane].stock;
      depart[lane]||=heroLoaded;
      if(heroLoaded){
        const spare=hero;hero=stock[lane];stock[lane]=spare;
        width(hero,adult);hero.quaternion.identity();
      }
    }
    lastRide=ride;
    if(ride&&heroLoaded){
      follow(hero,player.x-O,player.y,player.z,player.face);
    }else if(palm.raft){
      const r=palm.raft;
      hero.visible=true;
      if(r.mounted){
        const floatY=palm.waveHull(player,time)??Math.max(player.y-.08,d.runout.surface-.16);
        hero.position.set(player.x-O,floatY*r.seat+(player.y+.28)*(1-r.seat),player.z);
        hero.rotation.y=player.face;
      }else{
        const localY=r.afloat?palm.waveHull(r,time):null;
        hero.position.set(r.x-O,localY??(r.y+r.settle+(r.afloat ? .025*Math.sin(time*3) : 0)),r.z);
        hero.rotation.y=r.face;
      }
      if(r.ringFit)fitSwimRing(hero,r);
    }
    // A tray hull may be handed to a rider, then recycled through the
    // hidden feed. Assign depth ownership after each swap, never on the
    // template. The departing mesh keeps casting through pool and carry,
    // including its switch to openRing when the passenger steps out.
    hero.castShadow=hero.visible;
    for(const m of guests)m.castShadow=m.visible;
    flow.tick(dt,running,occupied,depart);
    const lanes=flow.lanes;
    if(flow.lifting){
      unassigned??=palmRaft(live,adult);
      unassigned.visible=true;poses[0](unassigned,flow.liftAge);
    }else if(unassigned)unassigned.visible=false;
    for(let i=0;i<3;i++){
      const l=lanes[i];
      if(l.accepted&&unassigned){
        const old=supply[i];supply[i]=unassigned;unassigned=old;old.visible=false;
      }
      // Exchange references, not poses. The very same mesh goes uphill,
      // waits on the forks and lands on the water in the vacated tray.
      if(l.arrived){
        const old=showFork.boats[i];
        showFork.boats[i]=supply[i];supply[i]=old;
        const boat=showFork.boats[i];
        boat.quaternion.identity();boat.position.set(staff.trays[i].x-O,32.93,staff.trays[i].z);
      }
      const t=staff.trays[i];
      if(l.landed){
        const old=stock[i];stock[i]=showFork.boats[i];showFork.boats[i]=old;
      }
      // Fit a junior tray during the approach. Keep that hull through
      // launch, pool, carrying and rollers, until hidden under the hood.
      const boarder=queue.boarding;
      const junior=boarder?.lane===i&&boarder.kid?Math.min(1,boarder.age*1.65):0;
      width(stock[i],adult+(palm.ringScale(true)-adult)*junior);
      stock[i].castShadow=false;
      stock[i].visible=l.stock;
      stock[i].position.set(t.x-O,t.h+.12,t.z);
      // Cinematic only. Let the waiting rings coast to a stop in the trays.
      if(shutdownAge!=null){
        const travel=1-Math.max(0,1-shutdownAge/1.45)**2;
        // Coast to the level seat at station zero, before the fall.
        stock[i].position.z+=.76*(travel-1);
        stock[i].position.y+=.067*Math.sin(8*shutdownAge+i)*(1-travel);
      }
      showFork(i,l.drop*l.drop,l.held);
      supply[i].visible=l.age>=0;
      if(supply[i].visible)poses[i](supply[i],l.age);
    }
  };
}
