import * as T from './vendor/three.module.min.js';
import {group,part,box,bake} from './models.js?v=0.1594.0-dev';

// Local trim for the existing four diagonal beds and the round walkable
// fountain. Nothing in the cardinal gaps, jets or guest circuit.
export function hubGarden(parent,d,O){
  const f=d.fountain,R=f.radius;
  const g=group(parent,f.x-O,d.heights.plaza,f.z),lip=f.h-d.heights.plaza;
  const tau=Math.PI*2;
  const stone=[0xffe8bd,0xf1c58b,0xffda9a,0xffe3b2];
  const glaze=[0x057d91,0x23bfc0,0x119ca6,0x53d4ce];
  function block(a,r,y,w,h,depth,color){
    const b=box(g,color,r*Math.sin(a),y,r*Math.cos(a),w,h,depth);
    b.rotation.y=a;
    return b;
  }

  // Small glazed tiles on the original teal band. The mortar behind them
  // remains visible between units. The gold accents align with the nozzles.
  for(let i=0;i<80;i++){
    const a=i*tau/80;
    block(a,R+.033,lip-.42,.253,.175,.039,i%10?glaze[(3*i+Math.floor(i/5))%4]:0xffc747);
  }
  for(let i=0;i<40;i++)
    block(i*tau/40,R+.012,lip-.644,.545,.167,.074,stone[i%4]);

  // A folded blade with a raised central vein, curved tip and broad base.
  const blade=new T.BufferGeometry();
  blade.setAttribute('position',new T.Float32BufferAttribute([
    0,0,0, -.155,.37,.18, 0,.48,.18, .155,.37,.18,
    -.124,.68,.59, 0,.75,.59, .124,.68,.59, 0,.56,1
  ],3));
  blade.setIndex([0,1,2,0,2,3,1,4,2,4,5,2,2,5,6,2,6,3,4,7,5,5,7,6]);
  blade.computeVertexNormals();
  const petal=new T.OctahedronGeometry(1);
  for(let i=0;i<4;i++){
    const mid=(i+.5)*tau/4;
    // Coping stays within the existing sandstone outline.
    for(let k=0;k<14;k++){
      const a=mid+((k+.5)/14-.5)*.92;
      block(a,5.953,.1,.389,.133,.19,0xc18049);
      block(a,5.953,.185,.387,.094,.202,stone[(k+i)%4]);
    }
    for(const sign of [-1,1])
      block(mid+sign*.439,5.145,.119,.145,.17,1.4,stone[2]);

    // Offset these fans toward the outer row, behind the existing daisies.
    for(const [j,offset] of [-.30,0,.30].entries()){
      const a=mid+offset,x=5.36*Math.sin(a),z=5.36*Math.cos(a);
      const size=j===1?1:.79;
      for(let k=0;k<8;k++){
        const yaw=a+k*2.4+.6*i,leaf=part(g,blade,[0x0c714d,0x34a445,0x94cd2e,0x5fb628][k%4],x,.31,z);
        leaf.scale.set(1.12*size,size*(k%2?1.04:.79),.58*size);
        leaf.rotation.y=yaw;
      }
      for(let k=0;k<5;k++){
        const ang=a+2.4*k;
        const bloom=part(g,petal,k===4?0xffdc4d:k%2?0xff8a19:0xf44827,
          x+.13*Math.sin(ang),.36+size*(.48+.058*k),z+.13*Math.cos(ang));
        bloom.scale.set(.127,.247*size,.114);
        bloom.rotation.set(.84-.145*k,ang,0,'YXZ');
      }
    }
  }
  bake(g).castShadow=false;
  // returned so the Blender fountain kit can retire it once loaded.
  return g;
}
