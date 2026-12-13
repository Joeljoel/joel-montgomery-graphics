import {propulsion} from './thrust.js?v=0.7.0';
import {rideCourse,spinTrail} from './ride.js?v=0.7.0';
import {finish,lightPark,contact,lagoon} from './lighting.js';
import * as T from './vendor/three.module.min.js';
import {robot,patrol,part,ring,rod,bake} from './models.js?v=0.7.0';
import {park} from './park.js?v=0.7.0';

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
  return (t,eye)=>items.forEach((o,i)=>{
    const m=tokens[i];
    m.visible=!o.taken;
    if(!m.visible)return;
    m.position.set(o.x,o.y+.067*Math.sin(3*t+o.z),o.z);
    m.visible=m.position.distanceToSquared(eye)>.64;
    m.rotation.y=o.heart?.38*Math.sin(t*2):2.1*t+o.z;
  });
}
function effects(scene,{drops,dust,pickups,ripples,player,enemies,ride}){
  const dots=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial(),300);
  dots.frustumCulled=false;
  const tmp=new T.Object3D(),color=new T.Color();
  scene.add(dots);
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
    for(const e of enemies){
      const t=(s.time-e.defeatedAt)/.47;
      if(!e.dead||t>=1)continue;
      if((e.launchX||e.launchZ)&&t<.34){
        const u=t/.34;
        for(let i=0;i<9;i++){
          const a=i*2.4,r=(i%2?.93:1.38)*Math.sqrt(u);
          for(let j=0;j<5;j++){
            const d=r*(1-j*.11);
            dot(e.x+Math.cos(a)*d,e.y+.52+Math.sin(a)*d,e.z+Math.sin(3*a)*d,
              (.145-.022*j)*(1-u),j<2?0xffc012:0xfffce1);
          }
        }
      }
      for(let i=0;i<16;i++){
        const a=i*2.4;
        dot(e.x+Math.cos(a)*t*1.4,e.y+.48+Math.sin(t*3.14)*(.55+i%4*.27),e.z+Math.sin(a)*t*1.4,.104*(1-t),i%2?0xffda45:0xffffff);
      }
    }
    if(s.grinding||s.slide>0)for(let i=0;i<14;i++){
      const t=(s.time*4+i*.27)%1;
      dot(player.x+Math.sin(i*11)*(.16+.27*t)-player.vx*t*.12,player.y+.24*Math.sin(t*3.14),
        player.z-player.vz*t*.12,.056*(1-t),s.grinding?0xffed74:0xfff8e5);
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
      m.position.set(o.x,i?.046:o.y+.03,o.z);
      m.scale.setScalar(.32+o.age*(i?2.45:s.hero?10:6));
      m.material.opacity=Math.max(0,1-o.age/(i?.8:.32));
    });
  };
}
function water(scene,pool){
  const water=new T.MeshPhysicalMaterial({
    color:0x79f1ff,roughness:.095,transmission:.81,thickness:.12,
    ior:1.18,side:T.DoubleSide
  });
  const surface=part(scene,new T.PlaneGeometry(pool.w,pool.d,40,56),water,0,0,pool.z);
  surface.rotation.x=-Math.PI/2;surface.castShadow=false;
  const pos=surface.geometry.attributes.position;
  return (s,cam)=>{
    const close=cam.position.distanceToSquared(surface.position)<27**2;
    if(close!==(water.transmission>0)){
      water.transmission=close?.81:0;water.needsUpdate=true;
    }
    if(!close)return;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getY(i);
      pos.setZ(i,.029*Math.sin(x*3+s.time*2.6+z)*Math.sin(z*3.57-s.time*2.1)+.011*Math.sin(z*5+x));
    }
    pos.needsUpdate=true;surface.geometry.computeVertexNormals();
  };
}
import {slideParkView} from './demo.js?v=0.7.0';
export function createView(game){
  const {canvas,player,enemies,smooth}=game;
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(57,1,.06,235);
  scene.background=new T.Color(0x72cfff);
  const air=new T.Fog(0x9ee4ff,16,100),submerged=new T.FogExp2(0x0884b0,.117);
  const sky=part(scene,new T.SphereGeometry(180,32,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 dir;
    void main(){vec3 d=normalize(dir);
      vec3 c=mix(vec3(.76,.95,1.),vec3(.045,.49,.98),smoothstep(-.085,.35,d.y));
      float a=max(0.,dot(d,normalize(vec3(-.6,.32,-1.))));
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
  const shade=contact(scene),enemyShades=enemies.map(()=>contact(scene));
  const pose=robot(scene),patrols=enemies.map(e=>patrol(scene,e.kind)),course=park(scene,game,tide);
  const animateTokens=collectibles(scene,game.pickups),pool=water(scene,game.pool),particles=effects(scene,game);
  const ride=rideCourse(scene,game.ride),wavePool=water(scene,game.ride.lagoon),attack=spinTrail(scene);
  const marker=part(scene,new T.RingGeometry(.19,.244,32),
    new T.MeshBasicMaterial({color:0x025578,transparent:true,opacity:.57,depthWrite:false}));
  marker.rotation.x=-Math.PI/2;marker.castShadow=false;
  function resize(w,h){
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.fov=2*Math.atan(.5*h/Math.min(h*.94,w*1.14))*180/Math.PI;
    camera.setViewOffset(w,h,0,-.07*h,w,h);
    camera.updateProjectionMatrix();
  }
  const thrust=propulsion(scene);
  let diveBlend=0;
  let repair;
  function draw(s){
    if(game.demo?.active&&!repair)repair=slideParkView(scene,game.demo,player,game.blocksCamera);

    const {cx,cy,cz,angle,cameraDistance:r}=s;
    // Dip the camera with the swimmer while keeping the user's orbit setting.
    const diving=s.flight==='submerged'?smooth((-player.y-.55)/1.52):0;
    diveBlend+=(diving-diveBlend)*(1-Math.exp(-13*s.elapsed));
    const pitch=s.pitch+(Math.min(.055,s.pitch)-s.pitch)*diveBlend;
    camera.position.set(cx+r*Math.sin(angle)*Math.cos(pitch),cy+r*Math.sin(pitch),cz+r*Math.cos(angle)*Math.cos(pitch));
    camera.lookAt(cx,cy,cz);
    const poseFrame=pose(player,s,smooth);
    repair?.(s,camera);
    camera.translateZ(thrust(s,player));
    if(s.hitPulse){
      camera.translateY(.067*s.hitPulse*Math.cos(64*s.time));
      camera.translateZ(-.18*s.hitPulse);
    }
    sky.position.copy(camera.position);
    const deep=s.flight==='submerged'&&camera.position.y<0;
    scene.fog=deep?submerged:air;sky.visible=!deep;
    scene.background.set(deep?0x0884b0:0x72cfff);
    daylight(player);tide.value=s.time;
    if(poseFrame.foot)globalThis.joelAudio?.step(poseFrame.foot,Math.hypot(player.vx,player.vz));
    attack(player,poseFrame);
    ride(s,camera.position,game.blocksCamera);wavePool(s,camera);
    patrols.forEach((animate,i)=>animate(enemies[i],s.time));
    course(s,camera.position);animateTokens(s.time,camera.position);pool(s,camera);particles(s,camera);
    enemies.forEach((e,i)=>enemyShades[i](e.x,e.y,e.z,e.dead?null:e.home));
    let deck=null;
    for(const b of game.platforms){
      if(b.broken)continue;
      if((!deck||b.h>deck.h)&&b.h<=player.y&&Math.abs(player.x-b.x)<b.w/2&&Math.abs(player.z-b.z)<b.d/2)deck=b;
    }
    shade(player.x,player.y,player.z,deck);
    marker.visible=!!deck&&player.y-deck.h>.21;
    if(marker.visible)marker.position.set(player.x,deck.h+.031,player.z);
    renderer.render(scene,camera);
  }
  return {resize,draw};
}
