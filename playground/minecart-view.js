import * as T from './vendor/three.module.min.js';
import {endingView} from './canyon-crash-view.js?v=2';
import {railRaider} from './minecart-raider.js';
import {sector,sectorSize,entrance,wagon} from './minecart-geometry.js?v=0.1573.0-dev&crash=1';

function finish(){
  return [new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),
    new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})];
}
const colors=new Map(),mineCrews=new WeakMap();
function mount(parent,materials,batch){
  const group=new T.Group();parent.add(group);
  batch.layers.forEach(({p,c,i},layer)=>{
    if(!i.length)return;
    const g=new T.BufferGeometry(),rgb=new Uint8Array(c.length*3);
    for(let j=0;j<c.length;j++){
      if(!colors.has(c[j])){
        const t=new T.Color(c[j]);
        colors.set(c[j],[t.r,t.g,t.b].map(x=>Math.round(255*x)));
      }
      rgb.set(colors.get(c[j]),3*j);
    }
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('color',new T.Uint8BufferAttribute(rgb,3,true));
    g.setIndex(i);
    if(!layer)g.computeVertexNormals();
    group.add(new T.Mesh(g,materials[layer]));
  });
  return group;
}
function retire(group){
  group.removeFromParent();
  group.traverse(o=>{if(o.geometry)o.geometry.dispose()});
}
// Through the open timber frame only. The first 20 m have a real
// socket in the fan and cliffs. Keep the distant interior behind the
// wagon but in front of unrelated buried turf beyond that socket.
// Clip depth only, never world positions, lighting, UVs or screen XY.
function lining(materials,m){
  return materials.map(source=>{
    const mat=source.clone();
    mat.onBeforeCompile=shader=>{
      shader.uniforms.mouth=m.socket;
      shader.vertexShader='varying vec3 driftPoint; uniform vec4 mouth;\n'+shader.vertexShader.replace(
        '#include <project_vertex>',`#include <project_vertex>
        driftPoint=(modelMatrix*vec4(transformed,1.)).xyz;
        float depth=mouth.x-driftPoint.x;
        if(depth>19.4){
          float u=(cameraPosition.x-mouth.x+19.4+.55*(1.-19.4/depth))/(cameraPosition.x-driftPoint.x);
          vec4 nearPoint=projectionMatrix*vec4(mvPosition.xyz*u,1.);
          gl_Position.z=nearPoint.z/nearPoint.w*gl_Position.w;
        }`);
      shader.fragmentShader='varying vec3 driftPoint; uniform vec4 mouth;\n'+shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
        if(mouth.w<.5 && cameraPosition.x<=mouth.x-4. && driftPoint.x<mouth.x-4.) discard;
        if(cameraPosition.x>mouth.x-4. && driftPoint.x<mouth.x-4.){
          float k=(cameraPosition.x-mouth.x+4.)/(cameraPosition.x-driftPoint.x);
          vec3 p=mix(cameraPosition,driftPoint,k)-mouth.xyz;
          if(abs(p.z)>2.22 || p.y<-.02 || p.y>4.58) discard;
        }`);
    };
    return mat;
  });
}
function raiderRig(parent,crew,index){
  const actor=crew[index]??=railRaider();
  parent.add(actor.root);
  return actor;
}
// A frozen rail or a shallow tunnel floor can mask the entire fall.
// Open a feathered sightline through streamed scenery only. Keep the
// same program warm during play and clear the radius on every retry.
function sceneryMaterials(sight){
  const pair=finish();
  for(const mat of pair)mat.onBeforeCompile=shader=>{
    shader.uniforms.fallSight=sight;
    shader.vertexShader='varying vec3 railPoint;\n'+shader.vertexShader.replace(
      '#include <project_vertex>',`#include <project_vertex>
      railPoint=(modelMatrix*vec4(transformed,1.)).xyz;`);
    shader.fragmentShader='varying vec3 railPoint; uniform vec4 fallSight;\n'+shader.fragmentShader.replace(
      '#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      if(fallSight.w>0.){
        vec3 ray=fallSight.xyz-cameraPosition, p=railPoint-cameraPosition;
        float u=clamp(dot(p,ray)/dot(ray,ray),0.,1.);
        float edge=length(p-u*ray)-fallSight.w*mix(.24,1.,u);
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
        if(edge<.42*(grain-1.))discard;
      }`);
  };
  return pair;
}
function compartment(m){
  const R=globalThis.CanyonRail,line=m.line;
  const scene=new T.Scene(),materials=finish(),chunks=new Map();
  scene.background=new T.Color(0x24374e);
  scene.fog=new T.Fog(0x24374e,39,126);
  const sky=new T.HemisphereLight(0xffe0c6,0x9dafff,1.66);
  scene.add(sky);
  const light=new T.DirectionalLight(0xffdcac,2.1);
  light.position.set(8,13,6);scene.add(light);
  const sight={value:new T.Vector4(0,0,0,0)},scenery=sceneryMaterials(sight);
  const train=new T.Group(),throat=lining(materials,m);
  train.name='West drift • rail stream';
  scene.add(train);
  // The mine controller outlives the stream when the view returns to the park.
  const crew=mineCrews.get(m)??[];
  mineCrews.set(m,crew);
  const wagonRoot=mount(train,materials,wagon()),enemy=raiderRig(train,crew,0);
  wagonRoot.name='West drift • wagon';
  const gate=mount(train,materials,entrance());
  gate.position.set(m.cart.x-2.2,m.cart.y,m.cart.z);
  gate.rotation.y=Math.PI/2;
  const rim=new T.PointLight(0xffab57,24,8);
  scene.add(rim);
  const disc=new T.Mesh(new T.CircleGeometry(.43,16),
    new T.MeshBasicMaterial({color:0x2a1520,transparent:true,opacity:.45,depthWrite:false}));
  disc.rotation.x=-Math.PI/2;scene.add(disc);
  const sweep=new T.Mesh(new T.TorusGeometry(1.09,.04,5,32,4.9),
    new T.MeshBasicMaterial({color:0xffe9a1}));
  wagonRoot.add(sweep);sweep.position.y=1.42;
  const ending=endingView(m,wagonRoot,scene);
  let gang;
  function raiders(r){
    const at=r&&R.pursuit(r.s);
    if(at==null){if(gang)gang.root.visible=false;return}
    if(!gang){
      const root=mount(train,materials,wagon(true));
      root.name='Raider cart';
      const riders=R.boarders.filter(e=>e.seat!=null).map(e=>{
        const rider=raiderRig(root,crew,e.seat+1);
        return {e,rider};
      });
      gang={root,riders};
    }
    const {root,riders}=gang,q=line.frame(at,2);
    root.visible=true;root.position.copy(q);
    root.rotation.set(q.pitch,q.yaw,q.bank,'YXZ');
    for(const {e,rider} of riders){
      rider.root.visible=r.s<e.at&&r.enemy?.event!==e;
      if(!rider.root.visible)continue;
      rider.reset(r.elapsed,r);
      rider.root.position.set(0,.91,seatZ(e));
      rider.root.rotation.y=-e.side*1.25;
      rider.hull.rotation.x=.13+.055*Math.sin(r.elapsed*7+e.seat*1.7);
    }
  }
  function stream(s,approach=false){
    const c=Math.floor(s/sectorSize)*sectorSize;
    const first=Math.max(-sectorSize,c-3*sectorSize),last=approach?
      sectorSize*(1+(s>=6)+(s>=11)+(s>=15)):Math.min(R.end+sectorSize,c+4*sectorSize);
    for(const [i,group] of chunks)if(i<first||i>last){retire(group);chunks.delete(i)}
    for(let i=first;i<=last;i+=sectorSize)if(!chunks.has(i)){
      const part=mount(train,materials,sector(R,line,i));
      part.name='West drift • '+i;
      chunks.set(i,part);
    }
    ending.prepare(s);
  }
  function dispose(){
    for(const actor of crew)actor.root.removeFromParent();
    ending.dispose();
    scene.add(train);retire(scene);
    for(const mat of [...materials,...scenery,...throat,disc.material,sweep.material])mat.dispose();
  }
  function place(parent){
    if(train.parent!==parent)parent.add(train);
    gate.visible=parent!==scene;
    for(const [i,part] of chunks){
      part.visible=!gate.visible||i<=sectorSize;
      const pair=gate.visible&&i>=0?throat:scenery;
      part.children.forEach((mesh,k)=>mesh.material=pair[k]);
    }
  }
  return {R,line,scene,sight,train,ending,place,sky,light,stream,raiders,wagonRoot,enemy,disc,rim,sweep,dispose};
}
const seatZ=e=>1.74-e.seat*1.16;
const vec=q=>new T.Vector3(q.x,q.y,q.z);
// Wind up over the ledge, snap straight, then tuck for the catch.
// The grip deadline has its own short wind-up and strike.
function raiderPose(R,r,m){
  const e=m.event,t=R.clamp((m.air+(m.out||0))/R.flight),h=m.held;
  const eta=(e.at-r.s)*Math.hypot(1,R.gauge(r.s).grade)/r.speed-R.flight;
  const brace=(t?1:R.ease((.34-eta)/.26))*(1-R.ease(t/.14));
  const extend=R.ease(t/.13)*(1-R.ease((t-.18)/.36));
  const tuck=R.ease((t-.2)/.32)*(1-R.ease((t-.73)/.27));
  const squash=R.ease(h/.05)*(1-R.ease((h-.05)/.085));
  const rebound=R.ease((h-.08)/.07)*(1-R.ease((h-.15)/.105));
  const wind=R.ease((h-e.hold+.55)/.33),strike=R.ease((h-e.hold+.1)/.1);
  const kick=R.ease(m.out/.065);
  const compression=brace*.32+squash*.38-rebound*.09-extend*.14;
  const power=m.spun?1:.63;
  return {t,brace,tuck,extend,compression,kick,
    arc:6.8*t*(1-t),reach:.09*wind-.38*strike,
    pitch:.15+.59*brace-.47*extend+.26*tuck+.65*squash-.13*rebound-.42*wind+.97*strike-.58*kick,
    throwX:power*(16*m.out-10*m.out*m.out),throwY:power*9*m.out-31*m.out*m.out,
    tumble:power*8.8*(1-(1-m.out/.48)**2)};
}
function boarder(c,r,axle){
  const {enemy,line,wagonRoot:w,R}=c,{root,hull,treads}=enemy;
  const m=r.enemy;
  root.visible=!!m;
  if(!m)return;
  enemy.reset(r.elapsed,m);
  const e=m.event,v=e.side,lane=R.boardingLane(e),base=e.at-R.ledge;
  const a=raiderPose(R,r,m),{t,brace,tuck,extend,compression,kick}=a;
  const truck=e.seat!=null?line.frame(m.launch??R.pursuit(r.s),2):null;
  const from=truck?new T.Vector3(0,.91,seatZ(e))
    .applyEuler(new T.Euler(truck.pitch,truck.yaw,truck.bank,'YXZ')).add(vec(truck)):
    vec(line.track(base,lane,v*3.39,.525));
  const rim=w.localToWorld(new T.Vector3(v*.71,1.25,-.34));
  if(t<1){
    // Ballistic flight to the predicted intercept. Only tow the feet
    // with the moving rim after contact.
    if(t){
      const at=line.frame(m.landing,lane);
      const target=new T.Vector3(v*.71,1.25,-.34)
        .applyEuler(new T.Euler(at.pitch,at.yaw,at.bank,'YXZ')).add(vec(at));
      // Feet commit to the unloaded rail height on a dodge.
      if(r.lift>.42)rim.y-=r.lift;
      rim.sub(vec(axle)).add(vec(at));
      rim.lerp(target,1-R.ease((t-.52)/.48));
    }
    root.position.copy(from).addScaledVector(rim.sub(from),t);
    root.position.y+=a.arc;
  }else root.position.copy(rim);
  if(m.evaded&&!m.held){
    // Carry on through the missed catch, below the jumping wagon.
    root.position.y-=r.lift+13*m.out;
  }
  const yaw=truck?truck.yaw-v*.72:line.frame(base,lane).yaw;
  const facing=R.mix(yaw-v*.53,w.rotation.y-v*1.42,R.ease(t));
  const seated=truck?1-R.ease(t/.24):0;
  root.rotation.set(seated*(.13-v*(truck?.bank||0)),facing,
    seated*(truck?.pitch||0)*v+v*(.12*brace+.21*tuck+a.tumble),'YXZ');
  root.position.add(new T.Vector3(v*a.throwX,a.throwY,m.out*6).applyAxisAngle(new T.Vector3(0,1,0),w.rotation.y));
  if(t===1&&!m.out){
    // The treads follow the rolled rim. The hull pitches into the lunge
    // independently, with the same wind-up and strike as the old reach.
    root.quaternion.copy(w.quaternion);root.rotateY(-v*1.42);
  }
  hull.position.set(0,-.12*compression,-.14*brace-a.reach);
  hull.rotation.set(.6*a.pitch-.22*extend+.24*kick,v*.24*kick,v*.24*tuck);
  hull.scale.y=1-compression*.82;
  for(let i=0;i<treads.length;i++){
    const lead=(i*2-1)*v,tread=treads[i];
    tread.position.y+=.13*tuck+.1*kick;
    tread.position.z+=lead*(.09*extend+.08*kick);
    tread.rotation.x=lead*(.66*extend+.81*tuck+.74*kick);
  }
}
function follow(c,r,camera,s,fov,m){
  const {R,line,wagonRoot:w,disc,enemy,sweep,rim}=c;
  const d=r?.s??R.end;
  c.stream(d,d<handoff);
  const {body,q,lane,jump,motion,seat,release,travel}=R.carriage(line,r);
  const fall=r?.phase==='fault'?r.age:0;
  c.sight.value.w=0;
  w.position.copy(body);
  w.rotation.set(body.pitch,body.yaw,body.bank,'YXZ');
  w.updateMatrixWorld(true);
  sweep.visible=!!(r&&s.attack);
  sweep.rotation.set(Math.PI/2,0,Math.PI*2*(s.attack/s.spinDuration-s.extraTurns));
  enemy.root.visible=false;disc.visible=!r;
  c.raiders(r);
  if(r)boarder(c,r,q);
  const exit=r?.phase==='eject'?R.clamp(r.age/.89):+!r;
  const blend=R.ease(exit),stride=R.ease(exit/.88);
  const eye=new T.Vector3(),aim=new T.Vector3(),rush=R.ease(((r?.speed||0)-21)/26);
  if(r){
    // Follow the surveyed tangent, never the wagon roll or jump pitch.
    // Let the cart lead the eye across a gap by a small fraction of the arc.
    const camLane=r.target?R.ease((jump-.09)/.91):lane;
    const space=R.aperture(d-5),back=5.15+1.13*space+.38*rush;
    // Open the shot to include the whole loaded car as it pulls ahead.
    const chase=R.ease((d-R.convoy.panIn)/38)*(1-R.ease((d-R.convoy.panOut)/32));
    const pan=R.convoy.side*1.49*chase;
    eye.copy(vec(line.track(d-back-1.3*chase,camLane,pan,3.86+.56*space+.21*r.lift-.72*(1-R.ease((d-10)/9)))));
    aim.copy(vec(line.track(d+8,lane,pan,.83+.25*r.lift)));
    // Buy a little lower-frame margin before tipping on convex grades.
    if(motion.bank)aim.y-=20*Math.abs(motion.bank);
    if(fall){
      // Ride the initial tangent, coast to rest, then look down between
      // the separating subjects. Blend directions, not unequal aim distances.
      const center=vec(body).lerp(vec(seat),.5);
      center.y+=.53;
      aim.sub(eye).normalize();
      const lead=travel*.82;
      eye.x-=lead*Math.sin(q.yaw)*Math.cos(q.pitch);
      eye.z-=lead*Math.cos(q.yaw)*Math.cos(q.pitch);
      eye.y+=lead*Math.sin(q.pitch)-.74*R.ease(fall/.55);
      aim.lerp(center.clone().sub(eye).normalize(),R.ease(fall/.27));
      aim.add(eye);
      c.sight.value.set(center.x,center.y,center.z,2.42*R.ease(fall/.24));
    }
    rim.position.copy(w.position).add(new T.Vector3(1.32,2.65,0));
  }
  if(exit){
    const {x,y,z}=m.spawn,center=r?new T.Vector3(x,y+.85,z):new T.Vector3(s.cx,s.cy,s.cz);
    const a=r?Math.PI/2:s.angle,p=r ? .34 : s.pitch,cp=Math.cos(p);
    const off=new T.Vector3(cp*Math.sin(a),Math.sin(p),cp*Math.cos(a));
    // Keep the orbit inside the clear span, including the lintel at
    // the end of the platform. No park boom or terrain queries here.
    let length=Math.min(s.cameraDistance,9);
    for(const [k,lo,hi] of [['z',m.stop.z-25.4,m.stop.z+5],['y',y+.42,y+7],['x',x-18.25,x+18.25]]){
      if(Math.abs(off[k])>.001)length=Math.min(length,((off[k]>0?hi:lo)-center[k])/off[k]);
    }
    const target=center.clone().addScaledVector(off,Math.max(1.6,length));
    eye.lerp(target,blend);aim.lerp(center,blend);
    rim.position.lerp(addHeight(center,2),blend);
    disc.position.set(s.cx,y+.035,s.cz);
  }
  camera.position.copy(eye);camera.lookAt(aim);
  if(motion.bank)camera.rotateZ(-motion.bank*(1-R.ease(fall/.42)));
  camera.fov=R.mix(Math.max(62,fov)+7*rush,fov,blend);
  camera.far=150;
  if(camera.view?.enabled)camera.clearViewOffset();
  camera.updateProjectionMatrix();
  return {stride,exit,motion,release,fall};
}
function addHeight(p,h){return p.clone().add(new T.Vector3(0,h,0))}

// Revolve about the boarding point instead of cutting a chord through
// the rider on a rear approach. Keep the actual last park lens and crop.
function launchCamera(c,camera,r,m){
  const a=c.home,R=c.R,t=R.ease((r.elapsed-a.time)/(r.board.duration+.54));
  if(t>=1)return;
  const center=vec(m.cart),v=a.eye.clone().sub(center);
  const yaw=Math.atan2(v.z,v.x),radius=Math.hypot(v.x,v.z);
  const angle=R.mix(yaw,Math.atan2(camera.position.z-center.z,camera.position.x-center.x),t);
  const dist=R.mix(radius,Math.hypot(camera.position.x-center.x,camera.position.z-center.z),t);
  const y=R.mix(a.eye.y,camera.position.y,t);
  camera.position.set(center.x+Math.max(Math.min(-1.62,v.x),dist*Math.cos(angle)),y,
    center.z+dist*Math.sin(angle));
  const chase=camera.quaternion.clone();
  camera.lookAt(center.x-R.ease(t)*r.s,center.y+1.58,center.z);
  camera.quaternion.slerp(a.rot,1-R.ease(t/.3)).slerp(chase,R.ease((t-.32)/.68));
  camera.fov=R.mix(a.fov,camera.fov,t);
  const crop=a.crop;
  if(crop)camera.setViewOffset(crop.fullWidth,crop.fullHeight,crop.offsetX*(1-t),crop.offsetY*(1-t),
    R.mix(crop.width,crop.fullWidth,t),R.mix(crop.height,crop.fullHeight,t));
  camera.updateProjectionMatrix();
}
// Keep park lighting at the mouth. Ease its sun and sky into the mine
// rig only as the eye passes under the lintel. Restore even on reset.
function daylight(park,c,k){
  const saved=[],fog=park.fog;
  if(!k)return;
  for(const l of park.children){
    if(!l.isLight)continue;
    const color=l.color.clone(),power=l.intensity,ground=l.groundColor?.clone(),pos=l.position.clone();
    saved.push(()=>{
      l.color.copy(color);l.intensity=power;l.position.copy(pos);
      if(ground)l.groundColor.copy(ground);
    });
    if(ground){
      l.color.lerp(c.sky.color,k);l.groundColor.lerp(c.sky.groundColor,k);
      l.intensity=c.R.mix(power,c.sky.intensity,k);
    }else if(l.isDirectionalLight&&power>2){
      l.color.lerp(c.light.color,k);l.intensity=c.R.mix(power,c.light.intensity,k);
      l.position.lerp(c.light.position.clone().add(l.target.position),k);
    }else l.intensity*=1-k;
  }
  if(fog)park.fog=new T.Fog(fog.color.clone().lerp(c.scene.fog.color,k),
    c.R.mix(fog.near,39,k),c.R.mix(fog.far,126,k));
  return ()=>{park.fog=fog;for(const restore of saved)restore()};
}
const handoff=18;
export function mineView(park,renderer,camera,model,pose,smooth,preparePark){
  let c,active;
  const fade=document.querySelector('#basin-fade');
  return (d,player,s,fov,dial)=>{
    const m=d?.active&&d.mine,r=m?.run;
    const distance=m&&!m.station&&!r?Math.hypot(player.x-m.cart.x,player.z-m.cart.z):Infinity;
    const approach=distance<76&&!m.bin.broken&&!s.canyonCut&&!s.finale;
    const surface=approach||r&&r.s<handoff;
    if(m){m.socket.value.x=surface?m.cart.x:-1e5;m.socket.value.w=r?1:0}
    if(!r&&!m?.station&&!approach){
      if(c){c.dispose();c=null;active=null;fade.style.opacity='0'}
      return false;
    }
    c??=compartment(m);
    const {R,wagonRoot:w}=c,scene=surface?park:c.scene;
    if(approach){
      if(active||c.train.parent!==park){
        c.stream(0,true);c.place(park);
        const {body}=R.carriage(m.line,R.start());
        w.position.copy(body);w.rotation.set(body.pitch,body.yaw,body.bank,'YXZ');
        c.sweep.visible=c.enemy.root.visible=false;c.raiders(null);
        active=null;fade.style.opacity='0';
      }
      // Pre-link the two mine-light variants at different approach
      // distances. No render, synchronous wait for readiness or asset load.
      if(distance<35&&!c.warmCart){
        c.warmCart=true;
        renderer.compile?.(w,camera,c.scene);
      }else if(distance<18&&!c.warmRider){
        c.warmRider=true;
        renderer.compile?.(model,camera,c.scene);
      }
      return false;
    }
    if(active!==r&&r?.board)c.home={time:r.elapsed,eye:camera.position.clone(),rot:camera.quaternion.clone(),
      fov:camera.fov,far:camera.far,crop:camera.view?.enabled?{...camera.view}:null};
    active=r;
    if(r?.crash||m.station){
      fade.style.opacity='0';
      dial?.prepare(s,player,true,false,false,!!r,true,scene);
      try{return c.ending.draw(c,renderer,camera,model,pose,smooth,player,{...s,club:d.club},fov)}
      finally{dial?.finish()}
    }
    // The ordinary floor flop would put him through the wagon. Keep the
    // seat transform and fold over the bars on the death screen clock.
    if(s.death){
      const t=s.death.t,side=r.hitSide||1;
      const recoil=Math.sin(Math.PI*R.clamp(t/.15))*Math.exp(-5*t);
      const slump=R.ease((t-.1)/.48),after=Math.max(0,t-.58);
      const settle=Math.sin(17*after)*Math.exp(-9*after);
      s={...s,death:null,attack:0,minePose({body,head,limbs}){
        body.rotation.x+=-.48*recoil+.74*slump+.16*settle;
        body.rotation.z+=side*(.29*recoil+.24*slump);
        body.position.y-=.2*slump;
        head.rotation.x+=.42*slump+.18*settle;
        for(const {arm} of limbs)arm.rotation.x+=.65*slump;
      }};
    }
    if(r?.phase==='fault')s={...s,attack:0};
    const {stride,exit,motion,release,fall}=follow(c,r,camera,s,fov,m);
    c.place(scene);
    if(surface&&c.home){
      camera.far=R.mix(c.home.far,150,R.ease((r.s-10)/7));
      camera.updateProjectionMatrix();
    }
    if(r?.board&&r.s<8)launchCamera(c,camera,r,m);
    c.rim.intensity=r?24*R.ease((r.s-handoff)/12):24;
    // Only a hard failure can use the checkpoint veil, in either direction.
    fade.style.opacity=String(r?.phase==='fault'?R.ease((r.age-.65)/.25):
      r?.phase==='run'&&r.faults ? 1-R.ease(r.age/.28) : 0);
    const p={...player};
    if(r){
      const seated=r.phase==='board'?R.ease(r.age/r.board.duration):1;
      s.mineControl=true;s.approach=null;s.rareAllowed=null;s.rideLean=.74*r.lean;s.npcLean=0;s.crouch=false;
      s.mineGrip=seated*(1-stride)*(s.attack?0:1);
      s.mineMotion=null;
      if(s.mineGrip&&(r.phase==='run'||r.phase==='fault')){
        const weight=R.ease((r.s-10)/8)*R.ease((R.end-32-r.s)/22);
        if(weight)s.mineMotion={...R.effort(r),weight,motion,release,fall};
      }
      s.airborne=seated<1||exit>0&&stride<1;
      if(exit)p.vy=6-12*stride;
    }
    s.club=d.club;s.overheadWater='';
    pose(p,s,smooth);
    const parent=model.parent,index=parent.children.indexOf(model),visibleBefore=model.visible;
    // Preserve the solver's Euler representation, including yaw beyond 90 degrees.
    // Restoring through a quaternion re-decomposes XYZ at the yaw singularity and
    // can leave a hidden half-turn in X on the next seated frame.
    const pos=model.position.clone(),rot=model.rotation.clone();
    if(surface)preparePark?.(s);
    const restore=surface?daylight(park,c,R.ease((r.s-7)/10)):null;
    try{
      scene.add(model);model.visible=true;
      if(r){
        // The solver already owns world translation and yaw. Apply
        // only the remaining pitch and roll about the planted feet.
        model.rotateOnWorldAxis(new T.Vector3(0,1,0),-w.rotation.y);
        const seatRotation=w.quaternion;
        if(release){
          const loose=new T.Quaternion().setFromEuler(new T.Euler(
            -.27+.93*R.ease((fall-.24)/.55),w.rotation.y,
            (r.reason==='derail'?r.steer:-1)*.38,'YXZ'));
          model.quaternion.premultiply(seatRotation.clone().slerp(loose,release));
        }else model.quaternion.premultiply(seatRotation);
      }
      dial?.prepare(s,player,!surface,false,false,false,true,scene);
      renderer.render(scene,camera);
    }finally{
      dial?.finish();
      restore?.();
      model.visible=visibleBefore;model.position.copy(pos);model.rotation.copy(rot);
      parent.add(model);
      parent.children.splice(index,0,parent.children.pop());
    }
    return true;
  };
}

// Solve before the skin copies the joints. Work in the rider's local
// frame (+Z forward), where the two grab bars run alongside the hips.
export function haul(rig,s){
  const {body,head,pivot,limbs}=rig,k=s.mineGrip*s.mineMotion.weight;
  const {coil,yank,tuck,catch:land,rebound}=s.mineMotion;
  const {motion:{look,counter,slip,slam},release,fall}=s.mineMotion;
  const brace=k*(1-release);
  const squat=coil+.79*land+.44*tuck+.88*slam+.38*Math.abs(counter);
  // Local +X is rider left. Look down at the light wheels, drive the
  // shoulders uphill and let the helmet trail the change of direction.
  body.rotation.z-=brace*(.62*counter+.11*look);
  body.position.x+=brace*.09*counter;
  head.rotation.y+=brace*.72*look;
  head.rotation.x+=brace*(.43*look+.31*slam)-k*.33*release;
  head.rotation.z+=brace*(.19*counter-.22*slip);
  body.position.y-=brace*.04*slam;
  const pitch=.17+.51*coil-.43*yank+.14*tuck+.34*land-.13*rebound+.53*slam-.42*release;
  body.position.y+=k*(-.122*squat+.126*yank+.036*rebound);
  body.position.z+=k*(.046*coil-.043*yank);
  body.rotation.x+=(pitch-body.rotation.x)*k;
  head.rotation.x+=k*(-.61*pitch+.18*coil-.14*yank);
  head.rotation.z-=body.rotation.z*k*.41;
  const inverse=body.quaternion.clone().invert();
  for(const {arm,elbow,side,leg,knee,ankle} of limbs){
    leg.rotation.x+=k*(-.27-.85*squat+.31*yank-leg.rotation.x);
    knee.rotation.x+=k*(.48+1.05*squat-.43*yank-knee.rotation.x);
    ankle.rotation.x+=k*(-.21-.2*squat-ankle.rotation.x);
    leg.rotation.x+=k*release*side*.54;
    knee.rotation.x+=k*release*(side>0?.87:.28);
    // GLB shoulder, elbow and palm centres. Fold the elbow first, then
    // orient the resulting vector so the glove stays on the steel.
    const goal=new T.Vector3(side*.55,.76,.13)
      .sub(pivot.position).sub(body.position).applyQuaternion(inverse);
    goal.x-=side*.293;goal.y-=.213;
    const bend=.91-.49*coil+.19*yank+.19*tuck;
    const z=.21*Math.sin(bend),length=goal.length();
    const y=-Math.sqrt(Math.max(.012,length*length-z*z));
    const stretch=Math.min(1.6,-y/(.133+.21*Math.cos(bend)));
    arm.scale.y+=k*(1.2*stretch-arm.scale.y);
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,y,z).normalize(),goal.normalize());
    arm.quaternion.slerp(q,k);
    elbow.quaternion.slerp(q.setFromAxisAngle(new T.Vector3(1,0,0),-bend),k);
    const free=k*Math.max(release,side*slip);
    if(free){
      arm.scale.y+=(1-arm.scale.y)*free;
      const reach=1.91+.36*Math.sin(14*fall+side)*release;
      arm.quaternion.slerp(q.setFromEuler(new T.Euler(-.48,0,side*reach)),free);
      elbow.quaternion.slerp(q.setFromEuler(new T.Euler(-.32,0,side*.28)),free);
    }
  }
}
