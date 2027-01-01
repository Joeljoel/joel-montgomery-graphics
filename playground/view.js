import {beginSummitRailWide,endSummitRailWide} from './summit-rail-wide.js?v=0.1731.0-dev';
import {mineView,haul} from './minecart-view.js?v=0.1731.0-dev&crash=1&rideHealth=1&wheelSparks=1';
import {poolLockers} from './coin-lockers.js?v=locker-art-1639';
import {canyonController,canyonSet,splashPaint} from './canyon-opening.js?v=0.1537.0-dev&canyon=3&departure=1&grip=1&flourish=2';
import {entryBeats} from './animation.js?v=0.1731.0-dev';
import {wheelObstructs} from './wheel-camera-cutaway.js?v=0.1278.0-dev';
import {gateSceneryDepth} from './scenery-shadows.js?v=0.1731.0-dev';
import {uploadGuestPrefix as uploadPackedPrefix} from './guest-upload.js?v=0.788.0-dev';
import {parkCoinPass} from './park-coin-pass.js?v=0.1731.0-dev';
import {worksEntryEye} from './crowd.js?v=0.1731.0-dev&npc=1';
import {worksOccludedRender} from './works-occlusion.js?v=0.1731.0-dev';
import {withWaveSouvenirOcclusion} from './wave-souvenir-occlusion.js?v=0.1731.0-dev';
import {withSummitRidgeOcclusion} from './summit-ridge-occlusion.js?v=0.1731.0-dev';
import {withSummitMainFrustum} from './summit-main-frustum.js?v=0.1731.0-dev';
import {clearArm as solidArm,freePivot,lensRadius} from './camera-boom.js?v=0.1424.0-dev&mill=1';
import {southArm,southPivot as southWall} from './pond-south.js?v=0.1731.0-dev';
import {divideArm,dividePivot} from './pond-divide.js?v=0.1731.0-dev';
// The pond's south and divide stone is art without a collider, so the boom checks it as well.
const southPivot=(a,pad,origin)=>{southWall(a,pad,origin);dividePivot(a,pad,origin)};
const clearArm=(d,a,e,pad,candidates)=>{const t=solidArm(d,a,e,pad,candidates);return t&&Math.min(t,southArm(a,e,pad,d.origin),divideArm(a,e,pad,d.origin))};
const cameraChoice=new URLSearchParams(location.search).get("camera");
// Approved production camera. Legacy and Palm-only remain private comparison modes.
const cameraExpandedRequested=cameraChoice!=="legacy"&&cameraChoice!=="smooth";
const cameraSmoothRequested=cameraChoice!=="legacy";
const cameraSmoothMode=()=>globalThis.__cameraSmoothPilot??cameraSmoothRequested;
import {enemyBreaks} from './enemy-break.js?v=0.659.0-dev';
import {wonderAt} from './opening-montage.js?v=0.1731.0-dev&npc=1';
import {bayCamera} from './chase-bay.js?v=0.1731.0-dev';
import {setEnemyLight} from './enemy-finishes.js?v=0.386.0-dev';
import {guestLighting} from './guest-art.js?v=0.1513.0-dev-style1161-hull1162';
import {disturbFilm} from './slide-flow.js?v=0.1731.0-dev';
import {rideCue,rideGrip} from './summit-ride-pose.js?v=0.1731.0-dev';
import {moveTrails} from './motion.js?v=0.1513.0-dev';
import {bowlLabView} from './bowl-lab-view.js?v=0.1731.0-dev';
import {cutaway,frameCut,plazaLens} from './opening-cuts.js?v=0.1537.0-dev&npc=1';
import {arrivalSet,streetInView} from './robotopia-arrival.js?v=0.1731.0-dev';
import {finalePose,finaleStage} from './completion-view.js?v=0.1731.0-dev&departure=6';
import {propulsion} from './thrust.js?v=0.1513.0-dev&departure=7';
import {rideCourse,spinTrail} from './ride.js?v=0.1731.0-dev';
import {finish,lightPark,sunDirection,contact,lagoon} from './lighting.js?v=0.1731.0-dev';
import * as T from './vendor/three.module.min.js';
import {splashSky} from './splash-sky.js?v=0.1731.0-dev';
import {createLightingTrial,lightingTrialOptions,preserveTrialColor,trialRegion} from './lighting-trial.js';
import {parkFinishes} from './park-finishes.js?v=0.1731.0-dev';
import {setFaceGloss} from './enemy-face.js?v=0.323.0-dev';
import {popStarView,posePopStar} from './pop-star-view.js?v=0.1731.0-dev';
import {secondaryGearView,poseSecondaryGear} from './secondary-gear-view.js?v=0.1731.0-dev';
import {playerArt} from './player-art.js?v=0.1731.0-dev&cap=1';
import {deathView} from './death-view.js?v=0.1731.0-dev';
import {robot,part,box,ring,rod,bake} from './models.js?v=0.1731.0-dev';
// Share the same immutable patrol kit loader used by the park and opening cuts.
// Per-actor shell materials, transforms, and animation state remain private.
import {patrol} from './models.js?v=0.1731.0-dev';
import {throwerPatrol,throwerEffects} from './thrower-view.js?v=0.1731.0-dev';
import {bossEffects} from './boss-view.js?v=0.1731.0-dev';
import {chaseEffects} from './chase-view.js?v=0.1731.0-dev';
import {worksFinaleCamera} from './works-chase-view.js?v=0.1731.0-dev';
import {clubCloseup} from './club-closeup.js?v=0.1353.0-dev';
import {wetTrail} from './wet-trail.js?v=0.1513.0-dev';
import {park as buildPracticePark} from './park.js?v=0.1513.0-dev';

