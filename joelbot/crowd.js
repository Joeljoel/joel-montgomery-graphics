import {advanceWalk,plantSteps} from './guest-walk.js?v=0.333.0-dev';
import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
import {group,part} from './models.js?v=0.10.0';
import {guest} from './plaza-guests.js?v=0.342.0-dev';
import {dressers} from './staff-crew.js?v=0.342.0-dev';

// v0.98 crowd view. Agents (greybox.js d.crowd) are pure functions of time; this draws them in two tiers:
//  - near (< NEAR, hysteresis): each agent's own baked Joelbot-style robot (plaza-guests.js guest), costumed, with
//    walk cycle and idle head turns. Rigs are built gradually as people approach (prewarm ring), never all at once.
//  - far (to FAR, where the fog is total): one simplified robot per agent in two instanced meshes (2 draw calls for
//    the whole crowd), frustum-culled per instance and updated less often at long range.
// Zone gating: Filter Works staff draw only with the camera in (or above) the works; hub people hide while the camera
// is inside the works below its walls. Extra far entries let the older plaza guests and staff share the far tier.
// Full rigs remain animated farther out. Keep the outer population and long-range cadence fixed.
export const NEAR=42,FAR=100;
const compact=globalThis.matchMedia?.('(max-width: 720px), (pointer: coarse)');
export function detailRadius(){return compact?.matches?36:NEAR}
export function detailed(dist,wasNear,radius=detailRadius()){
  return dist<radius+(wasNear?HYST:-HYST);
}
// The camera this frame will actually render from. view.js applies Photo Flight's free camera after the world updates,
// so culling would otherwise follow the hidden chase camera; the follow camera's matrices are refreshed for this frame.
const scratch=new T.PerspectiveCamera();
export function viewCamera(camera,free){
  if(!free){camera.updateMatrixWorld();return camera}
  scratch.projectionMatrix.copy(camera.projectionMatrix);scratch.position.set(free.x,free.y,free.z);
  scratch.rotation.set(free.pitch,free.yaw,0,'YXZ');scratch.updateMatrixWorld(true);return scratch;
}
const PRE_MARGIN=10,HYST=3,SLOW=60;

function farParts(){
  // Same proportions as guest(): rounded accent shell and body; a cream face plate, dark visor, cyan eyes, boots.
  const rb=(w,h,d,r,x,y,z,c)=>{const g=new RoundedBoxGeometry(w,h,d,1,r).translate(x,y,z);if(c){const col=new T.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)col.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3))}return g};
  const accent=mergeGeometries([rb(.69,.6,.61,.2,0,.96,0),rb(.44,.43,.38,.14,0,.52,0),rb(.105,.28,.13,.05,-.25,.49,0),rb(.105,.28,.13,.05,.25,.49,0)]);
  const shell=0xfff2d1,boot=0x172a49;
  const dark=mergeGeometries([rb(.63,.45,.34,.13,0,.96,.175,shell),rb(.575,.39,.04,.1,0,.96,.33,0x06182d),rb(.06,.15,.03,.01,-.112,.97,.355,0x67fff0),rb(.06,.15,.03,.01,.112,.97,.355,0x67fff0),
    rb(.36,.29,.19,.08,0,.51,.12,shell),rb(.33,.17,.32,.06,0,.36,0,boot),rb(.14,.2,.145,.05,-.107,.2,0,shell),rb(.14,.2,.145,.05,.107,.2,0,shell),rb(.18,.13,.25,.05,-.107,.065,.04,boot),rb(.18,.13,.25,.05,.107,.065,.04,boot)]);
  return {accent,dark};
}

