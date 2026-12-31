import {loadShopkeepers} from './shared-shopkeepers.js?v=0.1630.0-dev';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import * as T from './vendor/three.module.min.js';
import {guest} from './plaza-guests.js?v=0.1517.0-dev&npc=1';
import {parkAsset} from './park-assets.js?v=0.1630.0-dev';
import {wardrobeParts} from './npc-wardrobe.js?v=0.1368.0-dev';

function uncovered(g,inside){
  const p=g.attributes.position,kept=[];
  for(let i=0;i<g.index.count;i+=3){
    const t=[0,1,2].map(j=>g.index.getX(i+j));
    if(!t.every(v=>inside(p.getY(v))))kept.push(...t);
  }
  return g.clone().setIndex(kept);
}

// One continuous skinned garment spans the hips and both legs. The waist is
// rigid on the hull. Each hem follows the shin inside it, softened towards the
// torso, and the cloth between is a single blend across hips, seat and crotch.
function fitJorts(rig,cloth){
  const rest={JortWaist:[0,0,0],JortHemL:[-.107,.138,0],JortHemR:[.107,.138,0]};
  const joints={},inverses=[];
  const bones=cloth.skeleton.bones.map(({name})=>{
    const bone=joints[name]=new T.Bone();bone.name=name;
    inverses.push(new T.Matrix4().makeTranslation(...rest[name].map(v=>-v)));
    return bone;
  });
  const hems=[joints.JortHemL,joints.JortHemR],knee=new T.Quaternion(),axis=new T.Vector3(1,0,0);
  rig.body.add(joints.JortWaist);rig.root.add(...hems);
  cloth.removeFromParent();
  cloth.position.set(0,0,0);cloth.quaternion.identity();cloth.scale.setScalar(1);
  cloth.bind(new T.Skeleton(bones,inverses),new T.Matrix4());
  // Covers every reaction pose without re-skinning the bounds on the CPU.
  cloth.boundingSphere=new T.Sphere(new T.Vector3(0,.3,0),.9);
  cloth.castShadow=rig.casting;rig.root.add(cloth);
  const drape=()=>{
    for(let j=0;j<2;j++){
      const leg=rig.legs[j],hem=hems[j],h=leg.userData.contactHinge;let bend=0;
      if(h&&h.mesh.geometry===h.geo){
        // Read the angle back from a fully bent boot vertex.
        const i=h.probe??=h.weights.indexOf(1),p=h.rest.attributes.position,q=h.geo.attributes.position;
        const y=p.getY(i)+.17,z=p.getZ(i),Y=q.getY(i)+.17,Z=q.getZ(i);
        bend=Math.atan2(y*Z-z*Y,y*Y+z*Z);
      }
      hem.position.set(0,-.17-.062*Math.cos(bend),-.062*Math.sin(bend)).applyQuaternion(leg.quaternion).add(leg.position);
      hem.quaternion.copy(leg.quaternion).multiply(knee.setFromAxisAngle(axis,.9*bend)).slerp(rig.body.quaternion,.45);
    }
  };
  cloth.userData.drape=drape;drape();return drape;
}

