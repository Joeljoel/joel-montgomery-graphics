import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.263.0-dev';

// One animated stream. The initial tangent is the rotor axis, then the
// exhaust trails the moving body as Joelbot pitches over for the dash.
export function turbineJet(scene){
  const root=scene.getObjectByName('Joelbot'),fallback=root.getObjectByName('Chassis');
  const jet=new T.Group(),pieces=[];
  jet.name='Turbine jet';jet.visible=false;scene.add(jet);
  parkAsset('TurbineJet',asset=>{
    asset.traverse(m=>{
      if(!m.isMesh)return;
      const pos=m.geometry.attributes.position;
      m.material=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false});
      m.castShadow=m.receiveShadow=false;m.frustumCulled=false;
      m.renderOrder=m.name==='Corona'?3:2;
      pieces.push({pos,rest:pos.array.slice(),m});
    });
    jet.add(asset);
  },'0.266.0-dev');
  const origin=new T.Vector3(),axis=new T.Vector3(),trail=new T.Vector3();
  const right=new T.Vector3(),up=new T.Vector3(),v=new T.Vector3();
  const tangent=new T.Vector3();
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
    axis.set(0,0,-1).transformDirection(mount.matrixWorld);
    const jump=kind==='double'||kind==='charged';
    trail.set(0,jump?-.96:kind==='dash'?.23:.035,-1).transformDirection(root.matrixWorld);
    // A somersault can rotate the nozzle away from the trail.
    if(axis.dot(trail)<-.12)trail.copy(axis);
    const distance=origin.distanceTo(camera.position);
    const length=Math.min(distance-.31,power*(1+.052*Math.sin(s.time*57)));
    if(length<.07)return;
    const width=Math.min(1.13,.68+.35*power),fade=Math.min(1,power*4,length*5);
    right.set(1,0,0).transformDirection(mount.matrixWorld);

    jet.position.copy(origin);jet.visible=true;
    for(const {pos,rest,m} of pieces){
      m.material.opacity=fade;
      for(let i=0;i<pos.count;i++){
        const j=3*i,t=-rest[j+2],d=t*length;
        // Integrate an exponential tangent blend, preserving the exit direction at t=0.
        const mix=1-Math.exp(-d/.18),near=.18*mix;
        tangent.lerpVectors(axis,trail,mix);
        up.crossVectors(right,tangent).normalize();
        v.copy(axis).multiplyScalar(near).addScaledVector(trail,d-near);
        v.addScaledVector(right,rest[j]*width).addScaledVector(up,rest[j+1]*width);
        pos.setXYZ(i,v.x,v.y,v.z);
      }
      pos.needsUpdate=true;
    }
  };
}
