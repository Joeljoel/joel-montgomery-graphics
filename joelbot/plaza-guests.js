import {advanceWalk,plantSteps,reactRig,resetReactionRig} from './guest-walk.js?v=0.479.0-dev';
import {visitorArt} from './guest-art.js?v=0.1513.0-dev-style1161-hull1162';
import * as T from './vendor/three.module.min.js';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
import {group,part,bake} from './models.js?v=0.1575.0-dev';
import {detailed} from './crowd.js?v=0.1517.0-dev&npc=1';

// Simplified Joelbot proportions. Bake by joint rather than animating a
// second player rig. Nothing here registers as a platform, actor or pickup.
// v0.77: exported for the returning staff (staff-crew.js); dress(parts) adds a costume before baking.
export function guest(parent,accent,seated,dress,articulate=false,{freeLegs=false,kid=false,cast,wardrobe=dress?.name,clothes}={}){
  const root=group(parent),body=group(root),head=group(body,0,seated ? .64 : .96,0);
  const shell=0xfff2d1,boot=0x172a49;
  function mould(g,c,x,y,z,w,h,d,r){
    return part(g,new RoundedBoxGeometry(w,h,d,1,r),c,x,y,z);
  }
  const legs=[],arms=[];
  for(const side of [-1,1]){
    if(articulate)arms.push(group(body,side*.25,.62,0));
    if(!seated)legs.push(group(root,side*.107,.37,0));
    else if(freeLegs)legs.push(group(body,side*.116,.12,.075));
  }
  if(kid)root.scale.setScalar(.83);
  const rig={root,body,head,legs,arms,casting:false,
    cast(active){
      if(active===rig.casting)return;
      rig.casting=active;
      root.traverse(o=>{if(o.isMesh)o.castShadow=active});
    }};
  // Only bake accessories on the first installation of each dressed layout.
  const extras=dress?()=>{
    const head=new T.Group(),body=new T.Group();
    dress({head,body,mould,shell,boot});
    return {head:bake(head)?.geometry,body:bake(body)?.geometry};
  }:null;
  if(visitorArt(rig,accent,{kid,seated,freeLegs,articulate,cast,wardrobe,extras,clothes}))return rig;

  // Synchronous meshes until the optional template is ready, also used offline.
  mould(head,accent,0,0,0,.69,.6,.61,.235);
  mould(head,shell,0,0,.175,.63,.45,.34,.15);
  mould(head,0x06182d,0,0,.215,.575,.39,.315,.138);
  mould(body,accent,0,seated ? .26 : .52,0,.44,.43,.38,.16);
  mould(body,shell,0,seated ? .25 : .51,.12,.36,.29,.19,.09);
  mould(body,boot,0,seated ? .14 : .36,0,.33,.17,.32,.065);
  for(const side of [-1,1]){
    for(let row=-3;row<=3;row++)for(let col=-1;col<=1;col++){
      if(col&&Math.abs(row)===3)continue;
      part(head,new T.PlaneGeometry(.0194,.0194),0x67fff0,(side*5+col)*.023,row*.023,.374);
    }
    part(head,new T.CylinderGeometry(.105,.105,.07,10),shell,side*.34,0,0).rotation.z=Math.PI/2;
    part(head,new T.CylinderGeometry(.067,.067,.08,10),accent,side*.35,0,0).rotation.z=Math.PI/2;
    const shoulder=articulate?arms[side>0?1:0]:body;
    const arm=mould(shoulder,boot,articulate?0:side*.25,articulate?-.13:seated?.18:.49,0,.105,.28,.13,.05);
    arm.rotation.z=side*.32;
    mould(shoulder,shell,side*(articulate?.044:.294),articulate?-.255:seated?.085:.365,seated?-.04:.075,.15,.16,.17,.07);
    if(articulate)bake(shoulder);
    // The opening rider can unfold the same seated geometry at takeoff.
    // Other seated guests keep their legs batched into the body.
    if(seated){
      const hip=freeLegs?legs[side>0?1:0]:body;
      const x=freeLegs?0:side*.116,y=freeLegs?0:.12,z=freeLegs?0:.075;
      mould(hip,shell,x,y,z+.135,.14,.27,.145,.06).rotation.x=Math.PI/2;
      mould(hip,boot,x,y,z+.305,.18,.13,.25,.056).rotation.x=-1.28;
      if(freeLegs)bake(hip);
    }else{
      const leg=legs[side>0?1:0];
      mould(leg,shell,0,-.14,0,.14,.27,.145,.06);
      mould(leg,boot,0,-.305,.04,.18,.13,.25,.056);
      bake(leg);
    }
  }
  dress?.({head,body,mould,shell,boot});
  const face=bake(head);bake(body);
  // Keep the provisional display luminous in shade, without a separate eye draw.
  face.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(.04,.58,.72)*step(.99,vColor.g)*(1.-step(.2,vColor.r));');
  };
  root.traverse(m=>{if(m.isMesh){m.castShadow=false;m.receiveShadow=true}});
  return rig;
}

