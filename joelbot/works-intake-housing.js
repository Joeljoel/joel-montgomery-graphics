import * as T from './vendor/three.module.min.js';
import {part,box} from './models.js?v=0.1609.0-dev';

// Sheet-metal casing for the six pressure modules on the Filter Works deck.
// It fills the same 5 x 6 footprint and 20..24 height as each module's collider
// and goes into the caller's existing bake, so it adds no draw. Plates have no
// hidden backs; their bevels do the work the old rounded box spent 300 faces on.
const shapes=new Map();
const shape=(key,make)=>shapes.get(key)??(shapes.set(key,make()),shapes.get(key));

function faces(quads){
  const p=[],n=[],u=new T.Vector3(),v=new T.Vector3();
  for(const [a,b,c,d] of quads){
    u.subVectors(new T.Vector3(...b),new T.Vector3(...a));
    v.subVectors(new T.Vector3(...d),new T.Vector3(...a));
    u.cross(v).normalize();
    for(const q of [a,b,c,a,c,d]){p.push(...q);n.push(u.x,u.y,u.z)}
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  return g;
}
// Two rectangles joined by four sloping walls. Corners run anticlockwise
// around the outward axis.
const walls=(lo,hi)=>lo.map((a,i)=>[a,lo[(i+1)%4],hi[(i+1)%4],hi[i]]);

// Pressed plate in the XY plane, facing +Z.
const plate=(w,h,t,b)=>shape(`p${w},${h},${t},${b}`,()=>{
  const r=(x,y,z)=>[[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]];
  const top=r(w/2-b,h/2-b,t);
  return faces(b?[top,...walls(r(w/2,h/2,0),top)]:[top]);
});
// Folded cover: upright skirt, sloping shoulder, flat top.
const cover=(w,d,h,skirt,b)=>shape(`c${w},${d},${h},${skirt},${b}`,()=>{
  const r=(x,z,y)=>[[-x,y,z],[x,y,z],[x,y,-z],[-x,y,-z]];
  const rim=r(w/2,d/2,skirt),top=r(w/2-b,d/2-b,h);
  return faces([...walls(r(w/2,d/2,0),rim),...walls(rim,top),top]);
});
const post=()=>shape('post',()=>new T.CylinderGeometry(.2,.2,2.68,12,1,true));

export function intakeHousing(kit,x,{teal,petrol,navy,deep,steel,silver,amber}){
  const Z=-18,cream=0xffe9b7,fold=0x2b5474;
  // Core. Its front plane stays exactly behind the louvre cassette.
  const solid=[box(kit,teal,x,21.68,Z,4.84,2.68,5.96),
    part(kit,cover(5,6,.34,.24,.1),petrol,x,20.01,Z)];
  // Rolled corner posts carry the cover and turn the sheet edges.
  for(const sx of [-1,1])for(const sz of [-1,1])part(kit,post(),petrol,x+sx*2.3,21.68,Z+sz*2.8);

  for(const side of [-1,1]){
    // u runs toward the walkway, v is world height, out leaves the casing.
    const put=(g,c,u,v,out)=>{
      const m=part(kit,g,c,x+side*out,v,Z+u);
      m.rotation.y=side*Math.PI/2;
      return m;
    };
    // A dark gasket shows as the seam around two removable panels.
    put(plate(5.24,2.6,.005,0),deep,0,21.66,2.42);
    for(const u of [-1.29,1.29]){
      put(plate(2.46,2.44,.065,.06),teal,u,21.66,2.425);
      for(const v of [20.6,22.72])put(plate(.12,.12,.045,.03),silver,u+Math.sign(u)*1.05,v,2.488);
    }
    // Walkway half: hinged door with a pressed field, latch and rating plate.
    put(plate(1.78,1.72,.04,.075),teal,1.29,21.66,2.488);
    put(plate(.27,.62,.03,.03),deep,.67,21.66,2.526);
    box(kit,amber,x+side*2.575,21.66,Z+.67,.06,.4,.11);
    put(plate(.66,.44,.02,.015),cream,1.52,22.02,2.526);
    for(const [i,w] of [.46,.46,.3].entries())put(plate(w,.045,.004,0),deep,1.52,22.13-i*.11,2.546);
    // Rear half: stiffening ribs rolled into one sheet.
    for(let i=0;i<4;i++)put(plate(1.86,.24,.065,.085),teal,-1.29,20.97+i*.46,2.488);
  }

  // Cover: bright drip edge, folded shoulder and one long swage on each face.
  solid.push(box(kit,steel,x,23.035,Z,5.02,.07,6.02),
    part(kit,cover(4.98,5.98,.93,.7,.2),navy,x,23.07,Z));
  for(const side of [-1,1]){
    const m=part(kit,plate(4.9,.36,.04,.05),fold,x+side*2.488,23.43,Z);
    m.rotation.y=side*Math.PI/2;
  }
  part(kit,plate(3.94,.36,.04,.05),fold,x,23.43,Z+2.988);
  solid.push(box(kit,steel,x,24.01,Z,4.46,.065,5.46));
  // Reuse the actual solid core, skirt and folded roof in the shadow batch.
  // Tiny fascia, plates and louvers already belong to the matching colour pass.
  return solid;
}
