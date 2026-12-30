// Near-camera rendering only. Simulation routes and ring ownership are unaffected.
import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {guestSlot} from './guest-art.js?v=0.1513.0-dev-style1161-hull1162';

const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const mix=(a,b,u)=>a+(b-a)*u;
export function visitorLook(t,seed,moving,sun){
  const clock=t*(.29+(seed%3)*.07)+seed*2.399;
  const glance=(.53*Math.sin(clock)+.18*Math.sin(clock*2.7+.4))*(moving?.64:.36);
  // Long, staggered quiet windows avoid a "chorus line" of gestures.
  const span=15.3+seed%6*2.7,u=((t+seed*4.71)%span+span)%span;
  const shade=sun?smooth((u-.55)/.32)*smooth((2.32-u)/.47):0;
  return {yaw:mix(glance,glance*.42,shade),pitch:-.07+.072*Math.sin(clock*.74)-.32*shade,shade};
}
export function visitorShoulders(b,phase,pace,look,seed){
  const lift=look.shade,swing=Math.sin(phase)*(.26+.29*pace);
  const arms=b.arms.length?b.arms:b.contactArms?.();
  if(!arms)return;
  b.personalityArms=!b.arms.length?arms:null;
  for(let i=0;i<arms.length;i++){
    const side=i?1:-1,a=arms[i],shade=i===seed%2?lift:0;
    a.userData.walkShoulderY??=a.position.y;
    a.position.y=a.userData.walkShoulderY+.17*shade;
    a.userData.sunShade=shade;
    a.rotation.set(mix(side*swing,-2.31,shade),-.34*side*shade,side*(.085-.48*shade));
  }
}
export function resetVisitorShoulders(b){
  if(!b.personalityArms)return;
  for(const a of b.personalityArms){
    if(a.userData.walkShoulderY!==undefined)a.position.y=a.userData.walkShoulderY;
    a.userData.sunShade=0;
  }
  b.personalityArms=null;b.restoreContactArms?.();
}
// Closed lids use the same cyan as the eyes and the curved visitor visor,
// with thicker centre pixels. Near and far generate from one profile.
const eyeShape=[.34,.21,.11,.05,0,0,.05,.11,.21,.34];
export function lidPixels(center=.115,y=.012,z=.406,coarse=false){
  const result=[],n=coarse?5:10,px=coarse?.0243:.0121;
  for(const side of [-1,1])for(let i=0;i<n;i++){
    const x=side*center+(i-(n-1)/2)*px,row=eyeShape[i*(coarse?2:1)];
    const Y=y+row*.13;
    result.push([px,.012,x,Y,z-.82*x*x]);
    if(!coarse&&i>=2&&i<=7)result.push([px,.010,x,Y-.011,z-.82*x*x]);
  }
  return result;
}
const beds=new WeakMap();
export function visitorLids(b,asleep){
  if(!asleep){
    if(b.lidMesh&&b.lidMesh.geometry===b.lidBed){b.lidMesh.geometry=b.lidOpen;b.lidMesh.userData.closedLids=false}
    b.lidMesh=null;return;
  }
  const mesh=b.head.children.find(o=>o.isMesh),open=mesh?.geometry;
  if(!mesh||!open||mesh===b.lidMesh&&open===b.lidBed)return;
  if(!open.attributes.finishSlot)return; // Ordinary offline fallback rig stays intact.
  let sleep=beds.get(open);
  if(!sleep){
    const source=open.index?open.toNonIndexed():open.clone(),tags=source.attributes.finishSlot,p=source.attributes.position;
    for(let i=0;i<p.count;i++)if(tags.getZ(i)>.95)p.setXYZ(i,0,0,0);
    const parts=[source];
    for(const [w,h,x,y,z] of lidPixels()){
      const v=new T.PlaneGeometry(w,h).toNonIndexed();v.deleteAttribute('uv');v.translate(x,y,z);parts.push(guestSlot(v,4));
    }
    sleep=mergeGeometries(parts);
    parts.forEach(g=>g.dispose());
    if(!sleep)return;
    sleep.computeBoundingSphere();beds.set(open,sleep);
  }
  b.lidMesh=mesh;b.lidBed=sleep;b.lidOpen=open;mesh.geometry=sleep;mesh.userData.closedLids=true;
}
