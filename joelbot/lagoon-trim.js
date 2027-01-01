import * as T from './vendor/three.module.min.js';
import {group,part,box,bake} from './models.js?v=0.1731.0-dev';
import {parkAsset} from './park-assets.js?v=0.1731.0-dev';

// Visual only. The seat plane is 0.50 above the original pad. Keep the
// existing guest anchors, shed the temporary furniture only as a complete set.
export function lagoonTrim(parent,d,plaza,under,shade,warm=false){
  const ground=d.canopy.geom.groundAt;
  const seats=plaza.chairs.map(([x,z])=>[x,plaza.h,z]);
  const beds=[[199,-28.7],[212,-28]].map(([x,z])=>[x,ground(x,z),z]);
  const fallback=group(parent);fallback.name='Lagoon Plaza placeholder';
  for(const [x,y,z] of seats){
    const pole=z-1.4;
    shade.box(x,y+.444,z,2.92,.1,1.14,'Canopy Lagoon benches');
    shade.rod([x,y,pole],[x,y+3.09,pole],.087,'Lagoon lantern posts',6);
    for(const s of [-1,1])box(fallback,0x14686b,x+s*1.16,y+.217,z,.16,.398,1.1);
    for(let i=-2;i<=2;i++)box(fallback,i%2?0xd48b50:0xdf9a59,x,y+.446,z+i*.24,3,.108,.218);
    part(fallback,new T.CylinderGeometry(.09,.09,2.8,8),0x6e5134,x,y+1.4,pole);
    part(fallback,new T.CylinderGeometry(.15,.15,.34,8),0xffedb0,x,y+2.91,pole);
    part(fallback,new T.CylinderGeometry(.05,.23,.12,8),0x14686b,x,y+3.14,pole);
  }
  for(const [x,y,z] of beds){
    // The deck side is as much as .40 below the planter centre.
    box(fallback,0x2a6e72,x,y,z,3,.94,.76);
    box(fallback,0xd5914f,x,y+.49,z,3.1,.12,.86);
    box(fallback,0x74482a,x,y+.54,z,2.87,.04,.64);
    shade.box(x,y+.285,z,2.98,.53,.76,'Lagoon planter');
    // Ground the downhill corners in the same bank foliage.
    for(const side of [-1,1]){
      const u=x+1.29*side,v=z-.45;
      under.add('Fern',u,ground(u,v)-.055,v,x+side,.33,.29);
    }
    // Batch the existing ginger and ferns into the local Canopy foliage cell.
    for(let i=-2;i<=2;i++){
      const cx=x+i*.55,bloom=i%2!==0;
      under.add(bloom?'Bloom':'Fern',cx,y+.497,z+.086*Math.cos(i*3),x+i*2.4,
        bloom?.9:.51,bloom?.81:.53);
      if(bloom)under.add('Fern',cx+.04,y+.502,z-.15,i*1.27,.49,.38);
      const start=fallback.children.length;
      for(let j=0;j<5;j++){
        const a=j*2.4+i;
        const m=part(fallback,new T.OctahedronGeometry(1),[0x22744f,0x489943,0x95c540][j%3],
          cx+.18*Math.cos(a),y+.68+.026*j,z+.18*Math.sin(a));
        m.scale.set(.39,.081,.14);m.rotation.set(0,-a,.29+.11*j,'YXZ');
      }
      under.hold(fallback,start);
    }
  }
  bake(fallback).castShadow=false;
  function install(model){
    const items=[['LagoonSeat',seats],['LagoonBox',beds]];
    const mounted=group(parent);mounted.name='Lagoon Plaza furnishings';
    for(const [name,points] of items){
      const m=model.getObjectByName(name);
      if(!m?.isMesh||!m.geometry.attributes.color||!m.material.isMeshStandardMaterial){
        mounted.removeFromParent();return;
      }
      const copies=new T.InstancedMesh(m.geometry,m.material,points.length);
      copies.name=name;copies.receiveShadow=true;
      const pose=new T.Matrix4();
      points.forEach(([x,y,z],i)=>copies.setMatrixAt(i,pose.makeTranslation(x,y,z)));
      copies.computeBoundingSphere();mounted.add(copies);
    }
    fallback.removeFromParent();
    fallback.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
  }
  function prepare(){parkAsset('Lagoon',install,'0.580.0-dev')}
  let requested=warm;
  if(warm)prepare();
  return eye=>{
    if(requested||Math.abs(eye.x-d.origin-205)>86||Math.abs(eye.z+33)>86)return;
    requested=true;
    prepare();
  };
}
