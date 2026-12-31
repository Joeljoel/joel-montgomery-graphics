import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.1593.0-dev';
import {rideExhaust} from './summit-ride-pose.js?v=0.1593.0-dev';

// The authored stream points down local -Z. Keep it rigid and anchor
// the ignition point on the moving lens even during the dash tuck.
export function turbineJet(scene){
  const root=scene.getObjectByName('Joelbot'),fallback=root.getObjectByName('Chassis');
  const jet=new T.Group(),pieces=[];
  jet.name='Turbine jet';jet.visible=false;scene.add(jet);
  parkAsset('TurbineJet',asset=>{
    asset.traverse(m=>{
      if(!m.isMesh)return;

      m.material=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false});
      m.castShadow=m.receiveShadow=false;m.frustumCulled=false;
      m.renderOrder=m.name==='Corona'?3:2;
      pieces.push(m);
    });
    jet.add(asset);
  },'0.266.0-dev');
  const origin=new T.Vector3(),axis=new T.Vector3(),back=new T.Vector3(0,0,-1);
  let socket;
  return (s,power,kind,camera)=>{
    jet.visible=false;
    if(!kind||power<=.01||!pieces.length||!root.visible)return;
    socket??=root.getObjectByName('Charge');
    const mount=socket||fallback;
    mount.updateWorldMatrix(true,false);
    if(socket)origin.set(0,0,-.012);
    else origin.set(0,.49,-.317);
    origin.applyMatrix4(mount.matrixWorld);
    (kind==='ride'?rideExhaust(axis,s.rideSlope):axis.copy(back)).transformDirection(root.matrixWorld);
    const distance=origin.distanceTo(camera.position);
    const length=Math.min(distance-.31,power*(1+.052*Math.sin(s.time*57)));
    if(length<.07)return;
    const width=Math.min(1.13,.68+.35*power),fade=Math.min(1,power*4,length*5);
    jet.position.copy(origin);
    jet.quaternion.setFromUnitVectors(back,axis);
    jet.scale.set(width,width,length);
    jet.visible=true;
    for(const m of pieces)m.material.opacity=fade;
  };
}
