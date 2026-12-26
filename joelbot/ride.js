import {indexStaticStone} from './exact-static-index.js?v=0.1295.0-dev-public';
import * as T from './vendor/three.module.min.js';
import {part,group,box,ring,rod,bake,tube} from './models.js?v=0.10.0';

const gold=0xffae12,aqua=0x08ced7,white=0xfff8dc,coral=0xff4d37;
export function rideCourse(scene,{ramp,rails,jet,lagoon,cracked}){
  const lane=group(scene);
  const slope=group(lane,0,(ramp.top+ramp.bottom)/2,(ramp.from+ramp.to)/2);
  const length=Math.hypot(ramp.from-ramp.to,ramp.top-ramp.bottom);
  slope.rotation.x=-Math.atan2(ramp.top-ramp.bottom,ramp.from-ramp.to);
  box(slope,aqua,0,-.23,0,ramp.width,.46,length,.12);
  for(const side of [-1,1]){
    box(slope,white,side*2.85,.033,0,.28,.21,length,.085);
    box(slope,0x0281c6,side*1.73,.008,0,.082,.012,length);
    for(let i=0;i<5;i++){
      box(slope,white,side*.45,.018,4-2*i,1.12,.025,.2).rotation.y=-side*.49;
    }
  }
  bake(slope);
  const bars=group(lane);
  for(const {x,from,to,h,grade} of rails){
    tube(bars,gold,[[x,h-.13,from],[x,h+(to-from)*grade-.13,to]],.134);
    for(let z=from;z>to;z-=3){
      const y=h+(z-from)*grade;
      rod(bars,0x055c89,x,(y-6.31)/2,z,.1,y+5.89);
      box(bars,coral,x,y-.47,z,.48,.28,.55,.065);
      box(bars,white,x,y-.47,z,.49,.15,.2);
    }
  }
  for(const x of [-5,5]){
    box(bars,0x1387a9,x,-3,lagoon.z,.19,6,lagoon.d);
    box(bars,white,x,0,lagoon.z,.28,.15,lagoon.d,.05);
  }
  box(bars,0x148db6,0,-4,lagoon.z,10,.2,lagoon.d);
  const railMesh=bake(bars);
  if(railMesh.geometry.attributes.position.count===17220)indexStaticStone(railMesh);
  const updateJet=fountain(lane,jet);
  const decor=group(lane);
  for(const side of [-1,1]){
    for(const z of [-138,-143,-148]){
      const x=side*4.91;
      rod(decor,white,x,.85,z,.058,1.74);
      box(decor,side>0?0xff277f:gold,x-side*.31,1.49,z,.67,.4,.064,.029);
    }
    // Candy-coloured pennants mark both edges of the arena.
    for(let i=0;i<14;i++){
      const flag=rod(decor,[0xff3378,0xffd640,0x33edff,0x965aff][i%4],side*5.81,1.83,-162.25-i, .33,.49,0);
      flag.scale.x=.13;
      flag.rotation.x=.16*Math.sin(i);
    }
    box(decor,white,side*5.81,2.08,-169,.034,.034,14);
    for(const z of [-162,-169,-176]){
      const x=side*5.81;
      rod(decor,white,x,1.13,z,.073,1.85);
      rod(decor,coral,x,1.85,z,.103,.49);
      ring(decor,gold,x,2.19,z,.29,.062);
    }
    for(const x of [side*1.63,side*3.25])box(decor,white,x,.211,-167,.078,.017,20);
    for(const z of [-163,-172])for(const r of [1.22,1.4]){
      ring(decor,white,side*3,.216,z,r,.035).rotation.x=Math.PI/2;
    }
  }
  const decorMesh=bake(decor);
  if(decorMesh.geometry.attributes.position.count===45216)indexStaticStone(decorMesh);
  const shards=[],tileArt=[];
  for(let j=0;j<4;j++)for(let i=0;i<5;i++){
    const x=(i-2)*1.2,z=(j-1.5)*1.25;
    const tile=group(lane,x,cracked.h,cracked.z+z),style=(i+j)%2;
    let mesh;
    if(tileArt[style]){
      // Identical baked geometry per colour. Each tile retains its own
      // material because a break or camera occlusion fades it independently.
      const art=tileArt[style];
      mesh=part(tile,art.geometry,art.material.clone());
    }else{
      box(tile,style?coral:0xff7827,0,-.21,0,1.175,.42,1.225,.055);
      tube(tile,0x862f39,[[-.49,.01,-.25],[-.09,.01,0],[-.19,.01,.16],[.46,.01,.27]],.032);
      mesh=tileArt[style]=bake(tile);
    }
    shards.push({tile,x,z,mesh,cell:cracked.tiles[j*5+i]});
  }
  return (s,eye,blocksCamera,camera)=>{
    updateJet(s.time,eye,camera);
    const behind=blocksCamera({min:{x:-3,y:cracked.h-.42,z:cracked.z-2.5},
      max:{x:3,y:cracked.h,z:cracked.z+2.5}},eye);
    for(const {tile,x,z,mesh,cell} of shards){
      const age=cell.broken?s.time-cell.brokeAt:0;
      tile.visible=age<.59;
      if(!tile.visible)continue;
      tile.position.set(x+age*(cell.dx||0),cracked.h+age*(2-12*age),cracked.z+z+age*(cell.dz||0));
      tile.rotation.set(age*z*2,0,age*x*2);
      tile.scale.setScalar(1-age*age*2.7);
      mesh.material.transparent=true;
      const {x:tx,y:ty,z:tz}=tile.position;
      const occludes=cell.broken?blocksCamera({
        min:{x:tx-.89,y:ty-.91,z:tz-.89},max:{x:tx+.89,y:ty+.74,z:tz+.89}
      },eye):behind;
      mesh.material.opacity=occludes?.065:cell.broken?Math.max(0,1-age*1.65):1;
      mesh.material.depthWrite=!occludes;
    }
  };
}

