import {ROCK,rockPart,bakeStone} from './splash-sandstone.js?v=0.1513.0-dev';
import * as T from './vendor/three.module.min.js';
import {group,part} from './models.js?v=0.1593.0-dev';

// Behind the pond's north wall, turn up the west side of the Summit
// shelf. The low fold passes under the slide and beds its exposed pier.
// Stations give x, toe z and height, back z and exposed ledge width.
// On the long return, stagger the outcrop below the launch deck.
function pondSaddle(bank){
  const sections=[
    [-141,-121,21,-132,1],[-129,-122,19,-136,2],[-121,-119,21,-137,.4],
    [-113,-120,22,-136,1],[-105,-122,20,-135,2],[-98,-120,19,-134,.5],
    [-92,-119,21,-133,1],[-85,-121,22,-135,2],[-78,-120,20,-138,.4],
    [-72,-122,19,-144,1.6,.35],[-66,-120,21,-156,3,.23],[-61,-121,22,-160,.3,.46],
    [-56,-119,20,-160,.6,.31],[-53,-119.5,19,-157,2,.54],[-49,-121,20,-130,1.3],
    [-44,-119,22,-128,.3],[-38.1,-120,21,-127,1.4]
  ].map(([x,z,y,back,w,t=.4])=>{
    const lip=x< -124?z+4.5:-114.8,edge=z-2.5-w,span=edge-back;
    const fold=edge-t*span,rise=Math.min(2.6,.1*span);
    return [[x,-8,lip],[x,24,lip],[x,y+.7,z+1],[x,y,z],[x,y+.6,z-1.7],
      [x,y+3,z-2.5],[x,y+3.4,edge],[x,y+2,fold],[x,y+2+rise,fold-.055*span],
      [x,y+5,back],[x,-8,back]];
  });
  // The ends die inside the west ridge and the terrace. Return both
  // exposed sides to the park foundation, clear of the pond at z=-114.
  const tones=[0xa56949,0xb9714f,0xa56949,0xbd7951,0xc58258,0xd59b68,
    0xbd7951,0xa56949,0xcb8c5e,0xa56949];
  tones.forEach((color,j)=>{
    const p=[];
    for(let i=1;i<sections.length;i++){
      const a=sections[i-1],b=sections[i];
      p.push(...a[j],...b[j],...a[j+1],...a[j+1],...b[j],...b[j+1]);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.computeVertexNormals();
    rockPart(part(bank,g,color),ROCK.natural);
  });
}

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
  pondSaddle(bank);
  const m=bakeStone(bank,'Battery Pond north horizon');
  m.castShadow=m.receiveShadow=false;
  m.material.shininess=6;
  m.material.specular.setHex(0x101010);
}