export function plazaGuests(parent,height,evac){
  const visible=()=>true;
  const patch=group(parent,-7.3,height,11.4);
  const walker=guest(patch,0x147fae,false),child=guest(patch,0xb464cf,true,null,false,{kid:true});
  child.root.position.set(-1.35,0,2.1);
  child.root.rotation.y=1.08;
  // Four metres inside the plaza rings. Ease into a pause and turn
  // at each end. Foot phase follows distance, including deceleration.
  const walk=time=>{
    const t=time%14,u=(t%7)*1.12,sign=t<7?1:-1;
    const travel=u<1?.5*u*u:u<4?u-.5:u<5?4-.5*(5-u)**2:4;
    const turn=Math.max(0,Math.min(1,u-5.8));
    return {u,sign,travel,h:(t<7?0:Math.PI)-Math.PI*turn*turn*(3-2*turn)};
  };
  const near=[false,false];
  const step=(time,camera)=>{
    // The close rigs must follow the same interrupted exit and catch-up
    // as their distance models, including the two older plaza visitors.
    if(evac?.pending||evac?.age!=null||step.far[0].blastClock?.()||walker.hiding||step.far[0].contact?.react||walker.reacting||child.reacting){
      patch.visible=true;
      for(const [i,b] of [walker,child].entries()){
        const q=step.far[i].pose(time),p=b.root;
        p.visible=near[i]=detailed(Math.hypot(camera.position.x-parent.position.x-q.x,camera.position.z-q.z,camera.position.y-q.y-.6),near[i]);
        p.position.set(q.x-patch.position.x,.045*q.v*Math.abs(Math.sin(q.s*4)),q.z-patch.position.z);
        if(!q.react?.motion)resetReactionRig(b);
        if(b.hiding){
          b.hiding=false;b.body.position.y=b.body.rotation.x=b.head.rotation.x=0;
        }
        if(q.react){
          b.reacting=true;p.position.y=q.y-height;reactRig(b,q,q.h);continue;
        }
        if(b.reacting){
          b.reacting=false;b.body.position.y=0;
          for(const limb of [...b.legs,...b.arms])limb.rotation.set(0,0,0);
        }
        p.rotation.set(0,q.h,0);
        if(!i){
          p.position.y=0;
          advanceWalk(b,p.position.x,p.position.z,time,false);
          plantSteps(b,b);
        }
        if(q.panic){
          b.hiding=true;
          b.body.rotation.x=.28*q.v+.47*q.duck-.19*q.flinch;
          b.body.position.y-=.18*q.duck;
          b.head.rotation.set(.19*q.duck-.41*q.flinch,q.look,0);
          for(const leg of b.legs)if(q.duck){
            leg.rotation.x=-.92*q.duck;
            leg.position.y=.37*Math.cos(leg.rotation.x)-.085*Math.sin(leg.rotation.x);
          }
        }
      }
      return;
    }
    walker.root.visible=child.root.visible=true;
    if(!walker.reacting){walker.root.position.x=0;walker.root.position.y=0}
    if(!child.reacting){child.root.position.set(-1.35,0,2.1);child.root.rotation.y=1.08}
    const dx=camera.position.x-parent.position.x-patch.position.x;
    const dz=camera.position.z-patch.position.z,dy=camera.position.y-height;
    patch.visible=near[0]=near[1]=visible()&&detailed(Math.hypot(dx,dy-.6,dz),near[0]);
    if(!patch.visible)return;
    // NPC follow-up: contact: a reacting plaza guest follows the shared overlay pose (same as the far tier), then resumes.
    for(const [i,b] of [walker,child].entries()){
      const e=step.far[i],hit=e.contact?.react?e.pose(time):null;
      if(!hit?.react?.motion)resetReactionRig(b);
      if(hit?.react){b.reacting=true;b.root.position.set(hit.x-patch.position.x,hit.y-height,hit.z-patch.position.z);reactRig(b,hit,hit.h)}
      else if(b.reacting){b.reacting=false;b.root.rotation.set(0,i?1.08:0,0);b.body.position.y=0;for(const leg of b.legs)leg.rotation.set(0,0,0)}
    }
    if(walker.reacting)return;
    const {h,u,sign,travel}=walk(time);
    const speed=Math.max(0,Math.min(1,u,5-u));
    walker.root.position.z=sign*(travel-2);
    walker.root.rotation.y=h;
    advanceWalk(walker,0,walker.root.position.z,time,false);
    plantSteps(walker,walker);
    walker.head.rotation.y=-.46*(1-speed)*Math.cos(Math.PI*time/7);
    child.head.rotation.y=.24*Math.sin(time*.86);
    child.head.rotation.x=-.17+.085*Math.cos(time*1.68);
  };
  step.far=[
    {accent:0x147fae,shown:visible,zone:'hub',pose:time=>{const w=walk(time);return {x:patch.position.x,y:height,z:patch.position.z+w.sign*(w.travel-2),h:w.h,v:w.u<5?1:0,s:w.travel}}},
    {accent:0xb464cf,shown:visible,zone:'hub',kid:true,seated:true,pose:()=>({x:patch.position.x-1.35,y:height,z:patch.position.z+2.1,h:1.08,v:0,s:0})}];
  step.far.forEach((a,i)=>{a.bot=i?child:walker;a.hasDetail=()=>near[i];evac?.bindGuest?.(a,34+i)});
  return step;
}