export function spinTrail(scene){
  const sweep=group(scene);
  // Curved, tapered volumes read from both overhead and low chase cameras.
  function smear(radius,height,width,thickness,arc,offset,rise,color,alpha){
    const vertices=[],indices=[];
    for(let i=0;i<=32;i++){
      const u=i/32,a=offset+arc*u;
      const taper=Math.pow(1-u,.75)*Math.min(1,.65+8*u);
      for(let j=0;j<8;j++){
        const b=j*Math.PI/4,r=radius+width*taper*Math.cos(b)-.23*u*u;
        vertices.push(Math.cos(a)*r,height+rise*u+thickness*taper*Math.sin(b),Math.sin(a)*r);
        const k=i*8+j,n=i*8+(j+1)%8;
        if(i<32)indices.push(k,n,k+8,n,n+8,k+8);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setIndex(indices);
    const mat=new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,side:T.DoubleSide});
    mat.forceSinglePass=true;
    for(const turn of [0,Math.PI]){
      const m=part(sweep,geo,mat,0,0,0);
      m.castShadow=m.receiveShadow=false;m.rotation.y=turn;m.userData.alpha=alpha;
    }
  }
  smear(.86,.01,.36,.22,2.95,.04,-.13,0xff610b,.82);
  smear(1.19,0,.23,.16,2.62,.06,.11,0xfffada,.96);
  smear(1.42,.015,.084,.086,2.36,-.08,-.14,0x17eceb,.98);
  smear(1.54,.035,.046,.043,1.81,.21,.15,0xffffff,1);
  smear(1.12,-.17,.094,.056,2.72,.58,-.11,0xffb514,.96);
  smear(.79,.28,.083,.035,2.29,.32,-.14,0xfff4ac,.93);
  const spiral=group(scene);
  for(const side of [-1,1]){
    const path=Array.from({length:36},(_,i)=>{
      const u=i/35,a=u*7.6,r=side*(.42+.42*u);
      return [r*Math.cos(a),.17+u*1.84,r*Math.sin(a)];
    });
    const ribbon=tube(spiral,new T.MeshBasicMaterial({color:side>0?0xffbc21:0x9cffff,
      transparent:true,opacity:.86,depthWrite:false}),path,.048);
    ribbon.castShadow=ribbon.receiveShadow=false;
  }
  return (p,{heading,sweepOut,flare,barrel,roll})=>{
    spiral.visible=barrel>.01;
    if(spiral.visible){
      spiral.position.set(p.x,p.y,p.z);spiral.rotation.y=-roll;
      spiral.scale.set(barrel,barrel,barrel);
    }
    sweep.visible=sweepOut>0;
    if(!sweep.visible)return;
    sweep.position.set(p.x,p.y+.56,p.z);
    sweep.rotation.set(.09,heading,.085,'YXZ');
    sweep.scale.setScalar(.55+.04*sweepOut+.41*flare);
    for(const m of sweep.children)m.material.opacity=m.userData.alpha*sweepOut;
  };
}

