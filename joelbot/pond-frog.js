import * as T from './vendor/three.module.min.js';
// Ambient robot frog at the west net. It waits, dives under the net, hops out on the
// other side and comes back. A startle never moves a perch or changes the crossing.
export const SCALE=.67;
const DEG=Math.PI/180,G=13,PIVOT={y:.47,z:-.06},TOP=.075;
const clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
// Local pond coordinates, solved from Joel's marked screenshot.
export const PERCHES=[{x:-119.27,z:-99.79},{x:-116.96,z:-103.94}];
const CROSS={x:-118.658,y:20.66,z:-102.638},VIEWER={x:-113.6,z:-95};
const SURFACE=21.9;
const T0={turn:.55,idle:2.0,away:.55,crouch:.36,push:.12,leap:.6,sink:.78,rise:.85,hop:.5,land:.32};
export const LEG=Object.values(T0).reduce((a,b)=>a+b,0);
const START={};{let at=0;for(const k in T0){START[k]=at;at+=T0[k]}}
export const BEATS=START;
const restY=SURFACE+TOP+PIVOT.y*SCALE;
const legs=PERCHES.map((a,i)=>{
  const b=PERCHES[1-i],unit=(p,q)=>{const x=q.x-p.x,z=q.z-p.z,l=Math.hypot(x,z);return {x:x/l,z:z/l}};
  const out=unit(a,CROSS),into=unit(CROSS,b),mid=unit(a,b);
  const yaw=v=>Math.atan2(v.x,v.z),seat=(p,y)=>({x:p.x+PIVOT.z*SCALE*Math.sin(y),y:restY,z:p.z+PIVOT.z*SCALE*Math.cos(y)});
  const outYaw=yaw(out),inYaw=yaw(into),face=yaw(unit(a,VIEWER)),came=yaw(unit(CROSS,a));
  const s=seat(a,outYaw),launch={x:s.x+.07*out.x,y:restY+.06,z:s.z+.07*out.z};
  const entry={x:a.x+.86*out.x,y:21.95,z:a.z+.86*out.z},exit={x:b.x-.92*into.x,y:21.72,z:b.z-.92*into.z};
  const land=seat(b,inYaw);
  const ball=(p,q,t)=>({x:(q.x-p.x)/t,y:(q.y-p.y+.5*G*t*t)/t,z:(q.z-p.z)/t});
  const v0=ball(launch,entry,T0.leap),v1=ball(exit,land,T0.hop);
  return {a,b,outYaw,inYaw,face,came,s,launch,entry,exit,land,v0,v1,
    dive:{x:1.5*out.x,y:-3.5,z:1.5*out.z},under:{x:2.75*mid.x,y:0,z:2.75*mid.z}};
});
const near=(a,b)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a));
function hermite(o,p,u,q,v,time,t){
  const s=t/time,s2=s*s,s3=s2*s,a=2*s3-3*s2+1,b=(s3-2*s2+s)*time,c=-2*s3+3*s2,d=(s3-s2)*time;
  const A=(6*s2-6*s)/time,B=3*s2-4*s+1,C=-A,D=3*s2-2*s;
  for(const k of ['x','y','z']){o[k]=a*p[k]+b*u[k]+c*q[k]+d*v[k];o['v'+k]=A*p[k]+B*u[k]+C*q[k]+D*v[k]}
}
function toss(o,p,v,t){o.x=p.x+v.x*t;o.y=p.y+v.y*t-.5*G*t*t;o.z=p.z+v.z*t;o.vx=v.x;o.vy=v.y-G*t;o.vz=v.z}
// Everything the drawing needs at one instant: body pivot, heading, pitch (nose down
// positive), how planted the feet are, leg extension 0 folded to 1 straight, arm reach.
const pose={x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,pitch:0,plant:1,extend:0,arm:0,head:0,look:0,blink:0,wet:0,phase:''};
export function frogPose(clock){
  const o=pose,n=Math.floor(clock/LEG),t=clock-n*LEG,L=legs[n&1];
  let phase='turn';for(const k in START)if(t>=START[k])phase=k;
  const age=t-START[phase],u=clamp(age/T0[phase]);
  Object.assign(o,{phase,vx:0,vy:0,vz:0,pitch:0,plant:1,extend:0,arm:0,head:0,look:0,blink:0,wet:0,yaw:L.face});
  const stand=(yaw,lift,fore)=>{o.x=L.a.x+(PIVOT.z*SCALE+fore)*Math.sin(yaw);o.z=L.a.z+(PIVOT.z*SCALE+fore)*Math.cos(yaw);o.y=restY+lift;o.yaw=yaw};
  const breath=.008*Math.sin(t*3.1);
  if(phase==='turn'||phase==='away'){
    // Two small shuffling hops round to the new heading.
    const from=phase==='turn'?L.came:L.face,to=near(from,phase==='turn'?L.face:L.outYaw),h=u*2%1;
    stand(mix(from,to,(Math.floor(u*2-1e-6)+smooth(h||1))/2),.075*Math.sin(Math.PI*h),0);
    o.plant=1-.45*Math.sin(Math.PI*h);o.extend=.10*Math.sin(Math.PI*h);
  }else if(phase==='idle'){
    stand(L.face,breath,0);
    o.look=.34*(smooth((age-.35)/.25)-smooth((age-.95)/.25))-.22*(smooth((age-1.2)/.2)-smooth((age-1.7)/.2));
    o.head=-.06*smooth((age-.2)/.3);
    o.blink=Math.max(0,1-Math.abs(age-.28)/.075,1-Math.abs(age-1.15)/.075);
  }else if(phase==='crouch'){
    const k=smooth(u);stand(L.outYaw,-.078*k,-.035*k);o.pitch=-9*DEG*k;o.head=8*DEG*k;
  }else if(phase==='push'){
    const k=u*u;stand(L.outYaw,mix(-.078,.06,k),mix(-.035,.07,k));o.pitch=mix(-9,-32,k)*DEG;o.head=8*DEG*(1-k);o.arm=.5*k;
  }else if(phase==='leap'){
    toss(o,L.launch,L.v0,age);o.yaw=L.outYaw;
    o.pitch=mix(-32,66,smooth((u-.06)/.94))*DEG;
    // Push off straight, fold over the top, then stretch out to enter.
    o.plant=1-smooth(age/.07);o.extend=1-.85*(smooth((u-.12)/.3)-smooth((u-.62)/.3));o.arm=mix(.5,1,smooth(u/.4));
  }else if(phase==='sink'||phase==='rise'){
    if(phase==='sink')hermite(o,L.entry,L.dive,CROSS,L.under,T0.sink,age);else hermite(o,CROSS,L.under,L.exit,L.v1,T0.rise,age);
    o.yaw=Math.atan2(o.vx,o.vz);o.pitch=Math.atan2(-o.vy,Math.hypot(o.vx,o.vz));
    if(phase==='sink')o.pitch=mix(66*DEG,o.pitch,smooth(u/.25));
    o.plant=0;o.wet=1;
    const swim=age+(phase==='rise'?T0.sink:0),kick=c=>smooth((swim-c+.30)/.24)-smooth((swim-c)/.15);
    o.extend=1-.72*(kick(.56)+kick(1.24));o.arm=1-.75*(kick(.62)+kick(1.30));
  }else if(phase==='hop'){
    toss(o,L.exit,L.v1,age);o.yaw=L.inYaw;
    o.pitch=mix(Math.atan2(-L.v1.y,Math.hypot(L.v1.x,L.v1.z)),0,smooth(u/.9));
    o.plant=smooth((u-.72)/.28);o.extend=1-smooth((u-.1)/.45);o.arm=1-smooth((u-.35)/.5);o.wet=age<.08?1:0;
  }else{
    // Absorb the landing on the far perch, then recover.
    const k=Math.sin(Math.PI*Math.min(1,u/.92))*(1-.35*u);
    Object.assign(o,{x:L.land.x,y:L.land.y-.085*k,z:L.land.z,yaw:L.inYaw,pitch:5*DEG*k,blink:clamp(1.4*k-.4)});
  }
  o.perch=phase==='land'?1-(n&1):n&1;o.ground=START[phase]<START.leap||phase==='land';
  return o;
}
// Surface contacts within one leg, for rings and drops.
const contacts=[[START.sink-.05,l=>l.entry,1],[START.hop,l=>l.exit,.8],[START.land,l=>l.land,.25]];

