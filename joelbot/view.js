import {enemyBreaks} from './enemy-break.js?v=0.523.0-dev';
import {bayCamera} from './chase-bay.js?v=0.415.0-dev';
import {setEnemyLight} from './enemy-finishes.js?v=0.386.0-dev';
import {guestLighting} from './guest-art.js?v=0.483.0-dev';
import {disturbFilm} from './slide-flow.js?v=0.399.0-dev';
import {moveTrails} from './motion.js?v=0.477.0-dev';
import {bowlLabView} from './bowl-lab-view.js?v=0.239.0-dev';
import {cutaway,frameCut,plazaLens} from './opening-cuts.js?v=0.532.0-dev';
import {propulsion} from './thrust.js?v=0.512.0-dev';
import {rideCourse,spinTrail} from './ride.js?v=0.10.0';
import {finish,lightPark,sunDirection,contact,lagoon} from './lighting.js?v=0.364.0-dev';
import * as T from './vendor/three.module.min.js';
import {parkFinishes} from './park-finishes.js?v=0.386.0-dev';
import {setFaceGloss} from './enemy-face.js?v=0.323.0-dev';
import {playerArt} from './player-art.js?v=0.510.0-dev';
import {robot,patrol,part,ring,rod,bake} from './models.js?v=0.531.0-dev';
import {throwerPatrol,throwerEffects} from './thrower-view.js?v=0.528.0-dev';
import {bossEffects} from './boss-view.js?v=0.535.0-dev';
import {chaseEffects} from './chase-view.js?v=0.415.0-dev';
import {worksFinaleCamera} from './works-chase-view.js?v=0.415.0-dev';
import {wetTrail} from './wet-trail.js?v=0.492.0-dev';
import {park} from './park.js?v=0.25.0-dev';

function createToken(heart,special){
  const g=new T.Group(),c=heart?0xff2452:0xffb009;
  const shape=new T.Shape();
  if(heart){
    shape.moveTo(0,-.245);
    shape.bezierCurveTo(-.5,.09,-.17,.36,0,.155);
    shape.bezierCurveTo(.17,.36,.5,.09,0,-.245);
  }else{
    rod(g,c,0,0,0,.231,.066).rotation.x=Math.PI/2;
    ring(g,special?0x00daed:0xffea66,0,0,0,.216,.029);
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5,r=i%2?.072:.153;
      shape[i?'lineTo':'moveTo'](r*Math.sin(a),r*Math.cos(a));
    }
  }
  const geo=new T.ExtrudeGeometry(shape,{depth:.084,bevelThickness:.009,bevelSize:.011,bevelSegments:2});
  part(g,geo,heart?c:0xfff19b,0,0,-.042);
  const token=bake(g);
  finish(token.material,heart?'lacquer':'brass');
  return token;
}
function collectibles(scene,items){
  const templates=[createToken(false,false),createToken(false,true),createToken(true,false)];
  const tokens=items.map(item=>{
    const m=templates[item.heart?2:item.move?1:0].clone();
    scene.add(m);return m;
  });
  return (t,eye,park)=>items.forEach((o,i)=>{
    const m=tokens[i];
    m.visible=!o.taken&&!!o.park===park&&(!o.tutorial||eye.z>60&&eye.x>300);
    if(!m.visible)return;
    m.position.set(o.x,o.y+.067*Math.sin(3*t+o.z),o.z);
    m.visible=m.position.distanceToSquared(eye)>.64;
    m.rotation.y=o.heart?.38*Math.sin(t*2):2.1*t+o.z;
  });
}
function effects(scene,{drops,dust,pickups,ripples,player,enemies,ride},enemyParents){
  const dots=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial(),300);
  dots.frustumCulled=false;
  const tmp=new T.Object3D(),color=new T.Color();
  scene.add(dots);
  const wash=summitWash();
  const circles=Array.from({length:6},()=>{
    const m=ring(scene,new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false}),0,0,0,1,.02);
    m.castShadow=false;m.rotation.x=Math.PI/2;return m;
  });
  // Reuse a small set of camera-facing flashes, including on fast coin runs.
  const star=new T.Shape();
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,r=i%2?.23:i%4?.57:1;
    star[i?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a));
  }
  const glint=new T.ShapeGeometry(star),halo=new T.RingGeometry(.91,1,36);
  const flashes=Array.from({length:6},()=>[glint,halo].map(geometry=>{
    const m=part(scene,geometry,new T.MeshBasicMaterial({transparent:true,depthWrite:false,
      depthTest:false}),0,0,0);
    m.renderOrder=12;m.castShadow=m.receiveShadow=false;return m;
  }));
  return (s,camera)=>{
    let n=0,flashCount=0;
    function flash(x,y,z,age,tint){
      if(age>=1||age<0||flashCount===flashes.length)return;
      const pair=flashes[flashCount++];
      for(let j=0;j<2;j++){
        const m=pair[j];
        m.visible=true;m.position.set(x,y,z);m.quaternion.copy(camera.quaternion);
        m.rotateZ(age*.7);
        m.material.color.set(j?tint:0xfffee2);
        m.material.opacity=(1-age)**(j?1.7:2.6);
        m.scale.setScalar(j?.22+.72*Math.sqrt(age):.68*(1-age));
      }
    }
    if(s.dazed)for(let i=0;i<5;i++){
      const a=s.time*6+i*Math.PI*.4;
      const shift=(s.tumble||0)*.88;
      const dir=player.face-Math.PI/2*(1-Math.min(1,(s.tumbleSpeed||0)/1.7));
      dot(player.x+shift*Math.sin(dir)+.46*Math.cos(a),player.y+1.68-shift*.79+.065*Math.sin(a*2),player.z+shift*Math.cos(dir)+.46*Math.sin(a),.067,i%2?0xfff8be:0xffc20e);
    }
    if(s.railHit){
      const hit=s.railHit;
      flash(hit.x,hit.y+.09,hit.z,(s.time-hit.time)/.2,hit.boost>3?0x55ffff:0xffc511);
    }
    function dot(x,y,z,r,c){
      if(n>=300)return;
      tmp.position.set(x,y,z);tmp.scale.setScalar(r);tmp.updateMatrix();
      dots.setMatrixAt(n,tmp.matrix);dots.setColorAt(n++,color.set(c));
    }
    for(let i=0;i<enemies.length;i++){
      const e=enemies[i],b=e.defeatBreak;
      if(!enemyParents[i].visible||!e.dead||!b||b.reset!==s.resetId||b.t!==e.defeatedAt)continue;
      const t=(s.time-b.t)/.23;if(t<0||t>=1)continue;
      for(let j=0;j<9;j++){
        const a=j*2.4,r=t*(.78+j%3*.28);
        dot(b.x+Math.cos(a)*r,b.y+.48+Math.sin(t*2.3)*(.32+j%3*.18),b.z+Math.sin(a)*r,.059*(1-t),j%2?0xffc457:0xfff1cf);
      }
    }
    disturbFilm(s,player);
    wash(s,dot);
    if(!s.summit&&(s.grinding||s.slide>0))for(let i=0;i<14;i++){
      const t=(s.time*4+i*.27)%1;
      dot(player.x+Math.sin(i*11)*(.16+.27*t)-player.vx*t*.12,player.y+.24*Math.sin(t*3.14),
        player.z-player.vz*t*.12,.056*(1-t),s.grinding?0xffed74:0xfff8e5);
    }
    if(s.wake&&!s.raft){
      // A short V of whitewater fans out from the boots, thinning with speed.
      const strength=Math.min(1,s.skim/.9);
      for(const side of [-1,1])for(let i=0;i<22;i++){
        const t=(i/22+s.time*3.8)%1,spread=side*(.17+.92*t);
        const x=player.x-player.vx*t*.2+spread*Math.cos(player.face);
        const z=player.z-player.vz*t*.2-spread*Math.sin(player.face);
        const y=s.wake.surface+.05+.18*strength*Math.sin(Math.PI*t+i*.4);
        if(s.wake.contains(x,z))dot(x,y,z,.105*strength*(1-t*t),i%3?0xf5ffff:0x9bffff);
      }
    }
    for(const d of drops)dot(d.x,d.y,d.z,d.radius,0xbdffff);
    for(const d of dust){
      const t=d.age/.42;
      if(d.smoke)dot(d.x,d.y,d.z,d.smoke*(.055+.31*Math.sqrt(t))*(1-t),t<.19?0xadfaff:0xf5ffff);
      else dot(d.x,d.y,d.z,.13*(1-t),0xfff2d9);
    }
    for(const o of pickups){
      const a=(s.time-o.pickedAt)/.29;
      if(!o.taken||!(a<1))continue;
      flash(o.x,o.y,o.z,a*1.38,o.heart?0xff4177:0xffc114);
      for(let j=0;j<12;j++){
        const k=j*2.4,r=.32+.62*Math.sqrt(a);
        dot(o.x+Math.cos(k)*r,o.y+Math.sin(k)*r+a*.5,o.z+Math.cos(k*2)*r,.061*(1-a),j%2?0xffffaa:o.heart?0xff3763:0xffba15);
      }
    }
    if(s.flight==='submerged')for(let i=0;i<12;i++){
      const a=(s.time*4+i)%12;
      dot(player.x-player.vx*a*.038+Math.sin(i)*.21,player.y+.4+a*.2,player.z-player.vz*a*.038,.03+i%3*.013,0xb2ffff);
    }
    for(let i=flashCount;i<flashes.length;i++)for(const m of flashes[i])m.visible=false;
    dots.count=n;dots.instanceMatrix.needsUpdate=true;
    if(dots.instanceColor)dots.instanceColor.needsUpdate=true;
    circles.forEach((m,i)=>{
      const o=i?ripples[i-1]:s.impact;
      m.visible=!!o;if(!o)return;
      m.position.set(o.x,i?(o.y||0)+.046:o.y+.03,o.z);
      m.scale.setScalar(.32+o.age*(i?2.45:s.hero?10:6));
      m.material.opacity=Math.max(0,1-o.age/(i?.8:.32));
    });
  };
}
// Palm splashdown stays in the same transparent pass at every distance.
// Transmission would redraw the entire opaque park on the first close frame.
function splashdownWater(scene,pool){
  const material=new T.MeshPhongMaterial({
    color:0x49cde0,specular:0xbdefff,shininess:80,transparent:true,
    opacity:.52,depthWrite:false,side:T.DoubleSide,forceSinglePass:true
  });
  const geometry=new T.PlaneGeometry(pool.w,pool.d,40,56);
  const surface=part(scene,geometry,material,pool.x,pool.surface,pool.z);
  surface.rotation.x=-Math.PI/2;
  surface.castShadow=false;
  const pos=geometry.attributes.position;
  let flat=true;
  // Interpolate the rendered runout triangles, including the distance fade.
  const update=(s,cam)=>{
    surface.position.y=pool.surface;
    const distance=surface.position.distanceTo(s.free||cam.position);
    const detail=1-T.MathUtils.smoothstep(distance,17,38);
    if(!detail&&flat)return;
    flat=!detail;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getY(i);
      pos.setZ(i,detail*(.029*Math.sin(x*3+s.time*2.6+z)*Math.sin(z*3.57-s.time*2.1)+.011*Math.sin(z*5+x)));
    }
    pos.needsUpdate=true;
    geometry.computeVertexNormals();
  };
  update.height=(x,z)=>{
    const a=T.MathUtils.clamp(((x-pool.x)/pool.w+.5)*40,0,40);
    const b=T.MathUtils.clamp(((z-pool.z)/pool.d+.5)*56,0,56);
    const i=Math.min(39,Math.floor(a)),j=Math.min(55,Math.floor(b)),k=i+41*j,u=a-i,v=b-j;
    return pool.surface+(u+v<=1?pos.getZ(k)*(1-u-v)+pos.getZ(k+1)*u+pos.getZ(k+41)*v:
      pos.getZ(k+42)*(u+v-1)+pos.getZ(k+1)*(1-v)+pos.getZ(k+41)*(1-u));
  };
  return update;
}