// Only this owner gets a private set of joint buffers. The guest template,
// shared tint, motion weights and the other shopkeepers remain untouched.
function dressBella(rig,kit){
  const part=name=>kit.getObjectByName(name);
  // Robot surfaces wholly inside the jorts are left out of the private copy.
  const wear=[[rig.body,y=>y<.372,'Tee'],[rig.arms[0],null,'SleeveL'],[rig.arms[1],null,'SleeveR'],
    [rig.legs[0],y=>y>-.19],[rig.legs[1],y=>y>-.19]];
  const joint=o=>o.children.find(m=>m.isMesh&&m.geometry.attributes.finishSlot);
  const helmet=joint(rig.head),lenses=part('Lenses'),wire=part('Wire'),cloth=part('Jorts');
  if(!helmet||!lenses||!wire||!cloth?.isSkinnedMesh)return;
  const prepared=[];
  for(const [socket,covered,...names] of wear){
    const mesh=joint(socket);
    if(!mesh)return;
    const bare=socket.userData.contactHinge?.rest??mesh.geometry;
    const pieces=[covered?uncovered(bare,covered):bare];
    for(const name of names){
      const piece=part(name);
      if(!piece?.geometry.attributes.color)return;
      const g=piece.geometry,n=g.attributes.position.count,tags=new T.BufferAttribute(new Float32Array(4*n),4);
      for(let i=0;i<n;i++)tags.setXY(i,piece.material.metalness,piece.material.roughness);
      g.setAttribute('finishSlot',tags);
      pieces.push(g);
    }
    const geometry=mergeGeometries(pieces);
    if(!geometry)return;
    prepared.push({socket,mesh,geometry});
  }
  for(const {socket,mesh,geometry} of prepared){
    socket.userData.contactHinge?.geo.dispose();
    delete socket.userData.contactHinge;
    mesh.geometry=geometry;
  }
  // Occlude the display pixels behind the smoked lenses, including at
  // glancing angles. Keep the luminous ear discs and the whole visor.
  const face=helmet.geometry,{position,finishSlot}=face.attributes,indices=[];
  for(let i=0;i<face.index.count;i+=3){
    const a=face.index.getX(i);
    if(finishSlot.getZ(a)>0&&position.getZ(a)>.3)continue;
    indices.push(a,face.index.getX(i+1),face.index.getX(i+2));
  }
  helmet.geometry=face.clone().setIndex(indices);
  for(const o of [lenses,wire]){
    o.position.set(0,0,0);o.castShadow=rig.casting;rig.head.add(o);
  }
  // Share the guest reflection cards so the cloth sits in the same light.
  const {envMap,envMapIntensity}=joint(rig.body).material;
  Object.assign(cloth.material,{envMap,envMapIntensity});
  return fitJorts(rig,cloth);
}

