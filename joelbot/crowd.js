import {guestShadows} from './guest-shadows.js?v=0.352.0-dev';
import {guestMaterial,guestSlot} from './guest-art.js?v=0.350.0-dev';
import {advanceWalk,plantSteps} from './guest-walk.js?v=0.333.0-dev';
import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
import {group,part} from './models.js?v=0.10.0';
import {guest} from './plaza-guests.js?v=0.380.0-dev';
import {dressers} from './staff-crew.js?v=0.380.0-dev';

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

function farParts(n,pose){
  // Two shared draws. Encode anatomical regions before merging so seating
  // rotates boots forward instead of flattening the entire helmet.
  const paint=[],fixed=[];
  function add(g,x,y,z,region,slot=0){
    g.deleteAttribute('uv');g.translate(x,y,z);
    const count=g.attributes.position.count;
    g.setAttribute('region',new T.BufferAttribute(new Float32Array(count).fill(region),1));
    (slot===0?paint:fixed).push(guestSlot(g,slot));
  }
  const box=(w,h,d,r)=>r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d).toNonIndexed();
  // Decimated helmet and torso sections, with the same curved face depth.
  function shell(rows,front=false){
    const v=[],idx=[],n=12;
    const round=x=>Math.sign(x)*Math.pow(Math.abs(x),.63);
    rows.forEach(([h,w,d],j)=>{
      for(let i=0;i<n;i++){
        const a=2*Math.PI*i/n,x=w*round(Math.cos(a)),y=d*round(Math.sin(a));
        if(front)v.push(x,y,h-.87*x*x);else v.push(x,h,-y);
        if(j){
          const a=j*n+i,b=j*n+(i+1)%n;
          idx.push(a-n,b-n,a,a,b-n,b);
        }
      }
    });
    const k=(rows.length-1)*n;
    for(let i=1;i<n-1;i++)idx.push(0,i+1,i,k,k+i,k+i+1);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);
    g.computeVertexNormals();return g.toNonIndexed();
  }
  const cream=1,seal=2,glass=3,led=4,sole=6;
  add(shell([[-.284,.18,.14],[-.15,.35,.27],[.11,.35,.27],[.23,.286,.224],[.291,.14,.13]]),0,.96,-.025,1);
  add(shell([[.08,.26,.16],[.265,.332,.218],[.338,.29,.19]],true),0,.951,0,1,cream);
  add(shell([[.313,.28,.18],[.352,.277,.177],[.386,.19,.13]],true),0,.951,0,1,glass);
  add(shell([[-.19,.135,.13],[-.1,.18,.154],[.11,.214,.17],[.18,.15,.127]]),0,.49,0,0);
  add(box(.29,.193,.108,.045),0,.526,.147,0,cream);
  for(const s of [-1,1]){
    add(box(.051,.128,.012),s*.115,.962,.381,4,led);
    add(new T.CylinderGeometry(.105,.105,.075,8).rotateZ(Math.PI/2).toNonIndexed(),s*.347,.94,-.017,1,cream);
    add(box(.135,.216,.138,.059),s*.256,.527,0,0,seal);
    add(box(.109,.128,.114),s*.302,.35,.041,0,cream);
    add(box(.131,.251,.125),s*.107,.229,0,s*2,cream);
    add(box(.192,.103,.27,.05),s*.107,.052,.031,s*2,sole);
    add(box(.182,.064,.242,.03),s*.107,.106,.047,s*2);
  }
  return [paint,fixed].map(pieces=>{
    const g=mergeGeometries(pieces);g.setAttribute('guestPose',pose);
    const mat=guestMaterial(),finish=mat.onBeforeCompile;
    mat.customProgramCacheKey=()=>'guest-slots-posed-1';
    mat.onBeforeCompile=s=>{
      finish(s);
      s.vertexShader='attribute vec4 guestPose; attribute float region;\n'+s.vertexShader
        .replace('#include <beginnormal_vertex>',`
          #include <beginnormal_vertex>
          float kid=guestPose.x, seat=guestPose.y;
          float angle=abs(region)==2. ? -1.42*seat+sign(region)*.46*guestPose.z*(1.-seat) : guestPose.w;
          float c=cos(angle),a=sin(angle);
          if(abs(region)==2.)objectNormal.yz=mat2(c,a,-a,c)*objectNormal.yz;
          else if(region>0.){
            objectNormal.xz=mat2(c,-a,a,c)*objectNormal.xz;
            objectNormal.y/=1.+.075*kid;
          }else{
            objectNormal.xz/=1.-.095*kid;
            objectNormal.y/=1.-.12*kid;
          }
          objectNormal.y*=1.-.28*seat;
        `)
        .replace('#include <begin_vertex>',`
          #include <begin_vertex>
          if(abs(region)==2.){
            transformed.yz=mat2(c,a,-a,c)*vec2(position.y-.37,position.z)+vec2(.37-.27*seat,.07*seat);
          }else if(region>0.){
            transformed.xz=mat2(c,-a,a,c)*position.xz;
            transformed.y=.96-.066*kid-.307*seat+(position.y-.96)*(1.+.075*kid);
          }else{
            transformed.xz*=1.-.095*kid;
            transformed.y-=.25*seat+.12*kid*(position.y-.31);
          }
          transformed.y/=1.-.28*seat;
        `);
    };
    return new T.InstancedMesh(g,mat,n);
  });
}

