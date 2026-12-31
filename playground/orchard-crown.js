import * as T from './vendor/three.module.min.js';

// Gardens.glb · Orchard only. Each fork bears one lateral spray and two
// smaller offshoots. The two poles precede paired rim and shoulder rings.
// Bit j selects the jth blade around each ring, from the underside to
// the shoulder, top and hanging fringe. Pruned against 24 views and
// the eight planted poses to avoid buried leaves and preserve cell bounds.
const sprays=[
  [64,8,0xfff,0x3182f,0x7801,0x3feff],
  [107,6,0x0,0x300,0x180,0x700],
  [141,6,0x0,0x2803,0x681,0xc],
  [199,8,0xfff,0x2400f,0x6007,0x360ff],
  [242,6,0x0,0x700,0x1a0,0x0],
  [276,6,0x0,0x3007,0x682,0x2007],
  [334,8,0xb1f,0x3001f,0x6003,0x3a01f],
  [377,6,0x0,0xd00,0x1a0,0xf00],
  [411,6,0x0,0x2003,0x687,0x2007],
  [445,9,0x0,0xe004f,0x1fbf9,0xb0c00]
];
const blade=[0,1,2,0,2,3,1,4,2,2,4,5,2,5,3,3,5,6,4,7,5,5,7,6];
export function orchardCrown(source){
  const {position,normal,uv,color}=source.attributes;
  const plain=(a,size)=>a?.count===495&&a.itemSize===size&&!a.isInterleavedBufferAttribute;
  if(!plain(position,3)||!plain(normal,3)||!plain(uv,2)||!plain(color,4)||source.index?.count!==1848||
    ![position,normal,uv].every(a=>a.array instanceof Float32Array&&!a.normalized)||
    !color.normalized||!(color.array instanceof Uint16Array)||
    Object.keys(source.attributes).length!==4)return source;
  const at=i=>new T.Vector3().fromBufferAttribute(position,i);
  const limbs=sprays.map(([i,count,...rows])=>{
    const bottom=at(i),top=at(i+1),mid=bottom.clone().lerp(top,.5),height=top.y-bottom.y;
    return {i,count,rows,bottom,top,mid,height};
  });
  if(limbs.some(({bottom:b,top:t,height:h})=>h<1.7||h>3||b.x!==t.x||b.z!==t.z))return source;
  const bounds=new T.Box3().setFromBufferAttribute(position);
  const P=Array.from(position.array),N=Array.from(normal.array),U=Array.from(uv.array);
  const C=Array.from(color.array),I=Array.from(source.index.array);
  let seed=147;
  const rand=()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  const variation=new Float64Array(11);
  for(const limb of limbs){
    const {i,count,bottom,top,mid,height:h}=limb;
    // Keep the closed shade and the original tips. Deepen only the interior green.
    for(let j=i;j<i+2+2*count;j++)for(let k=0;k<3;k++)C[j*4+k]=Math.round(C[j*4+k]*.55);
    for(let row=0;row<4;row++){
      const number=Math.round(count*[1.5,2.25,1.85,2.25][row]),phase=rand();
      for(let j=0;j<number;j++){
        // Consume a full sample even for a pruned leaf. Editing one row
        // then leaves the other branches and the park seed untouched.
        for(let k=0;k<variation.length;k++)variation[k]=rand();
        if(!(limb.rows[row]&(1<<j)))continue;
        const [jitter,root,reach,lean,drop,twist,bend,breadth,curve,value,tint]=variation;
        const u=((j+phase+.32*(jitter-.5))*count/number+count)%count;
        const a=i+2+2*Math.floor(u),b=i+2+2*((Math.floor(u)+1)%count);
        const edge=at(a).lerp(at(b),u%1),shoulder=at(a+1).lerp(at(b+1),u%1);
        let foot;
        if(row===0)foot=bottom.clone().lerp(edge,.12+.17*root);
        if(row===1)foot=shoulder.clone().lerp(edge,.18+.18*root);
        if(row===2)foot=top.clone().lerp(shoulder,.1+.2*root);
        if(row===3)foot=edge.clone().lerp(shoulder,.23+.23*root);
        foot.lerp(mid,.09);

        const out=edge.clone().sub(mid).setY(0).normalize(),side=new T.Vector3(out.z,0,-out.x);
        const tip=edge.clone().addScaledVector(out,h*([-.21,-.042,-.21,-.093][row]+reach*.15))
          .addScaledVector(side,h*.42*(lean-.5));
        tip.y=[bottom.y+.071*h,edge.y-.108*h,shoulder.y-.12*h,bottom.y+.055*h][row]+h*.24*(drop-.5);
        const span=tip.clone().sub(foot),face=span.clone().cross(side).normalize();
        side.addScaledVector(face,(twist-.5)*.56).normalize();
        face.crossVectors(span,side).normalize();
        const arch=h*(row===0 ? -.025+bend*.075 : row===3 ? .073+bend*.077 : .079+bend*.07);
        const width=h*(.126+.071*breadth),sweep=h*.32*(curve-.5);
        const first=P.length/3,light=.74+value*.48+.13*(row%3),warm=.03+.044*(row%3)+.064*tint;
        // Follow the vein in the lower-left Nursery tile. The raised rib
        // shares its normals across both halves of each curved blade.
        function put(t,w,rib){
          const bow=4*t*(1-t),p=foot.clone().lerp(tip,t).addScaledVector(side,w*width+bow*sweep*.24);
          if(row===1||row===3)p.addScaledVector(out,bow*arch*(row===3?1.32:.72));
          p.y+=bow*arch*(row===3 ? .15 : row===1 ? .58 : 1);
          p.addScaledVector(face,rib*.036*h);
          p.clamp(bounds.min,bounds.max);
          const n=p.clone().sub(mid).normalize().multiplyScalar(.42).addScaledVector(face,1)
            .addScaledVector(out,(2*t-1)*.62).addScaledVector(side,.35*w).normalize();
          const gain=light*(.52+.52*Math.min(1,t*1.75)+.15*rib);
          P.push(p.x,p.y,p.z);N.push(n.x,n.y,n.z);U.push(.25+.232*w,.991-.48*t);
          C.push(Math.round(65535*warm*gain),Math.round(65535*.32*gain),Math.round(65535*.026*gain),65535);
        }
        put(0,0,0);
        put(.33,-1,0);put(.33,0,1);put(.33,1,0);
        put(.7,-.72,0);put(.7,0,.77);put(.7,.72,0);
        put(1,0,0);
        for(const k of blade)I.push(first+k);
      }
    }
  }
  const g=new T.BufferGeometry();
  for(const [key,values] of [['position',P],['normal',N],['uv',U],['color',C]]){
    const a=source.attributes[key];
    g.setAttribute(key,new T.BufferAttribute(new a.array.constructor(values),a.itemSize,a.normalized));
  }
  return g.setIndex(I);
}
