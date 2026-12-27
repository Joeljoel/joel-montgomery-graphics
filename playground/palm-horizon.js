import {ROCK,rockPart,bakeStone} from './splash-sandstone.js?v=0.1314.0-dev';
import * as T from './vendor/three.module.min.js';
import {group,part} from './models.js?v=0.1314.0-dev';

// Turn the west ridge behind the north end of Battery Pond (z=-115.2).
export function palmHorizon(parent,nursery){
  const bank=group(parent),stone=new T.DodecahedronGeometry(1),leaf=new T.IcosahedronGeometry(1,0);
  const p=stone.attributes.position;
  const bevel=v=>Math.sign(v)*Math.pow(Math.abs(v),.55);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    p.setXYZ(i,bevel(x)*(1-.09*y),bevel(y)+.09*x,bevel(z));
  }
  stone.computeVertexNormals();
  const lump=(shape,color,x,y,z,w,h,b,a)=>{
    const m=part(shape===leaf?nursery.backup:bank,shape,color,x,y,z);
    if(shape===stone)rockPart(m,ROCK.high);
    m.scale.set(w,h,b);m.rotation.y=a;
  };
  const row=[[-139,-131,34],[-124,-137,40],[-108,-136,32],[-93,-132,36],[-79,-136,29]];
  row.forEach(([x,z,h],i)=>{
    nursery.ridge('Horizon',i,x,z,h,true);
    const a=2.4*i;
    lump(stone,0xa56949,x,h*.4-3,z,12,h*.45+3,10,a);
    lump(stone,i%2?0xc18656:0xd2925c,x,h*.83,z,11,h*.15,10,a+.3);
    lump(stone,i%2?0xe4a166:0xe2ac73,x+1,h*.95,z+1,10,h*.067,9,a-.2);
    lump(leaf,0x417c5e,x-6,h*.56,z-17,21,20,19,a);
    lump(leaf,0x478441,x,h,z+1,10,2.2,9,a);
    for(const side of [-1,1]){
      const X=x+side*4,Y=h+(side===1?1:-.16*h),Z=z+(side===1?2:9);
      lump(leaf,0x26714b,X,Y,Z,5,3.3,4,a);
      lump(leaf,i%2?0x529c43:0x68ab37,X-1,Y+1.3,Z+1,4,3,3,a+.6);
      lump(leaf,0x81bb42,X+2,Y+1,Z+2,3,2,3,a);
    }
  });
  const m=bakeStone(bank,'Battery Pond north horizon');
  m.castShadow=m.receiveShadow=false;
  m.material.shininess=6;
  m.material.specular.setHex(0x101010);
}