export function crowdView(parent,d,extra=[],shadowCamera,ringSize){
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
    if(a.ringIndex!==undefined)ringSize?.(a,kid);
    return {a,kid,rig:null,near:false,h:null,M:new T.Matrix4(),tick:0,shown:false};
  });
  const far=[...agents.map(x=>({src:x})),...extra.map(e=>({extra:e,M:new T.Matrix4(),tick:0}))];
  const n=far.length,pose=new T.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage);
  const [accentMesh,darkMesh]=farParts(n,pose);
  for(const m of [accentMesh,darkMesh]){m.receiveShadow=true;m.frustumCulled=false;m.count=0;parent.add(m)}
  const col=new T.Color();far.forEach((f,i)=>{accentMesh.setColorAt(i,col.set(f.src?f.src.a.accent:f.extra.accent))});
  // Instance colours follow the slot, so slots are fixed per entry and the drawn ones are packed by a remap.
  const slotColor=far.map(f=>new T.Color(f.src?f.src.a.accent:f.extra.accent));
  const fr=new T.Frustum(),PM=new T.Matrix4(),S=new T.Sphere(new T.Vector3(),1.2),Q=new T.Quaternion(),Y=new T.Vector3(0,1,0),P=new T.Vector3(),ONE=new T.Vector3(1,1,1),SEAT=new T.Vector3(1,.72,1),QX=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),1.3);
  const forward=new T.Vector3(0,0,1),axis=new T.Vector3(1,0,0),tilt=new T.Quaternion(),size=new T.Vector3();
  // Rank only visible full rigs in the dynamic sun footprint. Use the
  // previous shadow projection with a margin for tracking between frames.
  const proxies=guestShadows(parent,d,n),candidates=[];
  const picks=[],previous=[],projected=new T.Vector3();
  function offer(f,b,q,dist){
    if(!b||dist>(b.casting?27:26))return;
    S.center.set(q.x+ox,q.y+.6,q.z);
    if(!fr.intersectsSphere(S))return;
    if(shadowCamera){
      projected.copy(S.center).project(shadowCamera);
      if(Math.max(Math.abs(projected.x),Math.abs(projected.y))>1.04)return;
    }
    f.bot=b;
    f.rank=dist-(b.casting?1.4:0);
    let i=picks.length;
    while(i&&picks[i-1].rank>f.rank)i--;
    if(i>=limit)return;
    if(picks.length===limit)picks.pop();
    picks.splice(i,0,f);
  }
  let ox,limit;
  let built=0,last=null;
  Object.defineProperty(crowdStats,'agents',{value:agents,configurable:true});
  function rigFor(x){
    const a=x.a,dress=a.dress?dressers[a.dress]:null,clip=a.clip?dressers.clipboard:null;
    const spot=group(parent);const bot=guest(spot,a.accent,a.seated,(dress||clip)?parts=>{dress?.(parts);clip?.(parts)}:undefined,a.zone==='palm'||a.wavePool&&a.fate==='swim',
      {kid:x.kid,wardrobe:(a.dress||'')+(clip?'+clipboard':'')});
    spot.visible=false;x.rig={spot,bot,seed:(built*1.7)%6.3};built++;
  }
  return (time,camera,hideSlides=false,raftGuest)=>{
    // Debug-only cost sampling: globalThis.crowdOff hides the whole crowd (tiers and rigs) for an A/B frame time.
    candidates.length=0;
    if(proxies)proxies.batch.count=0;
    if(globalThis.crowdOff){accentMesh.count=darkMesh.count=0;for(const x of agents)if(x.rig)x.rig.spot.visible=false;return}
    const dt=last===null?0:Math.min(.1,Math.max(0,time-last));last=time;
    ox=parent.position.x;const cx=camera.position.x-ox,cy=camera.position.y,cz=camera.position.z;
    PM.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);fr.setFromProjectionMatrix(PM);
    const radius=detailRadius();
    let builds=0,k=0;
    limit=compact?.matches?3:6;
    picks.length=0;
    for(let i=0;i<far.length;i++){
      const f=far[i];let q,x=null,shown,zone,seated=false;
      if(f.src){x=f.src;shown=x.a.shown();zone=x.a.zone;seated=x.a.seated}else{shown=f.extra.shown();zone=f.extra.zone;seated=!!f.extra.seated}
      // Sheltered hub poses are inside the glass, never on the walking circuit.
      if(zone==='hub'&&d.evac?.pending)shown=true;
      if(hideSlides&&zone==='palm'&&x?.a.phase==='ride')shown=false;
      if(!shown||!zoneOk[zone](cx,cy,cz)){if(x?.rig)x.rig.spot.visible=false;if(x)x.near=false;continue}
      q=x?x.a.pose(time):f.extra.pose(time);if(q.seated)seated=true;
      const dx=q.x-cx,dy=q.y+.6-cy,dz=q.z-cz,dist=Math.sqrt(dx*dx+dy*dy+dz*dz);
      if(proxies&&dist>8&&dist<63&&!q.swim&&!q.wade&&!q.stroke&&!q.bank&&!q.splash&&
         !(x?.a.wavePool&&x.a.fate!=='deck'&&d.pools.wave.waves.on())&&
         !(zone==='palm'&&['ride','skim','swim'].includes(x?.a.phase))){
        S.center.set(q.x+ox,q.y+.6,q.z);
        if(fr.intersectsSphere(S)){
          const v=f.shadow??={};
          v.x=q.x;v.y=q.y;v.z=q.z;v.h=x?.h??q.h;v.dist=dist;
          v.kid=x?x.kid:f.extra.kid;v.seat=q.seat??(seated?1:0);
          candidates.push(f);
        }
      }
      if(x&&dist<46)raftGuest?.(x.a,q,x.kid);
      const gait=x?.a.gait;
      const glance=(q.look||0)+(q.v?.12:.42)*Math.sin((time+(x?.rig?.seed||0))*.45*(gait?.look??1)+(gait?.phase??0));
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
          offer(f,b,q,dist);

          const step=q.v?Math.sin(q.s*Math.PI*1.25*(gait?.stride??1)+(gait?.phase??0))*q.v:0;
          b.body.position.y=.024*step*step;b.body.rotation.y=-.1*step;
          if(zone==='palm'){
            // Pitch in local space so the swimmer stays aligned with the channel.
            const seat=q.seat||0,stroke=q.stroke||0,cheer=q.cheer||0,phase=time*5.5+x.a.offset*12;
            b.root.rotation.set(.38*stroke-.14*seat,x.h,-.48*(q.bank||0)+.11*stroke*Math.sin(phase),'YXZ');
            b.root.position.y=-.36*seat;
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
          if(x.a.wavePool&&x.a.fate==='swim'){
            // Pitch about local X after heading. Counter-rotate the helmet
            // to keep the eyes above water as the shoulders alternate.
            const wet=q.paddle??(q.swim?1:0),surf=q.ride||0,jump=q.leap||0;
            const phase=time*(x.kid?7.4:6.6)+x.a.offset*12;
            const roll=Math.sin(phase),pitch=.75*wet+.16*surf+.16*jump;
            b.root.rotation.set(pitch,x.h,.075*wet*roll,'YXZ');
            b.root.position.y=wet*(.025+.018*Math.cos(2*phase));
            b.head.rotation.set(-.05-.86*pitch,glance*.38,0);
            for(let j=0;j<2;j++){
              const dir=j?1:-1,stroke=dir*roll;
              b.arms[j].rotation.set(-.49*dir*step-2.08*wet+.68*wet*stroke-.47*surf-1.9*jump,
                dir*.26*wet*Math.cos(phase),dir*(wet*(.84+.23*stroke)+.8*jump));
              b.legs[j].rotation.x=-.38*wet+dir*(.53*step+.43*wet*Math.sin(phase*1.96)+.69*jump);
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
          b.head.rotation.y=glance;b.head.rotation.x=-.05+.05*Math.sin(t*.9);
          continue;
        }
        if(x.rig)x.rig.spot.visible=false;
      }
      // Legacy rigs update first. Use their actual decision, including the plaza pair's
      // group anchor, so an individual cannot appear twice or lose both representations.
      if(dist>FAR)continue;
      if(!x&&(f.extra.hasDetail?.()??(dist<radius))){
        offer(f,f.extra.bot,q,dist);continue;
      }
      S.center.set(q.x+ox,q.y+.7,q.z);if(!fr.intersectsSphere(S))continue;
      const M=x?x.M:f.M,hold=x||f;
      // Throttle: beyond SLOW the far matrix refreshes every third frame (positions are time-derived, so nothing drifts).
      if(q.seat!==undefined||dist<SLOW||(hold.tick=(hold.tick+1)%3)===0||hold.fresh!==true){
        const bob=x?.a.roaming&&x.cycle!==undefined
          ? .022*x.weight*Math.sin(2*Math.PI*x.cycle)**2
          : q.v ? .03*Math.abs(Math.sin(q.s*Math.PI*1.25)) : 0;
        Q.setFromAxisAngle(Y,x?x.h:q.h);if(x?.a.wavePool&&x.a.fate==='swim'){
          const wet=q.paddle??(q.swim?1:0);
          Q.multiply(tilt.setFromAxisAngle(axis,.75*wet+.16*(q.ride||0)+.16*(q.leap||0)));
        }else if(q.swim)Q.multiply(QX);
        if(q.seat!==undefined){
          Q.multiply(tilt.setFromAxisAngle(axis,.38*(q.stroke||0)-.14*q.seat));
          if(q.bank)Q.multiply(tilt.setFromAxisAngle(forward,-.48*q.bank));
        }
        const scale=q.seat!==undefined?size.set(1,1-.28*q.seat,1):seated?SEAT:ONE;
        // Retain the junior's wider head-to-height ratio in the two shared batches.
        const junior=x?x.kid:f.extra.kid;
        if(junior)size.set(.915,scale.y*.83,.875);
        M.compose(P.set(q.x,q.y+bob,q.z),Q,junior?size:scale);hold.fresh=true;
      }
      const seat=q.seat??(seated?1:0);
      const stride=x?.a.roaming&&x.cycle!==undefined?x.weight*Math.sin(2*Math.PI*x.cycle):
        q.v?Math.sin(q.s*Math.PI*1.25)*q.v:
        (x?.a.wavePool&&x.a.fate==='swim'&&q.swim) ? .8*Math.sin(time*13) : 0;
      pose.setXYZW(k,(x?x.kid:f.extra.kid)?1:0,seat,stride,x&&zone!=='palm'?glance:0);
      accentMesh.setMatrixAt(k,M);darkMesh.setMatrixAt(k,M);accentMesh.setColorAt(k,slotColor[i]);k++;
    }
    for(const f of previous)if(!picks.includes(f))f.bot.cast(false);
    previous.length=0;
    for(const f of picks){f.bot.cast(true);previous.push(f)}
    if(proxies){
      for(const f of candidates){
        const detailed=f.bot?.casting;
        if(detailed&&shadowCamera){
          const v=f.shadow;
          projected.set(v.x+ox,v.y,v.z).project(shadowCamera);
          if(Math.max(Math.abs(projected.x),Math.abs(projected.y))<.8)continue;
        }
        proxies.add(f,detailed);
      }
      proxies.flush();crowdStats.proxies=proxies.batch.count;
    }
    accentMesh.count=darkMesh.count=k;
    if(k){pose.needsUpdate=true;accentMesh.instanceMatrix.needsUpdate=darkMesh.instanceMatrix.needsUpdate=true;accentMesh.instanceColor.needsUpdate=true}
    // Read-only handle for checks and cost sampling.
    crowdStats.near=agents.filter(x=>x.near).length;crowdStats.far=k;crowdStats.rigs=built;
  };
}
export const crowdStats=globalThis.crowdStats={near:0,far:0,rigs:0};
