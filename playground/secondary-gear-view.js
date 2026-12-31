import * as T from './vendor/three.module.min.js';

// Holo Shield and Water Jetpack presentation. Follows the simulation in
// secondary-gear.js; never decides hits or movement. Budget when active:
// shield 4 draws (shell front/back, boot halo, shard pool), jets 4 draws
// (two columns, spray pool, ground wash). No lights, no extra passes.
// Every program is linked on one empty draw at start, not on first use.

const SHIELD_CENTRE=.82,SHIELD_R=.8,SHIELD_H=1.02;
const SHARDS=48,DROPS=180;

const shellVertex=`
varying vec3 vP,vN,vV;
void main(){
  vP=position;
  vec4 w=modelMatrix*vec4(position,1.);
  vN=normalize(mat3(modelMatrix)*normal);
  vV=cameraPosition-w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
// Hex panels over the shell, a fresnel rim matched to the visor cyan, and a
// clear centre so Joelbot stays readable. Charges show as missing panels,
// cracks near the strikes and a less stable flicker.
const shellFragment=`
uniform float uTime,uRaise,uFlash,uHitAge,uLost,uCrack,uBreak,uSide,uRecharge;
uniform vec3 uHit;
varying vec3 vP,vN,vV;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec4 hexCell(vec2 p){
  const vec2 s=vec2(1.,1.7320508);
  vec4 c=floor(vec4(p,p-vec2(.5,1.))/s.xyxy)+.5;
  vec4 h=vec4(p-c.xy*s,p-(c.zw+.5)*s);
  return dot(h.xy,h.xy)<dot(h.zw,h.zw)?vec4(h.xy,c.xy):vec4(h.zw,c.zw+.5);
}
void main(){
  vec3 d=normalize(vP),n=normalize(vN),v=normalize(vV);
  float facing=abs(dot(n,v)),fres=pow(1.-facing,2.2);
  float lon=atan(d.z,d.x),lat=asin(clamp(d.y,-1.,1.));
  vec4 hx=hexCell(vec2(lon*2.55,lat*2.9+uTime*.04)*1.15);
  vec2 q=abs(hx.xy);
  float edge=.5-max(dot(q,vec2(.5,.8660254)),q.x);
  float id=hash(hx.zw),h01=d.y*.5+.5;
  // Built upward from the boot emitters, panels snapping in on the front.
  float front=uRaise*1.2-.08;
  float built=smoothstep(front+.02,front-.06,h01+id*.07);
  float band=exp(-pow((h01-front)*18.,2.))*(1.-uRaise*uRaise*.7);
  float pole=smoothstep(.97,.8,abs(d.y));
  float gone=step(id,uLost)*pole;
  float line=(1.-smoothstep(.015,.055,edge))*pole;
  float glow=smoothstep(.5,0.,edge);
  float scan=.55+.45*sin(lat*26.-uTime*5.2);
  float flicker=1.-uLost*.9*step(.7,fract(sin(id*91.+floor(uTime*18.))*43.1));
  float hd=acos(clamp(dot(d,uHit),-1.,1.));
  float ring=exp(-pow((hd-uHitAge*4.2)*7.,2.))*exp(-uHitAge*3.);
  float spot=exp(-hd*hd*7.)*uFlash;
  float near=smoothstep(1.4,.3,hd)*uCrack;
  float ang=id*6.2831853;vec2 cd=vec2(cos(ang),sin(ang));
  float chord=abs(dot(hx.xy,vec2(-cd.y,cd.x))+.05*sin(dot(hx.xy,cd)*40.));
  float crack=near*step(.45,fract(id*7.31))*(1.-smoothstep(.012,.03,chord))*step(.08,edge);
  vec3 deep=vec3(.02,.16,.85),cyan=vec3(.16,.75,1.),white=vec3(.85,.97,1.);
  vec3 col=deep*(.25+.6*glow*id)*(1.-gone)
    +cyan*line*(.45+.55*scan)*(.35+.65*fres)*mix(1.,.45,gone)
    +cyan*fres*1.3
    +white*(crack*1.6+ring*1.3+spot*1.1+band*1.4);
  float a=(.05*(1.-gone)+.35*fres+.5*line*(.35+.65*fres)+crack+ring+spot+band)*built*flicker*uSide;
  col=mix(col,white*1.6,clamp(uBreak*(1.-uBreak)*3.,0.,1.));
  a*=1.-smoothstep(.2,1.,uBreak);
  col+=cyan*uRecharge*exp(-pow((h01-(1.-uRecharge))*10.,2.))*1.5;
  gl_FragColor=vec4(col*clamp(a,0.,1.5),1.);
  #include <colorspace_fragment>
}`;
const flatVertex=`
varying vec3 vP;
void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
// Three arc segments around the boots, one per charge. While broken the
// empty arcs fill clockwise as the cooldown runs out.
const haloFragment=`
uniform float uTime,uCharges,uCool,uShow,uFlash;
varying vec3 vP;
void main(){
  float r=length(vP.xy),a=atan(vP.y,vP.x);
  float u=fract(a/6.2831853+.25+1./6.);
  float f=fract(u*3.),seg=floor(u*3.);
  float gap=smoothstep(.03,.07,f)*smoothstep(.97,.93,f);
  float rr=smoothstep(.40,.45,r)*smoothstep(.6,.55,r);
  float lit=step(seg+.5,uCharges);
  float tick=.75+.25*sin(a*24.-uTime*3.);
  float fill=uCool>0.?.22+.6*step(u,uCool):.2;
  vec3 cyan=vec3(.16,.75,1.),white=vec3(.85,.97,1.);
  vec3 col=mix(cyan,white,.35*lit+.5*uFlash)*max(lit,fill)*tick;
  gl_FragColor=vec4(col*rr*gap*uShow,1.);
  #include <colorspace_fragment>
}`;
const tubeVertex=`
varying vec2 vUv;varying vec3 vN,vV;
void main(){
  vUv=uv;vec4 w=modelMatrix*vec4(position,1.);
  vN=normalize(mat3(modelMatrix)*normal);vV=cameraPosition-w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
// A pressurised column: white core, icy translucent body, streaks moving
// down at jet speed. The tail frays out when the ground is out of reach.
const tubeFragment=`
uniform float uTime,uPower,uLen,uSeed,uTail;
varying vec2 vUv;varying vec3 vN,vV;
float wave(vec2 p){return .5+.25*sin(p.x*1.7+sin(p.y*1.3))+.25*sin(p.y*2.1+p.x*.7);}
void main(){
  float s=1.-vUv.y;
  float facing=abs(dot(normalize(vN),normalize(vV)));
  float flow=s*uLen*5.-uTime*24.+uSeed;
  float streak=wave(vec2(vUv.x*18.+uSeed,flow))*wave(vec2(vUv.x*7.-flow*.3,flow*.5));
  float body=pow(facing,1.2),core=pow(facing,6.)*(1.-s*.7);
  float tail=mix(1.,1.-smoothstep(.4,1.,s),uTail);
  float a=uPower*smoothstep(0.,.05,s)*tail*(.16+.5*body+.4*streak*body+.5*core);
  a*=1.-.55*smoothstep(.86,1.,s)*(1.-uTail);
  vec3 col=mix(vec3(.55,.82,1.),vec3(.93,.98,1.),clamp(core+.45*streak,0.,1.));
  gl_FragColor=vec4(col,clamp(a,0.,1.));
  #include <colorspace_fragment>
}`;
const dropVertex=`
attribute float aAlpha;
varying float vA;varying vec3 vN,vV,vC;
void main(){
  vA=aAlpha;
  #ifdef USE_INSTANCING_COLOR
  vC=instanceColor;
  #else
  vC=vec3(1.);
  #endif
  mat4 m=modelMatrix*instanceMatrix;vec4 w=m*vec4(position,1.);
  vN=normalize(mat3(m)*normal);vV=cameraPosition-w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
// Soft beads and mist puffs: no hard crystal facets.
const dropFragment=`
varying float vA;varying vec3 vN,vV,vC;
void main(){
  float f=abs(dot(normalize(vN),normalize(vV)));
  float soft=smoothstep(.05,.85,f);
  gl_FragColor=vec4(mix(vec3(.5,.78,1.),vC,f),vA*soft);
  #include <colorspace_fragment>
}`;
const washFragment=`
uniform float uTime,uPower;
varying vec3 vP;
void main(){
  float r=length(vP.xy),a=atan(vP.y,vP.x);
  float rings=.5+.5*sin(r*22.-uTime*14.+sin(a*5.)*1.2);
  float edge=smoothstep(1.,.55,r)*smoothstep(0.,.22,r);
  float foam=pow(rings,3.)*edge;
  float alpha=uPower*(.14*edge+.6*foam)*(1.-r*.4);
  gl_FragColor=vec4(mix(vec3(.5,.78,1.),vec3(.95,1.,1.),foam),alpha);
  #include <colorspace_fragment>
}`;

function lerpJoint(joint,x,y,z,w){
  const r=joint.rotation;
  r.set(r.x+(x-r.x)*w,r.y+(y-r.y)*w,r.z+(z-r.z)*w);
}
// Solve on the existing rig before playerArt copies the joints, like Pop Star.
export function poseSecondaryGear(rig,arm,v,s,smooth){
  const g=v.gear;
  if(!g||!rig)return;
  if(g.kind==='shield'){
    // Right gauntlet up and forward as the projector, a small guard crouch
    // and a recoil on each absorbed hit. Locomotion keeps the legs.
    const w=smooth(g.raise);
    if(w<.001)return;
    const recoil=g.flash*g.flash;
    lerpJoint(arm.arm,-1.08+.18*recoil,-.12,-.42,w);
    lerpJoint(arm.elbow,-1.12+.2*recoil,0,0,w);
    rig.body.rotation.x+=w*(.05-.09*recoil);
    rig.head.rotation.x+=w*(.07-.05*recoil);
    return;
  }
  if(g.kind==='jet'&&s.airborne&&!s.plunge&&s.flight!=='float'&&s.flight!=='dive'){
    // Feet together under the nozzles, arms out for balance. The release
    // kick tucks the knees, then the legs snap straight again.
    const w=smooth(Math.max(g.power,g.burstKind==='kick'?g.burst:0)*1.4);
    if(w<.001)return;
    const tuck=g.burstKind==='kick'?Math.sin(Math.PI*Math.min(1,1-g.burst))*g.burst:0;
    const bob=.06*Math.sin((g.age||0)*8.6);
    for(const q of rig.limbs){
      lerpJoint(q.leg,.06-.5*tuck,q.leg.rotation.y,q.side*.045,w);
      lerpJoint(q.knee,.24+.95*tuck+bob,q.knee.rotation.y,q.knee.rotation.z,w);
      lerpJoint(q.ankle,.3-.2*tuck,q.ankle.rotation.y,q.ankle.rotation.z,w);
      lerpJoint(q.arm,.22-.25*tuck,q.arm.rotation.y,q.side*(.62+.12*tuck),w);
      lerpJoint(q.elbow,-.38,q.elbow.rotation.y,q.elbow.rotation.z,w);
    }
    rig.body.rotation.x+=w*(.09+.12*tuck);
    rig.head.rotation.x-=w*.05;
  }
}

function shieldFx(scene,warm){
  const geo=new T.SphereGeometry(1,56,36);
  const shared={uTime:{value:0},uRaise:{value:0},uFlash:{value:0},uHitAge:{value:9},uLost:{value:0},
    uCrack:{value:0},uBreak:{value:0},uRecharge:{value:0},uHit:{value:new T.Vector3(0,0,1)}};
  const shell=(side,weight)=>new T.ShaderMaterial({uniforms:{...shared,uSide:{value:weight}},
    vertexShader:shellVertex,fragmentShader:shellFragment,side,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,forceSinglePass:true});
  const root=new T.Group();root.name='Holo Shield';
  const back=new T.Mesh(geo,shell(T.BackSide,.45)),front=new T.Mesh(geo,shell(T.FrontSide,1));
  back.renderOrder=5;front.renderOrder=6;
  root.add(back,front);
  const haloU={uTime:shared.uTime,uCharges:{value:3},uCool:{value:0},uShow:{value:0},uFlash:shared.uFlash};
  const halo=new T.Mesh(new T.RingGeometry(.38,.62,72,1),new T.ShaderMaterial({uniforms:haloU,
    vertexShader:flatVertex,fragmentShader:haloFragment,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  halo.name='Holo Shield emitter halo';halo.renderOrder=6;
  const plate=new T.CylinderGeometry(1,1,.14,6,1);plate.rotateX(Math.PI/2);
  const shards=new T.InstancedMesh(plate,new T.MeshBasicMaterial({color:0xffffff,transparent:true,
    depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}),SHARDS);
  shards.name='Holo Shield shards';shards.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const tint=new T.Color(),stamp=new T.Object3D(),dir=new T.Vector3();
  for(let i=0;i<SHARDS;i++)shards.setColorAt(i,tint.setHex(0x7fe9ff));
  shards.count=0;
  for(const m of [back,front,halo,shards]){m.frustumCulled=false;m.castShadow=m.receiveShadow=false}
  scene.add(root,halo,shards);
  warm(back,front,halo,shards);
  const bits=[];let seq=0,seenHits=0,seenBreak=-1,clock=0;
  const rand=()=>(seq=(seq*1103515245+12345)>>>0)/4294967296;
  function burst(cx,cy,cz,n,around){
    for(let i=0;i<n&&bits.length<SHARDS;i++){
      if(around){
        const y=rand()*1.7-.85,a=rand()*6.283,r=Math.sqrt(1-y*y);
        dir.set(Math.cos(a)*r,y,Math.sin(a)*r);
      }else{
        dir.set(shared.uHit.value.x+(rand()-.5)*.7,shared.uHit.value.y+(rand()-.3)*.6,shared.uHit.value.z+(rand()-.5)*.7).normalize();
      }
      const speed=around?2.2+2.6*rand():1.4+1.8*rand();
      bits.push({x:cx+dir.x*SHIELD_R,y:cy+dir.y*SHIELD_H,z:cz+dir.z*SHIELD_R,
        vx:dir.x*speed,vy:dir.y*speed+.6,vz:dir.z*speed,age:0,ttl:.38+.3*rand(),
        size:.05+.05*rand(),spin:rand()*6.283,turn:(rand()-.5)*14,hot:rand()<.35});
    }
  }
  function paint(dt){
    let n=0;
    for(let i=bits.length-1;i>=0;i--){
      const b=bits[i];b.age+=dt;
      if(b.age>=b.ttl){bits.splice(i,1);continue}
      b.vy-=3.2*dt;b.vx*=1-2.2*dt;b.vz*=1-2.2*dt;b.vy*=1-1.2*dt;
      b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.spin+=b.turn*dt;
    }
    for(const b of bits){
      const u=b.age/b.ttl,k=(1-u)**1.4*Math.min(1,b.age*30+.3);
      stamp.position.set(b.x,b.y,b.z);
      stamp.lookAt(b.x+b.vx,b.y+b.vy,b.z+b.vz);stamp.rotateZ(b.spin);
      stamp.scale.setScalar(b.size*k);stamp.updateMatrix();
      shards.setMatrixAt(n,stamp.matrix);
      shards.setColorAt(n++,tint.setHex(b.hot?0xe6fbff:0x48c8ff).multiplyScalar(.4+.6*k));
    }
    shards.count=n;
    if(n){shards.instanceMatrix.needsUpdate=true;shards.instanceColor.needsUpdate=true}
  }
  return (g,p,s,dt)=>{
    clock+=dt;
    if(!g){
      root.visible=halo.visible=false;bits.length=0;paint(0);
      if(!shards.count)shards.visible=false;
      return;
    }
    const cx=p.x,cy=p.y+SHIELD_CENTRE,cz=p.z;
    const breaking=g.breakAge>=0?Math.min(1,g.breakAge/.75):0;
    if(g.hits!==seenHits){
      shared.uHit.value.set(g.hitX,.12,g.hitZ).normalize();
      if(g.hits>seenHits&&g.charges>0)burst(cx,cy,cz,7,false);
      seenHits=g.hits;
    }
    if(g.breakAge>=0&&seenBreak<0)burst(cx,cy,cz,34,true);
    seenBreak=g.breakAge;
    const raise=g.breakAge>=0?1:g.raise;
    const open=1-(1-raise)**3;
    shared.uTime.value=clock;shared.uRaise.value=raise;shared.uFlash.value=g.flash;
    shared.uHitAge.value=Math.min(9,g.hitAge);
    const lost=(3-g.charges)/3;
    shared.uLost.value=g.breakAge>=0?.45:.5*lost*lost+.12*lost;
    shared.uCrack.value=g.breakAge>=0?1:Math.min(1,lost*1.25);
    shared.uBreak.value=breaking;shared.uRecharge.value=g.recharge;
    root.visible=raise>.001||breaking>0||g.recharge>.001;
    const swell=(.9+.1*open)*(1+.16*Math.sin(Math.min(1,breaking*1.4)*Math.PI*.5))*(1+.035*g.flash*g.flash);
    root.position.set(cx,cy,cz);
    root.scale.set(SHIELD_R*swell,SHIELD_H*swell,SHIELD_R*swell);
    // Diegetic charge read-out at the boots, shown while up, damaged or recharging.
    const show=Math.max(raise*.95,g.cooldown>0?.8:0,g.charges<3?.4:0,g.recharge);
    halo.visible=show>.01;
    haloU.uShow.value=show;haloU.uCharges.value=g.charges;
    haloU.uCool.value=g.cooldown>0?1-g.cooldown/(g.cooldownMax||2.5):0;
    halo.position.set(p.x,p.y+.035,p.z);
    // Lay the ring flat, then turn it with Joelbot so the arcs stay put.
    halo.rotation.set(-Math.PI/2,p.face||0,0,'YXZ');
    shards.visible=true;paint(dt);
  };
}

function jetFx(scene,warm){
  const tube=new T.CylinderGeometry(.05,.15,1,18,10,true);tube.translate(0,-.5,0);
  const clock={value:0};
  const columns=[-1,1].map((side,i)=>{
    const u={uTime:clock,uPower:{value:0},uLen:{value:1},uSeed:{value:i*7.3},uTail:{value:0}};
    const m=new T.Mesh(tube,new T.ShaderMaterial({uniforms:u,vertexShader:tubeVertex,fragmentShader:tubeFragment,
      transparent:true,depthWrite:false,forceSinglePass:true}));
    m.name='Water Jetpack column';m.renderOrder=5;
    return {m,u,side,boot:null,at:new T.Vector3()};
  });
  const dropGeo=new T.IcosahedronGeometry(1,1);
  const alpha=new T.InstancedBufferAttribute(new Float32Array(DROPS),1);
  alpha.setUsage(T.DynamicDrawUsage);dropGeo.setAttribute('aAlpha',alpha);
  const drops=new T.InstancedMesh(dropGeo,new T.ShaderMaterial({vertexShader:dropVertex,fragmentShader:dropFragment,
    transparent:true,depthWrite:false,forceSinglePass:true}),DROPS);
  drops.name='Water Jetpack spray';drops.instanceMatrix.setUsage(T.DynamicDrawUsage);drops.renderOrder=6;
  const tint=new T.Color(),stamp=new T.Object3D(),down=new T.Vector3(0,-1,0),aim=new T.Vector3();
  for(let i=0;i<DROPS;i++)drops.setColorAt(i,tint.setHex(0xf2ffff));
  drops.count=0;
  const washU={uTime:clock,uPower:{value:0}};
  const wash=new T.Mesh(new T.CircleGeometry(1,48),new T.ShaderMaterial({uniforms:washU,vertexShader:flatVertex,
    fragmentShader:washFragment,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  wash.name='Water Jetpack wash';wash.rotation.x=-Math.PI/2;wash.renderOrder=4;
  for(const m of [...columns.map(c=>c.m),drops,wash]){m.frustumCulled=false;m.castShadow=m.receiveShadow=false;scene.add(m)}
  warm(...columns.map(c=>c.m),drops,wash);
  const bits=[];let seq=7,asset=null,lastKind=null,lastBurst=0,carry=[0,0];
  const rand=()=>(seq=(seq*1103515245+12345)>>>0)/4294967296;
  function spawn(x,y,z,vx,vy,vz,ttl,size,mist,ground){
    if(bits.length>=DROPS)return;
    bits.push({x,y,z,vx,vy,vz,age:0,ttl,size,mist,ground,splashed:false});
  }
  function paint(dt){
    let n=0;
    for(let i=bits.length-1;i>=0;i--){
      const b=bits[i];b.age+=dt;
      if(b.age>=b.ttl){bits.splice(i,1);continue}
      const drag=b.mist?3.2:.9;
      b.vx*=1-drag*dt;b.vz*=1-drag*dt;b.vy-=(b.mist?1.5:9)*dt;b.vy*=1-(b.mist?2.5:.3)*dt;
      b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
      if(Number.isFinite(b.ground)&&b.y<b.ground+.02){
        b.y=b.ground+.02;
        if(!b.mist&&!b.splashed){
          // Break into a low, outward sheet on contact.
          b.splashed=true;const a=rand()*6.283,s=1.6+2.4*rand();
          b.vx=b.vx*.2+Math.cos(a)*s;b.vz=b.vz*.2+Math.sin(a)*s;b.vy=1.1+2.2*rand();
          b.ttl=Math.min(b.ttl,b.age+.32+.2*rand());b.size*=.8;
        }else b.vy=Math.max(0,b.vy);
      }
    }
    for(const b of bits){
      const u=b.age/b.ttl;
      const grow=b.mist?1+2.6*u:1-.35*u;
      const sp=Math.hypot(b.vx,b.vy,b.vz),stretch=b.mist?1:Math.min(2.6,1+sp*.11);
      stamp.position.set(b.x,b.y,b.z);
      if(sp>.01&&!b.mist)stamp.lookAt(b.x+b.vx,b.y+b.vy,b.z+b.vz);else stamp.rotation.set(0,0,0);
      stamp.scale.set(b.size*grow,b.size*grow,b.size*grow*stretch);stamp.updateMatrix();
      drops.setMatrixAt(n,stamp.matrix);
      drops.setColorAt(n,tint.setHex(b.mist?0xcfeeff:u<.4?0xffffff:0xbfe8ff));
      alpha.array[n++]=(b.mist?.22:.78)*(1-u)**(b.mist?1.2:.8)*Math.min(1,b.age*40+.2);
    }
    drops.count=n;drops.visible=n>0;
    if(n){drops.instanceMatrix.needsUpdate=true;drops.instanceColor.needsUpdate=true;alpha.needsUpdate=true}
  }
  return (g,rig,p,s,dt)=>{
    clock.value+=dt;
    if(!g){
      for(const c of columns)c.m.visible=false;
      wash.visible=false;bits.length=0;paint(0);lastKind=null;
      return;
    }
    asset??=rig?.root?.getObjectByName('Joelbot asset')||null;
    const power=g.power,kick=g.burst;
    const ground=Number.isFinite(g.ground)?g.ground:-Infinity;
    const newBurst=g.burstKind&&(g.burstKind!==lastKind||kick>lastBurst+.2);
    lastKind=g.burstKind;lastBurst=kick;
    let lowest=Infinity;
    for(const c of columns){
      c.boot??=asset?.getObjectByName(c.side>0?'LeftBoot':'RightBoot')||null;
      if(c.boot){c.boot.updateWorldMatrix(true,false);c.boot.localToWorld(c.at.set(0,-.128,0))}
      else c.at.set(p.x+c.side*.12*Math.cos(p.face||0),p.y+.06,p.z-c.side*.12*Math.sin(p.face||0));
      lowest=Math.min(lowest,c.at.y);
      const drop=c.at.y-ground,reach=Math.min(2.7,Math.max(.25,Number.isFinite(drop)?drop:2.7));
      const strength=Math.max(power,kick*.9);
      c.m.visible=strength>.004;
      if(!c.m.visible)continue;
      const len=reach*(.55+.45*Math.min(1,strength))*(1+.3*kick);
      const width=(.75+.25*Math.sin(clock.value*41+c.side*2))*(.8+.35*strength)+.9*kick;
      c.m.position.copy(c.at);
      // Slight outward splay from the body and a trail against horizontal motion.
      let ox=c.at.x-p.x,oz=c.at.z-p.z;const od=Math.hypot(ox,oz)||1;ox/=od;oz/=od;
      aim.set(.07*ox-.03*(p.vx||0),-1,.07*oz-.03*(p.vz||0)).normalize();
      c.m.quaternion.setFromUnitVectors(down,aim);
      c.m.scale.set(width,len,width);
      c.u.uPower.value=Math.min(1,strength*1.1);c.u.uLen.value=len;
      c.u.uTail.value=drop>2.7||!Number.isFinite(drop)?1:0;
      // Continuous spray, more on a burst. Bounded by the pool.
      const i=c.side>0?1:0;
      carry[i]+=dt*(75*power+220*kick);
      while(carry[i]>=1){
        carry[i]--;
        const mist=rand()<.22,a=rand()*6.283,r=rand()*.5;
        const at=rand()*Math.min(len,reach)*.5;
        spawn(c.at.x+Math.cos(a)*.03,c.at.y-at,c.at.z+Math.sin(a)*.03,
          Math.cos(a)*r+(p.vx||0)*.3,-(6.5+3.5*rand())*(mist?.3:1),Math.sin(a)*r+(p.vz||0)*.3,
          mist?.7+.4*rand():.42+.25*rand(),mist?.07+.06*rand():.022+.022*rand(),mist,ground);
      }
    }
    if(newBurst){
      // Ground launch: a radial blast off the floor. Kick: a ring of spray
      // thrown out and down from the boots.
      const ox=p.x,oz=p.z,base=g.burstKind==='ground'&&Number.isFinite(ground)?ground+.05:lowest;
      const n=g.burstKind==='ground'?30:24;
      for(let k=0;k<n;k++){
        const a=k*2.39996+rand()*.3,sp=(g.burstKind==='ground'?3.4:2.6)*(.6+.6*rand());
        spawn(ox+Math.cos(a)*.15,base,oz+Math.sin(a)*.15,Math.cos(a)*sp,
          g.burstKind==='ground'?1.2+2.6*rand():-2.5-2.5*rand(),Math.sin(a)*sp,
          .5+.3*rand(),k%3?.03+.02*rand():.1+.08*rand(),k%3===0,ground);
      }
    }
    const height=Number.isFinite(ground)?lowest-ground:Infinity;
    const wet=Math.max(power,kick)*(height<2.7?Math.sqrt(1-Math.max(0,height)/2.7):0);
    wash.visible=wet>.01;
    if(wash.visible){
      washU.uPower.value=wet;
      wash.position.set(p.x,ground+.025,p.z);
      wash.scale.setScalar(.45+.6*power+1.1*kick+.25*Math.max(0,height));
    }
    paint(dt);
  };
}

export function secondaryGearView(scene){
  let shield=null,jet=null,last=null;
  // Link each program on one empty draw at start, as the coolant jet does.
  const cold=new Set();
  const warm=(...meshes)=>{for(const m of meshes){cold.add(m);m.onAfterRender=()=>{cold.delete(m)}}};
  return (rig,p,s)=>{
    shield??=shieldFx(scene,warm);
    jet??=jetFx(scene,warm);
    const t=Number.isFinite(s.time)?s.time:0;
    const dt=last===null?0:Math.min(.05,Math.max(0,t-last));last=t;
    const g=s.pulse?.gear;
    const hide=!g||!s.health||s.free||s.fitAmount||s.canyonCut||s.finale;
    shield(!hide&&g.kind==='shield'&&g.visible?g:null,p,s,dt);
    jet(!hide&&g.kind==='jet'&&g.visible?g:null,rig,p,s,dt);
    // Shell meshes sit under a group, so open the whole chain while cold.
    for(const m of cold)for(let o=m;o&&o!==scene;o=o.parent)o.visible=true;
  };
}
