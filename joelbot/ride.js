import * as T from './vendor/three.module.min.js';
import {part,group,box,ring,rod,bake,tube} from './models.js';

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
  for(const r of [1.05,1.48])ring(bars,white,0,.035,jet.z,r,.061).rotation.x=Math.PI/2;
  bake(bars);
  const geyser=group(lane,jet.x,0,jet.z);
  for(let i=0;i<9;i++){
    const a=i*2*Math.PI/9,x=Math.cos(a),z=Math.sin(a);
    tube(geyser,i%2?white:0x53fafa,[[.63*x,0,.63*z],[.36*x,1.15,.36*z],
      [.61*x,1.92,.61*z],[.89*x,1.69,.89*z]],.079);
  }
  const spray=bake(geyser);
  spray.material.transparent=true;spray.material.opacity=.68;spray.material.depthWrite=false;
  const decor=group(lane);
  for(const side of [-1,1]){
    for(const z of [-138,-143,-148]){
      const x=side*4.91;
      rod(decor,white,x,.85,z,.058,1.74);
      box(decor,side>0?coral:gold,x-side*.31,1.49,z,.67,.4,.064,.029);
    }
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
  bake(decor);
  const shards=[];
  for(let j=0;j<4;j++)for(let i=0;i<5;i++){
    const x=(i-2)*1.2,z=(j-1.5)*1.25;
    const tile=group(lane,x,cracked.h,cracked.z+z);
    box(tile,(i+j)%2?coral:0xff7827,0,-.21,0,1.175,.42,1.225,.055);
    tube(tile,0x862f39,[[-.49,.01,-.25],[-.09,.01,0],[-.19,.01,.16],[.46,.01,.27]],.032);
    const mesh=bake(tile);
    shards.push({tile,x,z,mesh});
  }
  return (s,eye,blocksCamera)=>{
    geyser.scale.y=1+.14*Math.sin(s.time*6);
    geyser.rotation.y=.67*s.time;
    const age=cracked.broken?s.time-cracked.brokeAt:0;
    const behind=blocksCamera({min:{x:-3,y:cracked.h-.42,z:cracked.z-2.5},
      max:{x:3,y:cracked.h,z:cracked.z+2.5}},eye);
    for(const {tile,x,z,mesh} of shards){
      tile.visible=age<.59;
      if(!tile.visible)continue;
      tile.position.set(x*(1+age),cracked.h+age*(2-12*age),cracked.z+z*(1+age));
      tile.rotation.set(age*z*2,0,age*x*2);
      tile.scale.setScalar(1-age*age*2.7);
      mesh.material.transparent=true;
      mesh.material.opacity=behind&&!cracked.broken?.08:1;
      mesh.material.depthWrite=!behind||cracked.broken;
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
  return (p,{heading,sweepOut,flare})=>{
    sweep.visible=sweepOut>0;
    if(!sweep.visible)return;
    sweep.position.set(p.x,p.y+.56,p.z);
    sweep.rotation.set(.09,heading,.085,'YXZ');
    sweep.scale.setScalar(.55+.04*sweepOut+.41*flare);
    for(const m of sweep.children)m.material.opacity=m.userData.alpha*sweepOut;
  };
}
