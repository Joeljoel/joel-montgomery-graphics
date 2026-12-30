// Authored entrance leaves, driven by the same angle used by the plaza collision slats.
import {group,box,part} from './models.js?v=0.1570.0-dev';
import {parkAsset} from './park-assets.js?v=0.1570.0-dev';
const rightAngle=Math.PI/2;
export function palmGatewayPose(model){
  const left=model.getObjectByName('Hinge_Left'),right=model.getObjectByName('Hinge_Right');
  if(!left||!right)throw Error('Palm River gateway asset missing hinge pivots');
  return Object.freeze({left,right,setOpen(amount){
    const f=Math.min(1,Math.max(0,amount));
    left.rotation.y=rightAngle*f;
    right.rotation.y=-rightAngle*f;
  }});
}
export function loadPalmGateway(parent,gate,backup,piers,dressPots){
  let active,fallback=group(parent,gate.x,gate.y,gate.z);
  fallback.name='Palm entrance fallback leaves';fallback.rotation.y=rightAngle;fallback.scale.x=gate.spanScale;
  // Both leaves use the same local rectangular slat profiles. Keep the
  // hinges, materials and transforms distinct, share only their fixed buffers.
  const shapes=new Map();
  function slat(parent,color,x,y,z,w,h,d,r){
    const key=[w,h,d,r].join('/');
    const geometry=shapes.get(key);
    if(geometry)return part(parent,geometry,color,x,y,z);
    const mesh=box(parent,color,x,y,z,w,h,d,r);
    shapes.set(key,mesh.geometry);
    return mesh;
  }
  for(const [side,name] of [[1,'Hinge_Left'],[-1,'Hinge_Right']]){
    const p=group(fallback,-side*gate.hinge,0,-gate.inset);p.name=name;
    for(let i=0;i<7;i++){
      const a=(i+.5)*gate.len/7,h=gate.top-.19*Math.max(0,4-i)**1.24;
      slat(p,i%2?0x1a817f:0x197974,side*a,h/2,0,gate.len/7-.017,h,.18,.038);
    }
    for(const h of [1.18,3.55])slat(p,0x115052,side*gate.len*.5,h,0,gate.len,.19,.25,.035);
  }
  active=palmGatewayPose(fallback);
  function update(){
    active.left.rotation.y=rightAngle*gate.amount(1);
    active.right.rotation.y=-rightAngle*gate.amount(-1);
  }
  update();
  parkAsset('PalmRiverGateway',model=>{
    const pose=palmGatewayPose(model);
    model.position.set(gate.x,gate.y,gate.z);
    model.rotation.y=rightAngle;
    model.scale.x=gate.spanScale;
    parent.add(model);
    active=pose;update();fallback.visible=false;
    // The procedural leaves are retained only as a fallback, not drawn after mount.
    const visit=fallback.updateMatrixWorld;fallback.updateMatrixWorld=function retiredFallbackVisit(force){if(this.visible)visit.call(this,force)};
    backup.visible=false;piers.visible=false;
    dressPots?.(model);
  },'0.1444.0-dev');
  return update;
}
