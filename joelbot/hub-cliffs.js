import * as T from './vendor/three.module.min.js';
import {group,part,box,bake} from './models.js?v=0.1616.0-dev';

// The beach already has a planted bank. Wrap only its bare return face
// inside the plaza mouth, clear of the shutter, sign and paving.
export function hubCliffs(parent,d){
  const b=d.corridor.north, floor=d.heights.plaza;
  const width=b.w-.55,h=b.h-floor;
  const g=group(parent,b.x-d.origin-b.w/2,floor,b.z+b.d/2);
  const stone=[0xb78766,0xd8ae86,0xc7956c,0xe0ba8e,0xbd916c];
  const leaf=[0x176a4b,0x368c43,0x7ab82e,0xa1c936];
  const rock=new T.SphereGeometry(1,8,5),bud=new T.IcosahedronGeometry(1);
  function mass(geo,color,x,y,z,w,r,depth){
    const m=part(g,geo,color,x,y,z);
    m.scale.set(w,r,depth);
    return m;
  }
  box(g,0x91694e,width/2,h/2,0,width,h,.055);
  // Offset broad outcrops and seams. Keep the low relief under .2 at
  // walking height; only the higher shelves carry hanging vegetation.
  for(let i=0;i<6;i++){
    const w=width/6,x=(i+.5)*w;
    const levels=[0,3.6+.53*Math.sin(i*4),7.75+.75*Math.cos(i*2),h];
    for(let j=0;j<3;j++){
      const a=levels[j],height=levels[j+1]-a;
      const m=mass(rock,stone[(i+j*3)%5],x,a+height*.5,0,
        w*.64,height*.54,j===0?.19:.34+.10*Math.sin(i+j));
      m.rotation.z=.14*Math.sin(3*i+j);
    }
    const y=levels[i%2+1];
    mass(rock,0xb38056,x,y-.23,.22,w*.51,.37,.52);
    for(let k=0;k<6;k++){
      const size=.27+.24*Math.abs(Math.cos(i+k));
      mass(bud,leaf[(k+i)%4],x+(k-2.5)*.42,y+size*.56,.37,size*1.36,size,size*.8);
    }
    for(let k=0;k<5+i%4;k++){
      const r=.22-.016*k;
      mass(bud,leaf[(i+k)%3],x+.65*Math.sin(i*2)+.09*Math.cos(4*k),y-.18*k,.74-k*.034,
        r,r*1.4,r*.8).rotation.z=(k%2?1:-1)*.56;
    }
  }
  bake(g).castShadow=false;
}