// Raise the collision pivot above the glass. Pitch up the boom only
// when a nearby bank lies between the lens and a player below its lip.
function bankCamera(club,p,aim,eye,pad,previous,dt){
  const u=club.U(p),v=club.V(p),du=club.U(eye)-u,dv=club.V(eye)-v;
  const length=Math.hypot(du,dv)||1,feet=Math.max(p.y,club.floor+.22);
  aim.y=Math.max(aim.y,club.floor+club.grid.clearance+.265+pad);
  let rise=0;
  for(const b of club.grid.banks){
    const top=club.floor+b.travel+.235;
    if(top<=feet+.5)continue;
    const x=b.u-u,z=b.v-v;
    const t=T.MathUtils.clamp((x*du+z*dv)/(length*length),0,1);
    const miss=Math.max(Math.abs(x-t*du)-b.rx,Math.abs(z-t*dv)-b.rz);
    const near=Math.max(Math.abs(x)-b.rx,Math.abs(z)-b.rz);
    const blend=T.MathUtils.smoothstep(t*length,0,1.3)*(1-T.MathUtils.smoothstep(miss,0,1.5))*
      (1-T.MathUtils.smoothstep(near,.4,5));
    rise=Math.max(rise,(top-feet-.5)*blend);
  }
  // Release more slowly on takeoff. The collision pivot above always
  // follows the live stroke, even while the viewing angle eases out.
  rise+=(previous-rise)*Math.exp(-dt*(rise>previous?20:8));
  // Swing around the player without stretching the selected boom length.
  const y=feet+.85,dy=eye.y-y;
  const tilt=rise*1.26-.105;
  if(rise&&tilt>Math.atan2(dy,length)){
    const r=Math.hypot(length,dy),scale=r*Math.cos(tilt)/length;
    eye.set(p.x+(eye.x-p.x)*scale,y+r*Math.sin(tilt),p.z+(eye.z-p.z)*scale);
  }
  return rise;
}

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
  // Keep the exact original expanded corners and reuse the indexed wheel/rim vertices.
  const token=bake(g,heart?0:2748);
  finish(token.material,heart?'lacquer':'brass');
  preserveTrialColor(token.material);
  return token;
}
// The claw cinematic probes several points along each candidate shoulder
// ray. Query the certified camera broadphase once per ray, preserving the
// full original solid tests and ordered fallback outside the greybox.
// Scripted/non-follow cameras also keep their old 48-point ray. The
// conservative query only narrows the original platform list, once per ray.
export function legacyCameraBlocks(game,aim,eye){
  const d=game.demo,pad=.1200001;
  return game.cameraCandidates?.(d,
    Math.min(aim.x,eye.x)-pad,Math.max(aim.x,eye.x)+pad,
    Math.min(aim.z,eye.z)-pad,Math.max(aim.z,eye.z)+pad)??d.platforms;
}
export function clearClawRay(game,aim,eye){
  const d=game.demo;if(!d?.platforms)return true;
  const pad=.1300001,blocks=game.cameraCandidates?.(d,
    Math.min(aim.x,eye.x)-pad,Math.max(aim.x,eye.x)+pad,
    Math.min(aim.z,eye.z)-pad,Math.max(aim.z,eye.z)+pad)??d.platforms;
  const blocked=(x,y,z)=>blocks.some(b=>!b.oneWay&&!b.broken&&
    Math.abs(x-b.x)<b.w/2+.13&&Math.abs(z-b.z)<b.d/2+.13&&
    (!b.contains||b.contains(x,z))&&y<(b.topAt?b.topAt(x,z):b.h)+.13&&y>b.h-b.thickness-.07);
  for(let i=1;i<=14;i++){const u=i/14;
    if(blocked(aim.x+(eye.x-aim.x)*u,aim.y+(eye.y-aim.y)*u,aim.z+(eye.z-aim.z)*u))return false}
  return true;
}
// One baked carry case. The practice heart passes through the shell as a badge on both faces.
function repairCase(heart){
  const g=new T.Group(),rubber=0x172a49,teal=0x108e91;
  box(g,rubber,0,-.29,0,.82,.10,.39);
  box(g,0xfff5de,0,-.012,0,.88,.56,.42,.065);
  box(g,teal,0,.29,0,.91,.13,.45,.04);
  for(const side of [-1,1]){
    box(g,rubber,side*.17,.42,0,.07,.15,.09);
    box(g,0xffb526,side*.312,.21,0,.09,.15,.48);
  }
  box(g,rubber,0,.505,0,.41,.075,.10);
  part(g,heart.geometry,0xff2452).scale.set(.81,.81,5.35);
  const model=bake(g);
  model.castShadow=false;
  return model;
}
function collectibles(scene,items,coin){
  const templates=[coin,createToken(false,true),createToken(true,false)];
  const parkCoins=[];
  let kit;
  const tokens=items.map(item=>{
    if(item.kitYaw!=null){
      const m=(kit??=repairCase(templates[2])).clone();
      m.position.set(item.x,item.y,item.z);m.rotation.y=item.kitYaw;
      m.updateMatrix();m.matrixAutoUpdate=false;
      scene.add(m);return m;
    }
    const m=templates[item.heart?2:item.move?1:0].clone();
    if(item.summit&&item.high)m.scale.setScalar(1.35);
    if(item.park&&!item.heart&&!item.move&&(item.tutorial||item.summit||item.coinId?.startsWith('sh.')))parkCoins.push(m);
    scene.add(m);return m;
  });
  const animate=(t,eye,demo)=>items.forEach((o,i)=>{
    const m=tokens[i];
    if(o.kitYaw!=null){
      const r=m.position.distanceToSquared(eye);
      m.visible=!!demo?.greybox&&demo.active&&!demo.canyon.inside&&!demo.club.inside&&!o.taken&&r>.64&&r<42*42;
      return;
    }
    m.visible=!o.taken&&!!o.park===!!demo?.land&&(!o.tutorial||eye.z>60&&eye.x>285);
    if(!m.visible)return;
    m.position.set(o.x,o.y+.067*Math.sin(3*t+o.z),o.z);
    m.visible=m.position.distanceToSquared(eye)>.64;
    m.rotation.y=o.summit?o.face+Math.PI+.47*Math.sin(3*t+o.s):o.heart?.38*Math.sin(t*2):2.1*t+o.z;
  });
  animate.renderPark=parkCoinPass(scene,coin,parkCoins);
  return animate;
}
// Share the ordinary brass star and pickup glint. Two bounded batches, no
// shadow pass or scene objects per drop, even with overlapping explosions.
function bossCoinEffects(scene,coin,glint,park){
  if(!park?.bossCoins)return;
  const {capacity,flights}=park.bossCoins,pose=new T.Object3D();
  const gold=new T.InstancedMesh(coin.geometry,coin.material,capacity);
  const stars=new T.InstancedMesh(glint,new T.MeshBasicMaterial({color:0xfffbc5}),capacity*3);
  gold.name='Boss coins';stars.name='Boss coin sparkles';
  const batches=[gold,stars];
  for(const mesh of batches){
    mesh.visible=mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(mesh);
  }
  function stamp(mesh,x,y,z,size){
    pose.position.set(x,y,z);pose.scale.setScalar(size);pose.updateMatrix();
    mesh.setMatrixAt(mesh.count++,pose.matrix);
  }
  return (s,camera,dot,pickup)=>{
    if(!park.active||!s.health||!flights.length){gold.visible=stars.visible=false;return}
    gold.count=stars.count=0;
    for(const c of flights){
      if(c.age<0)continue;
      if(c.taken){pickup(c);continue}
      const u=Math.min(1,c.age/c.arc),v=Math.max(0,(c.age-c.arc)/c.pull);
      const size=1.42*Math.min(1,u*5,(1-v)*6);
      // Spin out, show the minted face at the crest, then tumble home.
      pose.quaternion.copy(camera.quaternion);
      pose.rotateY(Math.PI*2*(1-u)**2+.47*Math.sin(3*c.age+c.dx)+Math.PI*2*v*v);
      pose.rotateZ(.23*c.dx);
      stamp(gold,c.x,c.y,c.z,size);
      pose.quaternion.copy(camera.quaternion);
      pose.rotateZ(c.age*2);
      const pulse=.5+.5*Math.sin(c.age*21+c.dz*3);
      stamp(stars,c.x+.15*size,c.y+.16*size,c.z,(.06+.12*pulse)*size);
      for(let j=0;j<c.samples;j++){
        const k=j*3,x=c.trail[k],y=c.trail[k+1],z=c.trail[k+2],fade=1-j/6;
        dot(x,y,z,.082*fade,j%2?0xffb009:0xfff19b);
        if(j===1||j===4)stamp(stars,x,y,z,(.11+.13*(1-pulse))*fade);
      }
    }
    for(const mesh of batches){
      mesh.visible=mesh.count>0;
      if(mesh.visible)uploadPackedPrefix(mesh.instanceMatrix,mesh.count);
    }
  };
}
function effects(scene,{drops,dust,pickups,ripples,player,enemies,ride},enemyParents,coin,park){
  const dots=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial(),300);
  dots.frustumCulled=false;
  // Allow the original first submit to warm the shader; skip empty draws thereafter.
  let dotsPrimed=false;dots.onAfterRender=()=>{dotsPrimed=true};
  const tmp=new T.Object3D(),color=new T.Color();
  scene.add(dots);
  const wash=summitWash();
  const rippleRing=new T.TorusGeometry(1,.02,10,36);
  const circles=Array.from({length:6},()=>{
    const m=part(scene,rippleRing,new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false}),0,0,0);
    m.castShadow=false;m.rotation.x=Math.PI/2;return m;
  });
  // Reuse a small set of camera-facing flashes, including on fast coin runs.
  const star=new T.Shape();
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,r=i%2?.23:i%4?.57:1;
    star[i?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a));
  }
  const glint=new T.ShapeGeometry(star),halo=new T.RingGeometry(.91,1,36);
  const lockers=poolLockers(scene,park);
  const rewards=bossCoinEffects(scene,coin,glint,park);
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
    const rideDaze=s.summit?.daze;
    if(rideDaze)for(let i=0;i<5;i++){
      // Low orbit about the seated helmet, clear of the outlet roof.
      const a=s.time*7+i*Math.PI*.4,k=.062*Math.min(1,rideDaze/.18);
      dot(player.x+.44*Math.cos(a),player.y+1.27+.05*Math.sin(a*2),player.z+.44*Math.sin(a),k,i%2?0xfff8be:0xffc20e);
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
    function pickup(o){
      const a=(s.time-o.pickedAt)/.29;
      if(!o.taken||!(a<1))return;
      flash(o.x,o.y,o.z,a*1.38,o.heart?0xff4177:0xffc114);
      for(let j=0;j<12;j++){
        const k=j*2.4,r=.32+.62*Math.sqrt(a);
        dot(o.x+Math.cos(k)*r,o.y+Math.sin(k)*r+a*.5,o.z+Math.cos(k*2)*r,.061*(1-a),j%2?0xffffaa:o.heart?0xff3763:0xffba15);
      }
    }
    for(const o of pickups)pickup(o);
    lockers?.(player,dot);
    rewards?.(s,camera,dot,pickup);
    if(s.flight==='submerged')for(let i=0;i<12;i++){
      const a=(s.time*4+i)%12;
      dot(player.x-player.vx*a*.038+Math.sin(i)*.21,player.y+.4+a*.2,player.z-player.vz*a*.038,.03+i%3*.013,0xb2ffff);
    }
    for(let i=flashCount;i<flashes.length;i++)for(const m of flashes[i])m.visible=false;
    dots.count=n;dots.visible=n>0||!dotsPrimed;
    if(n){uploadPackedPrefix(dots.instanceMatrix,n);if(dots.instanceColor)uploadPackedPrefix(dots.instanceColor,n)}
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
  // Local XY plane coordinates never move. Cache the static sine and
  // each row's common phase, preserving multiplication/addition order.
  const P=pos.array,IX=geometry.index.array,normal=geometry.attributes.normal,N=normal.array;
  const x3=new Float64Array(41),z357=new Float64Array(57),wavelet=new Float64Array(pos.count);
  const nz=new Float32Array(pos.count),edges=new Float64Array(IX.length/3*4);
  for(let j=0;j<57;j++)for(let i=0;i<41;i++){
    const k=j*41+i,x=P[3*k],z=P[3*k+1];x3[i]=x*3;z357[j]=z*3.57;wavelet[k]=.011*Math.sin(z*5+x);
  }
  // Same indexed face order and Float32 accumulation as Three's
  // computeVertexNormals, with the constant planar edge terms retained.
  for(let i=0,j=0;i<IX.length;i+=3,j+=4){
    const ia=IX[i],ib=IX[i+1],ic=IX[i+2],a=ia*3,b=ib*3,c=ic*3;
    const cbx=P[c]-P[b],cby=P[c+1]-P[b+1],abx=P[a]-P[b],aby=P[a+1]-P[b+1];
    edges[j]=cbx;edges[j+1]=cby;edges[j+2]=abx;edges[j+3]=aby;
    const n=cbx*aby-cby*abx;nz[ia]+=n;nz[ib]+=n;nz[ic]+=n;
  }
  function normals(){
    N.fill(0);
    for(let i=0,j=0;i<IX.length;i+=3,j+=4){
      const a=IX[i]*3,b=IX[i+1]*3,c=IX[i+2]*3,bz=P[b+2],cbz=P[c+2]-bz,abz=P[a+2]-bz;
      const x=edges[j+1]*abz-cbz*edges[j+3],y=cbz*edges[j+2]-edges[j]*abz;
      N[a]+=x;N[a+1]+=y;N[b]+=x;N[b+1]+=y;N[c]+=x;N[c+1]+=y;
    }
    for(let i=0,k=0;i<N.length;i+=3,k++){
      const x=N[i],y=N[i+1],z=nz[k],v=1/(Math.sqrt(x*x+y*y+z*z)||1);
      N[i]=x*v;N[i+1]=y*v;N[i+2]=z*v;
    }
    normal.needsUpdate=true;
  }
  let flat=true;
  // Interpolate the rendered runout triangles, including the distance fade.
  const update=(s,cam)=>{
    surface.position.y=pool.surface;
    const distance=surface.position.distanceTo(s.free||cam.position);
    const detail=1-T.MathUtils.smoothstep(distance,17,38);
    if(!detail&&flat)return;
    flat=!detail;
    const t1=s.time*2.6,t2=s.time*2.1;
    for(let j=0;j<57;j++){
      const k=j*41,z=P[3*k+1],rowSin=Math.sin(z357[j]-t2);
      for(let i=0;i<41;i++){
        const q=k+i;
        P[3*q+2]=detail*(.029*Math.sin(x3[i]+t1+z)*rowSin+wavelet[q]);
      }
    }
    pos.needsUpdate=true;normals();
  };
  function sampleHeight(k,u,v){
    return pool.surface+(u+v<=1?pos.getZ(k)*(1-u-v)+pos.getZ(k+1)*u+pos.getZ(k+41)*v:
      pos.getZ(k+42)*(u+v-1)+pos.getZ(k+1)*(1-v)+pos.getZ(k+41)*(1-u));
  }
  update.height=(x,z)=>{
    const a=T.MathUtils.clamp(((x-pool.x)/pool.w+.5)*40,0,40);
    const b=T.MathUtils.clamp(((z-pool.z)/pool.d+.5)*56,0,56);
    const i=Math.min(39,Math.floor(a)),j=Math.min(55,Math.floor(b)),k=i+41*j,u=a-i,v=b-j;
    return sampleHeight(k,u,v);
  };
  // The lip spill has static horizontal coordinates. Cache the same grid
  // lookup, never the water height itself: wakes still sample live triangles.
  update.height.fixed=(x,z)=>{
    const {x:px,z:pz,w,d}=pool;
    const a=T.MathUtils.clamp(((x-px)/w+.5)*40,0,40);
    const b=T.MathUtils.clamp(((z-pz)/d+.5)*56,0,56);
    const i=Math.min(39,Math.floor(a)),j=Math.min(55,Math.floor(b)),k=i+41*j,u=a-i,v=b-j;
    return ()=>pool.x===px&&pool.z===pz&&pool.w===w&&pool.d===d?sampleHeight(k,u,v):update.height(x,z);
  };
  let revision=0,lastVersion=-1,lastLevel,lastX,lastZ,lastW,lastD;
  update.height.revision=()=>{
    if(pos.version!==lastVersion||pool.surface!==lastLevel||pool.x!==lastX||pool.z!==lastZ||pool.w!==lastW||pool.d!==lastD){
      lastVersion=pos.version;lastLevel=pool.surface;lastX=pool.x;lastZ=pool.z;lastW=pool.w;lastD=pool.d;revision++;
    }
    return revision;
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
import {greyboxView,greyboxViewAsync} from './greybox-view.js?v=0.1731.0-dev&mill=3&npc=1&canyon=3&departure=2&swim=af6c38491d90&pondDrive=2';
import {overheadWater} from './overhead-water.js?v=0.1036.0-dev';
import {landView} from './world.js?v=0.1731.0-dev';
import {slideParkView} from './demo.js?v=0.1731.0-dev';
import {perf,perfRenderer} from './perf-diag.js?v=0.1731.0-dev&pause=1&stall=1';
let layoutStage=null; // ?summitlayout=wide only
import {installWaveGPU} from './wave-gpu-safety.js?v=0.1039.0-dev';
// Two bounded batches for the pump, water and impact. Use the animated palm
// for the intake and the simulated swept segment for the travelling crest.
// Temporary telescoping rescue arms are attached behind the side plates.
// The tread pair, chassis and visor remain the original skinned parts.
function patrolRecovery(){
  const kits=new WeakMap(),dark=0x182640,yellow=0xffb62c,steel=0x61bbb9;
  const sphere=new T.SphereGeometry(1,8,6),bar=new T.CylinderGeometry(1,1,1,8);
  const mat=new Map(),up=new T.Vector3(0,1,0),v=new T.Vector3();
  function build(root){
    const kit=new T.Group();root.add(kit);
    function piece(g,c){
      if(!mat.has(c))mat.set(c,new T.MeshStandardMaterial({color:c,roughness:.5}));
      const m=new T.Mesh(g,mat.get(c));kit.add(m);return m;
    }
    kit.arms=[-1,1].map(side=>({side,shoulder:piece(sphere,steel),upper:piece(bar,dark),
      joint:piece(sphere,yellow),fore:piece(bar,steel),hand:piece(sphere,dark),tips:[piece(bar,yellow),piece(bar,yellow)]}));
    kits.set(root,kit);return kit;
  }
  function rod(m,x,y,z,X,Y,Z,w){
    v.set(X-x,Y-y,Z-z);m.position.set((x+X)/2,(y+Y)/2,(z+Z)/2);
    m.scale.set(w,v.length(),w);m.quaternion.setFromUnitVectors(up,v.normalize());
  }
  const rise=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  return (root,e)=>{
    if(!root)return;
    const f=e.pulseFall;
    let kit=kits.get(root);
    if(!f||f.age>=f.duration||e.dead){
      if(kit)kit.visible=false;
      return;
    }
    const t=f.age,q=f.power,impact=Math.sin(Math.min(1,t/.34)*Math.PI);
    if(f.guard)return; // The guard kit animates its own leaves and stance.
    if(f.stationary){
      root.rotateX(-(.11+q*.22)*impact);
      root.rotation.z+=.085*Math.sin(t*22)*Math.sin(Math.PI*t/f.duration);return;
    }
    if(e.kind==='flyer'){
      root.rotateX(-.64*impact);root.rotation.z+=.24*Math.sin(t*21)*(1-t/f.duration);return;
    }
    const down=f.heavy?rise((t-.095)/.355)*(1-rise((t-1.02)/.49)):0;
    const struggle=down*Math.sin(t*19)*Math.sin(t*7.1);
    const brace=rise((t-.72)/.31)*(1-rise((t-1.25)/.25));
    const stand=rise((t-1.34)/.14)*(1-rise((t-1.48)/.21));
    const react=rise(t/.1)*(1-rise((t-f.duration+.21)/.21));
    const tilt=(.21+q*.41)*impact+down*(1.39+.095*struggle)-.19*stand;
    // Pivot over the back edge. The underside rolls onto the pavement as
    // the feet lift, then the front of the tracks comes down first.
    root.rotateX(-tilt);
    root.rotation.z+=react*(.064*Math.sin(t*16)+.09*struggle);
    root.position.y+=Math.sin(Math.abs(tilt))*.43;
    const body=root.children[0];
    body.rotation.x+=.15*struggle+.14*stand;
    body.rotation.y+=.125*Math.sin(t*16)*react;
    if(!kit)kit=build(root);
    kit.visible=true;
    for(const a of kit.arms){
      const side=a.side,kick=Math.sin(t*25+side)*react;
      const x=side*.405,y=.48,z=-.03;
      const ex=x+side*react*(.26+.042*kick),ey=y+react*(.12+kick*.17-.23*brace),ez=z+react*(.05-.27*brace);
      const hx=ex+side*react*(.18+.075*kick),hy=ey+react*(.12+.22*Math.cos(t*21+side)-.08*brace);
      const hz=ez+react*(.24+.11*kick)*(1-brace)-.19*brace;
      a.shoulder.position.set(x,y,z);a.shoulder.scale.setScalar(.101*react);
      rod(a.upper,x,y,z,ex,ey,ez,.069*react);
      a.joint.position.set(ex,ey,ez);a.joint.scale.setScalar(.083*react);
      rod(a.fore,ex,ey,ez,hx,hy,hz,.059*react);
      a.hand.position.set(hx,hy,hz);a.hand.scale.setScalar(.1*react);
      for(let i=0;i<2;i++){
        const j=i?1:-1;
        rod(a.tips[i],hx+side*.025,hy+j*.054*react,hz,hx+side*.084*react,hy+j*.077*react,hz+(.085-.18*brace)*react,.03*react);
      }
      const shoe=root.children[side<0?1:2];
      shoe.rotation.x+=down*(.29+.42*kick);
      shoe.position.z+=react*(.089*kick+.11*down);
    }
  };
}

function pulseEffects(scene){
  const white=0xf2ffff,ice=0x9cffff,blue=0x008ee8,sea=0x00dfea,gold=0xffdf5d;
  const up=new T.Vector3(0,1,0),normal=new T.Vector3(0,0,1),axis=new T.Vector3();
  const point=new T.Vector3(),color=new T.Color(),local=new T.Object3D();
  const drawToy=popStarView(scene);
  const drawGear=secondaryGearView(scene);
  let arm,pivot,wrist,glove,balls,sheet,packet,actor;
  function batch(geometry,n){
    const m=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({toneMapped:false}),n);
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.count=0;
    m.frustumCulled=false;m.visible=false;scene.add(m);return m;
  }
  function emit(m,c,x,y,z,r,h=r,d=r){
    if(m.count>=m.instanceMatrix.count)return;
    local.position.set(x,y,z);local.scale.set(r,h,d);local.updateMatrix();
    m.setMatrixAt(m.count,local.matrix);m.setColorAt(m.count++,color.setHex(c));
  }
  function bead(c,x,y,z,r,h=r,dx=0,dy=1,dz=0){
    local.quaternion.setFromUnitVectors(up,axis.set(dx,dy,dz).normalize());
    emit(balls,c,x,y,z,r,h);
  }
  // One shared pool. The blended packet occupies the first index range.
  const radial=new T.Vector3(),origin=new T.Vector3(),frame=new T.Quaternion();
  const tau=2*Math.PI,sight=new T.Vector3(),across=new T.Vector3();
  let positions,colors,indices,verts,used;
  function makeSheet(){
    // At most 463 charge + 171 ribbon + 351 bow + 84 flare + 306 spray
    // + 4*57*5 wave vertices. Impact lips (198) replace the bow.
    const g=new T.BufferGeometry();
    positions=new T.BufferAttribute(new Float32Array(2560*3),3);
    colors=new T.BufferAttribute(new Uint8Array(2560*4),4,true);
    indices=new T.BufferAttribute(new Uint16Array(2560*6),1);
    g.setAttribute('position',positions.setUsage(T.DynamicDrawUsage));
    g.setAttribute('color',colors.setUsage(T.DynamicDrawUsage));
    g.setIndex(indices.setUsage(T.DynamicDrawUsage));
    sheet=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide}));
    const trail=new T.BufferGeometry();
    trail.setAttribute('position',positions);trail.setAttribute('color',colors);trail.setIndex(indices);
    packet=new T.Mesh(trail,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,
      side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true}));
    packet.frustumCulled=sheet.frustumCulled=false;scene.add(sheet,packet);
  }
  function vertex(x,y,z,c,alpha=1){
    positions.setXYZ(verts,x,y,z);
    color.setHex(c);
    colors.setXYZW(verts++,color.r,color.g,color.b,alpha);
  }
  function triangle(a,b,c){
    indices.array[used++]=a;indices.array[used++]=b;indices.array[used++]=c;
  }
  function join(n){
    for(let i=verts-n+1;i<verts;i++){
      triangle(i-n-1,i-1,i);
      triangle(i,i-n,i-n-1);
    }
  }
  function orient(x,y,z,dx,dy,dz){
    origin.set(x,y,z);
    frame.setFromUnitVectors(normal,axis.set(dx,dy,dz).normalize());
  }
  function polar(a,r,d,c,alpha=1){
    radial.set(Math.cos(a)*r,Math.sin(a)*r,d).applyQuaternion(frame).add(origin);
    vertex(radial.x,radial.y,radial.z,c,alpha);
  }
  // Short, pointed spray in the same draw as the sheet. Keep enemy FX separate.
  function spray(c,x,y,z,r,h,dx,dy,dz){
    orient(x,y,z,dx,dy,dz);
    const base=verts;
    polar(0,0,-h,c);
    for(let i=0;i<4;i++)polar(i*tau/4,r,h*.22,c);
    polar(0,0,h,c);
    for(let i=0;i<4;i++){
      const a=base+1+i,b=base+1+(i+1)%4;
      triangle(base,a,b);triangle(base+5,b,a);
    }
  }
  function hoop(r,d,c,connect=true){
    for(let i=0;i<=32;i++)polar(i*tau/32,r,d,c);
    if(connect)join(33);
  }
  function lip(r,w,c){
    hoop(r-w,0,blue,false);
    hoop(r-w*.28,-w*.36,c);
    hoop(r,-w*.76,c===white?sea:c);
  }
  function bind(rig,solve){
    actor=rig;arm=rig.limbs.find(q=>q.side<0);pivot=rig.root;
    return (p,s,smooth)=>{
      const result=solve(p,s,smooth),v=s.pulse;
      if(s.storeBlend){
        const t=smooth(s.storeBlend);
        rig.head.rotation.x+=.27*t;
        rig.body.rotation.x+=.06*t;
      }
      if(s.worksSeat){
        const k=s.worksSeat,lerp=(a,b)=>a+(b-a)*k;
        rig.pivot.rotation.set(lerp(rig.pivot.rotation.x,-.43),0,-.08*k);
        rig.pivot.position.y=lerp(rig.pivot.position.y,.415);
        rig.body.rotation.z*=1-k;rig.head.rotation.z*=1-k;
        rig.head.rotation.x=lerp(rig.head.rotation.x,.23);
        for(const {side,arm,elbow,leg,knee,ankle}of rig.limbs){
          leg.rotation.x=lerp(leg.rotation.x,-1.29+side*.08);
          knee.rotation.x=lerp(knee.rotation.x,.73-side*.15);
          leg.rotation.z=lerp(leg.rotation.z,side*.37);
          ankle.rotation.x=lerp(ankle.rotation.x,.24);
          arm.rotation.x=lerp(arm.rotation.x,.93);
          arm.rotation.z=lerp(arm.rotation.z,side*.51);
          elbow.rotation.x=lerp(elbow.rotation.x,-.34);
        }
      }
      if(!v||s.attack||s.free||s.dazed)return result;
      if(v.gear){poseSecondaryGear(rig,arm,v,s,smooth);return result}
      if(v.toy){posePopStar(rig,arm,v,smooth);return result}
      const reach=v.source?smooth(v.held/.16):v.shot?1-smooth((v.shot.age-.085)/.23):0;
      if(reach){
        const load=v.source?Math.min(1,v.held/.75):v.shot.q;
        const push=v.source?0:(.28+.72*load)*Math.sin(Math.min(1,v.shot.age/.19)*Math.PI);
        const tremor=v.source?load*load*Math.sin(s.time*48):0;
        const down=v.source?s.airborne&&!s.plunge&&s.flight!=='float':v.shot.down;
        rig.body.rotation.z+=reach*(.021*tremor-.095*push);
        rig.body.rotation.x+=reach*(.014*tremor-.105*push);
        if(down){
          rig.body.rotation.x+=.18*reach;
          rig.head.rotation.x+=.2*reach;
          const a=arm.arm.rotation;
          a.x+=(-.03-a.x-.41*push+.06*tremor)*reach;
          a.z+=(-.18-a.z-.15*push)*reach;a.y*=1-reach;
          arm.elbow.rotation.x+=(-.13-arm.elbow.rotation.x-.38*push+.046*tremor)*reach;
          return result;
        }
        // Counter the jet at the waist. Split the skid stance, bend both
        // knees and compensate at each ankle to keep the soles level.
        if(!s.airborne&&s.flight==='ordinary'&&!s.slide&&!s.grinding){
          const brace=reach*(v.source?.32:.4+.6*push)*(.35+.65*(v.source?Math.min(1,v.held/.75):v.shot.q));
          rig.body.rotation.x+=brace*(v.source?.34:-.24);
          rig.body.rotation.y+=.27*brace;
          rig.head.rotation.x+=brace*(v.source?-.17:.14);
          rig.body.position.y-=.046*brace;
          for(const q of rig.limbs){
            const ahead=q.side*.28*brace;
            q.leg.position.y-=.046*brace;
            q.leg.rotation.x+=ahead-.23*brace;
            q.knee.rotation.x+=.46*brace;
            q.ankle.rotation.x-=ahead+.23*brace;
          }
        }
        const a=arm.arm.rotation;
        a.x+=(-1.32-.34*push-a.x+.066*tremor)*reach;
        a.z+=(-.96+.73*push-a.z)*reach;a.y+=(-.19-a.y)*reach;
        arm.elbow.rotation.x+=(-.53+.43*push-arm.elbow.rotation.x+.082*tremor)*reach;
      }
      return result;
    };
  }
  // Dry launches and impacts. Paint the wash before the airborne packet in the same
  // depth-tested blended pass. Each spoke ends at the game's clipped radius.
  function groundWash(w){
    if(w.r<=.02)return;
    const n=w.arcs.length,k=Math.min(1,(w.life-w.age)*6);
    const rise=1-Math.max(0,1-w.r/.78)**3;
    const settle=Math.max(0,1-(w.age-.08)/.25);
    const punch=rise*(.44+.56*Math.min(1,settle)**2);
    const y=w.y+.014;
    let previous=0;
    for(let i=0;i<=n;i++){
      const a=(i%n)*tau/n,c=Math.cos(a),h=Math.sin(a);
      const r=Math.min(w.arcs[i%n],w.r),foam=k*Math.max(0,1-(w.r-r)*2.8);
      if(foam<=0||r<.06){previous=0;continue}
      // Uneven lengths leave swept tongues in the wash. Keep the front
      // continuous and move highlights along it without jittering the edge.
      const roll=.5+.29*Math.sin(3*a+9*w.age)+.21*Math.cos(7*a-13*w.age);
      const streak=Math.max(0,Math.sin(11*a+3*roll-8*w.age))**4;
      const high=(.16+.27*w.q)*punch*foam*(.67+.5*roll+.23*streak);
      // Draw longer, brighter tongues behind the larger dry impact.
      // Keep the clipped edge and its joins independent of the wake.
      const wake=w.down?streak:0;
      const depth=Math.min(.88*r,(1+.58*wake)*(.44+.64*w.q)*(.72+.38*roll+.29*streak)*(.5+.5*foam));
      const lip=depth*(.11+.09*roll);
      let d=r-depth;
      vertex(w.x+h*d,y,w.z+c*d,0x0257b4,0);
      d=r-depth*(.49+.18*streak+.14*wake);
      vertex(w.x+h*d,y+high*.09,w.z+c*d,wake>.55?sea:0x008ade,foam*(.34+.31*streak+.19*wake));
      d=r-depth*(.28+.09*streak);
      vertex(w.x+h*d,y+high*.42,w.z+c*d,streak>.6?ice:sea,foam*.79);
      d=r-lip;
      vertex(w.x+h*d,y+high,w.z+c*d,white,foam);
      vertex(w.x+h*r,y,w.z+c*r,0x33edff,foam*.88);
      if(previous&&Math.abs(previous-r)<.32)join(5);
      previous=r;
    }
  }
  // One cupped front in the bow's slot (49*7 <= 351). Anchor the nose
  // to travel, sweep the lip back toward launch, then shed it on a miss.
  function airFront(a,x,y,z){
    const f=a.fade/.16;
    if(f>=1||a.travel<=.01)return;
    orient(x,y,z,a.dx,a.dy,a.dz);
    const q=a.q,open=1-Math.max(0,1-a.age/.19)**2;
    const r=Math.min(a.travel*1.2,.19+.14*q+(.98+1.08*q)*open+.46*f);
    const back=Math.min(.78*a.travel,r*(.62+.23*f));
    const gain=(1-f)*(1-f*f);
    for(let i=0;i<=48;i++){
      const b=(i%48)*tau/48;
      const roll=.5+.29*Math.sin(3*b+9*a.age)+.21*Math.cos(7*b-13*a.age);
      const streak=Math.max(0,Math.sin(11*b+3*roll-8*a.age))**4;
      const curl=.12*roll+.09*streak;
      // A continuous ice-white ridge between a blue wash and a swept,
      // transparent outer edge. Every station stays behind the nose.
      polar(b,0,0,white,gain*.88);
      polar(b,r*.28,-back*.07,0x0257b4,gain*.08);
      polar(b,r*(.55-.1*streak),-back*.24,0x008ade,gain*(.34+.31*streak));
      polar(b,r*.75,-back*.39,streak>.6?ice:sea,gain*.79);
      polar(b,r*.84,-back*(.61-curl),white,gain);
      polar(b,r*.94,-back*(.68+.4*curl),0x33edff,gain*.88);
      polar(b,r*(1+curl),-back*(.78+curl),blue,0);
      if(i)join(7);
    }
  }
  function hasFall(e){return e.pulseFall?.spark||e.pulseFall?.guard}
  function draw(p,s,enemies,camera){
    const v=s.pulse;
    drawToy(actor,p,s,camera);
    drawGear(actor,p,s,camera);
    if(!v||((!v.source||v.toy||v.gear)&&!v.shot&&!v.wave&&!enemies.some(hasFall))||s.free||s.fitAmount||!s.health){
      if(balls){
        packet.visible=balls.visible=sheet.visible=false;packet.geometry.setDrawRange(0,0);
        balls.count=0;sheet.geometry.setDrawRange(0,0);
      }
      return;
    }
    if(!balls){
      balls=batch(new T.SphereGeometry(1,8,5),512);
      makeSheet();
    }
    balls.count=verts=used=0;
    wrist??=pivot.getObjectByName('RightWrist');
    glove=wrist||arm.elbow;
    glove.localToWorld(point.set(0,wrist?-.095:-.19,.018));
    const t=s.time,fx=Math.sin(p.face),fz=Math.cos(p.face);
    for(let j=0;j<v.waves.length;j++){
      const w=v.waves[j];
      if(!w.water)groundWash(w);
    }
    const a=v.shot;
    if(a){
      const {dx,dy,dz,q,travel:L,age,fade,end}=a;
      const X=a.x+dx*L,Y=a.y+dy*Math.max(0,L-(a.dip||0)),Z=a.z+dz*L;
      const tail=Math.max(0,L-(1.45+q*4.65)+fade*39),len=L-tail;
      const width=.15+.16*q;
      if(a.down&&(!end||end==='mist'))airFront(a,X,Y,Z);
      if(len>.01){
        // The charged front opens hard, then settles without changing travel.
        const drive=q*q,release=Math.min(1,age/.105);
        const snap=1-Math.max(0,1-age/(.085-.038*drive))**3;
        const surge=drive*Math.sin(Math.PI*release)*(1-release);
        const w=width*(.78+.22*snap)*(1-.82*Math.min(1,fade*39/(1.45+q*4.65))**2);
        const dip=a.dip||0,n=16;
        // One camera-facing cross section avoids stacked transparent shells.
        sight.subVectors(camera.position,origin.set(X,Y,Z)).normalize();
        across.crossVectors(sight,axis.set(dx,L<dip?0:dy,dz)).normalize();
        if(across.lengthSq()<.5)across.setFromMatrixColumn(camera.matrixWorld,0);
        const reach=Math.min(len,1.38+q*2.03);
        const decay=1-Math.min(1,fade*39/(1.45+q*4.65))**2;
        // Keep both bends as exact stations, including during tail withdrawal.
        let l=tail;
        for(let i=0;i<=n;i++){
          const u=(l-tail)/len,start=Math.max(0,1-l/1.35);
          if(a.down){
            origin.set(X+(point.x-X)*(1-u),Y+(point.y-Y)*(1-u)*len/L,Z+(point.z-Z)*(1-u));
          }else{
            origin.set(a.x+l*dx+(point.x-a.x)*start,a.y+Math.max(0,l-dip)*dy+(point.y-a.y)*start,
              a.z+l*dz+(point.z-a.z)*start);
          }
          // Retain the original path. Compress the bright part toward the head
          // and let only a faint launch wake extend back toward the glove.
          const f=Math.max(0,1-(L-l)/reach),rise=f*f*(3-2*f);
          const swell=Math.max(0,1-((f-.78)/.32)**2);
          const r=w*(.14+.65*rise+(1.13+.22*drive+.45*surge)*swell*swell)*(1-.89*f**14);
          const gain=decay*(.15*u*(1-snap)+(.97+.36*drive+.32*surge)*rise);
          for(let j=-4;j<=4;j++){
            const k=Math.abs(j),d=r*j*.25;
            const alpha=k===4?0:k===3?.22+.13*drive:k===2?.64+.12*drive:k===1?.91:1;
            vertex(origin.x+d*across.x,origin.y+d*across.y,origin.z+d*across.z,
              k===4?blue:k===3?0x00cfff:k===2?ice:white,Math.min(1,gain*alpha));
          }
          if(l>tail)join(9);
          if(i===n)break;
          const next=i===n-1?L:tail+len*(i+1)/n;
          let cut=next;
          if(!a.down){
            if(l<dip)cut=Math.min(cut,dip);
            if(l<1.35)cut=Math.min(cut,1.35);
          }
          if(cut<next)i--;
          l=cut;
        }
        if(!end&&!a.down){
          // An open parabolic bow. Its apex stays at travel while the skirt
          // sweeps back. Light catches the grazing edge from either side.
          orient(X,Y,Z,dx,L<dip?0:dy,dz);
          const R=w*(1.56+(.92+.41*drive)*snap+.62*surge),back=Math.min(len*.72,R*1.32);
          for(let i=0;i<=8;i++){
            const u=i/8,d=-back*u*u;
            for(let j=0;j<=32;j++){
              const phi=j*tau/32;
              radial.set(Math.cos(phi)*2*back*u,Math.sin(phi)*2*back*u,R).normalize().applyQuaternion(frame);
              const rim=(1-Math.abs(radial.dot(sight)))**3;
              const crest=Math.max(0,1-Math.abs(u-.75)*6);
              // Separate a hot inner edge from the saturated curling skirt.
              const light=Math.max(rim,crest*.78,1-u*(3-drive));
              const alpha=Math.min(1,.21+.75*light+drive*(.09+.24*crest))*Math.min(1,(1-u)*4);
              const tint=i===7?0x00bbff:light>.67?white:light>.25?ice:sea;
              polar(phi,R*u,d,tint,alpha);
            }
            if(i)join(33);
          }
          for(let j=0;j<3;j++)for(let i=0;i<=8;i++){
            const u=i/8,b=j*tau/3+age*6+u*.83,d=-back*(.48+.72*u);
            const r=R*(.74+.37*u),glint=.84*Math.sin(Math.PI*u);
            polar(b,r,d,ice,glint);
            polar(b,r+R*(.095+.075*drive),d,white,0);
            if(i)join(2);
          }
        }
        // Replace the wrist ring with a single flared sheet in the packet pass.
        // The white throat collapses as its outer edge rushes away.
        if(age<.09&&L>.3){
          orient(point.x,point.y,point.z,dx,dy,dz);
          const f=age/.09,k=1-f,blast=(.24+.39*drive)*(1-.68*k**4);
          const depth=Math.min(L*.46,(.26+.39*drive)*k);
          for(let i=0;i<4;i++){
            const radius=blast*(i===0?0:i===1?.45:i===2?.71:1);
            const d=depth*(i===0?0:i===1?.24:i===2?.68:1);
            const opacity=i===3?0:(1-f*f)*(i===2?.78:1);
            for(let j=0;j<=20;j++)polar(j*tau/20,radius,d,i<2?white:i===2?ice:sea,opacity);
            if(i)join(21);
          }
        }
      }
    }
    const packetCount=used;
    packet.visible=packetCount>0;packet.geometry.setDrawRange(0,packetCount);
    if(v.source&&!v.toy&&!v.gear){
      const q=Math.min(1,v.held/.75),ready=q===1,x=point.x,y=point.y,z=point.z;
      const load=q*q,beat=ready?.013*Math.cos(16*t):0,r=.09+q*.13+.047*load+beat;
      // Integrate angular speed through the ready threshold without a phase jump.
      const phase=7.2*t+5.4*load+14.4*Math.max(0,v.held-.75);
      const down=s.airborne&&!s.plunge&&s.flight!=='float';
      orient(x,y,z,down?0:fx,down?-1:.21,down?0:fz);
      // A luminous lens, fed by two inward-curling vanes.
      hoop(0,r,white,false);hoop(r*(.68+.16*load),r*.69,white);hoop(r,0,sea);
      hoop(r*.74,-r*.68,ice);hoop(0,-r,white);
      for(let j=0;j<2;j++)for(let i=0;i<=24;i++){
        const u=i/24,a=phase+u*(4.6+load)+j*Math.PI,w=r*(.94+(1.39-.49*load)*u*u);
        const glint=Math.max(0,1-8*Math.abs(u-1+(v.held*3+j*.5)%1));
        polar(a,w,.17*u,glint>.35?ice:blue);
        polar(a,w+r*(.37+.29*load*glint)*(1-u),.17*u+.025,ready?white:ice);
        if(i)join(2);
      }
      lip(r*1.43,.26*r,ready?gold:ice);
      const f=(v.held-.75)/.23;
      if(ready&&f<1)lip(.31+.43*f*(2-f),.067*(1-f),white);
    }
    if(a){
      const {dx,dy,dz,q,travel:L,age,fade,end}=a;
      const X=a.x+dx*L,Y=a.y+dy*Math.max(0,L-(a.dip||0)),Z=a.z+dz*L;
      const width=.15+.16*q;
      if(end&&fade<.32&&!(a.down&&end==='mist')){
        const shield=end==='shield',mist=end==='mist',u=fade/.32;
        if(!mist&&end!=='water'&&u<.58){
          orient(X,Y,Z,dx,dy,dz);
          // The contact sheet rolls back toward the shooter and thins at rest.
          const f=u/.58,push=q*q,spread=1-(1-f)**(2+push);
          const r=width+(.42+.33*push)*spread,h=(.13+.21*push)*(1-f);
          hoop(Math.max(0,r-h),0,shield?gold:sea,false);
          hoop(r-h*.38,-h*.31,shield?gold:white);
          hoop(r,-h*(.9+.55*push),shield?0xff9123:0x00cfff);
          if(shield)lip(r+.14*spread,.06*(1-f),0xff9123);
        }
        for(let i=0;i<(mist?16:38);i++){
          const a=i*2.4,c=Math.cos(a),h=Math.sin(a),r=(1.4+((i*7)%13)*.31)*(.72+q*.55);
          const out=mist?1:-.34-(i%6)*.59;
          const up=a.down||end==='water';
          const x=up?c*r:dz*c*r+dx*out,z=up?h*r:-dx*c*r+dz*out,y=up?1.1+2*(i%5)/4+(end==='water'?(.7+q*1.9):0):h*r+1.45;
          const radius=(1-u)*(.028+(i%5)*.018);
          spray(shield&&i%4===0?gold:i%3===0?ice:i%3===1?sea:white,X+x*fade,Y+y*fade-7*fade*fade,Z+z*fade,
            radius,radius*(shield?3:1.9),x,y-14*fade,z);
        }
      }
      if(v.kick&&!s.airborne){
        for(let i=0;i<13;i++){
          const w=(i%2?1:-1)*(.16+i*.023),l=(i%7)*.14;
          spray(a.wet?ice:i%3?white:sea,p.x+dx*l+dz*w,p.y+(a.wet?.52:.055)+.11*Math.sin(i*3.7)**2,p.z+dz*l-dx*w,
            .055*v.kick,.19*v.kick,dx,.35,dz);
        }
      }
    }
    // Keep the newest impact legible even when two shots overlap.
    for(let j=v.waves.length-1;j>=0;j--){
      const w=v.waves[j];
      if(!w.water)continue;
      if(w.r<=.02)continue;
      const n=w.arcs.length,k=Math.min(1,(w.life-w.age)*6);
      let previous=0;
      for(let i=0;i<=n;i++){
        const a=(i%n)*tau/n,c=Math.cos(a),h=Math.sin(a);
        const r=Math.min(w.arcs[i%n],w.r),foam=k*Math.max(0,1-(w.r-r)*2.8);
        if(foam<=0||r<.06){previous=0;continue}
        const crest=(.55+.45*Math.sin(8*a+32*w.age))*foam;
        const kick=w.q*w.q*Math.max(0,1-w.age/.16)**2;
        const high=(w.water?.14+.135*w.q:w.down?.18:.115)*foam*(1+.48*kick);
        const depth=Math.min(r*.86,high*2.6);
        const outer=w.water?w.surfaceAt(w.x+h*r,w.z+c*r):w.y;
        const inner=w.water?w.surfaceAt(w.x+h*(r-depth),w.z+c*(r-depth)):w.y;
        for(let j=0;j<4;j++){
          const f=j===0?1:j===1?.42:j===2?.14:0,d=r-depth*f;
          const x=w.x+h*d,z=w.z+c*d,y=outer+(inner-outer)*f;
          const lift=j===0?0:j===1?.54:j===2?.81+.64*crest:.21;
          vertex(x,y+.025+high*lift,z,j===0?blue:j===1?sea:j===2?white:ice);
        }
        // Never bridge a missing sector or stretch foam along a wall.
        if(previous&&Math.abs(previous-r)<.32)join(4);
        previous=r;
      }
    }
    for(const e of enemies){
      const f=e.pulseFall;
      if(f?.guard){
        // Three circling sparks shrink as the shields lift. Use the
        // existing water particle batch even after the jet has faded.
        const u=Math.min(1,f.age/.09,(f.duration-f.age)/.22);
        for(let i=0;i<3;i++){
          const a=f.age*5.7+i*2.0944,x=e.x+.48*Math.sin(a),z=e.z+.48*Math.cos(a);
          const y=e.y+1.43+.09*Math.sin(2*a);
          bead(0xffa516,x,y,z,.083*u,.158*u);
          bead(gold,x,y,z,.054*u,.137*u,1,0,0);
          bead(gold,x,y,z,.054*u,.137*u,0,0,1);
          bead(white,x-.18*Math.cos(a),y,z+.18*Math.sin(a),.036*u);
        }
        continue;
      }
      if(!f?.spark)continue;
      const t=f.age-f.splash;
      for(let i=0;i<19;i++){
        const a=i*2.4,b=(t*5+i*.37)%1,h=Math.sin(a),c=Math.cos(a),r=.29+.53*b;
        const y=f.sink.surface+.21+Math.sin(b*3.14)*(.44+.09*(i%5));
        bead(i%2?gold:white,e.x+h*r,y,e.z+c*r,.042,.18,h,1.6-3*b,c);
        bead(ice,e.x+h*r,y-.26,e.z+c*r,.04,.084,h,1.6-3*b,c);
      }
    }
    balls.visible=balls.count>0;
    if(balls.visible){
      uploadPackedPrefix(balls.instanceMatrix,balls.count);
      uploadPackedPrefix(balls.instanceColor,balls.count);
    }
    sheet.visible=used>packetCount;
    sheet.geometry.setDrawRange(packetCount,used-packetCount);
    if(used){
      uploadPackedPrefix(positions,verts);uploadPackedPrefix(colors,verts);uploadPackedPrefix(indices,used);
    }
  }
  return {bind,draw};
}