// A conservative bind-space bound for the original skin, including every
// articulated pose. The projected water veil deliberately remains uncullable.
function frogSkinBound(rig,mesh,body){
  const g=mesh.geometry,weights=g.attributes.skinWeight;
  if(!weights||g.morphAttributes.position?.length||mesh.material.displacementMap)return null;
  if(weights.itemSize!==4)return null;const weight=new T.Vector4();
  for(let i=0;i<weights.count;i++){weight.fromBufferAttribute(weights,i);if(!Number.isFinite(weight.x+weight.y+weight.z+weight.w)||Math.min(weight.x,weight.y,weight.z,weight.w)<0||Math.abs(weight.x+weight.y+weight.z+weight.w-1)>.001)return null}
  if(!g.boundingBox)g.computeBoundingBox();
  const b=g.boundingBox;if(!b||b.isEmpty())return null;
  const inv=rig.matrixWorld.clone().invert(),relative=inv.multiply(mesh.matrixWorld),back=relative.clone().invert();
  const e=back.elements,scale=Math.hypot(e[0],e[1],e[2],e[4],e[5],e[6],e[8],e[9],e[10]); // Frobenius upper bound
  if(!Number.isFinite(scale)||scale<=0)return null;
  let radius=0;const v=new T.Vector3(),t=new T.Matrix4();
  for(let i=0;i<mesh.skeleton.bones.length;i++){
    const bone=mesh.skeleton.bones[i],chain=[];
    for(let o=bone;o!==rig;o=o.parent){if(!o)return null;chain.unshift(o)}
    let reach=0,factor=1;
    // Joint rotations cannot increase a chain's length. Body translation
    // in the planted pose is under one model unit; the face only shrinks.
    for(const o of chain){
      reach+=factor*(o.position.length()+(o===body?1:0));
      factor*=Math.max(Math.abs(o.scale.x),Math.abs(o.scale.y),Math.abs(o.scale.z));
    }
    t.multiplyMatrices(mesh.skeleton.boneInverses[i],mesh.bindMatrix);
    let limb=0;
    for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])
      limb=Math.max(limb,v.set(x,y,z).applyMatrix4(t).length());
    radius=Math.max(radius,reach+factor*limb);
  }
  // A nonnegative normalized skin blend lies in the convex hull of its
  // transformed points. The small extra margin covers stored weight error.
  radius=radius*scale*1.01+.02;
  return Number.isFinite(radius)?new T.Sphere(new T.Vector3().applyMatrix4(back),radius):null;
}

