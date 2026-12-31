// The three workshop pieces share one lazy, authored glTF. All motion
// lives on the display rig; ground contact and gameplay input are untouched.
import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.1584.0-dev';
import {splitFold,ponchoHood} from './poncho-hood.js?v=0.1035.0-dev';
const REV='0.481.0-dev';
const ID=6;
let kit;
function wardrobeKit(){
  return kit??=new Promise(resolve=>parkAsset('StandaloneWardrobe',resolve,REV));
}
export function standaloneWardrobe(root){
  const hat=root.getObjectByName('Helmet'),body=root.getObjectByName('Chassis');
  const boots=['LeftBoot','RightBoot'].map(s=>root.getObjectByName(s));
  if(!hat||!body||boots.some(b=>!b))return {set(){},tick(){}};
  const headShell=[];
  hat.traverse(o=>{
    // Keep the actual optical shield and its animated eyes; only the old
    // bare cap/ear primitives yield to the tighter authored copper dome.
    if(o.isMesh&&['Enamel','Ice cyan'].includes(o.material?.name))
      headShell.push({o,visible:o.visible});
  });
  const originals=boots.map(b=>b.children.find(o=>o.isMesh||o.userData.name===b.name+' shell'));
  const stamp=new T.Object3D(),spot=new T.Vector3();
  const lanes=[[-.094,-.090,-.073],[.094,-.090,-.073],[-.094,-.090,.154],[.094,-.090,.154]];
  const arms=['LeftArm','RightArm'].map(s=>root.getObjectByName(s));
  let chosen={},pending=false,bell,collar,poncho,shapes,bubbles,hood,skates=[];
  let clock=-1,reset=-1,wet=0,phase=0,flare=0,reach=0;
  const show=()=>{
    if(!bell)return;
    bell.visible=collar.visible=chosen.head===ID;
    for(const q of headShell)q.o.visible=bell.visible?false:q.visible;
    poncho.visible=chosen.torso===ID;
    for(const q of skates)q.mount.visible=chosen.feet===ID;
    if(!bell.visible)bubbles.visible=false;
    if(chosen.feet===ID)for(const q of originals)if(q)q.visible=false;
  };
  function install(asset){
    const pair=asset.getObjectByName('RollerSkate'),wheel=asset.getObjectByName('SkateWheel');
    bell=asset.getObjectByName('DivingBell').clone(true);
    collar=asset.getObjectByName('DivingCollar').clone(true);
    poncho=asset.getObjectByName('RainPoncho').clone(true);
    const folds=splitFold(poncho);
    // glTF splits the colored hem and the translucent field into primitives.
    // Drive all authored shape-key primitives with the same weights.
    shapes=[];poncho.traverse(o=>{if(o.morphTargetInfluences)shapes.push(o)});
    hat.add(bell);body.add(collar,poncho);
    skates=boots.map(b=>{
      const mount=pair.clone(true);
      b.add(mount);
      const rolling=new T.InstancedMesh(wheel.geometry,wheel.material,4);
      rolling.name='Four independent rotating wheels';
      rolling.instanceMatrix.setUsage(T.DynamicDrawUsage);
      rolling.frustumCulled=false;mount.add(rolling);
      return {mount,rolling};
    });
    const bubbleMaterial=new T.MeshBasicMaterial({color:0xc6faff,transparent:true,opacity:.42,depthWrite:false,forceSinglePass:true});
    bubbles=new T.InstancedMesh(new T.SphereGeometry(1,8,5),bubbleMaterial,8);
    bubbles.name='Bell vent bubbles';bubbles.visible=false;bubbles.frustumCulled=false;root.add(bubbles);
    // Keep Blender base color, alpha mode, roughness and metalness. Avoid a second
    // back/front transparent pass and let the true visor render before glass.
    for(const c of [bell,collar,poncho,...skates.map(q=>q.mount)])c.traverse(o=>{
      if(!o.isMesh)return;
      o.castShadow=false;o.receiveShadow=false;
      const m=o.material;
      if(m?.transparent){m.depthWrite=false;m.forceSinglePass=true;o.renderOrder=c===bell?3:2;}
    });
    hood=ponchoHood(body,hat,poncho,folds);
    writeWheels();
    show();
  }
  function writeWheels(){
    stamp.scale.setScalar(1);
    for(const q of skates){
      for(let i=0;i<4;i++){
        stamp.position.fromArray(lanes[i]);stamp.rotation.set(phase+(i<2?.44:0),0,0);
        stamp.updateMatrix();q.rolling.setMatrixAt(i,stamp.matrix);
      }
      q.rolling.instanceMatrix.needsUpdate=true;
    }
  }
  const set=selection=>{
    chosen=selection;
    if(!pending&&(chosen.head===ID||chosen.torso===ID||chosen.feet===ID)){
      pending=true;wardrobeKit().then(install);
    }
    show();
  };
  function tick(p,s){
    if(!bell)return;
    const t=s.time,dt=reset===s.resetId&&clock>=0?T.MathUtils.clamp(t-clock,0,.08):0;
    if(reset!==s.resetId){wet=0;phase=0;flare=reach=0;reset=s.resetId;}
    clock=t;
    // The player's reach owns the timing. Previews without one keep the fold.
    if(s.rainHood)s.rainHood.ready=true;
    hood(s.rainHood?.k||0,poncho.visible);
    const wetNow=s.flight==='float'||s.flight==='submerged'||s.skim||s.flume;
    wet=wetNow?Math.min(1,wet+6*dt):Math.max(0,wet-dt*.37);
    if(poncho.visible){
      const aim=s.attack>0&&!s.overheated ? 1 : s.slide ? .14 : 0;
      const arm=arms.reduce((q,o)=>Math.max(q,o?Math.abs(o.rotation.x):0),0);
      flare+=(aim-flare)*(1-Math.exp(-13*dt));
      reach+=(T.MathUtils.smoothstep(arm,.38,1.45)-reach)*(1-Math.exp(-15*dt));
      for(const obj of shapes){
        for(const [name,v] of [['Wet',wet],['Flare',flare*(1-.14*wet)],['Reach',reach]]){
          const i=obj.morphTargetDictionary?.[name];
          if(i!=null)obj.morphTargetInfluences[i]=v;
        }
      }
    }
    if(chosen.feet===ID){
      // Ground movement only. No rewiring of the movement solver or floor y.
      if(s.flight==='ordinary'&&!s.airborne&&!s.slide&&!s.grinding&&!s.flume&&!s.free){
        phase=(phase+Math.hypot(p.vx,p.vz)*dt/.047)%(2*Math.PI);
        if(dt>0)writeWheels();
      }
    }
    bubbles.visible=bell.visible&&s.flight==='submerged'&&!!s.plunge&&!s.free;
    if(!bubbles.visible)return;
    const age=Math.max(0,s.plunge.age||0);
    stamp.rotation.set(0,0,0);
    for(let i=0;i<8;i++){
      const side=i%2?1:-1,beat=Math.max(0,age-.037*i);
      // No bubble trail when Joelbot is merely floating, jumping or in wardrobe.
      const f=beat%0.48;
      spot.set(side*(.447+.15*f),.015,-.111+.036*Math.sin(t*5+i));
      hat.localToWorld(spot);root.worldToLocal(spot);
      stamp.position.copy(spot);stamp.position.y+=f*.56;
      stamp.scale.setScalar(beat===0?0:(.019+.005*(i%3))*(1+f*.87));
      stamp.updateMatrix();bubbles.setMatrixAt(i,stamp.matrix);
    }
    bubbles.instanceMatrix.needsUpdate=true;
  }
  return {set,tick};
}
