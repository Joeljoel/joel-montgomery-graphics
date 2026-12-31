// Optional Filter Works chase skin. All distances are in chase-pad coordinates.
// The station owns locomotion, warning geometry, impact and every timer.
import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.1588.0-dev';
import {bossFace} from './boss-face.js?v=0.337.0-dev';

const up=new T.Vector3(0,1,0);
// Fit the moving hook tips to the existing deck. Project two small,
// immutable jaw profiles and the hinge into the wrist frame, without
// querying the world or modifying the station's invisible hit volume.
const local=new T.Matrix4();
function fitHook(wrist,tips,side,rail,dig){
  wrist.updateMatrix();
  let lo=0,outer=0;
  for(let i=-1;i<2;i++){
    const mesh=i<0?wrist:tips[i];
    if(i>=0){
      mesh.updateMatrix();
      local.multiplyMatrices(wrist.matrix,mesh.matrix);
    }else local.copy(wrist.matrix);
    const m=local.elements,p=mesh.geometry.attributes.position;
    for(let j=0;j<p.count;j++){
      const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
      lo=Math.min(lo,x*m[1]+y*m[5]+z*m[9]);
      outer=Math.max(outer,side*(x*m[0]+y*m[4]+z*m[8]));
    }
  }
  wrist.position.y=Math.max(wrist.position.y,(dig?-.105:.008)-lo);
  wrist.position.x=side*Math.min(side*wrist.position.x,rail-outer);
}
export function loadCrawler(root,original,station,finish,ready){
  parkAsset('Crawler',library=>{
    const parts=Object.fromEntries(library.children.map(o=>[o.name,o]));
    const keys='Hull Glass Castings Boiler Pipework Lamps Knee Boot Boom Piston Cuff Elbow Wrist Hook Inner Hazard Turret CanLeft CanRight CanLid CanSeal AmberLeft AmberRight AmberSeal'.split(' ');
    if(!keys.every(k=>parts[k]?.isMesh&&parts[k].geometry.attributes.color))return;
    for(const m of new Set(keys.map(k=>parts[k].material))){
      if(m.name==='Rubber')continue;
      finish(m);
      m.envMapIntensity=m.name==='Alloy'?.92:.25;
    }
    const rig=new T.Group();rig.name='Crawler asset';
    const hull=new T.Group();rig.add(hull);
    for(const key of keys.slice(0,6))hull.add(parts[key]);
    const head=parts.Turret;
    hull.add(head);parts.Glass.position.sub(head.position);head.add(parts.Glass);
    head.name='Revolving head';
    const drum=[parts.CanLeft,parts.CanRight,parts.CanLid,parts.CanSeal];
    const amberDrum=[parts.AmberLeft,parts.AmberRight,parts.CanLid.clone(),parts.AmberSeal];
    parts.Lamps.material.emissive.setHex(0xea5705);
    const display=bossFace(parts.Glass,'chase',.375,.345);
    const copy=(key,parent=rig)=>{
      const o=parts[key].clone();parent.add(o);return o;
    };
    const feet=[-1,1].flatMap(side=>[-1,1].map(end=>({
      side,end,knee:copy('Knee'),boot:copy('Boot')
    })));
    function makeArm(s){
      const wrist=copy('Wrist');
      const tips=[-1,1].map(k=>{
        const jaw=copy(s<0?(k<0?'Hazard':'Inner'):'Hook',wrist);
        jaw.scale.x=k;return jaw;
      });
      return {s,tips,wrist,boom:copy('Boom'),cuff:copy('Cuff'),rod:copy('Piston'),
        elbow:copy('Elbow'),base:new T.Vector3(),target:station.arms[s>0?1:0]};
    }
    const arms=[makeArm(-1),makeArm(1)];
    rig.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});
    const axis=new T.Vector3();
    // The Blender links point along local Y. The cuff rides the piston.
    function join(m,a,b){
      axis.subVectors(b,a);m.position.copy(a);
      m.scale.y=axis.length();m.quaternion.setFromUnitVectors(up,axis.normalize());
    }
    const B=station.boss;
    function update(t){
      const drag=B.mode==='drag'&&(!station.pad.works||B.stepping)||!!B.turning;
      const lift=.04*Math.sin(t*3.2)+B.heave;
      const sway=B.sway||0,surge=B.surge||0;
      hull.position.set(sway,lift,surge);
      hull.rotation.set(B.lean,B.twist,B.bank);
      for(const f of feet){
        const travelled=station.pad.works?(B.stride||0)/1.84:B.gait*2;
        const stride=(travelled+(f.side===f.end?0:.5))%1;
        const kick=drag?Math.max(0,Math.sin(stride*2*Math.PI)):0;
        const x=f.side*2.16,z=f.end*1.655;
        // Pull under a stationary foot for half the step. Swing it
        // forward on the raised half, indexed to distance along the floor.
        const reach=station.pad.works?
          (stride<.5?-.46+.92*T.MathUtils.smoothstep(stride,0,.5):.46-1.84*(stride-.5)):
          .29*Math.cos(stride*2*Math.PI);
        f.boot.position.set(x+.065*f.side*kick,.019+.21*kick,z+(drag?reach:0));
        f.knee.position.set(x+.46*sway,.48*lift+.11*kick,z+.47*(f.boot.position.z-z)+.46*surge);
        f.knee.rotation.x=-.23*(f.boot.position.z-z)+.3*surge;f.knee.rotation.z=-.3*sway;
      }
      for(const a of arms){
        const {s,wrist,base,elbow,target:w}=a;
        base.set(s*2.74,2.67,.52).applyQuaternion(hull.quaternion).add(hull.position);
        wrist.position.set(w.x,w.y,w.z);
        wrist.rotation.set(w.pitch,w.yaw,0,'YXZ');
        a.tips[0].rotation.z=-w.open;a.tips[1].rotation.z=w.open;
        const grip=station.worksGrip?w.grip||0:0;
        for(const tip of a.tips)tip.scale.set(Math.sign(tip.scale.x)*(1-.48*grip),1,1-.59*grip);
        const dig=Math.abs(w.pitch)<.18&&w.y<1.78;
        fitHook(wrist,a.tips,Math.sign(w.x),station.worksGrip||station.openReach?Infinity:station.pad.w/2-.26,dig);
        elbow.position.set(w.ex,w.ey,w.ez);
        join(a.boom,base,elbow.position);join(a.rod,elbow.position,wrist.position);
        a.cuff.position.copy(a.rod.position);a.cuff.quaternion.copy(a.rod.quaternion);a.cuff.scale.copy(a.rod.scale);
      }
    }
    ready({update,display,head,drum,amberDrum,arms});original.visible=false;root.add(rig);
  },'0.1236.0-dev');
}