function attention(){
  const c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#102e45';ctx.strokeStyle='#fff2c3';ctx.lineWidth=5;
  ctx.beginPath();ctx.arc(64,55,49,0,2*Math.PI);ctx.fill();ctx.stroke();
  ctx.font='1000 86px system-ui';ctx.fillStyle='#ffce40';ctx.textAlign='center';ctx.fillText('!',64,85);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  return new T.SpriteMaterial({map,depthWrite:false});
}
export function shopkeepers(parent,d,warm=false){
  const shop=d.shop,room=shop.row[1],ink=attention();
  const pair=shop.merchants.map((m,i)=>{
    const styles=i===2?['','sunRash','stripe']:i?['','navyRash','trunks']:null;
    const b=guest(parent,i===2?0x794cc8:i?0x0c9caa:0xf5b82e,false,null,true,
      {wardrobe:'owner-'+m.name,clothes:wardrobeParts(styles,false)});
    b.root.visible=false;
    b.root.name='Shopkeeper '+m.name;
    const mark=new T.Sprite(ink);mark.visible=false;mark.name='Attention '+m.name;mark.scale.setScalar(.61);parent.add(mark);
    return {b,m,mark};
  });
  let requested=false,capRequested=false,bella=null,drape=null;
  function install(asset){
    const [crest,bench,pip,bolt]=['Crest','Workshop','PipHat','BoltHat'].map(n=>asset.getObjectByName(n));
    if(![crest,bench,pip,bolt].every(o=>o?.isMesh&&o.geometry.attributes.color))return;
    for(const mesh of [crest,bench]){
      mesh.position.set(room.x,8,room.z);mesh.rotation.set(0,room.angle,0);parent.add(mesh);
    }
    // Bellabot goes bareheaded. PipHat stays in the asset for a few park
    // regulars (bow-hat.js), so only Bolt's hat is mounted here.
    bolt.position.set(0,0,0);bolt.rotation.set(0,0,0);
    // Keep a group between the accessory and the asynchronous guest installer.
    const mount=new T.Group();mount.add(bolt);pair[1].b.head.add(mount);
  }
  function preparePair(){
    if(requested)return;
    requested=true;
    parkAsset('Bellabot',kit=>{bella=kit},'bellaflare-1010');
    loadShopkeepers(install);
  }
  function prepareCap(b){
    if(capRequested)return;
    capRequested=true;
    parkAsset('RivetCap',asset=>b.head.add(asset),'terrace-1');
  }
  // A restored plaza can show the pair on its first camera cut.
  if(shop.open||shop.reveal!=null)preparePair();
  if(warm)prepareCap(pair.find(({m})=>m===shop.terrace.keeper).b);
  const frustum=new T.Frustum(),projection=new T.Matrix4(),bounds=new T.Sphere(new T.Vector3(),1.9);
  return (s,camera,p)=>{
    const range=shop.reveal!=null?10:Math.hypot(camera.position.x-d.origin-room.x,camera.position.z-room.z);
    // The opening and evacuation give the shop kit time to decode while
    // the real owners are still backstage. A dev jump can skip those beats.
    if(!requested&&(d.opening?.playing||d.evac?.pending||shop.open||range<67))preparePair();
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    if(bella&&pair[0].b.root.userData.visitor){
      drape=dressBella(pair[0].b,bella);
      bella=null;
    }
    for(const [i,{b,m,mark}] of pair.entries()){
      const root=b.root;
      const upper=m===shop.terrace.keeper;
      const distance=upper?Math.hypot(camera.position.x-d.origin-m.x,camera.position.z-m.z,camera.position.y-20):range;
      mark.visible=false;
      root.visible=false;
      if(!m.shown()){
        // The Works clear precedes power-on and Rivet's first reveal.
        if(upper&&d.works?.cleared)prepareCap(b);
        continue;
      }
      const q=m.pose(s.time);
      bounds.center.set(d.origin+q.x,q.y+.75,q.z);
      // Both the plaza and the upper promenade have long sightlines.
      const visible=distance<17||frustum.intersectsSphere(bounds);
      // Restores may skip the clear. Prepare on approach or a direct cut.
      if(upper&&(distance<67||visible))prepareCap(b);
      if(!visible)continue;
      root.visible=true;
      b.cast(distance<17);
      const dx=p.x-d.origin-q.x,dz=p.z-q.z;
      const t=s.time+i*.56,side=i?1:-1;
      root.position.set(q.x,q.y,q.z);
      const yaw=Math.atan2(dx,dz)-q.h;
      const follow=Math.max(0,Math.min(1,(5-Math.hypot(dx,dz))*.5));
      const waving=!q.cower&&!q.walk&&(upper?!shop.terraceGreeted:!shop.greeted), speaking=shop.talking===m.name;
      const hop=waving?Math.max(0,Math.sin(4*t))**2:0;
      root.position.y+=hop*(shop.reveal!=null?.17:.075);
      root.rotation.set(0,q.h,0);
      b.head.rotation.set(-.08+.06*Math.sin(4*t),follow*Math.max(-.77,Math.min(.77,Math.atan2(Math.sin(yaw),Math.cos(yaw)))),.08*side);
      b.body.position.y=0;
      b.body.rotation.set(speaking?.08:0,0,side*(waving?.048:.018)*Math.sin(t*4));
      if(speaking)b.head.rotation.x+=.106*Math.sin(t*6);
      else if(shop.talking&&shop.talking!=='counter')b.head.rotation.y=-side*.68;
      for(let j=0;j<2;j++){
        const sign=j?1:-1,lead=j===(upper?0:i);
        if(waving)b.arms[j].rotation.set(lead?.25:-.08,0,sign*(lead?2.13+.38*Math.sin(9*t):.29));
        else b.arms[j].rotation.set(speaking&&lead?-.76-.12*Math.sin(6*t):-.05,0,sign*(speaking&&lead?.62:.17));
        b.legs[j].rotation.set(q.walk?sign*.62*q.walk*Math.sin(q.s*4.2):0,0,0);
        if(q.walk)b.arms[j].rotation.x=-sign*.5*q.walk*Math.sin(q.s*4.2);
        // Crouched at the counter: knees bent, both hands over the cap, shaking.
        if(q.cower){
          b.legs[j].rotation.x=-.62*q.cower;
          b.arms[j].rotation.set(-.95*q.cower,0,sign*(2.02+.05*Math.sin(s.time*31+j))*q.cower);
        }
      }
      if(q.cower){
        const shake=.022*Math.sin(s.time*37)*q.cower;
        root.position.y-=.09*q.cower;root.position.x+=shake;
        b.body.rotation.x=.13*q.cower;b.body.rotation.z=shake;
        b.head.rotation.set(.1*q.cower+shake,.3*Math.sin(s.time*1.7)*q.cower,shake*2);
      }
      // Recoil at the counter without moving the conversation target,
      // hiding its prompt or interrupting Rivet's trip through the door.
      if(q.react){
        const k=Math.min(1,q.react.stagger);
        b.body.rotation.x+=.54*q.react.tilt;
        b.head.rotation.x+=.23*k;
        b.head.rotation.z+=.11*k*q.react.side;
        for(const arm of b.arms)arm.rotation.x-=.52*k;
      }
      if(!i)drape?.();
      mark.visible=waving&&distance<27&&!s.fitAmount&&!s.free&&!shop.talking;
      mark.position.set(q.x,root.position.y+1.86+.05*Math.sin(t*4),q.z);
    }
  };
}