export function createView(game){
  const {canvas,player,enemies,smooth}=game;
  const basinFade=document.querySelector('#basin-fade');
  const renderer=new T.WebGLRenderer({canvas,antialias:perf.aa??true,alpha:false,powerPreference:'high-performance'});
  const lightingTrial=createLightingTrial(renderer);
  gateSceneryDepth(renderer);
  renderer.shadowMap.enabled=perf.shadow!=='off';
  renderer.shadowMap.type=perf.shadow==='hard'?T.PCFShadowMap:T.PCFSoftShadowMap;
  // Full GPU geometry is the normal path; the CPU diagnostic and shader recovery remain available.
  installWaveGPU(renderer,()=>game.demo?.pools?.wave?.waves,!['cpu','off'].includes(new URLSearchParams(location.search).get('wavegpu')));
  perfRenderer(renderer);  // no-op unless ?perf
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(57,1,.06,235);
  // Initialize the renderer scene light-state without compiling a single mesh. This avoids the first shadow pass creating otherwise identical depth programs with zero light counts.
  let lightsPrimed=false;
  const primeLightState=()=>{if(lightsPrimed)return;lightsPrimed=true;try{renderer.compile(new T.Group(),camera,scene)}catch(_){/* The ordinary render pass still initializes lights. */}};
  // Compile one material representative per idle slice before it is needed.
  // The real hub scene supplies its light/shadow/fog variant; no extra render or visible change.
  function warmGhost(meshes){
    meshes.sort((a,b)=>(b.material.name==='Baked enamel')-(a.material.name==='Baked enamel'));
    const next=()=>{
      const mesh=meshes.shift();
      if(!mesh)return;
      const group=new T.Group();group.add(mesh);
      renderer.compileAsync(group,camera,scene).catch(e=>console.warn('Bruiser veil prewarm',e)).finally(()=>{
        group.remove(mesh);schedule();
      });
    };
    function schedule(){
      if(!meshes.length)return;
      if(typeof requestIdleCallback==='function')requestIdleCallback(next,{timeout:650});
      else setTimeout(next,42);
    }
    schedule();
  }

  scene.background=new T.Color(0x72cfff);
  const trail=wetTrail(scene);
  const parkAir=new T.Fog(0x9ee4ff,54,156),air=new T.Fog(0x9ee4ff,16,100),submerged=new T.Fog(0x0884b0,.2,15.2);
  // Built-in fog runs after output encoding. Use the dome's display RGB,
  // without its sun or halo. The dedicated linear range selects outdoor air
  // without new program variants, per-material callbacks or extra passes.
  const outdoorAir=new T.Fog(0x9ee4ff,62,165);
  const skyBlue='mix(vec3(.76,.95,1.),vec3(.045,.49,.98),smoothstep(-.085,.35,d.y))';
  const chunks=T.ShaderChunk;
  if(!chunks.fog_vertex.includes('vParkRay')){
    for(const key of ['fog_pars_vertex','fog_pars_fragment'])
      chunks[key]+=`
#if defined(USE_FOG) && !defined(FOG_EXP2)
        varying vec3 vParkRay;
      #endif
`;
    chunks.fog_vertex+=`
#if defined(USE_FOG) && !defined(FOG_EXP2)
      vParkRay=mvPosition.xyz*mat3(viewMatrix);
    #endif
`;
    const mixFog='gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );';
    chunks.fog_fragment=chunks.fog_fragment.replace(mixFog,`
      #ifndef FOG_EXP2
        if(fogNear==${outdoorAir.near}.0 && fogFar==${outdoorAir.far}.0){
          float rangeToEye=length(vParkRay);
          if(rangeToEye>fogNear){
            vec3 d=vParkRay/rangeToEye;
            float veil=smoothstep(fogNear,fogFar,rangeToEye)*mix(.83,.60,smoothstep(.01,.27,d.y));
            gl_FragColor.rgb=mix(gl_FragColor.rgb,${skyBlue},veil);
          }
        }else
      #endif
      { ${mixFog} }`);
  }
  const drawSky=splashSky(scene,renderer,skyBlue,game.sentryMaps.find(map=>map.greybox)?.origin??0);
  // Leave an opening below the pool so deep dives never cross the ocean mesh.
  const outline=new T.Shape();
  outline.moveTo(-155,-110);outline.lineTo(-155,210);outline.lineTo(155,210);outline.lineTo(155,-110);
  const hole=new T.Path();
  hole.moveTo(-5,26);hole.lineTo(5,26);hole.lineTo(5,40);hole.lineTo(-5,40);
  outline.holes.push(hole);
  const sea=part(scene,new T.ShapeGeometry(outline),0x07aece,0,-5.7,0);
  sea.rotation.x=-Math.PI/2;sea.castShadow=false;
  const plaza=game.sentryMaps.find(map=>map.greybox);
  const shadowQuery=new URLSearchParams(location.search);
  const waveShadowTest=shadowQuery.get('dev')==='1'&&shadowQuery.get('shadowzone')==='wave'&&shadowQuery.get('shadows')==='pilot';
  const daylight=lightPark(scene,renderer,plaza&&new T.Vector3(plaza.origin+(waveShadowTest?69.2:15.5),waveShadowTest?20.1:8,waveShadowTest?-3:-17),lightingTrial),tide={value:0};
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
  // Actor presentation rigs are not the collision/AI model. A hidden rig is
  // not submitted by the renderer or shadows; when visible its ordinary
  // world update runs in full. Defeat capture explicitly calls updateWorldMatrix.
  function sleepHiddenPatrol(root){
    if(root)root.updateMatrixWorld=function(force){if(this.visible&&this.parent?.visible!==false)T.Group.prototype.updateMatrixWorld.call(this,force)};
    return root;
  }
  // Stable per roster slot/actor: no random changes with retries or mounts.
  function enemyPaint(e,i){const key=String(e.id??e.roster?.id??('actor-'+i));let h=2166136261;for(const c of key)h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)%10<4?'forest':'purple'}
  // Persistent bay slots change model only when a new crew actually deploys.
  function bayRig(parent,paint){
    const rigs=new Map();let current,fx;
    const animate=(e,t)=>{
      if(e.escortGun?.active&&!fx)fx=throwerEffects(parent,e.escortGun);
      fx?.(t);
      if(!e.kind)return;
      if(current?.kind!==e.kind){
        if(current)current.group.visible=false;
        current=rigs.get(e.kind);
        if(!current){
          const group=sleepHiddenPatrol(new T.Group());parent.add(group);
          current={kind:e.kind,group,animate:e.kind==='thrower'?throwerPatrol(group):patrol(group,e.kind==='basic'&&e.roster?undefined:e.kind,true,undefined,true,paint,true)};
          sleepHiddenPatrol(group.children[0]);
          rigs.set(e.kind,current);
        }
        current.group.visible=true;
      }
      current.animate(e,t);
    };
    animate.breakRoot=()=>current?.group.children[0];
    return animate;
  }
  const hallFrustum=new T.Frustum(),hallMatrix=new T.Matrix4();
  const hallBot=new T.Sphere(new T.Vector3(),2),hallLook=new T.Vector3();
  const patrols=actors.map((e,i)=>{
    const parent=enemyParents[i];
    const paint=enemyPaint(e,i);
    if(e.escort||e.roster||e.escortGun)return bayRig(parent,paint);
    const slot=parent.children.length;
    const animate=e.kind==='thrower'?throwerPatrol(parent):patrol(parent,e.kind,e.starter,
      e===canyonPreview?'canyon':costumedPatrols.has(e)?'splash':undefined,true,paint,true);
    const root=sleepHiddenPatrol(parent.children[slot]);
    animate.breakRoot=()=>root;return animate;
  });
  // Palm River arrivals: load the springs, stretch off the mark, turn about the body, squash on touch-down.
  function leapPose(root,e){
    if(!root)return;
    const {phase,t,roll}=e.leap,u=e.entrance.progress(e),bell=x=>Math.sin(Math.PI*Math.max(0,Math.min(1,x)));
    let pitch=0,squash=0;
    if(e.kind==='flyer')pitch=.42*bell(u*1.1);
    else if(phase==='run')pitch=.12;
    else if(phase==='crouch')squash=.3*bell(t/.3);
    else if(phase==='air'){
      const k=Math.max(0,Math.min(1,(u-.14)/.68));
      pitch=e.ambush.tumble?k*k*(3-2*k)*Math.PI*2*e.ambush.tumble:.22*bell((u-.5)*2)-.3*bell(u*1.6);
      squash=-.14*bell(u*5);
    }else squash=.36*bell(t/.3);
    const middle=.45,c=Math.cos(pitch),s=Math.sin(pitch);
    root.rotation.set(pitch,e.heading,roll||0,'YXZ');
    root.position.y+=middle*(1-c);
    root.position.x-=middle*s*Math.sin(e.heading);root.position.z-=middle*s*Math.cos(e.heading);
    root.scale.x*=1+squash*.5;root.scale.z*=1+squash*.5;root.scale.y*=1-squash;
  }
  const pads=new Map();
  function landingPad(e){
    let ring=pads.get(e);
    if(!e.entering||e.dead||e.leap&&e.leap.phase!=='air'){if(ring)ring.visible=false;return}
    if(!ring){
      ring=new T.Mesh(new T.RingGeometry(.79,.91,32),new T.MeshBasicMaterial({color:0xff6213,side:T.DoubleSide}));
      ring.rotation.x=-Math.PI/2;scene.add(ring);pads.set(e,ring);
      const centre=new T.Mesh(new T.RingGeometry(.25,.32,24),new T.MeshBasicMaterial({color:0xffec82}));
      centre.position.z=.01;ring.add(centre);
    }
    // A deck jumper marks the floor it is heading for, not the point below it.
    const at=e.landing;
    ring.visible=true;ring.position.set(at?.x??e.x,(at?.y??e.home.h)+.065,at?.z??e.z);
    const u=e.entrance.progress(e);ring.scale.setScalar(1.35-.52*u+.06*Math.sin(at?19*u:24*e.dropAge));
  }
  const breaks=enemyBreaks(scene);
  const throwerFx=throwerEffects(scene,game.throwerStation);
  const bossFx=bossEffects(scene,game.bossStation);
  const court=layers.find(l=>l.map.greybox);
  const carriers=(court?.map.canopy.outlets||[]).map(o=>({o,camera,
    mouth:new T.Vector3(o.pipeX??o.x,o===court.map.canopy.culvert?o.y+o.r:24.05,o.pipeZ??o.z)}));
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
      c.fx?.(t,cut?.o===c.o?cut:null,c);
    }
  }
  const finishAsset=parkFinishes(renderer,lightingTrial);
  const chaseFx=chaseEffects(scene,game.chaseStation,finishAsset.visor);
  setEnemyLight(finishAsset.visor);
  setFaceGloss(finishAsset.visor);
  guestLighting(finishAsset.visor);
  const jet=pulseEffects(scene),recover=patrolRecovery();
  const death=deathView(camera,game);
  let dial;
  let actorRig,cut;
  const canyonBoard=(board,art,show)=>cut=canyonController(board,()=>canyonSet(scene,game.demo,actorRig,renderer,art),show);
  const pose=robot(scene,(rig,animate)=>{
    actorRig=rig;
    const solve=death.pose(rig,finalePose(rig,jet.bind(rig,animate),()=>shell.canyon.entrance));
    // Private ascent can pose the throwing arm before the skin follows it.
    return playerArt(rig,(p,s,smooth)=>{
      const frame=solve(p,s,smooth);
      if(game.demo?.summitAscent)layoutStage?.ascent?.poseThrow(rig);
      if(s.mineGrip){
        const k=s.mineGrip;
        rig.body.rotation.x+=.21*k;
        for(const {arm,elbow,side} of rig.limbs){
          arm.rotation.x+=(-1.11-arm.rotation.x)*k;
          arm.rotation.z+=(side*.82-arm.rotation.z)*k;
          elbow.rotation.x+=(-.47-elbow.rotation.x)*k;
        }
        if(s.mineMotion)haul(rig,s);
      }
      s.minePose?.(rig);
      if(s.canyonCut)cut.actors.pose(s.canyonCut);
      return frame;
    },asset=>{
      finishAsset(asset);
      // Optional art. Reuse the finished helmet and its existing probe.
      if(renderer.capabilities.isWebGL2&&shadowQuery.get('health')!=='svg')
        import('./health-dial.js?v=0.1434.0-dev&dial=4&rideHealth=1').then(({healthDial})=>{
          dial=healthDial(renderer,scene,asset,!!lightingTrialOptions?.tone);
        }).catch(error=>console.warn('Keeping SVG health',error));
    });
  });
  // The old practice course is physically separate from Splash Heights.
  // Keep it available for legacy checkpoints, not drawing/animating in greybox.
  const practiceScenery=new T.Group();practiceScenery.name='Legacy practice scenery';scene.add(practiceScenery);
  // Do not allocate the separate course unless that mode is actually visited.
  let course=null;
  const coin=createToken(false,false);
  const animateTokens=collectibles(scene,game.pickups,coin),pool=water(scene,game.pool),particles=effects(scene,game,enemyParents,coin,court?.map);
  const ride=rideCourse(scene,game.ride),wavePool=water(scene,game.ride.lagoon),attack=moveTrails(scene,spinTrail);
  const marker=part(scene,new T.RingGeometry(.19,.244,32),
    new T.MeshBasicMaterial({color:0x025578,transparent:true,opacity:.57,depthWrite:false}));
  marker.rotation.x=-Math.PI/2;marker.castShadow=false;
  const normalFar=camera.far;
  // Entire formation (4 m), seated rigs/tubes and extra edge clearance.
  const riverFrustum=new T.Frustum(),riverMatrix=new T.Matrix4(),riverGroup=new T.Sphere(new T.Vector3(),8);
  function outsideRiverView(x,y,z){
    riverGroup.center.set(x,y,z);
    return !riverFrustum.intersectsSphere(riverGroup);
  }
  let normalFov=camera.fov,bankRise=0;
  function resize(w,h){
    dial?.invalidate();
    renderer.setPixelRatio(perf.pr??Math.min(devicePixelRatio,1.5));
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    normalFov=camera.fov=2*Math.atan(.5*h/Math.min(h*.94,w*1.14))*180/Math.PI;
    camera.setViewOffset(w,h,0,-.07*h,w,h);
    camera.updateProjectionMatrix();
  }
  const thrust=propulsion(scene),stage=finaleStage(scene,camera,renderer);
  let diveBlend=0;
  let repair,world,shell;
  let rideCamera=null;
  const lastRider=new T.Vector3();
  const fromEye=new T.Vector3(),fromRotation=new T.Quaternion();
  const model=scene.getObjectByName('Joelbot');
  let entryPaint=null,entryPaintOwner=null;
  let street;
  function drawAdmission(s,foot){
    street??=arrivalSet(scene,s.admission.spawn);
    const {root,floor}=street,position=model.position.clone(),yaw=model.rotation.y;
    try{
      root.visible=true;
      street.frame(s.admission,camera,model);
      scene.fog=outdoorAir;scene.background.set(0x72cfff);
      drawSky(camera,s.time,true,true);
      lightingTrial?.update('splash',s.elapsed,s.resetId);
      daylight(model.position,s);
      const {x,y,z}=model.position;
      shade(x,y,z,floor);
      if(foot)globalThis.joelAudio?.step(foot,-player.vx,floor,player,s.outfit?.feet,0);
      renderer.render(scene,camera);
    }finally{
      root.visible=street.booth.visible=false;
      model.position.copy(position);model.rotation.y=yaw;
    }
  }
  let zoomAge=1,ladderOrbit=0;
  let greeting=0,host=null,sideView=1;
  let releaseYaw=null,biasYaw=0,focus=0,channelBoom=false;

  // Fraction of the full camera boom in use while roaming a land, and where the aim was last frame.
  const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
  // Limit the shot to the painted bay between the jambs. A wider exit
  // margin keeps small movements at the threshold from flipping views.
  let inNook=false,nookTime=0,nookReset=-1,nookActive=false;
  const nookTarget=new T.Vector3();
  function nookFrame(s,follow,aim){
    const d=game.demo;
    if(!follow||!s.health||d.bruiser?.pending||s.ladderY!=null){
      inNook=false;nookTime=0;return;
    }
    const bay=d.staff.nook,dx=player.x-bay.x,dz=player.z-bay.z;
    const margin=inNook?.78:0;
    inNook=Math.abs(dx)<5.48+margin&&dz<5.92+margin&&dz> -6.02-margin&&
      player.y>=7.6&&player.y<14.1+margin;
    if(!inNook&&!nookTime)return;
    const dt=Math.min(.05,s.elapsed);
    const sweep=Math.abs(wrap(s.angle-.25));
    nookTime=T.MathUtils.clamp(nookTime+dt*(inNook?1/(.74+.46*smooth((sweep-1.4)/1.7)):-1/.6),0,1);
    if(!nookTime)return;
    nookActive=true;
    const u=smooth(nookTime),narrow=smooth((1.55-camera.aspect)/1.03);
    // Look across the cable from the reel side, just below the canopy.
    // Keep the right half of the moving grille on the left of the shot.
    const x=bay.x+2.02+.17*narrow,y=10.94+.46*narrow,z=bay.z+16.58;
    nookTarget.set(bay.x-1.64+.17*narrow,10.04-.09*narrow,bay.z+2);
    const yaw=Math.atan2(x-nookTarget.x,z-nookTarget.z);
    const h=Math.hypot(x-nookTarget.x,z-nookTarget.z);
    const lens=2*Math.atan(Math.max(.345,(.78-.07*narrow)/camera.aspect))*180/Math.PI;
    const eye=camera.position;
    // Orbit around a moving pivot. A straight crossfade from a reverse
    // approach would pass through Joelbot. Turn before moving the pivot.
    const turn=smooth(nookTime*1.27);
    const bearing=s.angle+wrap(yaw-s.angle)*turn;
    const pan=smooth((nookTime-.21)/.79);
    // Tighten the orbit through a backwards entry before it meets a jamb.
    const tuck=.38*smooth((sweep-1.4)/1.7)*Math.sin(Math.PI*turn);
    const radius=T.MathUtils.lerp(Math.hypot(eye.x-s.cx,eye.z-s.cz),h,pan)*(1-tuck);
    aim.lerp(nookTarget,pan);
    eye.set(T.MathUtils.lerp(s.cx,nookTarget.x,pan)+Math.sin(bearing)*radius,
      T.MathUtils.lerp(eye.y,y,u),T.MathUtils.lerp(s.cz,nookTarget.z,pan)+Math.cos(bearing)*radius);
    return {pan,bearing,fov:T.MathUtils.lerp(normalFov,lens,u)};
  }

  // palm-nook.js draws this lean-to without a gameplay collider. Anticipate
  // its front edge when backing the lens into the bay at a steep pitch.
  // Only retract the camera. Leave the character and the map untouched.
  function eaveLimit(bay,aim,eye,pad){
    if(aim.y>13.7||eye.y<13.35||eye.y<=aim.y||
       Math.abs(aim.x-bay.x)>7.7||aim.z<bay.z-6||aim.z>bay.z+19)return 1;
    const clear=Math.max(0,13.57-pad-aim.y)/(eye.y-aim.y);
    if(clear>=1)return 1;
    const lip=bay.z+6.55+pad;
    const depth=lip-Math.min(T.MathUtils.lerp(aim.z,eye.z,clear),eye.z);
    if(depth< -2)return 1;
    const reach=smooth((depth+2)/2)*smooth((7.7-Math.abs(aim.x-bay.x))/1.8);
    return 1-reach*(1-clear);
  }
  let boom=1,restoreSpeed=0;const lastAim=new T.Vector3();
  let waveWidth=0;
  const helmetBox=new T.Box3(),headMeshes=new Set();
  let helmetNode=null,helmetAsset=null;
  const findHelmet=()=>{const asset=model.getObjectByName("Joelbot asset")??model;if(asset!==helmetAsset||!helmetNode){helmetAsset=asset;helmetNode=asset.getObjectByName("Helmet");if(!helmetNode)asset.traverse(o=>{if(o.userData.name==="Helmet")helmetNode=o});headMeshes.clear();helmetNode?.traverse(o=>{if(o.isMesh)headMeshes.add(o)})}return helmetNode};
  let predictedLimit=1,pilotOrbit=null,pilotPitch=null,holdOut=0,pilotReset=-1,towerBlend=0,towerReset=-1,wardenRoofZoom=0,wheelArt=null,wheelHidden=false;const forecastEye=new T.Vector3(),forecastAim=new T.Vector3();
  // Local colour cutaway on specified meshes,
  // only within the short sightline between the lens and Joelbot. No
  // object is removed from collision, shadow or the surrounding scenery.
  const clipState=()=>({on:{value:0},eye:{value:new T.Vector3()},at:{value:new T.Vector3()}});
  const towerClip=clipState(),wardenClip=clipState(),gantryClip=clipState(),clippedMeshes=new WeakSet();
  const sluiceClip=clipState(),valveClip=clipState(),sluiceParts=[];
  const tutorialPlantClip=clipState();
  const reliefClip=clipState(),reliefStop={value:new T.Vector4()};
  let reliefMaterials;
  function reliefForeground(track){
    // The lower stop is in the park shell (or its spatial cells), with a
    // separate plated skin. Warm private colour variants on gallery entry.
    // Never change either shared material, the shadow pass or the well deck.
    if(!reliefMaterials){
      reliefMaterials=new Map();
      const core=scene.getObjectByName('Sandstone · Basin Plaza rock banking and wave toes');
      const skin=scene.getObjectByName('Filter Works · jump room wall lining');
      if(!core?.isMesh||!skin?.isMesh)return false;
      const parts=[new T.Mesh(core.geometry,core.material),new T.Mesh(skin.geometry,skin.material)];
      sightlineClip(true,reliefClip,parts);
      reliefMaterials.set(core.material,parts[0].material);
      reliefMaterials.set(skin.material,parts[1].material);
      warmGhost(parts);
    }
    const stop=track.kickPlate,x=player.x-stop.x,z=player.z-stop.z,eye=stop.z-camera.position.z;
    // Ease across the underside on descent. The pier lip, impact and
    // return on the well side of the stop all use the original materials.
    if(!reliefMaterials.size||player.y<=17.5||player.y>=24.5||Math.abs(x)>=3||z<=.35||z>=4.5||eye<=.35)return false;
    // Skip even the draw hook while the entire sightline clears the
    // plated west corner, including the outer feather of the cut.
    const dx=player.x-camera.position.x,dz=player.z-camera.position.z;
    if(dx>0&&dx*(z-.36)-dz*(x+2.34)>.63*Math.hypot(dx,dz))return false;
    const amount=smooth((24.5-player.y)/2)*smooth((player.y-17.5)/1.5)*
      smooth((3-Math.abs(x))/.9)*smooth((z-.35)/.65)*smooth(4.5-z)*smooth(eye-.35);
    reliefStop.value.set(stop.x,stop.h-stop.thickness,stop.z,amount);
    reliefClip.eye.value.copy(camera.position);
    reliefClip.at.value.set(player.x,player.y+.77,player.z);
    return true;
  }
  const sluiceShell=['Sun Wheel skyline foliage','Summit climb · fixed parts','Summit climb paving'];
  function sluiceForeground(){
    // Both pontoons use the same batch names. The climb shell and wheel
    // planting load independently, so keep looking only for missing parts.
    if(!sluiceParts.length){
      scene.getObjectByName('Summit Warden ascent pilot')?.traverse(o=>{
        if(o.name==='Timber grid and twin hulls'||o.name==='Captured guide rollers'||o.name==='Sluice plant')sluiceParts.push(o);
      });
    }
    for(let i=sluiceShell.length-1;i>=0;i--){
      const mesh=scene.getObjectByName(sluiceShell[i]);
      if(mesh){sluiceParts.push(mesh);sluiceShell.splice(i,1)}
    }
    return sluiceParts;
  }
  function sightlineClip(active,palmClip,parts){
    palmClip.on.value=active?1:0;if(!active)return;
    palmClip.eye.value.copy(camera.position);palmClip.at.value.set(player.x,player.y+.77,player.z);
    // The builder tracks the switchback swap. Avoid four scene walks per active frame.
    if(palmClip===towerClip)parts=shell?.palmTowerParts?.();
    const names=["Palm switchback fitted kit","Palm tower frame","Palm tower fallback panels","Palm station rail and roof"];
    for(const part of parts??names)(parts?part:scene.getObjectByName(part))?.traverse(o=>{
      if(!o.isMesh||o.isInstancedMesh||clippedMeshes.has(o))return;
      clippedMeshes.add(o);
      function material(source){
        if(!source?.isMaterial)return source;
        const m=source.clone(),hook=source.onBeforeCompile,key=source.customProgramCacheKey();
        // The large pressure galleries share one batch. Cut only the
        // lens-side section crossing the player, keeping the tread under
        // foot and the facing wall on the far side of the slot intact.
        if(palmClip===gantryClip)m.defines={...source.defines,JB_GANTRY:1};
        if(palmClip===valveClip)m.defines={...source.defines,JB_VALVE:1};
        if(palmClip===sluiceClip)m.defines={...m.defines,JB_SLUICE:1};
        if(palmClip===reliefClip)m.defines={...source.defines,JB_RELIEF:1};
        m.onBeforeCompile=function(shader,renderer){
          hook?.call(this,shader,renderer);
          if(!shader.vertexShader.includes("#include <project_vertex>")||!shader.fragmentShader.includes("#include <clipping_planes_fragment>"))return;
          shader.uniforms.jbPalmOn=palmClip.on;shader.uniforms.jbPalmEye=palmClip.eye;shader.uniforms.jbPalmAt=palmClip.at;
          if(palmClip===reliefClip){
            shader.uniforms.jbStop=reliefStop;
            shader.fragmentShader="uniform vec4 jbStop;\n"+shader.fragmentShader;
          }
          shader.vertexShader="varying vec3 jbPalmWorld;\n"+shader.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\n jbPalmWorld=(modelMatrix*vec4(transformed,1.0)).xyz;");
          shader.fragmentShader="uniform float jbPalmOn; uniform vec3 jbPalmEye; uniform vec3 jbPalmAt; varying vec3 jbPalmWorld;\n"+shader.fragmentShader.replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
            if(jbPalmOn>0.5){
              vec3 ray=jbPalmAt-jbPalmEye, rel=jbPalmWorld-jbPalmEye;
              float t=dot(rel,ray)/max(dot(ray,ray),0.0001);
              #ifdef JB_RELIEF
              // Project the same boot-to-helmet capsule onto both layers
              // of the stop. Leave its upper kick face and every other bay.
              vec3 local=jbPalmWorld-jbStop.xyz;
              if(abs(local.x)<2.34&&abs(local.z)<0.36&&jbPalmWorld.y>=20.44&&local.y<0.0){
                float u=dot(rel.xz,ray.xz)/max(dot(ray.xz,ray.xz),0.0001);
                if(u>0.0&&u<1.0){
                  vec3 d=rel-ray*u;
                  d.y=max(0.0,abs(d.y)-0.49*u);
                  float cut=jbStop.w*(1.0-smoothstep(0.43*u,0.63*u,length(d)));
                  if(fract(dot(floor(gl_FragCoord.xy),vec2(0.7548777,0.5698403)))<cut)discard;
                }
              }
              #elif defined(JB_SLUICE)
              // Only between the eye and swimmer. Leave the far hull,
              // the rest of the ladder and the water itself untouched.
              float radius=length(rel-ray*t);
              float depth=(1.0-t)*length(ray);
              float cut=smoothstep(0.0,0.16,depth)*(1.0-smoothstep(0.77,1.23,radius));
              if(t>=0.0&&fract(dot(floor(gl_FragCoord.xy),vec2(0.7548777,0.5698403)))<cut)discard;
              #elif defined(JB_GANTRY) || defined(JB_VALVE)
              vec3 offset=jbPalmWorld-jbPalmAt;
              float depth=-dot(offset.xz,ray.xz)/max(length(ray.xz),0.001);
              float radius=length(rel-ray*clamp(t,0.0,1.0));
              #ifdef JB_VALVE
              // At a flush side contact even the lower spokes can be
              // closer than the boots. Keep the far side of the wheel.
              float cut=smoothstep(0.0,0.04,depth)*(1.0-smoothstep(0.56,0.86,radius));
              cut*=1.0-smoothstep(2.4,3.3,length(offset.xz));
              #else
              float cut=smoothstep(0.0,0.22,depth)*smoothstep(-0.76,-0.57,offset.y);
              #ifdef JB_SIGHT_SEAL
              // Leave the two fine gasket edges, except over Joelbot.
              cut*=1.0-smoothstep(0.34,0.59,radius);
              #else
              cut*=1.0-smoothstep(1.35,2.18,radius);
              #endif
              #endif
              if(fract(dot(floor(gl_FragCoord.xy),vec2(0.7548777,0.5698403)))<cut)discard;
              #else
              if(t>=-0.12&&t<0.98){
                float radius=length(rel-ray*clamp(t,0.0,1.0));
                float nearLens=1.0-smoothstep(0.0,0.24,t);
                float keep=smoothstep(0.54+nearLens*0.22,0.84+nearLens*0.22,radius);
                float grain=fract(dot(floor(gl_FragCoord.xy),vec2(0.7548777,0.5698403)));
                if(grain>=keep)discard;
              }
              #endif
            }`);
        };
        m.customProgramCacheKey=()=>key+"|palm-local-cut2";
        return m;
      }
      o.material=Array.isArray(o.material)?o.material.map(material):material(o.material);
    });
  }
  // Fade only the independent entrance header in the primary colour pass.
  // Supports, collisions and the original shadow remain in place. A cheap
  // segment-vs-box test only runs near the actual sign, outside authored shots.
  const entryFade={value:0},entryBounds=new T.Box3(),entryRay=new T.Ray(),entryPoint=new T.Vector3(),entryHit=new T.Vector3();
  let entryHeader=null,entryArtRevision=-1;
  function entranceClip(allowed,s){
    if(!entryHeader&&shell)entryHeader=scene.getObjectByName('Splash Heights entrance sign header');
    const revision=entryHeader?.userData.entranceArtRevision??0;
    if(entryHeader&&revision!==entryArtRevision){
      entryArtRevision=revision;
      const visibleHeader=entryHeader.getObjectByName('Splash Heights entrance sign authored')??entryHeader.getObjectByName('Splash Heights entrance sign fallback')??entryHeader;
      entryBounds.setFromObject(visibleHeader,true).expandByScalar(.16);
      visibleHeader.traverseVisible(o=>{if(!o.isMesh)return;
          const clone=source=>{const m=source.clone(),hook=source.onBeforeCompile,key=source.customProgramCacheKey();
            m.onBeforeCompile=function(shader,renderer){hook?.call(this,shader,renderer);if(!shader.fragmentShader.includes('#include <clipping_planes_fragment>'))return;
              shader.uniforms.jbEntryFade=entryFade;
              shader.fragmentShader='uniform float jbEntryFade;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
                if(jbEntryFade>0.001){float grain=fract(dot(floor(gl_FragCoord.xy),vec2(0.7548777,0.5698403)));if(grain<jbEntryFade)discard; }`);
            };
            m.customProgramCacheKey=()=>key+'|entry-sign-cut1';return m;
          };
          o.material=Array.isArray(o.material)?o.material.map(clone):clone(o.material);
        });
    }
    if(!allowed||!entryHeader){entryFade.value=0;return}
    const near=Math.abs(player.x-(game.demo.origin??0))<12&&Math.abs(player.z-54.5)<9;
    let occludes=false;
    if(near){
      entryRay.origin.copy(camera.position);
      for(const h of [.5,1.05]){
        entryPoint.set(player.x,player.y+h,player.z);entryRay.direction.copy(entryPoint).sub(entryRay.origin);const len=entryRay.direction.length();
        if(len>.001){entryRay.direction.multiplyScalar(1/len);if(entryBounds.containsPoint(entryRay.origin)||entryRay.intersectBox(entryBounds,entryHit)&&entryHit.distanceTo(entryRay.origin)<len-.1){occludes=true;break}}
      }
    }
    const target=occludes?1:0;
    entryFade.value+=(target-entryFade.value)*(1-Math.exp(-Math.min(.05,Math.max(0,s.elapsed))*(occludes?28:12)));
    if(!target&&entryFade.value<.002)entryFade.value=0;else if(target&&entryFade.value>.998)entryFade.value=1;
  }
  let updateBowlLab,updateAudioLab;const labAir=new T.Fog(0xd8eef2,70,170);
  const beforeKick=new T.Vector3();
  const underground=mineView(scene,renderer,camera,model,pose,smooth,s=>{
    // The park is still visible as the chase takes over. Retire the
    // airborne floor ring and contact patch left by the last walking pose.
    marker.visible=false;shade(0,0,0,null);
    drawSky(camera,s.time,true,true);tide.value=s.time;
    shell?.chooseSpatial?.(camera,renderer);
  });
  let drawn=null;
  const overhead=overheadWater(scene);
  function draw(s,hubStamp,parkMark){
    // Draw the opening composition live before the timed picture takes over.
    if(cut?.preroll)s.canyonCut=cut.preroll;
    drawn=s;
    if(underground(game.demo,player,s,normalFov,dial))return;
    // Only compatible rain poncho outfits ask. Last frame's water is what he is standing in.
    s.overheadWater=s.outfit?.torso===6&&(s.outfit.head===0||s.outfit.head===5)?overhead(game.demo,player,s):'';
    if(game.bowlLab?.active)updateBowlLab??=bowlLabView(scene,game.bowlLab);
    updateBowlLab?.(s.elapsed,s.hideSlides);
    if(game.audioLab)updateAudioLab??=game.audioLab.view(scene);
    updateAudioLab?.(!!game.audioLab,s.elapsed);
    if(game.demo?.greybox&&!shell)shell=greyboxView(scene,game.demo,player,water,finishAsset,warmGhost);
    if(game.demo?.summitLayout?.wide&&!layoutStage){
      layoutStage={};
      import('./summit-climb-wide-view.js?v=0.1731.0-dev').then(m=>Object.assign(layoutStage,m.summitLayoutView(scene,game.demo))).catch(e=>console.error('Summit layout view',e));
      if(game.demo.summitAscent)import('./summit-ascent-wide-view.js?v=0.1731.0-dev').then(m=>{layoutStage.ascent=m.summitAscentView(scene,game.demo.summitAscent)}).catch(e=>console.error('Summit ascent view',e));
    }
    hubStamp?.(0);
    if(game.demo?.greybox)layoutStage?.ascent?.update(s.elapsed);
    hubStamp?.(1);
    if(game.demo?.land&&!game.demo.greybox&&!world)world=landView(scene,game.demo,player,game.blocksCamera,water);
    if(game.demo?.active&&!game.demo.land&&!repair)repair=slideParkView(scene,game.demo,player,game.blocksCamera);

    practiceScenery.visible=!game.demo?.greybox;
    if(practiceScenery.visible)course??=buildPracticePark(practiceScenery,game,tide);
    const {cx,cy,cz,angle}=s;
    let nook=null,splash=null,splashPad=0,nearHideEligible=false,breaker=0,wardenParts,sluice=false;
    const wardenCinema=game.demo?.summitAscent?.cinematic?.active&&!s.free?game.demo.summitAscent.cinematic:null;
    nookActive=false;
    if(nookReset!==s.resetId||(!s.free&&(!game.demo?.greybox||game.demo.sliding||s.fitAmount))){
      nookReset=s.resetId;inNook=false;nookTime=0;
    }
    const arrival=game.demo?.arrival||0;
    const reveal=Math.min(1,(4-arrival)*1.65,arrival*.95);
    // The wide Warden arena uses the maximum normal follow distance during combat,
    // without changing the saved slider or the subsequent cinematic/slide framing.
    const summit=game.demo?.summitAscent;
    const roofFight=!!(game.demo?.summitLayout?.wide&&summit?.rooftop?.arrived&&!summit.cleared&&!wardenCinema&&!game.demo.sliding&&!s.free&&s.health>0&&player.y>summit.boss.y-1);
    // Trade the stair's long orbit for the roof distance over the last
    // treads. The shutters then close in the same continuous follow shot.
    const finalFlight=game.demo?.summitLayout?.wide&&summit?.cannons[2].flight;
    const crest=finalFlight&&!finalFlight.broken&&!summit.rooftop.arrived&&!summit.cleared&&!s.wardenManual?
      smooth((player.y-finalFlight.h+3.6)/3.6)*smooth((finalFlight.z1+6-player.z)/5)*
      smooth((finalFlight.w/2+1-Math.abs(player.x-finalFlight.x))/1.2):0;
    if(wardenCinema||game.demo?.sliding||s.free||!s.health)wardenRoofZoom=0;
    else wardenRoofZoom+=((roofFight?1:crest)-wardenRoofZoom)*(1-Math.exp(-8*Math.min(.05,s.elapsed)));
    if(!roofFight&&wardenRoofZoom<.001)wardenRoofZoom=0;
    const normalR=T.MathUtils.lerp(s.cameraDistance,13,wardenRoofZoom)+reveal*6;
    let followFov=normalFov;
    // Palm launch tower has five narrow flights and a different collision
    // footprint from the hillside ramp. Blend in a close orbit only here.
    const towerPark=game.demo,tx=player.x-(towerPark?.origin??0),tz=player.z;
    const towerWanted=cameraSmoothMode()&&towerPark?.greybox&&!s.free&&!s.fitAmount&&!s.pipeAge&&!s.flume&&!s.soaring&&!towerPark.sliding&&!towerPark.transit&&!towerPark.opening&&!towerPark.works?.shot&&
      player.y>11.5&&player.y<30.3&&tx>-148&&tx<-126&&tz>-3.7&&tz<14.2;
    const towerTarget=towerWanted?smooth((tx+148)/1.7)*smooth((-126-tx)/1.7)*smooth((tz+3.7)/1.1)*smooth((14.2-tz)/1.2):0;
    if(!cameraSmoothMode())towerBlend=0;
    else if(towerReset!==s.resetId){towerReset=s.resetId;towerBlend=towerTarget}
    else towerBlend+=(towerTarget-towerBlend)*(1-Math.exp(-Math.min(.05,s.elapsed)*8));
    if(!towerWanted&&towerBlend<.001)towerBlend=0;
    const tower=!!(towerWanted&&towerBlend>.1);
    let r=T.MathUtils.lerp(normalR,Math.min(normalR,6.0),towerBlend);
    // Bring the normal orbit through the doorway with the player, keeping
    // manual look, movement axes, wall tests and the near-helmet cutaway.
    const house=game.demo?.club;
    if(house?.buried&&house.clear&&!s.free){
      const v=house.front-house.V(player),u=Math.abs(house.U(player)-house.bath.u);
      const approach=smooth((3.6-v)/5.2)*smooth((4.1-u)/1.4);
      r=T.MathUtils.lerp(r,Math.min(r,3.04),approach);
    }
    air.far=game.demo?.land?164:100;
    // Dip the camera with the swimmer while keeping the user's orbit setting.
    const waterBody=game.demo?.waterAt?.(player);
    const level=waterBody?.surface??0;
    const diving=s.flight==='submerged'?smooth((level-player.y-.55)/1.52):0;
    diveBlend+=(diving-diveBlend)*(1-Math.exp(-13*s.elapsed));
    if(!Number.isFinite(diveBlend))diveBlend=0;  // v0.415: never keep a NaN from a bad frame
    const regularPitch=s.pitch+(Math.min(.055,s.pitch)-s.pitch)*diveBlend;
    // Keep the normal player-controlled vertical orbit; the safe boom and local foreground cutaway handle obstruction.
    let pitch=regularPitch;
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
    // Look along the long axis of the Works hatch as the camera passes
    // the collar. Keep the existing side view farther down the ladder.
    const collar=s.ladderY==null?0:smooth((s.ladderY-13)/3);
    // Keep the sluice lip animation in the player's own orbit.
    const side=(s.ladderY!=null&&!s.sluiceLadder)||nearFoot?-(1.93+.91*collar)*smooth((Math.sin(angle)+.12)/1.12):0;
    ladderOrbit+=(side-ladderOrbit)*(1-Math.exp(-(side?9:3.6)*Math.min(.05,s.elapsed)));
    if(!side&&Math.abs(ladderOrbit)<.001)ladderOrbit=0;
    if(!Number.isFinite(ladderOrbit))ladderOrbit=0;
    // Only the collision-tested boom receives this offset. Steering stays in
    // the player's chosen frame. Unwrap near the antipode before smoothing.
    const scrub=game.demo?.active&&game.demo.bruiser,dtLook=Math.min(.05,s.elapsed);
    const climb=scrub?.phase==='climb';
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
    // Take vertical ownership during the reveal without changing the player’s stored look pitch.
    pitch=T.MathUtils.lerp(regularPitch,.13,focus);
    // Open the view down onto the takeoffs after the reader has let go.
    if(game.demo?.active&&game.demo.tutorial&&!s.free&&!s.admission){
      pitch+=Math.max(0,.34-pitch)*game.demo.tutorial.overlook(player)*smooth((pitch+.25)/.32);
    }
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
        // Seen, not simulated: slope, turn and the back thruster's burn.
        const cue=s.rideCue=rideCue(d,run.s,run.v),grip=rideGrip(run);
        cue.brace*=grip;
        s.rideSlope=cue.slope;s.rideBoost=cue.boost*=grip;
      }
    }
    let inBore=false;
    const own=riding?.view?.();
    if(own){
      // The mounted bowl supplies a follow camera in its own frame.
      camera.position.set(own.ex,own.ey,own.ez);camera.lookAt(own.lx,own.ly,own.lz);
    }else if(riding&&!riding.view){
      // Move inside the safety tunnel and track its centreline, even at full lean.
      const d=riding,u=d.ride,here=d.path(u);
      const cam=d.camAt?d.camAt(u):null,back=cam?cam.back/d.length:d.orange?4/d.length:d.short?.029:d.land?.018:.052;
      // Test the eye's station, not the rider or a blanket slide flag.
      const eyeU=Math.max(0,u-back),section=d.tagAt?.(eyeU*d.length);
      inBore=section==='t'||section==='u'||(d.cover&&eyeU>=d.cover.start&&eyeU<=d.cover.end);
      const past=d.path(eyeU),lead=d.path(Math.min(1,u+(d.orange?1.4/d.length:.008)));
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
        const wall=T.MathUtils.smoothstep(edge,.56,1.04)*Math.max(0,1-2*(run.lift||0));  // let go of the wall in a jump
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
      let ramp=null,lift=0,closeLook=0,shoulderAim=0,screenLook=0;
      const roaming=game.demo?.greybox&&!s.free&&!s.pipeAge&&!s.flume&&!riding&&!s.soaring&&
        !game.demo.transit&&!game.demo.works.shot&&!game.demo.wheelShot&&!game.demo.basinShot&&zoomAge>=.36;
      // The authored shots keep their own anchors and blends. Only solve
      // the ordinary Splash Heights follow arm, never Photo Flight or a ride.
      const follow=roaming&&!s.fitAmount&&!tight&&!climb&&focus<.0001&&
        (!game.demo.opening||game.demo.opening.assembled&&game.demo.opening.age>=35.15)&&!game.demo.canopy?.intro&&!game.demo.palmEntryGate?.beat&&game.demo.shop?.reveal==null;
      nearHideEligible=follow&&!wardenCinema;
      if(game.demo?.land){
        // Shorten the boom in front of raised decks and inside the bathing pools.
        // Pass above the low channel parapet during the entrance. Lift
        // both ends before the normal wall, post and overhead tests.
        const shoulder=roaming?tight:0;
        const ascent=follow&&game.demo.summitAscent&&layoutStage?.ascent;
        const aim=new T.Vector3(player.x,player.y+(follow?.85:.88)+.96*shoulder,player.z);
        camera.position.y+=.96*shoulder;
        const club=game.demo.club;
        bankRise=club?.grid.clearance&&!s.free?
          bankCamera(club,player,aim,camera.position,lensRadius(camera.near,camera.aspect,followFov),bankRise,dtLook):0;
        // The zero-entry beach is a slope, not a solid box. Lift the end of
        // the boom above its actual floor before testing the sightline. This
        // keeps the long view when wading, and still allows underwater orbits.
        const basin=game.demo.greybox&&game.demo.wave;
        const inBasin=basin&&basin.contains(player.x,player.z);
        const rim=inBasin?basin.surface+game.demo.pools.wave.drop:0;
        if(inBasin&&!follow){
          const eye=camera.position;
          eye.y=Math.max(eye.y,basin.floorAt(eye.x,eye.z)+.24);
        }
        // Give the side entries room without moving the eye. The call and
        // recovery clocks freeze on pause and clear on checkpoint restore.
        const guard=ascent&&roofFight&&!s.death&&!s.finale;
        if(guard&&summit.waves.on){
          const {t,calm}=summit.waves;
          // Estimate the separation on the unmodified boom. Don't chase
          // the guard lift or the pan itself when retreating past a post.
          const dx=camera.position.x-game.demo.origin-summit.boss.x,dz=camera.position.z-summit.boss.z;
          const side=Math.abs(dx*Math.cos(orbit)-dz*Math.sin(orbit));
          const angle=Math.atan2(side,dx*Math.sin(orbit)+dz*Math.cos(orbit));
          const wanted=s.wardenManual?0:6+12*smooth((angle-.33)/.8);
          waveWidth+=T.MathUtils.clamp((wanted-waveWidth)*(1-Math.exp(-6*dtLook)),-12*dtLook,16*dtLook);
          const width=T.MathUtils.clamp(84-normalFov,0,waveWidth);
          followFov+=width*smooth((t-.35)/1.2)*(1-smooth(calm/summit.waveRules.calm));
        }else waveWidth=0;
        sluice=ascent&&nearHideEligible&&s.health&&!s.death&&!s.finale&&
          player.y<summit.cannons[1].y-.05&&player.y>summit.pool.h&&summit.pool.contains(player.x,player.z);
        if(ascent)ascent.frame(player,aim,camera.position,pitch,guard?{
          pad:lensRadius(camera.near,camera.aspect,followFov),aspect:camera.aspect,dt:dtLook,
          manual:s.wardenManual,fov:normalFov
        }:null,sluice?s:null,s);
        if(ascent&&nearHideEligible&&game.demo.summitLayout?.wide&&s.health&&!s.death&&!s.finale){
          const {decks}=game.demo.summitLayout,first=summit.cannons[0],y=first.y;
          const c=camera.position,p=player;
          if(tz>=decks.t1[2]&&tz<=decks.t1[3]&&p.y>y-5&&p.y<y+2){
            // Clear the cabinet before the sweep, including while the
            // stair reveal is looking up. Keep the player's orbit.
            const box=first.breaker;
            const distance=Math.hypot(p.x-box.x,tz-box.z),near=smooth((3.9-distance)/1.6);
            breaker=smooth((7-distance)/3);
            if(near){
              wardenParts=ascent.cabinet;
              aim.y+=near*Math.max(0,y+2.42-aim.y);
            }
          }
        }
        if(!s.free)nook=nookFrame(s,follow,aim);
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
        const pad=follow?lensRadius(camera.near,camera.aspect,nook?.fov??followFov):0;
        // Open stair mesh and handrails are see-through and should not
        // collapse the camera arm. This filter never changes player collisions
        // and leaves flights, decks, rock, shutter and gate solids intact.
        const armCandidates=tower&&game.cameraCandidates?(d,x0,x1,z0,z1)=>game.cameraCandidates(d,x0,x1,z0,z1).filter(b=>{
          const x=b.x-d.origin;
          // Five flights and their turns are open fitted meshes with a local camera cutaway.
          // Do not treat their abstract walkable ramp/slab colliders as solid camera blockers.
          // Station deck, trays, surrounding terrain, gates and all player collision stay intact.
          return !d.staff.stairs.slice(0,10).includes(b)&&!d.staff.tower.includes(b)&&!(b.kind==='railing'&&x>-147&&x<-128&&b.z>-3.5&&b.z<13.1&&b.h>12&&b.h<30.5);
        }):game.cameraCandidates;
        // Only ordinary plaza follow. Feed the fitted rock limit into the
        // same recovery, raised shoulder and rechecks as physical contacts.
        if(nearHideEligible&&!s.canyonCut&&!s.clawView&&!s.storeBlend&&!s.finale&&s.health&&!s.death&&
           !game.demo.canyon.inside&&shell.splashSight.nearby(aim,eye)&&!game.demo.canyon.path.contains(aim.x,aim.z)){
          splash=shell.splashSight;splashPad=pad;
        }
        const testArm=(a,e)=>{
          const limit=clearArm(game.demo,a,e,pad,armCandidates);
          return splash?splash.arm(a,e,pad,limit):limit;
        };
        if(follow){
          approachLimit=Math.min(approachLimit,eaveLimit(game.demo.staff.nook,aim,eye,pad));
          // Anticipate the closing glazed doors while the boom passes
          // through the boarding aperture. Leave look and bearing live.
          const hub=game.demo.canopy.lift;
          if((hub.dwell>.12||hub.h!==hub.goal)&&hub.contains(player.x,player.z)&&Math.abs(player.y-hub.h)<3.2){
            const v=hub.V(aim.x,aim.z),out=hub.V(eye.x,eye.z);
            if(out>1.66&&v<1.66){
              const into=Math.max(0,(1.66-pad-v)/(out-v));
              // Start during the boarding dwell so the final narrow slot
              // never forces a sudden full-length camera compression.
              const closing=hub.h!==hub.goal&&hub.door===0?1:smooth((hub.dwell-.12)/.57);
              approachLimit=Math.min(approachLimit,Math.pow(Math.max(.001,into),closing));
            }
          }
          southPivot(aim,pad,game.demo.origin);
          let fraction=testArm(aim,eye);
          if(!fraction&&freePivot(game.demo,aim,pad,armCandidates))fraction=testArm(aim,eye);
          camera.position.lerpVectors(aim,eye,fraction);
        }
        // The old ramp and elbow predictors only anticipate a lateral pass.
        // The actual contact limit above always wins, even below 16 percent.
        const legacyBlocks=!follow?legacyCameraBlocks(game,aim,eye):null;
        if(!follow||leadX||leadZ)for(let i=1;i<=48;i++){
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
          if(follow)continue;
          const blocked=game.demo.posts.some(b=>y<b.h&&Math.hypot(x-b.x,z-b.z)<b.r+.15);
          const outside=!game.demo.greybox&&z< -18&&x> -60.5&&!game.demo.entry.inTrail({x,z});
          // At the steep sides stop inside the rim instead of seeing under the deck.
          const bank=inBasin&&y<rim+.14&&!basin.contains(x,z);
          if(bank||blocked||outside||legacyBlocks.some(b=>!b.broken&&b.kind!=='tutorialSlideFence'&&b.kind!=='tutorialFence'&&b.kind!=='tutorialFront'&&(!b.contains||b.camera&&b.contains(x,z))&&y<(b.topAt?b.topAt(x,z):b.h)+.14&&y>b.h-b.thickness&&Math.abs(x-b.x)<b.w/2+.12&&Math.abs(z-b.z)<b.d/2+.12)){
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
        // Private pilot: anticipate the next fraction of a second of the
        // player's orbit in the Palm stairs area only. Actual physical limit wins.
        // Expanded opt-in pilot: forecast ordinary follow camera near three
        // additional awkward routes. No blanket collision exemptions or changes to authored shots.
        const extraZone=cameraExpandedRequested&&(
          (tx>-146&&tx<-79&&tz>-38&&tz<7&&player.y>=7&&player.y<24) ||
          (tx>40&&tx<75&&tz>15&&tz<50&&player.y>=7&&player.y<14) ||
          (tx>44&&tx<125&&tz>-95&&tz<-31&&player.y>=17&&player.y<32)
        );
        const pilot=cameraSmoothMode()&&follow&&(ramp||tower||extraZone)&&!nook&&!s.airborne&&!game.demo.works?.chase?.holding;
        if(pilotReset!==s.resetId||!pilot){pilotOrbit=null;pilotPitch=null;predictedLimit=1;holdOut=0;pilotReset=s.resetId}
        let predicted=target;
        if(pilot){
          const turn=pilotOrbit==null?0:Math.max(-.62,Math.min(.62,wrap(orbit-pilotOrbit)*.19/Math.max(dt,.008)));
          const tilt=pilotPitch==null?0:Math.max(-.18,Math.min(.18,(pitch-pilotPitch)*.19/Math.max(dt,.008)));
          pilotOrbit=orbit;pilotPitch=pitch;
          const dx=player.vx*.12,dz=player.vz*.12;
          forecastAim.copy(aim);forecastAim.x+=dx;forecastAim.z+=dz;
          // In a tight stairwell even beginning a turn can cross a wall edge.
          // Keep a small safe orbit envelope on both sides at rest, then
          // look further along the actual turn as it develops.
          const offsets=Math.abs(turn)>.07?[turn,turn*.45]:[-.058,.058];
          // In a new zone avoid additional ray work while motionless and the full arm is already clear.
          if(extraZone&&!tower&&!ramp&&target>=.999&&Math.abs(turn)<.015&&Math.abs(tilt)<.015&&Math.hypot(dx,dz)<.01)offsets.length=0;
          for(const offset of offsets){
            forecastEye.set(forecastAim.x+span*Math.sin(orbit+offset)*Math.cos(pitch+tilt),forecastAim.y+span*Math.sin(pitch+tilt),forecastAim.z+span*Math.cos(orbit+offset)*Math.cos(pitch+tilt));
            const k=testArm(forecastAim,forecastEye);
            if(k>0)predicted=Math.min(predicted,k+.035*(1-k));
          }
          predictedLimit+=(predicted-predictedLimit)*(1-Math.exp(-dt*(predicted<predictedLimit?20:4)));
          if(target<boom-.015||predictedLimit<boom-.015)holdOut=tower?.38:.22;
          else holdOut=Math.max(0,holdOut-dt);
        }
        const desired=pilot?Math.min(target,predictedLimit):target;
        if(target<=boom||pilot&&desired<boom){
          boom=pilot?Math.min(target,boom+(desired-boom)*(1-Math.exp(-dt*20))):target;restoreSpeed=0;
        }else if(pilot&&holdOut>0){restoreSpeed=0;
        }else if(roaming&&(!ramp||follow)&&span>.001){
          // A cleared corner can reveal the whole boom in a single frame.
          // Critically damp only outward travel, capped in world units per second.
          const gap=desired-boom,omega=tower?5.6:9,decay=Math.exp(-omega*dt);
          // Don't chase the brief gap above a low obstacle during a
          // stationary hop and then slam back into it on the descent.
          const hop=follow&&s.airborne&&pitch<.08&&Math.hypot(player.vx,player.vz)<1;
          // Ease out of the overhead swim view as the rungs clear the bank.
          const slope=omega*gap-restoreSpeed,limit=(tower?2.9:hop?2.4:s.sluiceLadder?12:18)/span;
          const advance=gap-(gap+slope*dt)*decay;
          boom+=Math.min(gap,limit*dt,Math.max(0,advance));
          restoreSpeed=boom>=desired?0:Math.min(limit,(restoreSpeed+omega*slope*dt)*decay);
        }else{
          restoreSpeed=0;boom+=(target-boom)*(1-Math.exp(-dt/.2));
        }
        // v0.415: a zero-length frame (clock reset on visibility change) must never leave a NaN boom behind.
        if(!Number.isFinite(boom)||!Number.isFinite(restoreSpeed)){boom=1;restoreSpeed=0}
        camera.position.lerpVectors(aim,full,boom);
        // At the Works elbow the minimum boom can put the lens behind the
        // west wall. Slide the blocked part along the corridor toward the
        // entrance and slightly up, leaving the input bearing untouched.
        const west=!follow&&roaming&&!inBasin&&game.demo.corridor?.west;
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
          if(follow)c.lerpVectors(aim,c,testArm(aim,c));
        }
        if(follow){
          // Backed into a corner, rise just over the helmet. Check both the
          // vertical path and the raised arm so this also works under a lintel.
          const c=camera.position;
          closeLook=smooth((1.72-c.distanceTo(aim))/1.19);
          if(ascent&&closeLook&&ascent.overScreen(player,aim,c,testArm,closeLook)){
            screenLook=closeLook;closeLook=0;
          }else if(closeLook){
            shoulderAim=.57*closeLook*smooth((c.distanceTo(aim)-.20)/.49)*smooth((pitch+.105)/.16);
            const raised=aim.clone();
            raised.y+=closeLook*.96;
            lift=closeLook*.96*testArm(aim,raised);
            aim.y+=lift;c.y+=lift;
            c.lerpVectors(aim,c,testArm(aim,c));
          }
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
        // Keep a defined look direction even at zero horizontal clearance.
        if(nook){
          const t=nook.pan;
          const focusX=T.MathUtils.lerp(player.x+(cx-player.x)*far,nookTarget.x,t);
          const focusY=T.MathUtils.lerp(player.y+.8+(cy-player.y-.8)*far,nookTarget.y,t);
          const focusZ=T.MathUtils.lerp(player.z+(cz-player.z)*far,nookTarget.z,t);
          camera.lookAt(focusX-closeLook*Math.sin(nook.bearing),
            focusY+lift-shoulderAim+closeLook*(.05-Math.tan(pitch)),focusZ-closeLook*Math.cos(nook.bearing));
        }else if(screenLook)camera.lookAt(player.x-screenLook*.7*Math.sin(orbit),player.y+.78,player.z-screenLook*.7*Math.cos(orbit));
        else if(closeLook)camera.lookAt(player.x-closeLook*Math.sin(orbit),
          player.y+.8+lift-shoulderAim+closeLook*(.05-Math.tan(pitch)),player.z-closeLook*Math.cos(orbit));
        else camera.lookAt(player.x+(cx-player.x)*far+shift-forward*Math.sin(orbit),
          player.y+.8+(cy-player.y-.8)*far+.66*over-.30*rise,
          player.z+(cz-player.z)*far-forward*Math.cos(orbit));
      }else if(game.demo?.land&&camera.position.distanceToSquared(player)<20)camera.lookAt(player.x,player.y+.8,player.z);
      else camera.lookAt(cx,cy,cz);
    }
    // On the wide lower terrace, retain the chosen long orbit instead of
    // moving it around the wheel. Keep all physics and the real ride visible.
    const wp=game.demo,W=wp?.canopy?.hydro?.wheel,lower=wp?.summitLayout?.decks?.t1;
    const wx=player.x-(wp?.origin??0),wz=player.z;
    const wheelCut=!!(nearHideEligible&&wp?.summitLayout?.wide&&W&&lower&&
      player.y>lower[4]-1.25&&player.y<wp.summitLayout.H[2]-1&&wx>lower[0]-1&&wx<lower[1]+1&&wz>lower[2]-1&&wz<lower[3]+1&&
      !W.decks.some(b=>!b.broken&&wp.aboard(player,b)));
    if(wheelCut&&!wheelArt)wheelArt=scene.getObjectByName('Sun Wheel camera cutaway assembly');
    if(wheelArt){const hide=wheelCut&&wheelObstructs(camera.position,player,W,wp.origin,wheelHidden);wheelArt.visible=!hide;wheelHidden=hide}
    if(game.demo?.summitAscent){
      if(nearHideEligible)layoutStage?.ascent?.compose(camera,player,orbit,pitch,s.elapsed);
      if(breaker){
        const t=summit.cannons[0].openT;
        const level=1-smooth((Math.abs(pitch-.14)-.09)/.31);
        if(t)camera.rotateX(-.14*breaker*level*smooth((t-.14)/.8)*(1-smooth((t-1.85)/1.25)));
      }
      const cameraSide=layoutStage?.ascent?.cutaways(camera.position,player,nearHideEligible);
      layoutStage?.clearPosts?.(camera.position,player,nearHideEligible,cameraSide);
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
      // Let the gallery finish charging at 1.65, then show the dry lower
      // return before the 2.35 s Gap rise. Keep the original exit fade.
      const cut=1.82,edge=Math.min(age,left,Math.abs(age-cut)+.19);
      basinFade.style.opacity=String(smooth(1-Math.abs(edge-.19)/.19));
      if(edge>=.19){
        if(age<cut){
          camera.position.set(O+dx+83+age*3,18,dz+26);
          camera.lookAt(O+dx+101,15,dz);
        }else{
          // Stay over open water southwest of the mouths. Hold through
          // first flow, then pull back to reveal the rising waterline.
          const t=smooth((age-3.05)/2.15),z=game.demo.feed.canopy.z;
          camera.position.set(O+15-3.4*t,12.4+.5*t,z+8+2.42*t);
          camera.lookAt(O+27.4+.5*t,7.0+3.87*t,z-.48*t);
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
      const side=smooth((t-.68)/.53)*smooth((1.95-t)/.4);
      const eye=new T.Vector3(player.x,player.y+3.4,player.z+8);
      const track=new T.Vector3(player.x,player.y+.72,player.z);
      eye.lerp(new T.Vector3(O+138.5+(player.x-O-138.5)*.54,15.8,dz+11),side);
      track.y+=(14.3-track.y)*side*.35;
      const enter=smooth(t/.48);
      camera.position.set(player.x,player.y+3.84,player.z+12.4);
      camera.lookAt(player.x,player.y+1.14,player.z);
      camera.position.lerp(eye,enter);
      const look=camera.getWorldDirection(new T.Vector3()).multiplyScalar(7).add(camera.position);
      camera.lookAt(look.lerp(track,enter));
    }
    s.openingAge=game.demo?.opening?.playing?game.demo.opening.age:0;
    s.cut=cutaway(s.openingAge,game.demo?.palmEntryGate);
    // The release borrows the real spin's pose and trail in this draw snapshot
    // only. The controller, its hit test and its sounds never see an attack.
    if(s.openingAge>=31.8&&!s.free){
      const {spin}=entryBeats(s.openingAge);
      if(spin>0&&spin<1){s.attack=s.spinDuration*(1-spin);s.extraTurns=smooth((spin-.08)/.44)}
    }
    const chase=game.chaseStation;
    if(chase?.state==='freeze'){
      const t=chase.end.time;
      s.iceGuard=smooth((t-.9)/.61)*(1-smooth((t-5.61)/1.22));
    }
    // Campaign coolant finale: he skids to a stop, looks up and up, and braces under the seizing claw.
    const arenaIce=game.demo?.greybox?game.demo.works?.chase?.arena:null;
    if(arenaIce?.state==='freeze'){
      const t=arenaIce.st.end.time,at=arenaIce.looming(),dx=at.x-player.x,dz=at.z-player.z;
      const jolt=(start,length)=>t<=start||t>=start+length?0:Math.sin(Math.PI*((t-start)/length)**.55);
      s.clawFear={k:smooth((t-1.06)/.46)*(1-smooth((t-5.72)/1.05)),
        yaw:Math.atan2(dx,dz),pitch:Math.atan2(at.y-player.y-1.05,Math.hypot(dx,dz)+.35),
        load:smooth((t-2.1)/1.1),jolt:Math.min(1,.8*jolt(1.42,.52)+.55*jolt(2.52,.6)+.8*jolt(3.94,.3)+.8*jolt(4.32,.26)+jolt(4.67,.3))};
    }
    // Seconds into Joelbot's own shot. Negative through the park shots, so he has settled by the cut to him.
    {const o=game.demo?.opening;s.openingWonder=o?.playing&&o.montage?o.montage.time-wonderAt:null;
      s.openingNotice=o?.playing&&o.notice?o.notice.time:null}
    if(wardenCinema){
      // Real robot acting while the outgoing lens tracks the threat,
      // then normal articulated run/jump poses on the scripted path.
      const w=game.demo.summitAscent,t=wardenCinema.t,b=w.boss,stage=w.finaleStaging;
      if(t>=stage.alarm&&t<stage.escape){
        const dx=game.demo.origin+b.x-player.x,dz=b.z-player.z,k=smooth((t-stage.alarm)/.27)*(1-smooth((t-(stage.escape-.35))/.35));
        s.clawFear={k,yaw:Math.atan2(dx,dz),pitch:Math.atan2(b.y+4.7-player.y-1.05,Math.hypot(dx,dz)+.35),load:.45,jolt:.35+.25*Math.abs(Math.sin(t*9))}
      }
      const f=layoutStage?.ascent?.cinemaCamera(camera,player,normalFov);
      if(f){camera.fov=f;camera.updateProjectionMatrix()}
    }
    s.club=game.demo?.club;
    const poseFrame=pose(player,s,smooth);
    if(s.admission&&s.admission.age<s.admission.insideAt){
      drawAdmission(s,poseFrame.foot);
      return;
    }
    if(game.demo?.summitAscent)layoutStage?.ascent?.fitGrenade();
    // The happy park shots own the lens before the world draws, so detail and culling follow it.
    const happy=game.demo?.opening,showing=!!(happy?.playing&&happy.montage&&!s.free);
    warmMontage(s,happy);
    const tour=showing?shell?.montage?.frame(camera,happy.montage.time):(shell?.montage?.clear(),null);
    death.ready(s);
    hubStamp?.(2);
    repair?.(s,camera);world?.(s,camera);shell?.(s,camera,false,true,hubStamp,parkMark);
    hubStamp?.(8);
    // Thrust and impact offsets happen after collision. Fade them out
    // with the Nook blend to hold the fixed lens clear of the fence.
    const followKick=nook?1-smooth(nookTime):1;
    if(splash)beforeKick.copy(camera.position);
    camera.translateZ(thrust(s,player)*followKick);
    if(s.hitPulse){
      camera.translateY(.067*s.hitPulse*Math.cos(64*s.time)*followKick);
      camera.translateZ(-.18*s.hitPulse*followKick);
    }
    // A sprint can push the already shortened lens back into the ledge.
    if(splash&&!beforeKick.equals(camera.position)){
      const t=splash.arm(beforeKick,camera.position,splashPad,1,true);
      if(t<1)camera.position.lerpVectors(beforeKick,camera.position,t);
    }
    // Ease down to the follow height once. The lens and upward tilt
    // overlap the walk through the arch, independent of the flyby guest.
    const intro=game.demo?.opening;
    let lens=nook?.fov??followFov;
    if(s.pipeAge)lens+=(Math.min(75,49/Math.min(1,camera.aspect))-lens)*(1-smooth(s.pipeAge/.48));
    if(intro?.assembled&&!s.free){
      // Low from the hub side: creep in with the coil, surge with the strike,
      // stop dead for the hold, then whip round to the real follow bearing.
      const follow=camera.position.clone().sub(player),rotation=camera.quaternion.clone();
      const b=entryBeats(intro.age),k=b.swing,tall=smooth((1.15-camera.aspect)/.65);
      const range=5-1.20*b.push-1.28*b.surge+2*tall,low=.62-.08*b.push-.07*b.surge;
      // The strike moves into a hero medium close-up: deliberately lose the
      // boots but preserve his forward hand, visor and actual entrance lettering.
      const bottom=.45*b.surge*(1-.6*tall);
      const gap=range+54.5-player.z,foot=Math.atan2(bottom-low-.03,range-.2),crest=Math.atan2(7.54-low,gap);
      const tilt=(foot+crest)/2,depth=gap*Math.cos(tilt)+(6-low)*Math.sin(tilt);
      const close=Math.max(crest-foot+.075,2*Math.atan(5.6/(depth*camera.aspect)))*180/Math.PI;
      // Dive inside the ring before turning, and leave it only past the rear pair.
      const yaw=Math.atan2(follow.x,follow.z),bearing=yaw+(Math.PI-yaw)*(1-k);
      const radius=range+(2.9-range)*b.dive+(Math.hypot(follow.x,follow.z)-2.9)*k**6;
      const eyeY=low+(follow.y-low)*k,aimY=eyeY+Math.tan(tilt)*radius;
      camera.position.set(player.x+radius*Math.sin(bearing),player.y+eyeY,player.z+radius*Math.cos(bearing));
      camera.lookAt(player.x,player.y+aimY+(.74+.1*k-aimY)*smooth(k/.45),player.z);
      // Finish at the actual solved follow transform, including lens and
      // collision adjustments, rather than a merely similar camera.
      const settle=smooth((b.t-3.80)/.40);
      camera.position.lerp(new T.Vector3(player.x+follow.x,player.y+follow.y,player.z+follow.z),settle);
      camera.quaternion.slerp(rotation,Math.max(k**6,settle));
      lens=close+(followFov-close)*k+8*Math.sin(Math.PI*k);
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
    if(tour){shell.montage.frame(camera,happy.montage.time);lens=tour.lens}
    if(focus>.0001||tight>0){
      // Leave headroom if an actual wall retracts the boom.
      const close=smooth((.65-boom)/.48)*Math.max(focus,tight);
      lens=Math.min(normalFov+24,lens*(1+.10*focus+.57*close));
      const elevation=scrub?Math.atan2(scrub.y+1.25-camera.position.y,
        Math.hypot(game.demo.origin+scrub.x-camera.position.x,scrub.z-camera.position.z)):0;
      const shock=tLook<2.54?0:.028*Math.sin((tLook-2.54)*55)*Math.exp(-11*(tLook-2.54));
      const q=camera.quaternion,currentElevation=Math.asin(T.MathUtils.clamp(2*(q.x*q.w-q.y*q.z),-1,1));
      // Compose toward the actual airborne chassis, not a tiny offset from
      // whatever downward angle the player had before the cutscene.
      camera.rotateX((T.MathUtils.clamp((elevation-currentElevation)*.62,-.35,.48)+shock)*focus);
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
      const tall=smooth(Math.min(1,Math.max(0,(1.01-camera.aspect)/.54)));
      if(returnTime<retail.slideAt){
        const t=returnTime-2.57;
        camera.position.set(O-39.1+t*.6,10.45,4.9);
        camera.lookAt(O-49.7+1.32*t+tall*(-5.9+.68*t),9.33,1);
        lens+=(Math.min(78-14*tall,39/narrow)-lens)*blend;
      }else{
        const t=smooth(Math.min(1,Math.max(0,(returnTime-retail.slideAt-.61)/2.26)));
        // Keep an exit in shot on phones as the hosts come forward.
        const r=(9.25-(4.16-2.53*tall)*t)/Math.max(.72,narrow),pan=-1.81*t*tall;
        camera.position.set(O-35.45+.855*r+.52*pan,12.28-2.1*t,-13.7+.52*r-.855*pan);
        camera.lookAt(O-35.45+.52*pan,11.4-t*2.31,-13.7-.855*pan);
        lens+=(Math.min(75,(64-(18-14*tall)*t)/(.65+.35*narrow))-lens)*blend;
      }
      camera.position.lerp(home,1-blend);camera.quaternion.slerp(q,1-blend);
    }
    // Keep both owners in a single shot when the speaker changes.
    const talking=retail?.talking;
    if(!retail||s.free||s.fitAmount||!s.health||returnTime!=null){greeting=0;host=null}
    else if(talking||greeting>0){
      const active=talking==='Pip'||talking==='Bolt';
      const [pip,bolt]=retail.merchants;
      if(active&&!host){
        host=pip;
        const dx=player.x-game.demo.origin-(pip.x+bolt.x)/2,dz=player.z-(pip.z+bolt.z)/2;
        sideView=dx*Math.cos(pip.h)-dz*Math.sin(pip.h)>0?-1:1;
      }
      greeting=Math.min(1,Math.max(0,greeting+(active?1:-1)*dtLook*4.8));
      if(host&&greeting>0){
        const b=smooth(greeting),portrait=camera.aspect<.85;
        const X=game.demo.origin+(pip.x+bolt.x)/2,Z=(pip.z+bolt.z)/2,a=(pip.h+bolt.h)*.5+sideView*(portrait?.59:.43);
        const home=camera.position.clone(),rot=camera.quaternion.clone(),r=portrait?6.34:4.13;
        camera.position.set(X+r*Math.sin(a),10.04,Z+r*Math.cos(a));
        camera.lookAt(X,portrait?7.18:8.13,Z);
        camera.position.lerp(home,1-b);camera.quaternion.slerp(rot,1-b);
        lens+=((portrait?67:49)-lens)*b;
      }else host=null;
    }
    const entrance=game.demo?.canopy?.intro;
    if(entrance&&!s.free){
      const {o,t,hit,end,bridge}=entrance;
      const travel=smooth(t/end),after=t-hit;
      const blend=smooth((end-t)/.44);
      const impulse=bridge&&entrance.struck?Math.max(0,1-Math.max(0,after)/.32)**2:0;
      const shock=bridge?-.29*impulse*Math.cos(55*after):after<0?0:.16*Math.exp(-after*10)*Math.sin(45*after);
      const eye=o.station.site.point(bridge?15.9-3*travel:2.4-3.3*travel,bridge?6.6+4.4*travel:14.1-1.5*travel);
      const aim=o.station.site.point(bridge?1:1.65+1.26*smooth((t-2.05)/.68),bridge?4.8:1.75);
      const from=camera.quaternion.clone(),home=camera.position.clone(),y=o.station.boss.y;
      camera.position.set(eye.x+.14*impulse*Math.sin(after*76),y+(bridge?7.6-.6*travel:3.4+1.58*travel)+shock,eye.z);
      camera.lookAt(aim.x,y+(bridge?3.53+.55*Math.sin(travel*Math.PI):2.31)+shock*.35,aim.z);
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
        let found=false;
        for(const k of [side,-side,0]){
          const shoulder=(portrait?1.85:2.50)*k,r=portrait?6.3:5.60;
          eye.set(e.x+dx*r+dz*shoulder,e.y+(portrait?4.18:4.00),e.z+dz*r-dx*shoulder);
          if(clearClawRay(game,aim,eye)){found=true;break}
        }
        if(found){
          camera.position.copy(eye);camera.lookAt(aim);
          camera.position.lerp(home,1-amount);
          camera.quaternion.slerp(rotation,1-amount);
          lens+=(Math.min(76,46/Math.min(1,camera.aspect))-lens)*amount;
        }
      }
    }
    const track=game.demo?.greybox&&!s.free?game.demo.works.perimeter:null;
    const gallery=track&&track.sample(player);
    // The open house faces south. Settle the eye over the shaft centre so
    // alternating kicks don't shake the camera or hide either contact face.
    const mill=track&&game.demo.tutorial?.gallery(player);
    if(mill){
      const {blend:t,climb,centre}=mill;
      // Look across the race during the turn. Ease back to the original
      // profile framing before the shaft so the kick timing stays readable.
      const race=T.MathUtils.smoothstep(player.x-centre,10,19);
      const previewLead=T.MathUtils.lerp(5.25,4.15,T.MathUtils.smoothstep(camera.aspect,.85,1.35));
      const lead=T.MathUtils.lerp(Math.min(1.45,camera.aspect*1.3),previewLead,race)*
        T.MathUtils.smoothstep(181.55-player.z,1,10);
      const x=T.MathUtils.lerp(player.x-lead,centre,climb);
      const y=T.MathUtils.lerp(s.cy+.58,3.85+.49*(s.cy-1),climb);
      const target=new T.Vector3(x,y,player.z);
      // Even a wide reverse approach stays inside the south parapet.
      const reach=Math.min(11.65+climb*1.15+race*1.38,Math.max(.35,181.55-player.z));
      const eye=target.clone().add(new T.Vector3(0,2.8-climb*1.6,reach));
      // Blend the aim as well as the eye. Reapplying the follow yaw to
      // the blended eye can push the player off a narrow portrait frame.
      const aim=camera.getWorldDirection(new T.Vector3()).multiplyScalar(camera.position.distanceTo(player)).add(camera.position);
      camera.position.lerp(eye,t);camera.lookAt(aim.lerp(target,t));
      const normal=Math.min(78,51/Math.min(1,camera.aspect));
      const wide=T.MathUtils.clamp(360/Math.PI*Math.atan(.62/camera.aspect),54,104);
      lens+=(T.MathUtils.lerp(normal,wide,race)-lens)*t;
    }
    // A missed jump: the lens hangs back above him and tips down into the pit.
    // It eases out if he recovers, and cuts only behind the reset fade.
    if(track&&track.cuts!==pitCut){pitCut=track.cuts;pitView=pipeView=0}
    pitView+=((track?.fall?1:0)-pitView)*(1-Math.exp(-dtLook*(track?.fall?5:6)));
    if(gallery){
      const down=smooth(pitView),t=Math.max(smooth(gallery.blend),down);
      const rise=(gallery.lookUp||0)*(1-down);
      const focus=new T.Vector3(player.x,player.y+1.14-1.85*gallery.lookDown-3.6*down+2.9*rise,player.z);
      // Pivot past the lift bulkhead before reaching the lip. This only
      // changes framing, leaving the lane tangent and pit camera intact.
      const reveal=(gallery.intakeLook||0)*(1-down),a=gallery.yaw*(1-.41*reveal);
      focus.z-=3.6*reveal;
      const dist=12.4+1.6*gallery.lookDown-4.4*down+2*reveal+2.8*rise;
      const goal=focus.clone().add(new T.Vector3(Math.sin(a)*dist,2.7+9.4*down+6.5*reveal,Math.cos(a)*dist));
      const from=camera.quaternion.clone();
      camera.position.lerp(goal,t);camera.lookAt(focus);camera.quaternion.slerp(from,1-t);
      lens+=(Math.min(75,49/Math.min(1,camera.aspect))-lens)*t;
    }
    // Transfer pipe. Pick up the wall lens where the inlet leaves it, run
    // alongside the trunk, then swing round before the riser so its bend never
    // stands in front of the crossing. The follow camera shares the last
    // heading, so the drop onto the drain only settles in distance.
    const conduit=track&&game.demo.works.pipe;
    if(conduit){pipeView=1;pipeEnd=smooth(Math.min(1,conduit.age/2.4))}
    else pipeView=track&&!gallery?Math.max(0,pipeView-dtLook/.8):0;
    if(pipeView){
      const t=smooth(pipeView),swing=smooth(Math.min(1,Math.max(0,(pipeEnd-.27)/.38)));
      const a=game.demo.works.outletYaw*swing,dist=12.4+1.1*swing;
      const focus=new T.Vector3(player.x,player.y+1.14-.3*swing,player.z);
      const goal=focus.clone().add(new T.Vector3(Math.sin(a)*dist,2.7+1.9*swing,Math.cos(a)*dist));
      // Stay under the hinged mesh canopy and look up past its corner.
      goal.y-=Math.max(0,goal.y-27.1)*swing;
      const from=camera.quaternion.clone();
      camera.position.lerp(goal,t);camera.lookAt(focus);camera.quaternion.slerp(from,1-t);
      lens+=(Math.min(75,49/Math.min(1,camera.aspect))-lens)*t;
    }
    // Follow the nozzle's moving lid as well as Joelbot. The earlier lip shot
    // followed his feet too tightly, cropping the cap above the grate.
    const outlet=track&&game.demo.works,closing=outlet?.outletCloseAge;
    const age=conduit?.age;
    const capBeat=outlet&&!outlet.breach.capOff&&!outlet.shot&&s.health&&
      (age!=null?smooth((age-1.42)/.30):Number.isFinite(closing)?
        1-smooth((closing-1.02)/.56):0);
    if(capBeat>0){
      const d=outlet.drain,portrait=camera.aspect<.9;
      // The clear south-west side of the riser, above the grate but under
      // the service canopy. Keep the lid and the descending avatar together.
      const eye=new T.Vector3(d.x-10.3,26.1,d.z+8.7+(portrait?1.0:0));
      const focus=new T.Vector3(d.x+.35,
        Math.max(23.6,(player.y+1.05+25.9)*.5),
        d.z+Math.max(0,player.z-d.z)*.43);
      const from=camera.quaternion.clone();
      camera.position.lerp(eye,capBeat);camera.lookAt(focus);
      camera.quaternion.slerp(from,1-capBeat);
      lens+=(Math.min(76,portrait?66:54)-lens)*capBeat;
    }
    // Looking down the intake shaft puts distant park cells behind the
    // sealed north wall. Keep the whole room, pit and adjacent gallery
    // inside the frustum. Leave falls, free flight and the pipe ride alone.
    if(run?.escape&&!s.free)lens=layoutStage?.ascent?.escapeCamera?.(camera,run,player,lens)??lens;
    if(wardenCinema){const f=layoutStage?.ascent?.cinemaCamera(camera,player,normalFov);if(f)lens=f;}
    const far=gallery?.intakeLook>0&&!track.fall&&!pipeView?84:normalFar;
    if(camera.fov!==lens||camera.far!==far){camera.fov=lens;camera.far=far;camera.updateProjectionMatrix()}
    // Photo flight (local dev): the free camera replaces the follow camera for this frame.
    if(s.free){camera.position.set(s.free.x,s.free.y,s.free.z);camera.rotation.set(s.free.pitch,s.free.yaw,0,'YXZ')}
    if(s.storeBlend&&!s.free){
      const t=smooth(s.storeBlend),a=s.storeHeading,c=Math.cos(a),n=Math.sin(a);
      const portrait=innerHeight>innerWidth;
      const room=player.y>19?game.demo.shop.terrace.room:game.demo.shop.row[1];
      const u=(player.x-game.demo.origin-room.x)*c-(player.z-room.z)*n;
      const edge=player.y>19?2.32:1.81;
      const dx=Math.min(edge,Math.max(-edge,u+(portrait?.5:.8)))-u;
      const back=portrait?2.42:1.76;
      const turn=a+Math.PI-model.rotation.y;
      model.rotation.y+=t*Math.atan2(Math.sin(turn),Math.cos(turn));
      const from=camera.quaternion.clone();
      // Offset the shoulder through the open doorway, clear of both displays.
      const eye=camera.position.clone();
      camera.position.set(player.x+c*dx+n*back,player.y+1.88,player.z-n*dx+c*back);
      camera.lookAt(player.x-n*.66,player.y+(portrait?1.03:.92),player.z-c*.66);
      camera.quaternion.slerp(from,1-t);
      camera.position.lerp(eye,1-t);
      camera.setViewOffset(innerWidth,innerHeight,innerWidth*(portrait?.057:.16)*t,portrait?innerHeight*.264*t:0,innerWidth,innerHeight);
    }else if(s.fitAmount){
      const t=smooth(s.fitAmount),portrait=matchMedia('(orientation:portrait), (max-width:520px)').matches;
      // Ease around the live avatar. Hold the feet on the floor and shift
      // the projection so the character stays clear of the dialog.
      const shop=game.demo.shop,rotation=shop.angle-Math.PI/2;
      const stall=game.demo.club?.buried;
      // The village counter opens towards +Z. Look straight through
      // the door, with the bill turned slightly to show its curved edge.
      const front=stall||s.souvenirFit;
      const a=s.souvenirFit?0:stall?game.demo.club.site.angle+Math.PI:1.32+rotation;
      const range=portrait?Math.max(2.36,1.7/(1-300/Math.max(420,innerHeight))):2.15;
      const yaw=(s.souvenirFit ? .29 : stall?a:1.63+rotation)-model.rotation.y;
      model.rotation.y+=t*Math.atan2(Math.sin(yaw),Math.cos(yaw));
      const dx=camera.position.x-player.x,dz=camera.position.z-player.z;
      const start=Math.atan2(dx,dz),turn=Math.atan2(Math.sin(a-start),Math.cos(a-start));
      // Cut to the open side of the stall or counter, then dolly in.
      // Orbiting from behind would cross the divider or helmet.
      const orbit=front?a:start+t*turn;
      const distance=stall?Math.min(range,2.52):range;
      let r=front?distance+.41*(1-t):Math.hypot(dx,dz)*(1-t)+distance*t;
      if(!front){
        const localOrbit=orbit-rotation,x=player.x-game.demo.origin;
        const rear=shop.v(x,player.z)+shop.depth-1.22;
        const side=shop.w/2-1.26+Math.sign(Math.cos(localOrbit))*shop.u(x,player.z);
        r=Math.min(r,Math.max(.2,rear)/Math.max(.001,-Math.sin(localOrbit)),
          Math.max(.2,side)/Math.max(.001,Math.abs(Math.cos(localOrbit))));
      }
      const y=front?player.y+.94+.28*(1-t):camera.position.y*(1-t)+(player.y+.94)*t;
      camera.position.set(player.x+Math.sin(orbit)*r,y,player.z+Math.cos(orbit)*r);
      const from=camera.quaternion.clone();
      camera.lookAt(player.x,player.y+.74,player.z);
      if(!front)camera.quaternion.slerp(from,1-t);
      camera.setViewOffset(innerWidth,innerHeight,portrait?0:innerWidth*.206*t,portrait?Math.min(innerHeight*.25,152)*t:0,innerWidth,innerHeight);
    }else{
      // Vertical framing is an off-axis projection, not a moved orbit:
      // the physical camera collision, manual tilt and movement axes stay intact.
      // Authored/cinematic camera setups retain their own neutral projection.
      const ordinaryFrame=!s.free&&!riding&&!s.finale&&!s.death&&!wardenCinema&&!s.pipeAge&&!s.flume&&!s.soaring&&
        !chase?.active&&!s.clawView&&!gallery&&!conduit&&!game.demo?.canopy?.intro&&
        !game.demo?.transit&&!game.demo?.works?.shot&&!game.demo?.wheelShot&&!game.demo?.basinShot&&scrub?.phase!=='climb'&&
        (!game.demo?.greybox||nearHideEligible);
      const o=game.demo?.opening;
      const handoff=o?.playing?(o.assembled?smooth((o.age-35.42)/.58):0):1;
      const framing=ordinaryFrame?T.MathUtils.clamp(globalThis.__benchCameraFraming??s.cameraFraming??0,-20,20)*(1-(mill?.blend??0))*handoff:0;
      if(framing){
        const W=canvas.clientWidth||innerWidth,H=canvas.clientHeight||innerHeight,Y=-H*framing/100,V=camera.view;
        if(!V?.enabled||V.fullWidth!==W||V.fullHeight!==H||V.offsetX!==0||V.offsetY!==Y||V.width!==W||V.height!==H)
          camera.setViewOffset(W,H,0,Y,W,H);
      }else if(camera.view?.enabled)camera.clearViewOffset();
    }
    if(chase?.active&&!s.free)bayCamera(camera,chase,player);
    if(game.demo?.greybox&&!s.free)worksFinaleCamera(camera,game.demo,player,s.time,s.hitPulse);
    if(!s.free)stage(s,player,canvas.clientWidth,canvas.clientHeight);
    death.stage(s,player,canvas.clientWidth,canvas.clientHeight);
    if(s.admission)street.enter(camera,player,s.admission);
    // The defeat camera orbits after the follow solver. Keep its near shutter clear too.
    if(s.death&&game.demo?.summitLayout?.wide&&game.demo.summitAscent?.rooftop?.arrived)
      layoutStage?.ascent?.cutaways(camera.position,player,true);
    if(s.canyonCut)cut.actors.camera(camera,s.canyonCut);
    const deep=s.flight==='submerged'&&camera.position.y<level;
    const park=game.demo?.greybox?game.demo:null;
    const hall=park?.crowd?.zones.works;
    const inClub=park?.club?.buried&&!s.free;
    // Recheck after shake and defeat staging. A short orbit at the foot
    // of the lift must stay on the same side of the wall as the player.
    if(park?.club.inside&&!s.free){
      const anchor=new T.Vector3(player.x,player.y+.85,player.z);
      const pad=lensRadius(camera.near,camera.aspect,camera.fov);
      if(park.club.grid.clearance)anchor.y=Math.max(anchor.y,park.club.floor+park.club.grid.clearance+.265+pad);
      const nearby=inClub?d=>d.club.shapes:game.cameraCandidates;
      let limit=solidArm(park,anchor,camera.position,pad,nearby);
      if(!limit&&freePivot(park,anchor,pad,nearby))limit=solidArm(park,anchor,camera.position,pad,nearby);
      if(limit<1)camera.position.lerp(anchor,1-limit);
      const club=park.club;
      if(club.mode==='finale'&&club.shotSide&&!s.death)clubCloseup(camera,club,player);
    }
    const indoor=park&&(riding?inBore:inClub||gallery||s.pipeAge||s.fitAmount||
      (hall&&player.y<hall.roof&&player.x-park.origin>=hall.x0&&player.x-park.origin<=hall.x1&&player.z>=hall.z0&&player.z<=hall.z1)||
      (player.y<13&&park.shop.inside(player,4.6,0)));
    // Cross the blind turn with the lens, before the hall opens at z=38.
    // Keep player-based indoor lighting and HUD decisions separate.
    const eye=camera.position,entry=park&&worksEntryEye(park,eye);
    const hallAir=indoor||entry&&!s.free&&!riding&&camera.getWorldDirection(hallLook).x>0;
    scene.fog=deep?submerged:globalThis.captureNoFog?null:park?(hallAir?parkAir:outdoorAir):game.audioLab?labAir:air;drawSky(camera,s.time,!deep,!!park);
    scene.background.set(deep?0x0884b0:0x72cfff);
    if(lightingTrialOptions?.environment){
      const focus=s.free?camera.position:tour?tour.focus:player;
      lightingTrial.update(trialRegion(park,!!(deep||(!s.free&&!tour&&indoor)),focus,!!(s.free||tour),s.canyonCut),s.elapsed,s.resetId);
    }
    daylight(s.free?camera.position:tour?tour.focus:player,s);tide.value=s.time;
    jet.draw(player,s,enemies,camera);
    attack(player,poseFrame,s);
    ride(s,camera.position,game.blocksCamera,camera);wavePool(s,camera);
    for(const {map,group} of layers)group.visible=!!map.active;
    hubStamp?.(9);
    breaks.begin(s);
    // Only the open elbow and adjoining pump floor have this long view.
    const longHall=entry||park&&park.works.shutter.broken&&eye.y<20&&
      eye.x>=park.origin+79&&eye.x<park.origin+177&&eye.z>=28&&eye.z<=64;
    let hallReady=false;
    patrols.forEach((animate,i)=>{
      const e=actors[i];
      if(e.scrubDrop||e.deckCrew||e.ambush&&(e.tutorial||e.kind!=='flyer'))landingPad(e);
      if(!enemyParents[i].visible)return;
      if(tour||inClub&&!e.club){const root=animate.breakRoot();if(root)root.visible=false;enemyShades[i](0,0,0,null);return}
      // Roster bots build on first approach and stop animating and drawing once well out of reach.
      if(e.roster){
        const root=animate.breakRoot();
        let far=(e.x-eye.x)**2+(e.z-eye.z)**2>76*76;
        if(far&&longHall&&!e.dead&&e.x>eye.x&&(e.zone?.name==='hall'||e.zone?.name==='press')){
          // The near cheek starts at x=67 and the far cheek ends at 79.
          // Project the expanded bot through both, leaving a metre of
          // clearance for the fitted lining before a silhouette can show.
          const x=eye.x-park.origin,dx=e.x-eye.x;
          const screened=x<67&&eye.z<37&&(37-eye.z)*(dx-2)>(67-x)*(e.z+2-eye.z)||
            x<79&&(eye.z-49)*(dx+2)+(79-x)*(e.z-2-eye.z)>0;
          if(!screened){
            if(!hallReady){
              camera.updateMatrixWorld();
              hallFrustum.setFromProjectionMatrix(hallMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
              hallReady=true;
            }
            hallBot.center.set(e.x,e.y+.8,e.z);
            far=!hallFrustum.intersectsSphere(hallBot);
          }
        }
        if((far||e.dead&&!root)&&!e.escortGun?.projectiles.length){if(root)root.visible=false;enemyShades[i](0,0,0,null);return}
      }
      const shattered=breaks.observe(e,s,camera,animate.breakRoot(),enemyParents[i]);
      const leap=!e.dead&&e.leap;
      // Boots walk on the run-up and at the landing; only the arc uses the tucked entrance pose.
      if(leap&&leap.phase!=='air')e.entering=false;
      animate(e,s.time);
      if(leap){e.entering=true;leapPose(animate.breakRoot(),e)}
      if(e.tankCrew){
        const unit=animate.breakRoot();
        // Rotate around the carried robot's centre instead of its soles.
        if(!e.entering)unit.rotation.order='XYZ';
        else unit.rotation.set(e.turn*Math.PI*2,e.heading||0,0,'YXZ');
      }
      recover(animate.breakRoot(),e);
      if(shattered){const root=animate.breakRoot();if(root)root.visible=false}
      if(!s.free&&!e.dead&&!e.cleared&&!e.entering&&!e.stun&&!e.vy&&e.kind!=='flyer'&&e.kind!=='spring'&&
          Math.abs(e.y-(e.floorAt?.(e.x,e.z)??e.home?.h??Infinity))<.17&&
          (e.x-player.x)**2+(e.z-player.z)**2<180&&Math.abs(e.y-player.y)<4){
        globalThis.joelAudio?.parkStep(e,e.travel/.47,s.time,e.x,e.y,e.z,'enemy_contact_step');
      }
      enemyShades[i](e.x,e.y,e.z,e.dead||e.entering&&!e.leap?null:e.shade||e.home);
    });
    breaks.draw(s);
    hubStamp?.(10);
    if(practiceScenery.visible)course(s,camera.position);animateTokens(s.time,camera.position,game.demo);pool(s,camera);particles(s,camera);throwerFx(s.time);bossFx(s.time);courtBosses(s.time);chaseFx(s.time);
    let deck=null;
    for(const b of game.deckCandidates(player.x,player.z)){
      if(b.broken||!(Math.abs(player.x-b.x)<b.w/2&&Math.abs(player.z-b.z)<b.d/2)||b.contains&&!b.contains(player.x,player.z))continue;
      const h=b.topAt?b.topAt(player.x,player.z):b.h;
      if((!deck||h>deck.h)&&h<=player.y)
        deck=b.topAt?{...b,h}:b;
    }
    shade(player.x,player.y,player.z,deck);
    marker.visible=!s.canyonCut&&!!deck&&player.y-deck.h>.21;
    if(marker.visible)marker.position.set(player.x,deck.h+.031,player.z);
    const moisture=trail(game.demo,player,s,poseFrame,waterBody,deck);
    if(poseFrame.hand)globalThis.joelAudio?.swim(poseFrame.hand,poseFrame.handEffort);
    if(poseFrame.foot)globalThis.joelAudio?.step(poseFrame.foot,Math.hypot(player.vx,player.vz),deck,player,s.outfit?.feet,moisture);
    thrust.drawJet(s,camera);
    const present=model.visible;
    if(tour&&!tour.joelbot)model.visible=false;
    shell?.finishApproach?.(camera);
    if(!s.admission&&streetInView(game.demo,camera,player,s.free))(street??=arrivalSet(scene,game.demo.tutorial.spawn)).court(s.time);
    shell?.finishWave?.(camera,parkMark);
    hubStamp?.(11);
    shell?.chooseSpatial?.(camera,renderer);
    hubStamp?.(12);
    primeLightState();
    // At near-zero clearance, do not turn the clipping helmet into a
    // giant visor filling the screen. This affects only the primary color
    // pass and neither the shadow nor the articulated rig's visibility.
    let headCut=false;
    const useSmooth=cameraSmoothMode();
    if(useSmooth&&nearHideEligible&&s.health&&!tour&&!gallery&&!s.clawView&&!s.storeBlend&&!s.finale&&!s.canyonCut&&camera.position.distanceToSquared(player)<4){
      const M=game.demo?.works?.chase,ownShot=M?.holding||["chase","grab","return","breach","breakout"].includes(M?.state)||M?.arena?.state==="freeze";
      const head=ownShot?null:findHelmet();
      if(head){helmetBox.setFromObject(head);headCut=helmetBox.expandByScalar(lensRadius(camera.near,camera.aspect,camera.fov)).containsPoint(camera.position);if(headCut){headMeshes.clear();head.traverse(o=>{if(o.isMesh)headMeshes.add(o)})}}
    }
    const clearView=!s.canyonCut&&nearHideEligible&&!tour&&!gallery&&!s.clawView&&!s.storeBlend&&!s.finale;
    sightlineClip(tower&&clearView,towerClip);
    if(wardenParts||wardenClip.on.value)sightlineClip(wardenParts&&clearView,wardenClip,wardenParts);
    const upper=layoutStage?.ascent?.upperForeground;
    if(upper||gantryClip.on.value)sightlineClip(upper&&clearView&&s.health&&!s.death,gantryClip,upper);
    const valve=layoutStage?.ascent?.valveForeground;
    if(valve||valveClip.on.value)sightlineClip(valve&&clearView&&s.health&&!s.death,valveClip,valve);
    if(sluice||sluiceClip.on.value)sightlineClip(sluice&&clearView,sluiceClip,sluice&&sluiceForeground());
    entranceClip(!s.canyonCut&&!game.demo?.opening?.playing&&useSmooth&&nearHideEligible&&s.health&&!tour&&!gallery&&!s.clawView&&!s.storeBlend&&!s.finale,s);
    const oldDraw=renderer.renderBufferDirect;
    const reliefCut=gallery&&nearHideEligible&&s.health&&!s.death&&!tour&&!s.finale&&!s.storeBlend&&!s.clawView&&
      !track.fall&&pitView<.001&&reliefForeground(track);
    if(reliefCut){
      renderer.renderBufferDirect=function(cam,world,geometry,material,object,group){
        if(cam===camera)material=reliefMaterials.get(material)??material;
        return oldDraw.call(this,cam,world,geometry,material,object,group);
      };
    }
    if(headCut)renderer.renderBufferDirect=function(cam,world,geometry,material,object,group){if(cam===camera&&headMeshes.has(object))return;return oldDraw.call(this,cam,world,geometry,material,object,group)};
    if(useSmooth)globalThis.__cameraHeadCutActive=headCut;
    const restoreCanyon=s.canyonCut?shell?.canyon.present(s.canyonCut):null;
    try{
      shell?.hideLessonBacks?.(camera,renderer);
      // The playable Summit ride holds the dial's tilt like any transit,
      // but its lane pickups must still animate while steering.
      const coinCut=!!(shot||park?.wheelShot||park?.transit&&!park.sliding?.orange||
        gateBeat||returnTime!=null||park?.works?.shot||s.pipeAge||chase?.state==='freeze'||
        arenaIce?.state==='freeze'||s.club?.mode==='finale'&&s.club.shotSide);
      dial?.prepare(s,player,indoor,inClub,deep,coinCut||!!park?.transit,coinCut);
      if(shell) shell.waveFollow.value=!!(clearView&&s.health&&!s.death&&model.visible);
      if(splash)splash.follow.value=!!(clearView&&model.visible);
      // Above-rim foliage only, using the final ordinary follow lens.
      const plants=clearView&&s.health&&!s.death&&model.visible&&!s.admission&&!mill&&shell?.tutorialPlants?.();
      if(plants)sightlineClip(true,tutorialPlantClip,plants);
      const drawPark=game.demo?.greybox&&game.demo.active?animateTokens.renderPark:worksOccludedRender;
      const railScope=beginSummitRailWide(renderer,scene,camera,clearView&&!s.free&&s.health&&!s.death&&!coinCut);try{
      withWaveSouvenirOcclusion(renderer,scene,camera,clearView&&!s.free&&s.health&&!s.death&&!coinCut,()=>withSummitRidgeOcclusion(renderer,scene,camera,clearView&&!s.free&&s.health&&!s.death&&!coinCut,()=>withSummitMainFrustum(renderer,scene,camera,()=>drawPark(renderer,scene,camera,shell?.wallOccluders?.(),shell?.arenaOccluders?.(),shell?.pondOccluders?.(),shell?.tutorialOccluders?.(),shell?.pressureOccluders?.()))));
      }finally{endSummitRailWide(railScope)}
    }finally{
      tutorialPlantClip.on.value=0;
      if(splash)splash.follow.value=false;
      if(shell) shell.waveFollow.value=false;
      restoreCanyon?.();
      if(headCut||reliefCut)renderer.renderBufferDirect=oldDraw;
      dial?.finish();
      street?.hide();
      shell?.restoreLessonFaces?.();
      model.visible=present;
      if(s.canyonCut)cut.actors.finish(s.canyonCut);
    }
    // Warm the entrance painting on an earlier hard cut, drop it with the opening.
    const inkFor=intro?.playing&&!intro.skipped&&!s.free&&intro.age>=27.34?intro:null;
    if(inkFor!==entryPaintOwner){
      entryPaint?.dispose();entryPaintOwner=inkFor;
      entryPaint=inkFor&&splashPaint(renderer,[model,entryHeader??scene.getObjectByName('Splash Heights entrance sign header'),
        ...actors.map((e,i)=>e.starter&&e.ring?patrols[i].breakRoot():null)].filter(Boolean));
    }
    if(entryPaint&&intro.assembled)entryPaint(entryBeats(intro.age),camera);
    // Commit only after presentation, using the final lens (including view
    // offsets and Photo Flight). Crowd and tubes pick up the same bits next draw.
    if(park?.active&&!tour&&!park.opening?.playing&&!s.death&&park.canopy.guestsDue(s.time)){
      camera.updateMatrixWorld();
      riverFrustum.setFromProjectionMatrix(riverMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      park.canopy.admitGuests(s.time,player,outsideRiverView);
    }
  }
  // Main-menu preview. The same scene through its own lens: the follow camera,
  // player pose, enemies, crowd clock and simulation are never touched. A full
  // pass settles detail for this eye; the frames between only move the water.
  const menuCamera=new T.PerspectiveCamera(45,16/9,.06,235),menuFocus=new T.Vector3();
  let menuPass=0;
  function menuDraw({eye,look,focus,fov,crop,base,time},full){
    entryFade.value=0; // never carry a play-camera fade into the title preview.
    if(!drawn||!shell||!game.demo?.greybox||!game.demo.active)throw Error('Hub not ready');
    const O=game.demo.origin;
    menuCamera.fov=fov;menuCamera.aspect=16/9;menuCamera.setViewOffset(...crop);
    menuCamera.position.set(O+eye[0],eye[1],eye[2]);menuCamera.lookAt(O+look[0],look[1],look[2]);
    menuCamera.updateMatrixWorld();
    if(full)menuPass++;
    const {x,y,z}=menuCamera.position;
    const s={...drawn,elapsed:0,time:full?base:time,resetId:'menu-'+menuPass,free:{x,y,z},
      hideSlides:false,cut:null,openingAge:0,pipeAge:0,fitAmount:0,storeBlend:0,hitPulse:0,clawView:null};
    if(full)shell(s,menuCamera);
    s.time=time;shell.scenery(s,menuCamera);
    scene.fog=outdoorAir;scene.background.set(0x72cfff);
    // Past the clouds' own short fade-in, so the first frame already has them.
    drawSky(menuCamera,time,true,true);
    const sky=drawSky(menuCamera,time+2,true,true);tide.value=time;
    daylight(menuFocus.set(O+focus[0],focus[1],focus[2]),s);
    const hidden=[model,marker,...layers.map(l=>l.group)].filter(o=>o.visible);
    for(const o of hidden)o.visible=false;
    shade(0,0,0,null);
    try{
      shell.chooseSpatial(menuCamera,renderer);
      if(lightingTrial)lightingTrial.menu(()=>renderer.render(scene,menuCamera));
      else renderer.render(scene,menuCamera);
    }
    finally{for(const o of hidden)o.visible=true}
    return sky;
  }
  // Build the added cast and draw each happy shot once, a few pixels wide, under the walk-up
  // (or under the first shot in a replay). The cuts then need no new art or shaders.
  let pitView=0,pitCut=0,pipeView=0,pipeEnd=0;
  let warmFor=null,warmStep=0,warmWait=0,warmFrame=0;
  function warmMontage(s,shot){
    const m=shell?.montage;
    if(!m||s.free||!shot||shot.montage||shot.skipped||shot.armed&&shot.approach==null||shot.playing&&shot.age>2.95)return;
    if(warmFor!==shot){warmFor=shot;warmStep=0;warmWait=0}
    const pass=4*(m.cuts.length-1);
    if(warmStep>=2*pass||++warmFrame%2)return;
    if(warmStep===pass&&s.time<warmWait)return;
    const index=Math.floor(warmStep%pass/4),step=warmStep%4;
    const p=camera.position.clone(),q=camera.quaternion.clone(),fov=camera.fov;
    m.frame(camera,m.cuts[index]+(m.cuts[index+1]-m.cuts[index])*(step+.5)/4,index);
    shell(s,camera,true);
    if(warmStep>=pass&&step===3){
      renderer.setViewport(0,0,4,4);renderer.render(scene,camera);
      const size=renderer.getSize(new T.Vector2());renderer.setViewport(0,0,size.x,size.y);
    }
    if(++warmStep===pass)warmWait=s.time+.9;
    m.clear();
    camera.position.copy(p);camera.quaternion.copy(q);camera.fov=fov;camera.updateProjectionMatrix();
  }
  function compassHeading(){
    // Projection of the actual camera forward vector onto XZ. Avoid an
    // allocated Vector3/getWorldDirection in the gameplay frame loop.
    const {x,y,z,w}=camera.quaternion;
    const east=-2*(x*z+y*w),north=1-2*(x*x+y*y);
    return east*east+north*north>.0001?Math.atan2(east,north):NaN;
  }
  // Viewport fractions of a world point for the interaction chip; null when behind the camera.
  const promptPoint=new T.Vector3(),promptSpot={x:0,y:0};
  function screenPoint(x,y,z){
    promptPoint.set(x,y,z).project(camera);
    if(!(promptPoint.z>=-1&&promptPoint.z<1))return null;
    promptSpot.x=(promptPoint.x+1)/2;promptSpot.y=(1-promptPoint.y)/2;return promptSpot;
  }
  // Read the final optical axis, including the eased return and camera
  // collision, only while the entrance is actually biasing the view.
  function scrubBearing(){
    return Math.abs(biasYaw)>.0001&&!game.demo?.sliding&&game.demo?.bruiser?.pending
      ?-compassHeading():NaN;
  }
  async function prepareWorld(){if(game.demo?.greybox&&!shell)shell=await greyboxViewAsync(scene,game.demo,player,water,finishAsset,warmGhost)}
  // Warm only the actual first posed view. Let the GPU link its programs in parallel
  // before the normal render validates shaders and uploads the visible buffers.
  let firstCapture=null;
  function captureStartupPose(pose){
    if(!renderer.getContext().getExtension('KHR_parallel_shader_compile'))return false;
    const draw=renderer.render;let captured=false;
    renderer.render=function(world,cam){
      if(world!==scene||cam!==camera)return draw.call(this,world,cam);
      scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
      const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      const eligible=[];scene.traverseVisible(o=>{
        if((o.isMesh||o.isLine||o.isPoints||o.isSprite)&&o.material&&o.layers.test(camera.layers)&&
           (!o.frustumCulled||(o.isSprite?frustum.intersectsSprite(o):frustum.intersectsObject(o))))eligible.push(o);
      });
      firstCapture={eligible,camera:camera.clone()};captured=true;
    };
    try{pose()}finally{renderer.render=draw}
    return captured;
  }
  async function compileStartupPose(){
    if(!firstCapture)return;
    const {eligible,camera:cam}=firstCapture;firstCapture=null;
    const group=new T.Group();
    group.traverse=fn=>{for(const o of eligible)fn(o)};
    const before=renderer.info.programs.length;
    renderer.compile(group,cam,scene);
    const programs=renderer.info.programs.slice(before).filter(p=>typeof p.isReady==='function');
    const deadline=performance.now()+650;
    let pending=programs;
    while(pending.length&&!renderer.getContext().isContextLost()){
      pending=pending.filter(p=>!p.isReady());
      if(!pending.length||performance.now()>=deadline)break;
      await new Promise(resolve=>setTimeout(resolve,12));
    }
  }

  // The first turn toward Filter Works at z=31. Pin each representative to
  // its installed geometry and finish, including the three unnamed batches.
  // Recheck missing art only under Continue cover. Never warm its fallback.
  function hubTurnWarmup(){
    const wanted=new Map([
      [756,(o,m)=>o.name==='Rain_tree_|_sinuous_forks'&&m.map&&m.normalMap],
      [3840,(o,m)=>o.name==='Rain_tree_|_folded_sprays'&&m.map&&m.customProgramCacheKey()==='pier-leaf'],
      [15720,(o,m)=>o.name==='Timber_planters'&&m.map?.isDataTexture],
      [3321,(o,m)=>o.name==='Station Coating'&&o.isInstancedMesh&&m.customProgramCacheKey()==='park-mr-1'],
      [1808,(o,m)=>o.name==='Station Alloy'&&o.isInstancedMesh&&m.envMap&&m.customProgramCacheKey()==='park-mr-1'],
      [5300,(o,m)=>o.name==='HallPlant Collar_3'&&o.isInstancedMesh&&m.name==='BrushedSteel'&&m.envMap],
      // Dry bed mineral marks with washAway, transparent roof chord, daylight floor.
      [981,(o,m)=>!o.name&&m.isMeshPhongMaterial&&m.vertexColors&&m.shininess===6&&m.onBeforeCompile!==T.Material.prototype.onBeforeCompile],
      [216,(o,m)=>!o.name&&m.isMeshPhongMaterial&&m.vertexColors&&m.transparent&&m.shininess===50],
      [704,(o,m)=>!o.name&&m.isMeshBasicMaterial&&m.transparent&&m.polygonOffset&&o.geometry.attributes.color?.itemSize===4],
      [128,(o,m)=>o.name==='Trim Hub'&&m.map&&m.vertexColors&&m.alphaTest===.38],
      // Gap outlet water. Its first draw is otherwise inside the Pump 1 shot.
      [2524,(o,m)=>o.name==='Palm outlet stream'&&m.isShaderMaterial],
      [586,(o,m)=>o.name==='Palm outlet splash'&&m.isShaderMaterial]
    ]);
    let pending=[];
    return ()=>{
      if(!wanted.size&&!pending.length)return;
      if(scene.fog!==outdoorAir||renderer.getRenderTarget()||renderer.getContext().isContextLost())return;
      // r160 initializes uniforms and reads the program log lazily. Only do
      // that here with positive KHR completion, never a synchronous link wait.
      pending=pending.filter(p=>{
        if(!p.program)return false;
        if(!p.isReady())return true;
        p.getUniforms();return false;
      });
      if(!wanted.size)return;
      const found=new Map();
      scene.traverse(o=>{
        if(!o.isMesh||!o.material?.visible||!o.layers.test(camera.layers))return;
        const n=o.geometry.attributes.position?.count;
        if(!found.has(n)&&wanted.get(n)?.(o,o.material))found.set(n,o);
      });
      if(!found.size)return;
      // As in compileStartupPose, borrow the actual meshes without reparenting.
      // Yield to the next existing interval if a driver links synchronously.
      const compiled=renderer.compile({traverseVisible(){},traverse(visit){
        const until=performance.now()+8;
        for(const n of wanted.keys()){
          const mesh=found.get(n);if(!mesh)continue;
          visit(mesh);wanted.delete(n);
          if(performance.now()>=until)break;
        }
      }},camera,scene);
      // A startup capture can already have linked an undrawn LOD material.
      if(renderer.extensions.has('KHR_parallel_shader_compile')){
        for(const material of compiled)pending.push(renderer.properties.get(material).currentProgram);
      }
    };
  }

  // Same installed mesh signatures as the Duo replay. No trace hooks in play.
  function ridgeTargets(){
    const batch=(part,finish)=>(o,m)=>o.isInstancedMesh&&o.name===part+' '+finish&&
      m.isMeshStandardMaterial&&m.vertexColors&&o.geometry.attributes.parkMR&&
      !!m.envMap===(finish==='Alloy')&&m.customProgramCacheKey()==='park-mr-1';
    const chord=(o,m)=>!o.name&&m.isMeshPhongMaterial&&m.vertexColors&&m.transparent&&m.shininess===50;
    const foliage=[
      [3840,(o,m)=>o.name==='Rain_tree_|_folded_sprays'&&m.map&&m.customProgramCacheKey()==='pier-leaf'],
      [15720,(o,m)=>o.name==='Timber_planters'&&m.map?.isDataTexture],
    ];
    const plant=[5300,(o,m)=>o.name.startsWith('HallPlant ')&&o.geometry.index?.count===17964&&o.isInstancedMesh&&m.name==='BrushedSteel'&&m.envMap];
    return new Map([
      [12619,batch('FoldedBays','Alloy')],[15330,batch('FoldedBays','Coating')],
      [1944,(o,m)=>m.name==='Sandstone shelf 1'&&m.isMeshStandardMaterial&&m.map&&m.normalMap&&m.vertexColors],
      ...foliage,plant,[216,chord],
      [4,(o,m)=>o.name==='Pump cabin access floor'&&m.isMeshPhongMaterial&&m.map&&m.shininess===24],
      ['print',(o,m)=>m.name==='Offset print'&&m.isMeshStandardMaterial&&m.map&&m.emissiveMap===m.map],
      [6369,(o,m)=>o.geometry.type==='TubeGeometry'&&m.isMeshPhongMaterial&&m.transparent&&m.shininess===90]
    ]);
  }

  function ridgeWarmup(){
    const R=renderer,gl=R.getContext(),ext=gl.getExtension('KHR_parallel_shader_compile');
    if(!ext)return null;
    const wanted=ridgeTargets(),found=new Map(),pending=new Set(),stack=[];
    const indices=new Map([[12619,25704],[15330,26928],[1944,5106],[3840,11520],
      [15720,25080],[5300,17964],[216,0],[4,6],['print',6],[6369,36864]]);
    let retry=0,passes=0;
    function match(o){
      if(!o.isMesh||!o.material?.visible||!o.layers.test(camera.layers))return;
      const g=o.geometry,n=g.attributes.position?.count;
      const key=n===4&&o.material.name==='Offset print'?'print':n;
      if((g.index?.count??0)===indices.get(key)&&wanted.get(key)?.(o,o.material))return key;
    }

    return ()=>{
      if(gl.isContextLost())return false;
      if(scene.fog!==outdoorAir||R.getRenderTarget())return true;
      const now=performance.now();
      for(const p of pending){
        if(!p.program)return false;
        if(gl.getProgramParameter(p.program,ext.COMPLETION_STATUS_KHR)!==true)continue;
        pending.delete(p);
        p.getUniforms();
        return pending.size>0||wanted.size>0;
      }
      if(pending.size)return true;
      if(!wanted.size)return false;
      if(!found.size){
        if(!stack.length){
          if(passes>=4)return false;
          if(now<retry)return true;
          stack.push(scene);passes++;
        }
        for(let n=0;stack.length&&n<1024;n++){
          const o=stack.pop(),key=match(o);
          if(key!==undefined)found.set(key,o);
          for(const child of o.children)stack.push(child);
          if(n%64===63&&performance.now()-now>=1)break;
        }
        if(!stack.length)retry=now+1200;
        return true;
      }
      for(const key of wanted.keys()){
        const mesh=found.get(key);if(!mesh)continue;
        found.delete(key);
        let root=mesh;while(root.parent)root=root.parent;
        if(root!==scene||match(mesh)!==key)continue;
        const m=mesh.material,side=m.side,before=R.info.programs.length;
        try{R.compile({traverseVisible(){},traverse(visit){visit(mesh)}},camera,scene)}
        finally{m.side=side}
        // r160 can link both sides of the transparent tube in one visit.
        for(let j=before;j<R.info.programs.length;j++)pending.add(R.info.programs[j]);
        const current=R.properties.get(m).currentProgram;
        if(current)pending.add(current);
        wanted.delete(key);break;
      }
      return true;
    };
  }

  return {canyonBoard,resize,draw,prepareWorld,captureStartupPose,compileStartupPose,hubTurnWarmup,ridgeWarmup,menu:{canvas,draw:menuDraw},warmPool:true,compassHeading,screenPoint,scrubBearing,
    nookActive:id=>nookActive&&nookReset===id,
    nookSettled:()=>nookTime===1};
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
    if(!f||s.hideSlides||r.lift>.05)return;
    const per=(d.track.length-1)/d.length,k=r.s*per;
    const start=(d.bowlFloor?d.bowlCut:0)+f.drawRange.start/f.userData.stationIndices;
    const end=d.bowlInlet?d.bowlCut:d.track.length-1;
    const scale=T.MathUtils.smoothstep(k-start,0,4)*T.MathUtils.smoothstep(end-k,0,5);
    if(!scale)return;
    const power=Math.min(1,r.v/36)+.3*(s.rideBoost||0),len=Math.min((k-start)/per,.76+power*2.56);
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