// A pressure jet breaks into crests and falls back into the pool.
// All water parcels share one draw call.
function fountain(lane,jet){
  const base=group(lane,jet.x,.045,jet.z);
  ring(base,0xff9a18,0,0,0,1.44,.135).rotation.x=Math.PI/2;
  for(let i=0;i<8;i++){
    const arc=part(base,new T.TorusGeometry(1.44,.142,8,9,.31),white,0,0,0);
    arc.rotation.set(Math.PI/2,0,i*Math.PI/4);
  }
  bake(base);
  // Continuous tapered streams. A travelling ripple changes the width and
  // highlights while the last part of each arc separates into falling drops.
  const streams=12,steps=24,sides=8,n=streams*(steps+1)*sides;
  const geo=new T.BufferGeometry(),indices=[];
  const pos=new T.BufferAttribute(new Float32Array(n*3),3);
  const tint=new T.BufferAttribute(new Float32Array(n*3),3);
  for(let i=0;i<streams;i++)for(let j=0;j<steps;j++)for(let k=0;k<sides;k++){
    const b=(i*(steps+1)+j)*sides,l=b+k,r=b+(k+1)%sides;
    indices.push(l,l+sides,r,r,l+sides,r+sides);
  }
  geo.setAttribute('position',pos);geo.setAttribute('color',tint);geo.setIndex(indices);
  const flow=part(base,geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),0,0,0);
  flow.castShadow=flow.receiveShadow=false;
  // Both animated meshes are entirely contained in this conservative local sphere.
  geo.boundingSphere=new T.Sphere(new T.Vector3(0,0,0),6);
  const blue=new T.Color(0x009fef),ice=new T.Color(0x60efff),whitecap=new T.Color(0xe5ffff);
  const water=new T.InstancedMesh(new T.SphereGeometry(1,10,8),
    new T.MeshPhongMaterial({shininess:70,specular:0x88eaff}),256);
  water.boundingSphere=new T.Sphere(new T.Vector3(0,0,0),6);base.add(water);
  const frustum=new T.Frustum(),projection=new T.Matrix4(),worldBounds=new T.Sphere(new T.Vector3(),6);
  const tmp=new T.Object3D(),up=new T.Vector3(0,1,0),dir=new T.Vector3(),color=new T.Color();
  let index;
  function parcel(x,y,z,r,h,tint){
    tmp.position.set(x,y,z);tmp.scale.set(r,h,r);
    tmp.quaternion.setFromUnitVectors(up,dir.normalize());
    tmp.updateMatrix();water.setMatrixAt(index,tmp.matrix);water.setColorAt(index++,color.set(tint));
  }
  return (t,eye,camera)=>{
    base.visible=Math.abs(eye.z-jet.z)<46;
    if(!base.visible)return;
    if(camera){
      camera.updateMatrixWorld();
      base.updateWorldMatrix(true,false);
      frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      worldBounds.copy(geo.boundingSphere).applyMatrix4(base.matrixWorld);
      if(!frustum.intersectsSphere(worldBounds))return;
    }
    index=0;
    for(let i=0;i<streams;i++){
      const a=i*2.4,c=Math.cos(a),s=Math.sin(a);
      const height=(i%3===0?2.68:1.46+.42*Math.cos(i*7))+.18*Math.sin(t*7+i);
      const width=i%3===0?.86:1.5;
      for(let j=0;j<=steps;j++){
        const u=j/steps*.66,d=.08+u*width,vy=4*height*(1-2*u);
        const length=Math.hypot(vy,width),wave=Math.sin(u*26-t*16+i);
        const r=(.209+.022*wave)*(1-.55*u)*(1-T.MathUtils.smoothstep(u,.54,.66));
        const y=4*height*u*(1-u);
        for(let k=0;k<sides;k++){
          const b=k*Math.PI*2/sides,v=Math.cos(b),w=Math.sin(b);
          const ix=(i*(steps+1)+j)*sides+k,radial=d+r*v*vy/length;
          pos.setXYZ(ix,radial*c-r*w*s,y-r*v*width/length,radial*s+r*w*c);
          color.copy(blue).lerp(ice,.46+.24*w+.20*wave).lerp(whitecap,
            Math.max(.79*T.MathUtils.smoothstep(u,.37,.62),k===2?.62:0));
          tint.setXYZ(ix,color.r,color.g,color.b);
        }
      }
      for(let j=0;j<8;j++){
        const u=(t*(.83+.02*i)+j/8)%1;
        const d=.17+width*u,r=(.028+.053*(j%3)/2)*Math.sin(u*Math.PI);
        dir.set(width*c,1-2*u,width*s);
        parcel(d*c,4*(height+.15+.17*(j%4))*u*(1-u),d*s,r,r*1.62,j%2?white:0x5befff);
      }
    }
    pos.needsUpdate=tint.needsUpdate=true;
    dir.copy(up);
    for(let i=0;i<56;i++){
      const a=i*2.4,u=(t*1.5+i*.37)%1,d=.42+u*.91;
      parcel(d*Math.cos(a),.075+.1*Math.sin(Math.PI*u),d*Math.sin(a),.19+.06*Math.cos(i),.18*(1-u)+.03,i%3?white:0x9cfafa);
    }
    water.count=index;water.instanceMatrix.needsUpdate=true;water.instanceColor.needsUpdate=true;
  };
}
