import * as T from './vendor/three.module.min.js';
import {group,part,box,bake} from './models.js?v=0.10.0';

// Low planters behind the middle seats, with the gap between them clear.
export function lagoonTrim(parent,d){
  const g=group(parent),ground=d.canopy.geom.groundAt;
  const leaf=new T.OctahedronGeometry(1);
  for(const [x,z] of [[199,-28.7],[212,-28]]){
    const y=ground(x,z);
    box(g,0x2a6e72,x,y+.2,z,3,.57,.76);
    box(g,0xd5914f,x,y+.49,z,3.1,.12,.86);
    box(g,0x74482a,x,y+.555,z,2.87,.04,.64);
    for(const dx of [-1.26,1.26])box(g,0xf2c379,x+dx,y+.25,z,.09,.44,.8);
    for(let i=-2;i<=2;i++){
      const cx=x+i*.53;
      for(let j=0;j<7;j++){
        const a=j*2.4+i;
        const m=part(g,leaf,[0x22744f,0x489943,0x95c540][j%3],cx+.18*Math.cos(a),y+.66+.026*j,z+.18*Math.sin(a));
        m.scale.set(.39,.081,.14);
        m.rotation.set(0,-a,.29+.11*j,'YXZ');
      }
      if(i%2===0){
        const bud=part(g,leaf,i?0xff8042:0xffcb51,cx,y+1.06,z);
        bud.scale.set(.14,.21,.14);
      }
    }
  }
  bake(g).castShadow=false;
}
