// Formed underframe for the raft-return lift over the Palm River terrace.
// Scenery only. It hangs below the rollers, between the existing rails, and joins the caller's rack
// batch, so it adds no draw call and no shadow caster.
import * as T from './vendor/three.module.min.js';
import {part} from './models.js?v=0.1609.0-dev';

const cube=new T.BoxGeometry(),bolt=new T.CylinderGeometry(.036,.036,.045,6);
// A cropped corner plate: square to the rail (x=0), clipped where the braces leave it.
const plate=(()=>{
  const s=new T.Shape([[0,-.36],[.17,-.36],[.44,-.1],[.44,.1],[.17,.36],[0,.36]].map(p=>new T.Vector2(...p)));
  return new T.ExtrudeGeometry(s,{depth:.035,bevelEnabled:false,steps:1}).translate(0,0,-.0175).rotateX(Math.PI/2);
})();

// runs: [start, end] of each belt centreline. joint: the head of the pier between them.
export function palmReturnFrame(rack,runs,joint,pierAngle,{navy,steel,brace}){
  const place=(origin,q)=>(geometry,color,x,y,z,w=1,h=1,d=1,turn=0)=>{
    const m=part(rack,geometry,color,x,y,z);
    m.scale.set(w,h,d);m.position.applyQuaternion(q).add(origin);
    m.quaternion.setFromAxisAngle(new T.Vector3(0,1,0),turn).premultiply(q);
    return m;
  };
  for(const [a,b] of runs){
    const A=new T.Vector3(...a),B=new T.Vector3(...b),flat=Math.hypot(B.x-A.x,B.z-A.z),run=A.distanceTo(B);
    const pitch=Math.atan2(B.y-A.y,flat);
    // Local frame: x across the belt, y square to it, z uphill.
    const q=new T.Quaternion().setFromEuler(new T.Euler(-pitch,Math.atan2(B.x-A.x,B.z-A.z),0,'YXZ'));
    // sole: underside of the existing rails.
    const add=place(A.clone().add(B).multiplyScalar(.5),q),sole=-.2*Math.cos(pitch)-.29;
    const reach=run/2-.34,bays=Math.round(2*reach/2.3),bay=2*reach/bays;
    // Inward bottom flanges turn the plain rails into channel stringers.
    for(const side of [-1,1])add(cube,navy,side*1.42,sole-.01,0,.36,.07,run);
    for(let i=0;i<=bays;i++){
      const z=-reach+i*bay;
      add(cube,steel,0,sole+.04,z,2.8,.12,.2);
      for(const side of [-1,1]){
        add(plate,steel,side*1.57,sole-.06,z,1,1,1,side>0?Math.PI:0);
        for(const dz of [-.2,.2])add(bolt,navy,side*1.46,sole-.085,z+dz);
      }
      if(i===bays)continue;
      // One flat per bay, reversing each time, from plate to plate.
      const dir=i%2?-1:1,w=2.5,d=bay-.24;
      add(cube,brace,0,sole-.035,z+bay/2,.13,.05,Math.hypot(w,d),dir*Math.atan2(w,d));
    }
  }
  // Bolted cheek plates and a brace collar where the pier takes both runs.
  const add=place(new T.Vector3(...joint),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),pierAngle));
  const face=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2);
  add(cube,steel,0,-1.98,0,.46,.24,.48);
  for(const side of [-1,1]){
    add(cube,steel,0,-.76,side*.215,.78,.5,.05);
    for(const x of [-.27,.27])for(const y of [-.62,-.9])add(bolt,navy,x,y,side*.25).quaternion.multiply(face);
  }
}
