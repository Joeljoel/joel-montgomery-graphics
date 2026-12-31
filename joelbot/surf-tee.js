import {parkAsset} from './park-assets.js?v=0.1593.0-dev';
import * as T from './vendor/three.module.min.js';

let kit;
// The shirt is sewn in one piece in Chassis space. Bend only the sleeve
// courses around the real ball joint. Swing, without twisting the cotton
// when an arm rolls at the wrist or reaches up.
function bindSleeve(geometry,arm,side){
  const axis=new T.Vector3(side,0,0),direction=new T.Vector3(),swing=new T.Quaternion();
  const bend=new T.Quaternion(),v=new T.Vector3(),last=new T.Vector3();
  const {position:p,normal:n}=geometry.attributes,rows=new Map();
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)*side;
    if(x<=.2931)continue;
    if(!rows.has(x))rows.set(x,[]);
    rows.get(x).push({i,offset:new T.Vector3().fromBufferAttribute(p,i).sub(arm.position),
      normal:new T.Vector3().fromBufferAttribute(n,i)});
  }
  const bands=Array.from(rows,([x,vs])=>({weight:Math.min(1,(x-.293)/.084),vs}));
  return ()=>{
    direction.set(0,-1,0).applyQuaternion(arm.quaternion);
    if(last.distanceToSquared(direction)<1e-9)return;
    last.copy(direction);
    swing.setFromUnitVectors(axis,direction);
    for(const {weight,vs} of bands){
      bend.identity().slerp(swing,weight);
      for(const {i,offset,normal} of vs){
        v.copy(offset).applyQuaternion(bend).add(arm.position);
        p.setXYZ(i,v.x,v.y,v.z);
        v.copy(normal).applyQuaternion(bend);
        n.setXYZ(i,v.x,v.y,v.z);
      }
    }
    p.needsUpdate=n.needsUpdate=true;
  };
}

export function vintageSurfTee(root){
  const [body,left,right]=['Chassis','LeftArm','RightArm'].map(n=>root.getObjectByName(n));
  if(!body||left?.parent!==body||right?.parent!==body)return ()=>{};
  let chosen=false,requested=false,shirt,L,R;
  const select=id=>{
    chosen=id===7;
    if(shirt)shirt.visible=chosen;
    if(!chosen||requested)return;
    requested=true;
    kit??=new Promise(resolve=>parkAsset('SurfTee',resolve,'raglan-1'));
    kit.then(asset=>{
      const garment=asset.getObjectByName('SurfTeeBody')?.clone(true);
      const cloth=garment?.getObjectByName('SurfRaglan');
      if(!cloth?.geometry?.attributes.normal)return;
      const geo=cloth.geometry=cloth.geometry.clone();
      geo.computeBoundingSphere();
      geo.boundingSphere.radius+=.16;
      L=bindSleeve(geo,left,1);
      R=bindSleeve(geo,right,-1);
      garment.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false}});
      shirt=garment;
      shirt.visible=chosen;
      body.add(shirt);
      select.tick();
    });
  };
  select.tick=()=>{if(chosen&&shirt){L();R()}};
  return select;
}
