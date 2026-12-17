import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.263.0-dev';

// Mesh origins are the axis of the sweep and the leading end of each wake.
export function moveTrails(scene,makeFallback){
  const up=new T.Vector3(0,1,0),aft=new T.Vector3();
  let sweep,wake,helix,fallback;
  parkAsset('Motion',asset=>{
    const parts=['Sweep','Wake','Helix'].map(name=>asset.getObjectByName(name));
    if(!parts.every(m=>m?.isMesh&&m.geometry.attributes.color))return;
    for(const m of parts){
      m.visible=m.receiveShadow=m.castShadow=false;
      m.material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,
        transparent:true,depthWrite:false,forceSinglePass:true});
    }
    fallback?.(null,{barrel:0,sweepOut:0});
    scene.add(asset);
    [sweep,wake,helix]=parts;
  },'0.267.0-dev');
  return (p,pose,s)=>{
    if(!sweep){
      if(fallback||pose.sweepOut>0||pose.barrel>0)(fallback??=makeFallback(scene))(p,pose);
      return;
    }
    const {heading,sweepOut,flare,roll}=pose;
    sweep.visible=sweepOut>.01;
    if(sweep.visible){
      sweep.position.set(p.x,p.y+.72,p.z);
      sweep.rotation.set(.06,heading,.04,'YXZ');
      sweep.scale.setScalar(.61+.38*flare);
      sweep.material.opacity=sweepOut;
    }
    wake.visible=helix.visible=false;
    if(s.flight!=='dive')return;
    const t=s.diveTime-s.hangDuration;
    const open=Math.min(1,Math.max(0,1+t/(s.corkscrew?.13:.067)));
    if(!open)return;
    const m=s.corkscrew?helix:wake;
    m.visible=true;
    m.position.set(p.x,p.y+(s.corkscrew?.16:.68),p.z);
    aft.set(-p.vx,Math.max(10,-p.vy),-p.vz).normalize();
    m.quaternion.setFromUnitVectors(up,aft);
    m.rotateY(s.corkscrew?-roll:p.face);
    const pulse=Math.exp(-Math.abs(t)*19);
    const radius=.66+.34*open+.21*pulse;
    m.scale.set(radius,open*(.78+.25*pulse+.25*Math.min(1,Math.max(0,-p.vy-10)/9)),radius);
    m.material.opacity=open;
  };
}
