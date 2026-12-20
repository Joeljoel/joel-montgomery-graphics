import * as T from './vendor/three.module.min.js';
import ranges from './carrier-foot-ranges.js?v=0.464.0-dev';
import {sockets,angle} from './carrier-steps.js?v=0.464.0-dev';
const up=new T.Vector3(0,1,0),X=new T.Vector3(1,0,0);
export function carrierLegs(rig,hull,name,metal){
  const recipe=ranges[name],base=hull.geometry;
  if(!recipe||!base.index)return null;
  const index=base.index.array, keep=new Uint8Array(index.length).fill(1);
  function pick(a,hide){
    const geo=new T.BufferGeometry();
    for(const [k,v] of Object.entries(base.attributes))geo.setAttribute(k,v);
    const ix=[];
    for(const [s,n] of a)for(let i=s*3;i<(s+n)*3;i++){ix.push(index[i]);if(hide)keep[i]=0}
    geo.setIndex(ix);
    return geo;
  }
  const mounts=[];
  const clip=(geo,mat)=>{const mesh=new T.Mesh(geo,mat);mesh.castShadow=true;mesh.receiveShadow=true;return mesh};
  const linkGeo=new T.CylinderGeometry(.115,.18,1,10);
  const cupGeo=new T.CylinderGeometry(.255,.21,.29,12);
  const vp=new T.Vector3(),at=new T.Vector3(),hp=new T.Vector3(),knee=new T.Vector3(),d=new T.Vector3();
  const q=new T.Quaternion(),rq=new T.Quaternion(),q2=new T.Quaternion();
  for(let i=0;i<4;i++){
    const [x,z]=sockets[i],a=recipe[i];
    if(a.some(part=>part.some(([s,n])=>(s+n)*3>index.length)))return null;
  }
  for(let i=0;i<4;i++){
    const [x,z]=sockets[i],a=recipe[i],sole=new T.Group(),cap=new T.Group();
    const boot=clip(pick(a[0],true),hull.material),k=clip(pick(a[1],true),hull.material);
    boot.position.set(-x,0,-z);sole.add(boot);k.position.set(-x,-.76,-z);cap.add(k);
    const pin=clip(cupGeo,metal),bar=clip(linkGeo,metal);
    rig.add(sole,cap,pin,bar);
    mounts.push({sole,cap,pin,bar,x,z});
  }
  const idx=[];for(let i=0;i<index.length;i++)if(keep[i])idx.push(index[i]);
  const shell=pick([],false);shell.setIndex(idx);hull.geometry=shell;
  return (p,b)=>{
    // Translate body into load, then solve four individual anchors in the resulting rig space.
    if(p&&b.state!=='aim'&&b.state!=='lob'){
      rig.position.x+=p.body.x;rig.position.y+=p.body.y;rig.position.z+=p.body.z;
      rig.rotation.z+=p.body.roll;rig.rotation.x+=p.body.pitch;
    }
    rig.updateMatrix();rig.updateWorldMatrix(true,false);rig.getWorldQuaternion(rq).invert();
    for(let i=0;i<mounts.length;i++){
      const {sole,cap,pin,bar,x,z}=mounts[i],f=p?.feet[i];
      pin.visible=bar.visible=!!f;
      if(!f){
        sole.position.set(x,0,z);cap.position.set(x,.76,z);
        sole.quaternion.identity();cap.quaternion.identity();continue;
      }
      vp.set(f.x,f.y+f.h,f.z);rig.worldToLocal(vp);
      sole.position.copy(vp);
      q.setFromAxisAngle(up,f.yaw);q2.setFromAxisAngle(X,f.pitch);sole.quaternion.copy(rq).multiply(q).multiply(q2);
      hp.set(x*.91,1.06,z*.95);
      // Hock moves toward the ankle as weight comes on; protected by the existing armoured cap.
      at.set(0,.48,0).applyQuaternion(sole.quaternion).add(vp);
      knee.copy(hp).lerp(at,.50).addScaledVector(up,-.08+f.h*.19);
      knee.x+=Math.sign(x)*(.095+f.h*.32);
      cap.position.copy(knee);d.subVectors(hp,at);
      cap.quaternion.setFromUnitVectors(up,d.clone().normalize());
      pin.position.copy(knee);pin.rotation.z=Math.PI/2;
      d.subVectors(hp,at);bar.position.copy(hp).lerp(at,.5);
      bar.scale.y=d.length();bar.quaternion.setFromUnitVectors(up,d.normalize());
    }
  };
}