export function crowdView(parent,d,extra=[]){
  const C=d.crowd;if(!C)return ()=>{};
  const Z=C.zones.works,inWorks=(x,y,z,m=0)=>x>Z.x0-m&&x<Z.x1+m&&z>Z.z0-m&&z<Z.z1+m&&y<Z.roof;
  const zoneOk={hub:(cx,cy,cz)=>!inWorks(cx,cy,cz,-1),works:(cx,cy,cz)=>inWorks(cx,cy,cz,2)||cy>=Z.roof,palm:()=>true,canopy:()=>true};
  // Fixed cast slots within each zone. Never derive age from seating, a
  // transient swimming pose, accent colour, camera distance or build order.
  const children={hub:[1,4,10,15,19,22,26,29,32],canopy:[1,5,9,12],palm:[2,6,10]};
  const slots={};
  const agents=C.agents.map(a=>{
    const slot=slots[a.zone]??0;slots[a.zone]=slot+1;
    const kid=a.role==='guest'&&Boolean(a.kid??children[a.zone]?.includes(slot));
    return {a,kid,rig:null,near:false,h:null,M:new T.Matrix4(),tick:0,shown:false};
  });
  const far=[...agents.map(x=>({src:x})),...extra.map(e=>({extra:e,M:new T.Matrix4(),tick:0}))];
  const {accent,dark}=farParts(),n=far.length;
  const accentMesh=new T.InstancedMesh(accent,new T.MeshLambertMaterial({color:0xffffff}),n),darkMesh=new T.InstancedMesh(dark,new T.MeshLambertMaterial({color:0xffffff,vertexColors:true}),n);
  for(const m of [accentMesh,darkMesh]){m.castShadow=m.receiveShadow=false;m.frustumCulled=false;m.count=0;parent.add(m)}
  const col=new T.Color();far.forEach((f,i)=>{accentMesh.setColorAt(i,col.set(f.src?f.src.a.accent:f.extra.accent))});
  // Instance colours follow the slot, so slots are fixed per entry and the drawn ones are packed by a remap.
  const slotColor=far.map(f=>new T.Color(f.src?f.src.a.accent:f.extra.accent));
  const fr=new T.Frustum(),PM=new T.Matrix4(),S=new T.Sphere(new T.Vector3(),1.2),Q=new T.Quaternion(),Y=new T.Vector3(0,1,0),P=new T.Vector3(),ONE=new T.Vector3(1,1,1),SEAT=new T.Vector3(1,.72,1),QX=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),1.3);
  // Dispatch spacing permits one wake. Each pair traces a short outward arc.
  const spray=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial({color:0xd5ffff}),24);
  spray.frustumCulled=false;spray.visible=false;parent.add(spray);
  const drop=new T.Object3D(),axis=new T.Vector3(1,0,0),tilt=new T.Quaternion(),size=new T.Vector3();
  function wake(q){
    const t=q.splash;
    for(let i=0;i<24;i++){
      const j=i>>1,a=(t*2.8+j/12)%1,side=i%2?1:-1;
      const radius=(.065+.025*(j%3))*(1-a)*(1-t/1.4);
      drop.position.set(q.x-a*(2.7-t),d.runout.surface+.04+4*a*(1-a)*(.28+.48*Math.exp(-t*4)),q.z+side*(.25+a*(.6+j*.04)));
      drop.scale.set(radius,radius*1.5,radius);drop.updateMatrix();spray.setMatrixAt(i,drop.matrix);
    }
    spray.instanceMatrix.needsUpdate=true;spray.visible=true;
  }
  let built=0,last=null;
  Object.defineProperty(crowdStats,'agents',{value:agents,configurable:true});
  function rigFor(x){
    const a=x.a,dress=a.dress?dressers[a.dress]:null,clip=a.clip?dressers.clipboard:null;
    const spot=group(parent);const bot=guest(spot,a.accent,a.seated,(dress||clip)?parts=>{dress?.(parts);clip?.(parts)}:undefined,a.zone==='palm',
      {kid:x.kid,wardrobe:(a.dress||'')+(clip?'+clipboard':'')});
    spot.visible=false;x.rig={spot,bot,seed:(built*1.7)%6.3};built++;
  }
  return (time,camera,hideSlides=false)=>{
    // Debug-only cost sampling: globalThis.crowdOff hides the whole crowd (tiers and rigs) for an A/B frame time.
    spray.visible=false;
    if(globalThis.crowdOff){accentMesh.count=darkMesh.count=0;for(const x of agents)if(x.rig)x.rig.spot.visible=false;return}
    const dt=last===null?0:Math.min(.1,Math.max(0,time-last));last=time;
    const ox=parent.position.x,cx=camera.position.x-ox,cy=camera.position.y,cz=camera.position.z;
    PM.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);fr.setFromProjectionMatrix(PM);
    const radius=detailRadius();
    let builds=0,k=0;
    for(let i=0;i<far.length;i++){
      const f=far[i];let q,x=null,shown,zone,seated=false;
      if(f.src){x=f.src;shown=x.a.shown();zone=x.a.zone;seated=x.a.seated}else{shown=f.extra.shown();zone=f.extra.zone;seated=!!f.extra.seated}
      // Sheltered hub poses are inside the glass, never on the walking circuit.
      if(zone==='hub'&&d.evac?.pending)shown=true;
      if(hideSlides&&zone==='palm'&&x?.a.phase==='ride')shown=false;
      if(!shown||!zoneOk[zone](cx,cy,cz)){if(x?.rig)x.rig.spot.visible=false;if(x)x.near=false;continue}
      q=x?x.a.pose(time):f.extra.pose(time);if(q.seated)seated=true;
      const dx=q.x-cx,dy=q.y+.6-cy,dz=q.z-cz,dist=Math.sqrt(dx*dx+dy*dy+dz*dz);
      if(q.splash<1.4&&dist<45)wake(q);
      if(x){
        if(!x.rig&&dist<radius+PRE_MARGIN&&builds<2){rigFor(x);builds++}
        x.near=!!x.rig&&detailed(dist,x.near,radius);
        const roaming=x.a.roaming&&!(zone==='hub'&&(d.evac.pending||d.evac.age!=null&&d.evac.age<x.a.shelter.join));
        if(roaming)advanceWalk(x,q.x,q.z,time,x.kid,x.a.gait?.stride,x.a.offset+.11);
        if(x.h===null)x.h=q.h;
        // Turn toward the walking heading at a human pace (no snapping at corners or pauses).
        let dh=((q.h-x.h+Math.PI*3)%(Math.PI*2))-Math.PI;x.h+=dh*(roaming?1-Math.exp(-dt*9):Math.min(1,dt*5));
        // Follow the actual flume tangent. Keep the normal turn blend on the pad.
        if(q.bank!==undefined||q.splash!==undefined||q.style)x.h=q.h;
        if(x.near){
          const r=x.rig,b=r.bot,t=time+r.seed;r.spot.visible=true;r.spot.position.set(q.x,q.y,q.z);b.root.rotation.y=x.h;
          const gait=x.a.gait;
          const step=q.v?Math.sin(q.s*Math.PI*1.25*(gait?.stride??1)+(gait?.phase??0))*q.v:0;
          b.body.position.y=.024*step*step;b.body.rotation.y=-.1*step;
          if(zone==='palm'){
            // Pitch in local space so the swimmer stays aligned with the channel.
            const seat=q.seat||0,stroke=q.stroke||0,cheer=q.cheer||0,phase=time*5.5+x.a.offset*12;
            b.root.rotation.set(.38*stroke-.14*seat,x.h,-.48*(q.bank||0)+.11*stroke*Math.sin(phase),'YXZ');
            b.root.position.y=-.36*seat;
            b.shadow.visible=q.seat===undefined;
            b.head.rotation.x=-.27*stroke-.09*cheer+(q.reach||0)*(.35-.51*(q.carry||0));
            b.head.rotation.y=.14*Math.sin(t*1.7)+.27*stroke*Math.sin(phase);
            for(let j=0;j<2;j++){
              const dir=j?1:-1,arm=b.arms[j],lift=(Math.round(x.a.offset*12)%3===j?.48:1)*cheer;
              arm.scale.y=1+.65*lift+.48*stroke;
              arm.rotation.z=dir*(lift*(2.09+.13*Math.sin(t*6))+stroke*(.53+dir*.26*Math.cos(phase)));
              arm.rotation.x=-.34*dir*step+stroke*(Math.PI+dir*1.65*Math.sin(phase));
              if(q.reach||q.toss){
                // Rotate rigid arms. Hook both hands over the near edge,
                // leave one behind for a tow, or balance hands-free.
                const tow=q.pull,free=q.hat+(j?tow:0),grip=q.reach*(1-free);
                const lift=q.hoist,reach=-1.28+(j?0:2.05*tow);
                arm.rotation.x=arm.rotation.x*(1-grip)+grip*(reach*(1-lift)-2.7*lift)-q.toss*1.02;
                arm.rotation.z=dir*grip*(.18+.47*lift+(j?0:.83*tow));
              }
              b.legs[j].rotation.x=-1.32*seat+dir*(.5*step+.12*cheer*Math.sin(t*8)+.36*stroke*Math.sin(phase*2));
            }
            continue;
          }
          // Riding or floating on a standing rig: legs forward, sitting lower.
          const sit=q.seated&&!x.a.seated;b.root.position.y=sit?-.28:0;
          // v1.00 swim: tipped forward onto the front, low in the water, flutter kick.
          b.root.rotation.x=q.swim?1.3:0;if(q.swim)b.root.position.y=-.1;
          for(let j=0;j<b.legs.length;j++){const dir=j?1:-1;b.legs[j].rotation.x=q.swim?dir*.35*Math.sin(t*7):sit?-1.35:dir*.5*step}
          if(roaming)plantSteps(b,x);
          else if(x.a.roaming){
            for(const leg of b.legs){leg.position.z=0;leg.position.y=.37}
            b.body.rotation.z=0;
          }
          b.head.rotation.y=(q.look||0)+(q.v?.12:.42)*Math.sin(t*.45*(gait?.look??1)+(gait?.phase??0));b.head.rotation.x=-.05+.05*Math.sin(t*.9);
          continue;
        }
        if(x.rig)x.rig.spot.visible=false;
      }
      // Legacy rigs update first. Use their actual decision, including the plaza pair's
      // group anchor, so an individual cannot appear twice or lose both representations.
      if(dist>FAR||!x&&(f.extra.hasDetail?.()??(dist<radius)))continue;
      S.center.set(q.x+ox,q.y+.7,q.z);if(!fr.intersectsSphere(S))continue;
      const M=x?x.M:f.M,hold=x||f;
      // Throttle: beyond SLOW the far matrix refreshes every third frame (positions are time-derived, so nothing drifts).
      if(q.seat!==undefined||dist<SLOW||(hold.tick=(hold.tick+1)%3)===0||hold.fresh!==true){
        const bob=x?.a.roaming&&x.cycle!==undefined
          ? .022*x.weight*Math.sin(2*Math.PI*x.cycle)**2
          : q.v ? .03*Math.abs(Math.sin(q.s*Math.PI*1.25)) : 0;
        Q.setFromAxisAngle(Y,x?x.h:q.h);if(q.swim)Q.multiply(QX);
        if(q.seat!==undefined)Q.multiply(tilt.setFromAxisAngle(axis,.38*(q.stroke||0)));
        const scale=q.seat!==undefined?size.set(1,1-.28*q.seat,1):seated?SEAT:ONE;
        // Retain the junior's wider head-to-height ratio in the two shared batches.
        const junior=x?x.kid:f.extra.kid;
        if(junior)size.set(.915,scale.y*.83,.875);
        M.compose(P.set(q.x,q.y+bob,q.z),Q,junior?size:scale);hold.fresh=true;
      }
      accentMesh.setMatrixAt(k,M);darkMesh.setMatrixAt(k,M);accentMesh.setColorAt(k,slotColor[i]);k++;
    }
    accentMesh.count=darkMesh.count=k;
    if(k){accentMesh.instanceMatrix.needsUpdate=darkMesh.instanceMatrix.needsUpdate=true;accentMesh.instanceColor.needsUpdate=true}
    // Read-only handle for checks and cost sampling.
    crowdStats.near=agents.filter(x=>x.near).length;crowdStats.far=k;crowdStats.rigs=built;
  };
}
export const crowdStats=globalThis.crowdStats={near:0,far:0,rigs:0};