function water(scene,pool,loop,calm){
  if(pool.kind==='runout')return splashdownWater(scene,pool);
  const water=new T.MeshPhysicalMaterial({
    color:0x79f1ff,roughness:.095,transmission:.81,thickness:.12,
    ior:1.18,side:T.DoubleSide
  });
  const geometry=new T.PlaneGeometry(pool.w,pool.d,loop?loop.length-1:40,loop?10:56);
  if(loop){
    const pos=geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
      const q=loop[i%loop.length],r=Math.floor(i/loop.length)-5;
      pos.setXYZ(i,q.x-pool.x-r*q.dz,pool.z-q.z-r*q.dx,0);
    }
    geometry.computeVertexNormals();
  }
  const surface=part(scene,geometry,water,pool.x||0,0,pool.z);
  surface.rotation.x=-Math.PI/2;surface.castShadow=false;
  const distant=water.clone();distant.transmission=0;
  const pos=surface.geometry.attributes.position;
  return (s,cam)=>{
    // Calm pools keep their static surface; they only drop the costly transmission
    // material when the camera is far away, like the other pools do.
    if(calm){surface.material=cam.position.distanceToSquared(surface.position)<27**2?water:distant;return}
    surface.position.y=pool.surface||0;
    const close=loop?cam.position.x< -105&&cam.position.z> -15:cam.position.distanceToSquared(surface.position)<27**2;
    surface.material=close?water:distant;
    if(!close)return;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getY(i);
      pos.setZ(i,.029*Math.sin(x*3+s.time*2.6+z)*Math.sin(z*3.57-s.time*2.1)+.011*Math.sin(z*5+x));
    }
    pos.needsUpdate=true;surface.geometry.computeVertexNormals();
  };
}
import {greyboxView} from './greybox-view.js?v=0.544.0-dev';
import {landView} from './world.js?v=0.522.0-dev';
import {slideParkView} from './demo.js?v=0.522.0-dev';
import {perf,perfRenderer} from './perf-diag.js?v=0.493.0-dev-top1';
export function createView(game){
  const {canvas,player,enemies,smooth}=game;
  const basinFade=document.querySelector('#basin-fade');
  const renderer=new T.WebGLRenderer({canvas,antialias:perf.aa??true,alpha:false,powerPreference:'high-performance'});
  renderer.shadowMap.enabled=perf.shadow!=='off';
  renderer.shadowMap.type=perf.shadow==='hard'?T.PCFShadowMap:T.PCFSoftShadowMap;
  perfRenderer(renderer);  // no-op unless ?perf
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(57,1,.06,235);
  scene.background=new T.Color(0x72cfff);
  const trail=wetTrail(scene);
  const parkAir=new T.Fog(0x9ee4ff,54,156),air=new T.Fog(0x9ee4ff,16,100),submerged=new T.Fog(0x0884b0,.2,15.2);
  const sky=part(scene,new T.SphereGeometry(180,32,16),new T.ShaderMaterial({
    uniforms:{sunDirection:{value:sunDirection}},
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform vec3 sunDirection; varying vec3 dir;
    void main(){vec3 d=normalize(dir);
      vec3 c=mix(vec3(.76,.95,1.),vec3(.045,.49,.98),smoothstep(-.085,.35,d.y));
      float a=max(0.,dot(d,sunDirection));
      gl_FragColor=vec4(c+vec3(.48,.25,.08)*pow(a,34.)+smoothstep(.998,.9985,a),1.);
    }`
  }));
  sky.castShadow=false;sky.renderOrder=-10;
  // Leave an opening below the pool so deep dives never cross the ocean mesh.
  const outline=new T.Shape();
  outline.moveTo(-155,-110);outline.lineTo(-155,210);outline.lineTo(155,210);outline.lineTo(155,-110);
  const hole=new T.Path();
  hole.moveTo(-5,26);hole.lineTo(5,26);hole.lineTo(5,40);hole.lineTo(-5,40);
  outline.holes.push(hole);
  const sea=part(scene,new T.ShapeGeometry(outline),0x07aece,0,-5.7,0);
  sea.rotation.x=-Math.PI/2;sea.castShadow=false;
  const daylight=lightPark(scene),tide={value:0};
  lagoon(sea.material,tide);
  // Match each patrol to its terrain. Practice decks stay in the base scene.
  const layers=game.sentryMaps.map(map=>{
    const group=new T.Group();
    scene.add(group);
    return {map,group};
  });
  // Boss bay bots are registered in the roster at construction (three persistent slots per station).
  const actors=[...enemies];
  const enemyParents=actors.map(e=>layers.find(l=>l.map.sentries.includes(e))?.group??scene);
  const shade=contact(scene),enemyShades=enemyParents.map(parent=>contact(parent));
  const openingPatrols=layers.find(({map})=>map.greybox)?.map.starters??[];
  const costumedPatrols=new Set(['basic','spring','helmet'].map(kind=>openingPatrols.find(e=>e.kind===kind)));
  const splashDemo=layers.find(({map})=>map.sky&&map.sun?.terrace)?.map;
  if(splashDemo){
    costumedPatrols.add(splashDemo.sentries.find(e=>e.kind==='armour'&&e.home===splashDemo.sun.terrace));
    costumedPatrols.add(splashDemo.sentries.find(e=>e.kind==='flyer'&&e.home===splashDemo.sky.court));
  }
  // Opt-in costumes target existing practice actors only.
  const preview=new URLSearchParams(location.search).get('patrolPreview');
  const canyonPreview=preview==='canyon-basic'
    ?enemies.find((e,i)=>enemyParents[i]===scene&&!e.kind&&e.hunts&&e.lane===-6):null;
  if(preview==='splash-bulwark'){
    costumedPatrols.add(enemies.find((e,i)=>enemyParents[i]===scene&&e.kind==='bulwark'));
  }
  // Persistent bay slots change model only when a new crew actually deploys.
  function bayRig(parent){
    const rigs=new Map();let current,fx;
    const animate=(e,t)=>{
      if(e.escortGun?.active&&!fx)fx=throwerEffects(parent,e.escortGun);
      fx?.(t);
      if(!e.kind)return;
      if(current?.kind!==e.kind){
        if(current)current.group.visible=false;
        current=rigs.get(e.kind);
        if(!current){
          const group=new T.Group();parent.add(group);
          current={kind:e.kind,group,animate:e.kind==='thrower'?throwerPatrol(group):patrol(group,e.kind,true)};
          rigs.set(e.kind,current);
        }
        current.group.visible=true;
      }
      current.animate(e,t);
    };
    animate.breakRoot=()=>current?.group.children[0];
    return animate;
  }
  const patrols=actors.map((e,i)=>{
    const parent=enemyParents[i];
    if(e.escort)return bayRig(parent);
    const slot=parent.children.length;
    const animate=e.kind==='thrower'?throwerPatrol(parent):patrol(parent,e.kind,e.starter,
      e===canyonPreview?'canyon':costumedPatrols.has(e)?'splash':undefined);
    const root=parent.children[slot];
    animate.breakRoot=()=>root;return animate;
  });
  const pads=new Map();
  function landingPad(e){
    let ring=pads.get(e);
    if(!e.entering||e.dead){if(ring)ring.visible=false;return}
    if(!ring){
      ring=new T.Mesh(new T.RingGeometry(.79,.91,32),new T.MeshBasicMaterial({color:0xff6213,side:T.DoubleSide}));
      ring.rotation.x=-Math.PI/2;scene.add(ring);pads.set(e,ring);
      const centre=new T.Mesh(new T.RingGeometry(.25,.32,24),new T.MeshBasicMaterial({color:0xffec82}));
      centre.position.z=.01;ring.add(centre);
    }
    ring.visible=true;ring.position.set(e.x,e.home.h+.065,e.z);
    ring.scale.setScalar(1.35-.52*e.entrance.progress(e)+.06*Math.sin(24*e.dropAge));
  }
  const breaks=enemyBreaks(scene);
  const throwerFx=throwerEffects(scene,game.throwerStation);
  const bossFx=bossEffects(scene,game.bossStation);
  const court=layers.find(l=>l.map.greybox);
  const carriers=(court?.map.canopy.outlets||[]).map(o=>({o}));
  function courtBosses(t){
    if(!court||game.demo!==court.map)return;
    for(const c of carriers){
      const st=c.o.station;
      if(!c.fx&&st.active&&Math.hypot(camera.position.x-st.boss.x,camera.position.z-st.boss.z)<95)
        c.fx=bossEffects(court.group,st,(point,power,kind)=>{
          const id=kind==='claw'?'crawler_haul_rip':
            st.variant==='timber'?'surface_boardwalk_run':st.variant==='tidal'?'surface_sand_walk':'land-body-heavy';
          globalThis.joelAudio?.parkAt?.(court.map,id,point.x,point.y,point.z,kind==='claw'?20:13,
            kind==='claw'?.28:.24+.19*power);
          if(kind==='foot'&&st.variant!=='stone'&&power>.68)
            globalThis.joelAudio?.parkAt?.(court.map,'land-body-heavy',point.x,point.y,point.z,10,.23);
        });
      const cut=court.map.canopy.intro;
      c.fx?.(t,cut?.o===c.o?cut:null);
    }
  }
  const finishAsset=parkFinishes(renderer);
  const chaseFx=chaseEffects(scene,game.chaseStation,finishAsset.visor);
  setEnemyLight(finishAsset.visor);
  setFaceGloss(finishAsset.visor);
  guestLighting(finishAsset.visor);
  const pose=robot(scene,(rig,animate)=>playerArt(rig,animate,finishAsset)),course=park(scene,game,tide);
  const animateTokens=collectibles(scene,game.pickups),pool=water(scene,game.pool),particles=effects(scene,game,enemyParents);
  const ride=rideCourse(scene,game.ride),wavePool=water(scene,game.ride.lagoon),attack=moveTrails(scene,spinTrail);
  const marker=part(scene,new T.RingGeometry(.19,.244,32),
    new T.MeshBasicMaterial({color:0x025578,transparent:true,opacity:.57,depthWrite:false}));
  marker.rotation.x=-Math.PI/2;marker.castShadow=false;
  let normalFov=camera.fov;
  function resize(w,h){
    renderer.setPixelRatio(perf.pr??Math.min(devicePixelRatio,1.5));
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    normalFov=camera.fov=2*Math.atan(.5*h/Math.min(h*.94,w*1.14))*180/Math.PI;
    camera.setViewOffset(w,h,0,-.07*h,w,h);
    camera.updateProjectionMatrix();
  }
  const thrust=propulsion(scene);
  let diveBlend=0;
  let repair,world,shell;
  let rideCamera=null;
  const lastRider=new T.Vector3();
  const fromEye=new T.Vector3(),fromRotation=new T.Quaternion();
  const model=scene.getObjectByName('Joelbot');
  let zoomAge=1,ladderOrbit=0;
  let greeting=0,host=null,sideView=1;
  let releaseYaw=null,biasYaw=0,focus=0,channelBoom=false;

  // Fraction of the full camera boom in use while roaming a land, and where the aim was last frame.
  let boom=1,restoreSpeed=0;const lastAim=new T.Vector3();
  let updateBowlLab,updateAudioLab;const labAir=new T.Fog(0xd8eef2,70,170);
  function draw(s){
    if(game.bowlLab?.active)updateBowlLab??=bowlLabView(scene,game.bowlLab);
    updateBowlLab?.(s.elapsed,s.hideSlides);
    if(game.audioLab)updateAudioLab??=game.audioLab.view(scene);
    updateAudioLab?.(!!game.audioLab,s.elapsed);
    if(game.demo?.greybox&&!shell)shell=greyboxView(scene,game.demo,player,water,finishAsset);
    if(game.demo?.land&&!game.demo.greybox&&!world)world=landView(scene,game.demo,player,game.blocksCamera,water);
    if(game.demo?.active&&!game.demo.land&&!repair)repair=slideParkView(scene,game.demo,player,game.blocksCamera);

    const {cx,cy,cz,angle}=s;
    const arrival=game.demo?.arrival||0;
    const reveal=Math.min(1,(4-arrival)*1.65,arrival*.95);
    const r=s.cameraDistance+reveal*6;
    air.far=game.demo?.land?164:100;
    // Dip the camera with the swimmer while keeping the user's orbit setting.
    const waterBody=game.demo?.waterAt?.(player);
    const level=waterBody?.surface??0;
    const diving=s.flight==='submerged'?smooth((level-player.y-.55)/1.52):0;
    diveBlend+=(diving-diveBlend)*(1-Math.exp(-13*s.elapsed));
    if(!Number.isFinite(diveBlend))diveBlend=0;  // v0.415: never keep a NaN from a bad frame
    const pitch=s.pitch+(Math.min(.055,s.pitch)-s.pitch)*diveBlend;
    const riding=game.bowlLab?.ride?game.bowlLab.ride.course:game.demo?.sliding?.orange?game.demo.orange.current():game.demo?.sliding?(game.demo.sliding.course??game.demo.slide):game.demo?.wing?.ride?game.demo.wing:game.demo?.ride?game.demo:null;
    if(riding!==rideCamera){
      // Capture the live orbit, including the player's chosen zoom and yaw.
      fromEye.copy(camera.position).sub(lastRider).applyQuaternion(camera.quaternion.clone().invert());
      fromRotation.copy(camera.quaternion);
      zoomAge=0;rideCamera=riding;
    }
    lastRider.copy(player);
    // On the west descent the usual boom points directly into the rungs.
    // Arc toward the open corridor, leaving the input bearing untouched.
    const ladder=game.demo?.works?.ladder;
    // Hold the side view at the foot until the camera can pass the rails.
    const nearFoot=ladderOrbit&&ladder?.enabled&&player.y<10&&
      Math.hypot(player.x-ladder.x,player.z-ladder.z)<3.6;
    const side=s.ladderY!=null||nearFoot?-1.93*smooth((Math.sin(angle)+.12)/1.12):0;
    ladderOrbit+=(side-ladderOrbit)*(1-Math.exp(-(side?9:3.6)*Math.min(.05,s.elapsed)));
    if(!side&&Math.abs(ladderOrbit)<.001)ladderOrbit=0;
    if(!Number.isFinite(ladderOrbit))ladderOrbit=0;
    // Only the collision-tested boom receives this offset. Steering stays in
    // the player's chosen frame. Unwrap near the antipode before smoothing.
    const scrub=game.demo?.active&&game.demo.bruiser,dtLook=Math.min(.05,s.elapsed);
    const climb=scrub?.phase==='climb';
    const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
    const tLook=climb?scrub.age:0,desired=climb?smooth(tLook/.78)*(1-smooth((tLook-2.58)/.74)):0;
    const slew=1-Math.exp(-dtLook*10);
    focus+=(desired-focus)*slew;
    // After touchdown ease out the existing camera offset independently.
    // Tracking the boss past that point would fight the player's first turn.
    if(!climb||scrub.introInAir)releaseYaw=null;
    else releaseYaw??=biasYaw;
    const heading=climb?Math.atan2(player.x-game.demo.origin-scrub.x,player.z-scrub.z):angle;
    const goal=desired?(releaseYaw??(biasYaw+wrap(heading-angle-biasYaw)))*desired:0;
    biasYaw+=Math.max(-dtLook*3.65,Math.min(dtLook*3.65,(goal-biasYaw)*slew));
    if(s.free||!s.health||s.fitAmount||riding){focus=biasYaw=0;releaseYaw=null}
    const orbit=angle+ladderOrbit+biasYaw;
    // The outer stone lip over the arrival channel is visual scenery.
    // While following this drop keep the boom on the near side of it,
    // including the pole at the left foot of the entry sign.
    const localX=player.x-game.demo?.origin;
    channelBoom=!!(scrub?.pending&&(climb||channelBoom)&&localX< -3&&localX> -18&&player.z>43&&player.z<53.5);
    const tight=channelBoom?smooth((player.z-44)/4)*smooth((-localX-3)/3)*smooth((localX+18)/3)*smooth((53.5-player.z)/.84):0;
    camera.position.set(cx+r*Math.sin(orbit)*Math.cos(pitch),cy+r*Math.sin(pitch),cz+r*Math.cos(orbit)*Math.cos(pitch));
    s.seatRoll=s.seatLift=s.guardSide=0;
    const run=game.demo?.sliding;
    if(run?.orange){
      s.summit=run;
      if(run.leg==='a'||run.leg==='b'){
        const d=game.demo.orange.current();
        s.chute=d;
        s.jetLoad=game.demo.orange.pressure(d,run.s);
        s.braceAhead=game.demo.orange.pressure(d,run.s+4);
      }
    }
    const own=riding?.view?.();
    if(own){
      // The mounted bowl supplies a follow camera in its own frame.
      camera.position.set(own.ex,own.ey,own.ez);camera.lookAt(own.lx,own.ly,own.lz);
    }else if(riding&&!riding.view){
      // Move inside the safety tunnel and track its centreline, even at full lean.
      const d=riding,u=d.ride,here=d.path(u);
      const cam=d.camAt?d.camAt(u):null,back=cam?cam.back/d.length:d.orange?4/d.length:d.short?.029:d.land?.018:.052;
      const past=d.path(Math.max(0,u-back)),lead=d.path(Math.min(1,u+(d.orange?1.4/d.length:.008)));
      const extra=d.leg==='b'?0:Math.max(0,1-u/back)*3.5;
      const rise=Math.max(0,player.y-here.y);
      camera.position.set(past.x-extra*Math.sin(here.face),past.y+(cam?cam.up:2.26)+rise*.58,past.z-extra*Math.cos(here.face));  // v1.05: lower and shorter inside tubes
      const portrait=camera.aspect<.8;
      const aim=portrait?here:lead;
      const follow=portrait?.66:.24;
      const outlet=d.bowlFloor&&u*d.length<6?d.outletCamera():null;
      const outletBlend=outlet?1-smooth((u*d.length-3)/3):0;
      if(outletBlend)camera.position.lerp(new T.Vector3(outlet.ex,outlet.ey,outlet.ez),outletBlend);
      const look=new T.Vector3(aim.x+(player.x-here.x)*follow,aim.y+(portrait?.46:.78)+rise*.7,aim.z+(player.z-here.z)*follow);
      const brace=d.brace?.(u*d.length)||0;
      if(brace){
        // Follow the same banked seat, keeping the horizon upright. Lift
        // the boots onto the sloped wall at the limits of lateral travel.
        s.seatRoll=here.roll||0;
        const w=smooth(Math.min(1,Math.abs(s.seatRoll)/.42));
        const edge=Math.hypot(player.x-here.x,player.z-here.z);
        const wall=T.MathUtils.smoothstep(edge,.56,1.04);
        s.guardSide=-Math.sign(game.demo.sliding.lane)*wall*brace;
        s.seatLift=w*.035+.28*Math.abs(s.guardSide);
        const bias=.48*w;
        camera.position.x+=bias*(player.x-here.x);
        camera.position.z+=bias*(player.z-here.z);
        camera.position.y+=w*(.29+.52*Math.min(0,player.y-here.y));
        look.x+=bias*(player.x-here.x);
        look.z+=bias*(player.z-here.z);
        look.y+=w*(-.51+.72*Math.min(0,player.y-here.y)+s.seatLift*.6);
      }
      if(outletBlend)look.lerp(new T.Vector3(outlet.lx,outlet.ly,outlet.lz),outletBlend);
      camera.lookAt(look);
    }else{
      let ramp=null;
      const roaming=game.demo?.greybox&&!s.free&&!s.pipeAge&&!s.flume&&!riding&&!s.soaring&&
        !game.demo.transit&&!game.demo.works.shot&&!game.demo.wheelShot&&!game.demo.basinShot&&zoomAge>=.36;
      if(game.demo?.land){
        // Shorten the boom in front of raised decks and inside the bathing pools.
        // Pass above the low channel parapet during the entrance. Lift
        // both ends before the normal wall, post and overhead tests.
        const shoulder=roaming?tight:0;
        const aim=new T.Vector3(player.x,player.y+.88+.96*shoulder,player.z);
        camera.position.y+=.96*shoulder;
        // The zero-entry beach is a slope, not a solid box. Lift the end of
        // the boom above its actual floor before testing the sightline. This
        // keeps the long view when wading, and still allows underwater orbits.
        const basin=game.demo.greybox&&game.demo.wave;
        const inBasin=basin&&basin.contains(player.x,player.z);
        const rim=inBasin?basin.surface+game.demo.pools.wave.drop:0;
        if(inBasin){
          const eye=camera.position;
          eye.y=Math.max(eye.y,basin.floorAt(eye.x,eye.z)+.24);
        }
        const eye=camera.position.clone();
        const full=eye.clone();
        // The moving spokes extend above the boardwalk. Keep a reverse
        // view on the rider's side of the rim instead of clipping through it.
        const sun=game.demo.sun;
        const rimZ=sun?sun.z-3:Infinity;
        const hit=(rimZ-aim.z)/(eye.z-aim.z);
        if(hit>0&&hit<1&&Math.hypot(aim.x+(eye.x-aim.x)*hit-sun.x,aim.y+(eye.y-aim.y)*hit-sun.y)<sun.r+.48){
          eye.lerpVectors(aim,camera.position,Math.max(.12,hit-.86/Math.abs(eye.z-aim.z)));
          camera.position.copy(eye);
        }
        // The Palm stair approach rises along Z. When strafing across their
        // sides, ease in ahead of the edge. The live collision always wins.
        if(game.demo.greybox&&!s.pipeAge&&!game.demo.transit&&!game.demo.works.shot&&!s.flume&&zoomAge>=.36){
          const stair=game.demo.hillside.slope;
          if(!stair.broken&&Math.abs(aim.x-stair.x)<stair.w/2+r+2&&Math.abs(aim.z-stair.z)<stair.d/2+r+2)ramp=stair;
        }
        const leadX=ramp&&!s.airborne?player.vx*.22:0;
        const edge=leadX?ramp.x-Math.sign(leadX)*(ramp.w/2+.12):0;
        // At the Works elbow the boom sweeps sideways into the exposed end
        // of the wall. Forecast only a grounded pass around its open side.
        const wall=roaming&&!ramp&&!s.airborne&&s.flight==='ordinary'&&player.vz>0&&game.demo.corridor?.south;
        const front=wall&&wall.z-wall.d/2-.12;
        const leadZ=wall&&!wall.broken&&aim.x>wall.x+wall.w/2&&
          Math.abs(aim.z-front)<r+player.vz*.2?player.vz*.2:0;
        let approachLimit=1;
        if(tight>0&&eye.z>aim.z){
          const near=53.53-.36*Math.max(0,-localX-10);
          const allowance=Math.max(.52,near-aim.z)/(eye.z-aim.z);
          approachLimit=1-tight*(1-Math.min(1,allowance));
        }
        for(let i=1;i<=48;i++){
          const t=i/48,x=aim.x+(eye.x-aim.x)*t,z=aim.z+(eye.z-aim.z)*t,y=aim.y+(eye.y-aim.y)*t;
          if(leadX){
            const eta=(edge-x)/leadX;
            if(eta>=0&&eta<1&&Math.abs(z-ramp.z)<ramp.d/2+.12&&
               y<ramp.topAt(edge,z)+.14&&y>ramp.h-ramp.thickness){
              const close=Math.max(.16,t-.06);
              approachLimit=Math.min(approachLimit,close+(1-close)*smooth(eta));
            }
          }
          if(leadZ&&z<front&&front-z<leadZ&&y<wall.h+.14&&y>wall.h-wall.thickness){
            const eta=(front-z)/leadZ,dx=player.vx*.2*eta;
            if(aim.x+dx>wall.x+wall.w/2&&Math.abs(x+dx-wall.x)<wall.w/2+.12){
              const close=Math.max(.16,t-.06);
              approachLimit=Math.min(approachLimit,close+(1-close)*smooth(eta));
            }
          }
          const blocked=game.demo.posts.some(b=>y<b.h&&Math.hypot(x-b.x,z-b.z)<b.r+.15);
          const outside=!game.demo.greybox&&z< -18&&x> -60.5&&!game.demo.entry.inTrail({x,z});
          // At the steep sides stop inside the rim instead of seeing under the deck.
          const bank=inBasin&&y<rim+.14&&!basin.contains(x,z);
          if(bank||blocked||outside||game.demo.platforms.some(b=>!b.broken&&(!b.contains||b.camera&&b.contains(x,z))&&y<(b.topAt?b.topAt(x,z):b.h)+.14&&y>b.h-b.thickness&&Math.abs(x-b.x)<b.w/2+.12&&Math.abs(z-b.z)<b.d/2+.12)){
            camera.position.lerpVectors(aim,eye,Math.max(.16,t-.06));break;
          }
        }
        // Shorten at once when something is in the way, but let the boom grow back
        // gradually so a wall edge or rail cannot make the view pop in and out.
        // A teleport (respawn, ride landing) starts from the full boom.
        if(aim.distanceToSquared(lastAim)>9){boom=1;restoreSpeed=0}
        lastAim.copy(aim);
        const span=full.distanceTo(aim),target=span>.001?Math.min(approachLimit,camera.position.distanceTo(aim)/span):1;
        const dt=Math.min(.05,s.elapsed);
        if(target<=boom){
          boom=target;restoreSpeed=0;
        }else if(roaming&&!ramp&&span>.001){
          // A cleared corner can reveal the whole boom in a single frame.
          // Critically damp only outward travel, capped in world units per second.
          const gap=target-boom,omega=9,decay=Math.exp(-omega*dt);
          const slope=omega*gap-restoreSpeed,limit=18/span;
          const advance=gap-(gap+slope*dt)*decay;
          boom+=Math.min(gap,limit*dt,Math.max(0,advance));
          restoreSpeed=boom>=target?0:Math.min(limit,(restoreSpeed+omega*slope*dt)*decay);
        }else{
          restoreSpeed=0;boom+=(target-boom)*(1-Math.exp(-dt/.2));
        }
        // v0.415: a zero-length frame (clock reset on visibility change) must never leave a NaN boom behind.
        if(!Number.isFinite(boom)||!Number.isFinite(restoreSpeed)){boom=1;restoreSpeed=0}
        camera.position.lerpVectors(aim,full,boom);
        // At the Works elbow the minimum boom can put the lens behind the
        // west wall. Slide the blocked part along the corridor toward the
        // entrance and slightly up, leaving the input bearing untouched.
        const west=roaming&&!inBasin&&game.demo.corridor?.west;
        if(west&&!west.broken&&aim.y<west.h&&aim.y>west.h-west.thickness){
          const edge=west.x+west.w/2+.12;
          const south=game.demo.corridor.south;
          const opening=south.z-south.d/2-.12;
          // Leave the boom alone when it can already see past the open end.
          const overlap=Math.min(edge-camera.position.x,camera.position.z-opening);
          if(overlap>0&&aim.x>=edge&&aim.z>=opening&&aim.z<west.z+west.d/2){
            camera.position.x+=overlap+Math.min(.62,overlap*.5);
            camera.position.z-=overlap*1.15;
            camera.position.y+=overlap*.58;
          }
        }
        // v0.413 Filter Works arena: the minimum boom can still sit inside the 1.5 thick shell. While the
        // player is in the lined room, keep the lens inside its faces and under the glazed roof.
        const arena=roaming&&game.demo.works?.arena413?.camera;
        if(arena&&aim.x>arena.x0&&aim.x<arena.x1&&aim.z>arena.z0&&aim.z<arena.z1&&aim.y>arena.y0&&aim.y<arena.y1){
          const c=camera.position,m=.32;
          c.x=Math.min(arena.x1-m,Math.max(arena.x0+m,c.x));
          c.z=Math.min(arena.z1-m,Math.max(arena.z0+m,c.z));
          c.y=Math.min(arena.y1-.45,c.y);
        }
      }
      if(ramp||roaming){
        // Keep the Palm ramp blend. Elsewhere blend across the previous hard
        // switch at sqrt(20), so clearing a corner cannot snap the aim sideways.
        const distance=camera.position.distanceTo(player);
        const far=ramp?smooth((distance-3)/3):smooth((distance-3.8)/2.4);
        const over=tight*smooth((.68-boom)/.52);
        // Slide the short arm above the shoulder as the player backs
        // against the west pier. Translate aim and lens by the same
        // amount so the heading and movement direction do not twist.
        const rise=over*smooth((.38-boom)/.28);
        const shift=over?over*Math.max(0,game.demo.origin-13.13-camera.position.x):0;
        camera.position.x+=shift;
        camera.position.y+=1.47*rise;
        const forward=rise*Math.max(.1,.72-1.07*(pitch-.13));
        camera.lookAt(player.x+(cx-player.x)*far+shift-forward*Math.sin(orbit),
          player.y+.8+(cy-player.y-.8)*far+.66*over-.30*rise,
          player.z+(cz-player.z)*far-forward*Math.cos(orbit));
      }else if(game.demo?.land&&camera.position.distanceToSquared(player)<20)camera.lookAt(player.x,player.y+.8,player.z);
      else camera.lookAt(cx,cy,cz);
    }
    const onBowl=riding?.leg==='bowl'||(riding?.bowlFloor&&riding.ride*riding.length<13);
    const duration=onBowl||game.bowlLab?.active?0:riding?.49:.36;
    if(onBowl)zoomAge=1;
    if(zoomAge<duration){
      zoomAge+=Math.min(.05,s.elapsed);
      const remaining=1-smooth(zoomAge/duration);
      // Blend in camera space so an entry from the side or behind orbits
      // around the robot instead of crossing through its head.
      camera.position.sub(player).applyQuaternion(camera.quaternion.clone().invert()).lerp(fromEye,remaining);
      camera.quaternion.slerp(fromRotation,remaining);
      camera.position.applyQuaternion(camera.quaternion).add(player);
    }
    // Show the outflow first, then widen along the chain. Keep the follow
    // camera updating underneath so skipping never changes the player's yaw.
    const shot=game.demo?.basinShot;
    // The button and pool are a hundred metres apart. Fade across the cut
    // instead of flying the camera through the buildings between them.
    if(game.demo?.transit){
      const t=game.demo.transit.age;
      const fade=game.demo.transit.finale?Math.min((t-.97)/.25,(1.63-t)/.25):Math.min(t/.26,(.7-t)/.3);
      basinFade.style.opacity=String(smooth(fade));
    }else if(game.demo?.greybox&&game.demo.works.shot>0){
      const left=game.demo.works.shot,age=5.6-left,O=game.demo.origin,{dx,dz}=game.demo.works.site;
      const edge=Math.min(age,left,Math.abs(age-2.15)+.19);
      basinFade.style.opacity=String(smooth(1-Math.abs(edge-.19)/.19));
      if(edge>=.19){
        if(age<2.15){
          camera.position.set(O+dx+83+age*3,18,dz+26);
          camera.lookAt(O+dx+101,15,dz);
        }else{
          const t=smooth((age-2.15)/3.3);
          camera.position.set(O+10-5*t,12+3*t,-19);
          camera.lookAt(O,3.5,-36);
        }
      }
    }else if(game.demo?.wheelShot){
      const left=game.demo.wheelShot,age=3.4-left,t=smooth(age/3);
      const edge=Math.min(age,left);
      basinFade.style.opacity=String(smooth(1-Math.abs(edge-.19)/.19));
      if(edge>=.19){
        const {x,y,z,r}=game.demo.sun;
        camera.position.set(x-6+6*t,y-1+2*t,z+2.43*r);
        camera.lookAt(x,y,z-1.5);
      }
    }else if(shot>0){
      const age=4.45-shot,t=smooth(age/3.9),edge=Math.min(age,shot);
      basinFade.style.opacity=String(smooth(1-Math.abs(edge-.19)/.19));
      if(edge>=.19){
        camera.position.set(-86+7*t,14+8*t,-29+3*t);
        camera.lookAt(-94+14*t,6.2+2*t,-36-5*t);
      }
    }else if(basinFade.style.opacity!=='0')basinFade.style.opacity='0';
    if(s.pipeAge){
      const t=s.pipeAge,{dx,dz}=game.demo.works.site,O=game.demo.origin+dx;
      const side=smooth(t/.37)*smooth((1.95-t)/.4);
      const eye=new T.Vector3(player.x,player.y+3.4,player.z+8);
      const track=new T.Vector3(player.x,player.y+.72,player.z);
      eye.lerp(new T.Vector3(O+138.5+(player.x-O-138.5)*.54,15.8,dz+11),side);
      track.y+=(14.3-track.y)*side*.35;
      const enter=smooth(t/.32);
      camera.position.lerp(eye,enter);
      const look=camera.getWorldDirection(new T.Vector3()).multiplyScalar(7).add(camera.position);
      camera.lookAt(look.lerp(track,enter));
    }
    s.openingAge=game.demo?.opening?.playing?game.demo.opening.age:0;
    s.cut=cutaway(s.openingAge,game.demo?.palmEntryGate);
    const chase=game.chaseStation;
    if(chase?.state==='freeze'){
      const t=chase.end.time;
      s.iceGuard=smooth((t-.9)/.61)*(1-smooth((t-5.61)/1.22));
    }
    const poseFrame=pose(player,s,smooth);
    repair?.(s,camera);world?.(s,camera);shell?.(s,camera);
    camera.translateZ(thrust(s,player));
    if(s.hitPulse){
      camera.translateY(.067*s.hitPulse*Math.cos(64*s.time));
      camera.translateZ(-.18*s.hitPulse);
    }
    // Ease down to the follow height once. The lens and upward tilt
    // overlap the walk through the arch, independent of the flyby guest.
    const intro=game.demo?.opening;
    let lens=normalFov;
    if(intro?.assembled&&!s.free){
      // Unwind toward the real follow bearing while opening the lens.
      // Keep most of the boom inside the guards until it clears their gap.
      const follow=camera.position.clone().sub(player),rotation=camera.quaternion.clone();
      const blend=smooth((intro.age-32.57)/2.58);
      const yaw=Math.atan2(follow.x,follow.z);
      const bearing=yaw+(3.1-yaw)*(1-blend)**2;
      const radius=2.66+.3*blend+(Math.hypot(follow.x,follow.z)-2.96)*blend**6;
      camera.position.set(player.x+radius*Math.sin(bearing),
        player.y+.93+(follow.y-.93)*blend,player.z+radius*Math.cos(bearing));
      camera.lookAt(player.x,player.y+.74+.1*blend,player.z);
      camera.quaternion.slerp(rotation,blend**6);
      const close=Math.min(78,48/Math.min(1,camera.aspect));
      lens=close+(normalFov-close)*blend;
    }else if(intro?.weight&&!s.free){
      const w=intro.weight,a=intro.age,O=game.demo.origin,narrow=Math.min(1,camera.aspect);
      const dx=camera.position.x-player.x,dz=camera.position.z-player.z;
      const yaw=Math.atan2(dx,dz)*(1-w),opening=a<6.6;
      const reveal=opening?smooth(a/3.03):0;
      // Keep gliding after Joelbot plants his feet. The lens and
      // tilt overlap the walk, independent of the flyby's position.
      const advance=opening?smooth(a/3.67):0;
      const distance=Math.hypot(dx,dz)*(1-w)+(3.35-1.88*advance)*w;
      const from=camera.quaternion.clone();
      camera.position.set(player.x+Math.sin(yaw)*distance,
        camera.position.y*(1-w)+(player.y+1.61)*w,
        player.z+Math.cos(yaw)*distance);
      const flyerFollow=opening&&narrow<.8?.13*smooth((a-2.44)/.35)*(1-smooth((a-2.88)/.41)):0;
      camera.rotation.set(.022+.196*reveal,flyerFollow,0,'YXZ');
      camera.quaternion.slerp(from,1-w);
      if(opening){
        lens+=(23/narrow-normalFov)*smooth(a/3.05);
      }else{
        // Cut back to a close follow shot, then let the normal boom and
        // projection settle together. Never interpolate through the actor.
        if(intro.playing){
          const x=player.x,y=player.y,z=player.z;
          if(a<8.46){
            // A held optical setup: the only camera motion is along this
            // axis. The changing focal length cancels face-size drift.
            const u=smooth((a-6.94)/.83),r=1+.59*u;
            camera.position.set(x,y+1.065,z-1.78*r);
            camera.lookAt(x,y+1.065,z);
            const framed=2*Math.atan(Math.tan(35*Math.PI/360)/r)*180/Math.PI;
            lens=Math.min(64,framed/Math.max(.66,narrow));
          }else if(a<10.98){
            const t=a-8.46;
            camera.position.set(x+.045*Math.sin((t+.08)*12),y+1.01,z-4.30-.39*(t+.27));
            camera.lookAt(x,y+1.18,z);
            lens=Math.min(89,53/narrow);
          }else if(s.cut)lens=frameCut(camera,game.demo,s.cut);
          else{
            const l=plazaLens,t=Math.max(0,a-10.98)+.25,truck=1.72*t;
            camera.position.set(O+l.x-l.dz*truck,8.85,l.z+l.dx*truck);
            camera.lookAt(O+l.x+l.dx*17-l.dz*truck,9.62,l.z+l.dz*17+l.dx*truck);
            lens=Math.min(92,55/narrow);
          }
          intro.lastLens=lens;
        }else lens+=((intro.lastLens??normalFov)-normalFov)*w;
      }
    }
    if(focus>.0001||tight>0){
      // Leave headroom if an actual wall retracts the boom.
      const close=smooth((.65-boom)/.48)*Math.max(focus,tight);
      lens=Math.min(normalFov+24,lens*(1-.155*focus+.57*close));
      const elevation=scrub?Math.atan2(scrub.y+1.25-camera.position.y,
        Math.hypot(game.demo.origin+scrub.x-camera.position.x,scrub.z-camera.position.z)):0;
      const shock=tLook<2.54?0:.028*Math.sin((tLook-2.54)*55)*Math.exp(-11*(tLook-2.54));
      camera.rotateX((Math.max(0,Math.min(.195,(pitch+elevation)*.54))+shock)*focus);
    }
    const gateBeat=game.demo?.palmEntryGate?.beat;
    if(gateBeat?.mode==='open'&&!s.free&&!s.fitAmount&&s.health&&!s.pipeAge&&!game.demo?.canopy?.intro){
        lens=frameCut(camera,game.demo,{palmOpen:gateBeat.t});
        // Give the nearer watching guests room below the swinging doors.
        const gate=game.demo.palmEntryGate;
        camera.position.x-=3.46;
        camera.position.y+=.54;
        camera.lookAt(game.demo.origin+gate.x-1.8,gate.y+.81,gate.z);
        lens*=.93;
      }
    const retail=game.demo?.shop,returnTime=retail?.reveal;
    if(returnTime!=null&&!s.free&&!s.fitAmount&&s.health&&!s.pipeAge&&!game.demo?.canopy?.intro){
      const O=game.demo.origin,home=camera.position.clone(),q=camera.quaternion.clone();
      const blend=smooth(Math.min(1,(retail.revealEnd-returnTime)/.56));
      const narrow=Math.min(1,camera.aspect/1.32);
      if(returnTime<retail.slideAt-.22){
        const t=returnTime-2.57;
        camera.position.set(O-39.1+t*.6,10.45,4.9);
        camera.lookAt(O-49.7+1.32*t,9.33,1);
        lens+=(Math.min(78,39/narrow)-lens)*blend;
      }else{
        const t=smooth(Math.min(1,Math.max(0,(returnTime-retail.slideAt-.61)/2.26)));
        const r=(9.25-4.16*t)/Math.max(.72,narrow);
        camera.position.set(O-35.45+.855*r,12.28-2.1*t,-13.7+.52*r);
        camera.lookAt(O-35.45,11.4-t*2.31,-13.7);
        lens+=(Math.min(75,(64-18*t)/(.65+.35*narrow))-lens)*blend;
      }
      camera.position.lerp(home,1-blend);camera.quaternion.slerp(q,1-blend);
    }
    // Frame the host beside Joelbot while talking. The input yaw stays untouched.
    const talking=retail?.talking;
    if(!retail||s.free||s.fitAmount||!s.health||returnTime!=null){greeting=0;host=null}
    else if(talking||greeting>0){
      const m=retail.merchants?.find(m=>m.name===talking);
      if(m&&m!==host){
        host=m;
        const lateral=(player.x-game.demo.origin-m.x)*Math.cos(m.h)-(player.z-m.z)*Math.sin(m.h);
        sideView=lateral>0?-1:1;
      }
      greeting=Math.min(1,Math.max(0,greeting+(m?1:-1)*dtLook*4.8));
      if(host&&greeting>0){
        const b=smooth(greeting),portrait=camera.aspect<.85;
        const x=game.demo.origin+host.x,z=host.z,a=host.h+sideView*.97;
        const X=(x+player.x)*.5,Z=(z+player.z)*.5,r=portrait?4.55:3.55;
        const home=camera.position.clone(),rot=camera.quaternion.clone();
        camera.position.set(X+r*Math.sin(a),9.82,Z+r*Math.cos(a));
        camera.lookAt(X,portrait?7.93:8.35,Z);
        camera.position.lerp(home,1-b);camera.quaternion.slerp(rot,1-b);
        lens+=((portrait?67:49)-lens)*b;
      }else host=null;
    }
    const entrance=game.demo?.canopy?.intro;
    if(entrance&&!s.free){
      const {o,t,hit,end,bridge}=entrance;
      const travel=smooth(t/end),after=t-hit;
      const blend=smooth((end-t)/.44);
      const shock=after<0?0:.16*Math.exp(-after*10)*Math.sin(45*after);
      const eye=o.station.site.point(bridge?10-3*travel:2.4-3.3*travel,bridge?16.9-travel:14.1-1.5*travel);
      const aim=o.station.site.point(bridge?1:1.65+1.26*smooth((t-2.05)/.68),bridge?5:1.75);
      const from=camera.quaternion.clone(),home=camera.position.clone(),y=o.station.boss.y;
      camera.position.set(eye.x,y+(bridge?8.8-1.3*travel:3.4+1.58*travel)+shock,eye.z);
      camera.lookAt(aim.x,y+(bridge?3.3:2.31)+shock*.35,aim.z);
      camera.position.lerp(home,1-blend);
      camera.position.y+=5*blend*(1-blend);
      camera.quaternion.slerp(from,1-blend);
      lens+=(Math.min(88,(bridge?44:39)/Math.min(1,camera.aspect))-normalFov)*blend;
    }
    const claw=s.clawView;
    if(claw){
      const held=claw.phase==='hold';
      const amount=held?smooth(claw.age/.37):1-smooth(claw.age/(claw.phase==='drop'?.29:.36));
      if(amount>0&&(held||claw.phase==='drop'||claw.phase==='air')){
        const {e,dx,dz,side}=claw,portrait=camera.aspect<.83;
        const aim=new T.Vector3(e.x+dx*1.9,e.y+3.53,e.z+dz*1.9);
        const eye=new T.Vector3();
        const home=camera.position.clone(),rotation=camera.quaternion.clone();
        // Remain on the front side. Search real render collision geometry
        // before choosing an oblique clear lens, preferring the entry side.
        const blocked=(x,y,z)=>game.demo?.platforms?.some(b=>!b.oneWay&&!b.broken&&
          Math.abs(x-b.x)<b.w/2+.13&&Math.abs(z-b.z)<b.d/2+.13&&
          (!b.contains||b.contains(x,z))&&y<(b.topAt?b.topAt(x,z):b.h)+.13&&y>b.h-b.thickness-.07);
        let found=false;
        for(const k of [side,-side,0]){
          const shoulder=(portrait?1.85:2.50)*k,r=portrait?6.3:5.60;
          eye.set(e.x+dx*r+dz*shoulder,e.y+(portrait?4.18:4.00),e.z+dz*r-dx*shoulder);
          let clear=true;
          for(let i=1;i<=14;i++){const u=i/14;
            if(blocked(aim.x+(eye.x-aim.x)*u,aim.y+(eye.y-aim.y)*u,aim.z+(eye.z-aim.z)*u)){clear=false;break}}
          if(clear){found=true;break}
        }
        if(found){
          camera.position.copy(eye);camera.lookAt(aim);
          camera.position.lerp(home,1-amount);
          camera.quaternion.slerp(rotation,1-amount);
          lens+=(Math.min(76,46/Math.min(1,camera.aspect))-lens)*amount;
        }
      }
    }
    if(camera.fov!==lens){camera.fov=lens;camera.updateProjectionMatrix()}
    // Photo flight (local dev): the free camera replaces the follow camera for this frame.
    if(s.free){camera.position.set(s.free.x,s.free.y,s.free.z);camera.rotation.set(s.free.pitch,s.free.yaw,0,'YXZ')}
    if(s.fitAmount){
      const t=smooth(s.fitAmount),portrait=matchMedia('(orientation:portrait), (max-width:520px)').matches;
      // Ease around the live avatar. Hold the feet on the floor and shift
      // the projection so the character stays clear of the dialog.
      const shop=game.demo.shop,rotation=shop.angle-Math.PI/2;
      const a=1.32+rotation,range=portrait?Math.max(2.36,1.7/(1-300/Math.max(420,innerHeight))):2.15;
      const yaw=1.63+rotation-model.rotation.y;
      model.rotation.y+=t*Math.atan2(Math.sin(yaw),Math.cos(yaw));
      const dx=camera.position.x-player.x,dz=camera.position.z-player.z;
      const start=Math.atan2(dx,dz),turn=Math.atan2(Math.sin(a-start),Math.cos(a-start));
      const orbit=start+t*turn;
      // During a reverse approach, pass close to the player before
      // swinging away from the curtain. Stay inside the display racks.
      const localOrbit=orbit-rotation,x=player.x-game.demo.origin;
      const rear=shop.v(x,player.z)+shop.depth-1.22;
      const side=shop.w/2-1.26+Math.sign(Math.cos(localOrbit))*shop.u(x,player.z);
      const r=Math.min(Math.hypot(dx,dz)*(1-t)+range*t,
        Math.max(.2,rear)/Math.max(.001,-Math.sin(localOrbit)),
        Math.max(.2,side)/Math.max(.001,Math.abs(Math.cos(localOrbit))));
      camera.position.set(player.x+Math.sin(orbit)*r,camera.position.y*(1-t)+(player.y+.94)*t,player.z+Math.cos(orbit)*r);
      const from=camera.quaternion.clone();
      camera.lookAt(player.x,player.y+.74,player.z);
      camera.quaternion.slerp(from,1-t);
      camera.setViewOffset(innerWidth,innerHeight,portrait?0:innerWidth*.206*t,portrait?Math.min(innerHeight*.25,152)*t:0,innerWidth,innerHeight);
    }else if(camera.view?.enabled)camera.clearViewOffset();
    if(chase?.active&&!s.free)bayCamera(camera,chase,player);
    if(game.demo?.greybox&&!s.free)worksFinaleCamera(camera,game.demo,player);
    sky.position.copy(camera.position);
    const deep=s.flight==='submerged'&&camera.position.y<level;
    scene.fog=deep?submerged:globalThis.captureNoFog?null:game.demo?.greybox?parkAir:game.audioLab?labAir:air;sky.visible=!deep;
    scene.background.set(deep?0x0884b0:0x72cfff);
    daylight(s.free?camera.position:player,s);tide.value=s.time;
    attack(player,poseFrame,s);
    ride(s,camera.position,game.blocksCamera);wavePool(s,camera);
    for(const {map,group} of layers)group.visible=!!map.active;
    breaks.begin(s);
    patrols.forEach((animate,i)=>{
      const e=actors[i];
      if(e.scrubDrop)landingPad(e);
      if(!enemyParents[i].visible)return;
      const shattered=breaks.observe(e,s,camera,animate.breakRoot(),enemyParents[i]);
      animate(e,s.time);
      if(shattered){const root=animate.breakRoot();if(root)root.visible=false}
      if(!s.free&&!e.dead&&!e.cleared&&!e.entering&&!e.stun&&!e.vy&&e.kind!=='flyer'&&e.kind!=='spring'&&
          Math.abs(e.y-(e.floorAt?.(e.x,e.z)??e.home?.h??Infinity))<.17&&
          (e.x-player.x)**2+(e.z-player.z)**2<180&&Math.abs(e.y-player.y)<4){
        globalThis.joelAudio?.parkStep(e,e.travel/.47,s.time,e.x,e.y,e.z,'enemy_contact_step');
      }
      enemyShades[i](e.x,e.y,e.z,e.dead||e.entering?null:e.home);
    });
    breaks.draw(s);
    course(s,camera.position);animateTokens(s.time,camera.position,!!game.demo?.land);pool(s,camera);particles(s,camera);throwerFx(s.time);bossFx(s.time);courtBosses(s.time);chaseFx(s.time);
    let deck=null;
    for(const b of game.platforms){
      if(b.broken||b.contains&&!b.contains(player.x,player.z))continue;
      const h=b.topAt?b.topAt(player.x,player.z):b.h;
      if((!deck||h>deck.h)&&h<=player.y&&Math.abs(player.x-b.x)<b.w/2&&Math.abs(player.z-b.z)<b.d/2)
        deck=b.topAt?{...b,h}:b;
    }
    shade(player.x,player.y,player.z,deck);
    marker.visible=!!deck&&player.y-deck.h>.21;
    if(marker.visible)marker.position.set(player.x,deck.h+.031,player.z);
    const moisture=trail(game.demo,player,s,poseFrame,waterBody,deck);
    if(poseFrame.hand)globalThis.joelAudio?.swim(poseFrame.hand,poseFrame.handEffort);
    if(poseFrame.foot)globalThis.joelAudio?.step(poseFrame.foot,Math.hypot(player.vx,player.vz),deck,player,s.outfit?.feet,moisture);
    thrust.drawJet(s,camera);
    renderer.render(scene,camera);
  }
  function compassHeading(){
    // Projection of the actual camera forward vector onto XZ. Avoid an
    // allocated Vector3/getWorldDirection in the gameplay frame loop.
    const {x,y,z,w}=camera.quaternion;
    const east=-2*(x*z+y*w),north=1-2*(x*x+y*y);
    return east*east+north*north>.0001?Math.atan2(east,north):NaN;
  }
  // Read the final optical axis, including the eased return and camera
  // collision, only while the entrance is actually biasing the view.
  function scrubBearing(){
    return Math.abs(biasYaw)>.0001&&!game.demo?.sliding&&game.demo?.bruiser?.pending
      ?-compassHeading():NaN;
  }
  return {resize,draw,warmPool:true,compassHeading,scrubBearing};
}

// A handful of droplets at contact. The wake itself lives in the film.
function summitWash(){
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  function sample(arr,k,x){
    const row=Math.floor(k),v=k-row;
    const col=x<-1?0:x>1?2:1;
    const u=col===0?(x+1.42)/.42:col===1?(x+1)/2:(x-1)/.42;
    const i=row*4+col;
    a.fromBufferAttribute(arr,i).multiplyScalar(1-Math.max(u,v));
    b.fromBufferAttribute(arr,i+5).multiplyScalar(Math.min(u,v));
    c.fromBufferAttribute(arr,i+(u>v?1:4)).multiplyScalar(Math.abs(u-v));
    a.add(b).add(c);a.y+=.016;
  }
  const clamp=x=>Math.max(-1.39,Math.min(1.39,x));
  return (s,dot)=>{
    const d=s.chute,r=s.summit,f=d?.wakeFilm;
    if(!f||s.hideSlides)return;
    const per=(d.track.length-1)/d.length,k=r.s*per;
    const start=(d.bowlFloor?d.bowlCut:0)+f.drawRange.start/f.userData.stationIndices;
    const end=d.bowlInlet?d.bowlCut:d.track.length-1;
    const scale=T.MathUtils.smoothstep(k-start,0,4)*T.MathUtils.smoothstep(end-k,0,5);
    if(!scale)return;
    const power=Math.min(1,r.v/36),len=Math.min((k-start)/per,.76+power*2.56);
    const lane=-1.1*r.lane+(s.seatTuck||0),arr=f.attributes.position;
    for(let side=-1;side<=1;side+=2){
      for(let i=0;i<7;i++){
        const age=(s.time*5.5+i*.357+side*.12+1)%1;
        sample(arr,k-age*len*.4*per,clamp(lane+side*(.19+age*(.19+.072*(i%4)))));
        const rise=scale*power*Math.sin(Math.PI*age)*(.08+.05*(i%4));
        dot(a.x,a.y+rise,a.z,scale*(.017+.027*power)*(1-age*age),i%3?0xeeffff:0x92edff);
      }
    }
  };
}
