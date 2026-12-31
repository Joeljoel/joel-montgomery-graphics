import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.1621.0-dev';

// Only the hem bones move. The shoulder yoke and turbine cutout follow Chassis.
export function fitPoncho(piece,fallback){
  let bones,reset,heading,drift=0,lift=0,vx=0,vy=0;
  parkAsset('Poncho',model=>{
    const cloth=model.getObjectByName('Serape');
    const joints=['FrontL','FrontR','BackL','BackR'].map(n=>model.getObjectByName(n));
    if(!cloth?.isSkinnedMesh||!joints.every(o=>o?.isBone))return;
    cloth.material=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,
      shininess:5,specular:0x11100e});
    cloth.castShadow=false;
    piece.scale.setScalar(1);
    piece.remove(fallback);
    piece.add(model);
    bones=joints;
  },'0.270.0-dev.3');
  return (p,s)=>{
    if(!bones||!piece.visible){heading=undefined;return}
    const dt=Math.min(.05,Math.max(0,s.elapsed||0));
    const fresh=reset!==s.resetId||heading===undefined;
    if(fresh){drift=lift=vx=vy=0;heading=p.face;reset=s.resetId}
    const delta=p.face-heading;
    heading=p.face;
    if(!dt)return;
    const turn=Math.atan2(Math.sin(delta),Math.cos(delta))/dt;
    const side=p.vx*Math.cos(heading)-p.vz*Math.sin(heading);
    const speed=Math.min(1,Math.hypot(p.vx,p.vz)/9);
    const sway=T.MathUtils.clamp(-side*.024-turn*.028,-.23,.23);
    const rise=.24*speed+Math.min(.12,Math.max(0,-p.vy)*.01);
    // Analytic critically damped springs, independent of display refresh.
    const a=Math.exp(-16*dt),x=drift-sway,y=lift-rise;
    const dx=vx+16*x,dy=vy+16*y;
    drift=sway+(x+dx*dt)*a;vx=(vx-16*dx*dt)*a;
    lift=rise+(y+dy*dt)*a;vy=(vy-16*dy*dt)*a;
    for(let i=0;i<4;i++){
      const sign=i%2?1:-1;
      const ripple=.036*speed*Math.sin(s.time*14+sign*1.2);
      bones[i].rotation.set(i<2?-.27*lift+ripple:lift+ripple,drift*.5,drift+sign*lift*.12);
    }
  };
}