export function pondFrog(root,asset,reflect,registry){
  const node=n=>asset.getObjectByName(n),bones={},rest={},frames={};
  for(const n of ['root','body','head','face','armR','armL','handR','handL','thighR','thighL','shinR','shinL','footR','footL']){
    const b=node(n);if(!b?.isBone)throw Error('Pond frog joint missing: '+n);
    bones[n]=b;rest[n]={q:b.quaternion.clone(),p:b.position.clone()};
  }
  const rig=node('FrogRig'),leaf=node('Perch');if(!rig||!leaf)throw Error('Pond frog incomplete');
  // Each joint turns about the model's lateral and vertical axes, whatever its bone roll.
  asset.updateMatrixWorld(true);
  const base=rig.getWorldQuaternion(new T.Quaternion()).invert();
  for(const n in bones)frames[n]=base.clone().multiply(bones[n].parent.getWorldQuaternion(new T.Quaternion()));
  const inverse={};for(const n in frames)inverse[n]=frames[n].clone().invert();
  const skins=[];rig.traverse(o=>{if(o.isSkinnedMesh)skins.push(o)});
  const skinBounds=skins.map(m=>frogSkinBound(rig,m,bones.body));
  const actor=new T.Group();actor.name='Pond frog';actor.add(rig);rig.scale.multiplyScalar(SCALE);
  const pads=PERCHES.map((p,i)=>{const m=i?leaf.clone(true):leaf;m.position.set(p.x,SURFACE,p.z);m.rotation.y=i*2.1;m.scale.multiplyScalar(1.1);
    m.traverse(o=>{if(o.isMesh)o.receiveShadow=true});return m});
  // The pond surface is nearly opaque. Redraw the swimmer's wet part faintly on the
  // surface, along each sight line, so the dive passage reads from above.
  const veils=skins.map((m,i)=>{
    const bound=skinBounds[i];if(bound)m.boundingSphere=bound;
    m.frustumCulled=!!bound;m.castShadow=true;
    reflect?.(m.material);
    const mat=m.material.clone();mat.transparent=true;mat.opacity=/display/.test(mat.name)?.85:.42;
    mat.onBeforeCompile=s=>{
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vDepth;')
        .replace('#include <project_vertex>',`#include <project_vertex>
  vec4 wetAt=modelMatrix*vec4(transformed,1.0);
  vDepth=${SURFACE.toFixed(2)}-wetAt.y;
  if(vDepth>0.0&&cameraPosition.y>${(SURFACE+.1).toFixed(2)}){
    vec3 sight=wetAt.xyz-cameraPosition;
    float reach=(cameraPosition.y-${(SURFACE+.03).toFixed(2)})/(cameraPosition.y-wetAt.y);
    gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+sight*reach*(1.0+0.0008*(length(sight)-12.0)),1.0);
  }`);
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vDepth;')
        .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n  if(vDepth<=0.0)discard;');
    };
    mat.customProgramCacheKey=()=>'pond-frog-veil-1';
    const v=new T.SkinnedMesh(m.geometry,mat);v.bind(m.skeleton,m.bindMatrix);
    v.position.copy(m.position);v.quaternion.copy(m.quaternion);v.scale.copy(m.scale);
    v.frustumCulled=false;v.castShadow=v.receiveShadow=false;v.renderOrder=3;v.visible=false;
    m.parent.add(v);return v;
  });
  const foam=new T.MeshBasicMaterial({color:0xd9fbf4,transparent:true,opacity:.8,depthWrite:false});
  const drops=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),foam,18),bubbles=new T.InstancedMesh(drops.geometry,foam,16);
  const rings=[0,1,2].map(()=>{const m=new T.Mesh(new T.RingGeometry(.90,1,40).rotateX(-Math.PI/2),foam.clone());m.renderOrder=2;return m});
  for(const m of [drops,bubbles]){m.frustumCulled=false;m.renderOrder=4}
  const stage=new T.Group();stage.name='West net frog';stage.add(actor,...pads,drops,bubbles,...rings);stage.visible=false;root.add(stage);
  // No presentation or bone updates are submitted until the existing close test shows the stage.
  stage.updateMatrixWorld=function(force){if(this.visible)T.Group.prototype.updateMatrixWorld.call(this,force)};
  // The pads dip under a swimmer. Use the actual displayed base after
  // that adjustment, not the undipped path or the surface effects.
  const frog={zone:'pond',role:'frog',anchored:true,shown:()=>stage.visible,
    pose:()=>({x:actor.position.x,y:actor.position.y,z:actor.position.z,h:actor.rotation.y,contactHeight:.64})};
  registry?.register(frog);

  const e=new T.Euler(0,0,0,'YXZ'),q=new T.Quaternion(),v=new T.Vector3(),mat=new T.Matrix4();
  function turn(n,x,y=0){
    q.setFromEuler(e.set(x,y,0));
    bones[n].quaternion.copy(inverse[n]).multiply(q).multiply(frames[n]).multiply(rest[n].q);
  }
  // Rest joints in the sagittal plane (height, forward), matching build_frog.py.
  const HIP=[.40,-.06],KNEE=[.345,-.40],ANKLE=[.085,-.22],SHOULDER=[.385,.13],WRIST=[.095,.27];
  const angle=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1]),span=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
  const L1=span(HIP,KNEE),L2=span(KNEE,ANKLE),aThigh=angle(HIP,KNEE),aShin=angle(KNEE,ANKLE),aArm=angle(SHOULDER,WRIST);
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const joint=[0,0],knee=[0,0];
  function carried(p,o,dy,dz){
    const y=p[0]-PIVOT.y,z=p[1]-PIVOT.z,c=Math.cos(o.pitch),s=Math.sin(o.pitch);
    joint[0]=PIVOT.y+dy+y*c-z*s;joint[1]=PIVOT.z+dz+y*s+z*c;return joint;
  }
  function articulate(o){
    // On the perch the actor's origin stays put and the body moves over planted feet.
    const home=o.ground?PERCHES[o.perch]:null,sy=Math.sin(o.yaw),cy=Math.cos(o.yaw);
    let dy=0,dz=0;
    if(home&&o.phase!=='turn'&&o.phase!=='away'){
      dy=(o.y-restY)/SCALE;dz=((o.x-home.x)*sy+(o.z-home.z)*cy)/SCALE-PIVOT.z;
    }
    const ox=o.x-(PIVOT.z+dz)*SCALE*sy,oz=o.z-(PIVOT.z+dz)*SCALE*cy;
    actor.position.set(ox,o.y-(PIVOT.y+dy)*SCALE,oz);actor.rotation.y=o.yaw;
    bones.body.position.copy(rest.body.p).add(v.set(0,dy,dz).applyQuaternion(inverse.body));
    turn('body',o.pitch);turn('head',o.head-.55*Math.max(0,o.pitch)*(o.plant<1?1:0)*.5,o.look);
    bones.face.scale.set(1,1,1);
    // Blink along the bone's own long axis (model up).
    bones.face.scale.y=1-.88*o.blink;
    const w=o.plant,x=o.extend;
    let h=carried(HIP,o,dy,dz),dyh=ANKLE[0]-h[0],dzh=ANKLE[1]-h[1],r=Math.min(L1+L2-.004,Math.max(.06,Math.hypot(dyh,dzh)));
    const line=Math.atan2(dyh,dzh),bend=Math.acos(Math.max(-1,Math.min(1,(L1*L1+r*r-L2*L2)/(2*L1*r))));
    // Of the two solutions the knee stays behind.
    const thighAt=line-bend;knee[0]=h[0]+L1*Math.sin(thighAt);knee[1]=h[1]+L1*Math.cos(thighAt);
    const shinAt=Math.atan2(h[0]+r*Math.sin(line)-knee[0],h[1]+r*Math.cos(line)-knee[1]);
    const thigh=wrap(aThigh-thighAt)-o.pitch,shinAbs=wrap(aShin-shinAt),shin=wrap(shinAbs-thigh-o.pitch),foot=-shinAbs;
    const free=[mix(-14,7,x)*DEG,mix(4,118,x)*DEG,mix(24,42,x)*DEG];
    h=carried(SHOULDER,o,dy,dz);
    const arm=wrap(aArm-Math.atan2(WRIST[0]-h[0],WRIST[1]-h[1])),armFree=mix(38,-58,o.arm)*DEG;
    for(const s of ['R','L']){
      turn('thigh'+s,mix(free[0],thigh,w));turn('shin'+s,mix(free[1],shin,w));turn('foot'+s,mix(free[2],foot,w));
      turn('arm'+s,mix(armFree,arm-o.pitch,w));turn('hand'+s,mix(22*DEG,-arm,w));
    }
  }
  let clock=0,last=null,run=null;
  const mid={x:(PERCHES[0].x+PERCHES[1].x)/2,z:(PERCHES[0].z+PERCHES[1].z)/2},trail={};
  function effects(){
    const n=Math.floor(clock/LEG),t=clock-n*LEG,L=legs[n&1];
    let k=0;
    contacts.forEach(([at,where,size],j)=>{
      const age=t-at,p=where(L),r=rings[j];r.visible=age>0&&age<1.1;
      if(r.visible){const g=size*(.16+.95*Math.sqrt(age));r.position.set(p.x,SURFACE+.02+.004*j,p.z);r.scale.set(g,1,g);r.material.opacity=.62*(1-age/1.1)}
      if(age>0&&age<.75&&size>.3)for(let i=0;i<9&&k<18;i++){
        const a=i*2.4+j,s=(.55+.22*(i%3))*size,y=SURFACE+(2.3+.5*(i*5%4))*size*age-.5*9.8*age*age;
        if(y<SURFACE)continue;
        const c=(.020+.007*(i%3))*size;drops.setMatrixAt(k++,mat.makeScale(c,c,c).setPosition(p.x+s*age*Math.cos(a),y,p.z+s*age*Math.sin(a)));
      }
    });
    drops.count=k;drops.visible=k>0;if(k)drops.instanceMatrix.needsUpdate=true;
    // Air from the swimmer surfaces along its real path.
    k=0;const from=START.sink+.1,to=START.hop-.12;
    for(let i=0;i<16;i++){
      const at=from+(to-from)*i/15,age=t-at-.12;if(age<0||age>.62)continue;
      if(at<START.rise)hermite(trail,L.entry,L.dive,CROSS,L.under,T0.sink,at-START.sink);else hermite(trail,CROSS,L.under,L.exit,L.v1,T0.rise,at-START.rise);
      const c=(.026+.012*(i%3))*Math.sin(Math.PI*Math.min(1,age/.62)**.6);
      bubbles.setMatrixAt(k++,mat.makeScale(c,c*.7,c).setPosition(trail.x+.09*Math.sin(i*4.1),SURFACE+.012,trail.z+.09*Math.cos(i*2.7)));
    }
    bubbles.count=k;bubbles.visible=k>0;if(k)bubbles.instanceMatrix.needsUpdate=true;
  }
  // px, py, pz are Joelbot in pond coordinates.
  return {stage,actor,bones,update(time,px,py,pz,reset){
    const close=Math.hypot(px-mid.x,pz-mid.z)<36&&py>16&&py<40;
    if(!close||run!==reset){clock=0;last=time;run=reset;if(!close){stage.visible=false;return}}
    stage.visible=true;
    let dt=Math.max(0,Math.min(.1,time-last));last=time;clock+=dt;
    if(clock>=2*LEG)clock-=2*LEG;
    let o=frogPose(clock);
    // A swimmer at the occupied perch sends the frog off early; the pad gives under him.
    const gap=i=>Math.hypot(px-PERCHES[i].x,pz-PERCHES[i].z);
    if(o.phase==='idle'&&py<22.8&&gap(o.perch)<1.7){clock+=Math.min(dt*3,START.away-(clock%LEG));o=frogPose(clock)}
    const r=frog.contact?.react&&frog.pose(time).react;
    if(r){
      const k=Math.min(1,r.stagger);
      o.blink=Math.max(o.blink,k);
      o.head+=.3*k;o.look+=r.side*.22*k;
      if(o.phase==='idle')o.y-=.067*k;
    }
    articulate(o);
    pads.forEach((m,i)=>{
      const dip=.34*smooth((1.05-gap(i))/.5)*(py<22.8?1:0),load=o.ground&&o.perch===i?.012+Math.max(0,restY-o.y)*.22:0;
      m.position.y=SURFACE-dip-load;if(o.ground&&o.perch===i)actor.position.y-=dip+load;
    });
    for(const m of veils)m.visible=!!o.wet;
    effects();
  }};
}
