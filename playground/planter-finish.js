import * as T from './vendor/three.module.min.js';

// One small pair of mipmapped swatches for the concession and crossing pots.
// The original colours stay on the vertices. Inset samples keep the ribs,
// fired clay, glaze and soil apart through the first few mip levels.
const W=64,H=128;
export const bladeUV=(s,t)=>[(32+28*s)/W,(4+56*t)/H];
export const clayUV=(u,t)=>[(4+56*u)/W,(68+24*t)/H];
export const glazeUV=(u,t)=>[(4+56*u)/W,(99+10*t)/H];
export const soilUV=(x,z)=>[(32+28*x)/W,(120+5*z)/H];
let swatches;
function surfaces(){
  const tint=new Uint8Array(W*H*4),mr=new Uint8Array(tint.length);
  let seed=953;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    seed=Math.imul(1664525,seed)+1013904223|0;
    const grain=seed/2147483648,at=4*(W*y+x);
    let value,rough;
    if(y<64){
      const s=(x+.5-32)/28,t=(y+.5-4)/56,d=Math.abs(s);
      // A pale midrib and fine arching side veins.
      const rib=Math.exp(-d*d*300),vein=Math.max(0,Math.cos(39*(t-.21*d-.06*d*d)+s))**6;
      value=228+20*t-12*d+rib*20+vein*10+grain*3;
      rough=.65+.11*d+.07*vein+.06*rib+.025*grain;
    }else if(y<96){
      const wash=Math.sin(.32*x+.39*Math.sin(.5*y))+.6*Math.sin(.7*x+.19*y);
      const foot=Math.max(0,(78-y)/12);
      value=241+wash*5+grain*8-foot*21;
      rough=.83+.065*grain-.03*wash+.035*foot;
    }else if(y<112){
      value=249+grain*4+2*Math.sin(.31*x+.7*y);
      rough=.42+.04*grain+.034*Math.sin(.43*x+.2*y);
    }else{
      value=215+grain*31;
      rough=.96+.03*grain;
    }
    const k=Math.min(255,Math.round(value));
    tint[at]=tint[at+1]=tint[at+2]=k;tint[at+3]=255;
    mr[at+1]=Math.round(255*rough);mr[at+3]=255;
  }
  function texture(data,space){
    const map=new T.DataTexture(data,W,H);
    map.colorSpace=space;map.magFilter=T.LinearFilter;
    map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;
    map.needsUpdate=true;return map;
  }
  return {map:texture(tint,T.SRGBColorSpace),roughnessMap:texture(mr,T.NoColorSpace)};
}
export function planterMaterial(){
  swatches??=surfaces();
  return new T.MeshStandardMaterial({...swatches,vertexColors:true,side:T.DoubleSide,metalness:0,roughness:1});
}

// Crossings.glb: ten identical layouts, each with five 14-sided courses,
// 26 leaves and ten bracts. Only edit the private Timber_planters buffers.
export function crossingFinish(g,ink){
  const {position:p,normal:n,uv}=g.attributes;
  if(p?.count!==15720||n?.count!==p.count||uv?.count!==p.count||g.index?.count!==25080||g.attributes.color)return;
  const stride=1572,base=420;
  for(let i=0;i<p.count;i++){
    const j=i%stride,col=uv.getX(i)*16-.5;
    if(!Number.isInteger(col)||uv.getY(i)!==.5||
      (j<base?col!==Math.floor(j/84):j<1252?col<5||col>11:col<12||col>15))return;
  }
  // The exported strips split the same point across adjacent faces.
  // Check the splits before editing, even if a re-export kept the counts.
  const splits=[[1,2],[4,2],[6,4],[10,2],[12,2],[14,4],[18,2],[20,2],[22,4],[26,2],[29,2]];
  for(let start=0;start<p.count;start+=stride){
    if(p.getX(start)-p.getX(start+21)<.8)return;
    for(let b=start+base;b<start+stride;b+=32){
      for(const [k,count] of splits){
        const a=b+k;
        for(let i=a+1;i<a+count;i++)
          if(p.getX(i)!==p.getX(a)||p.getY(i)!==p.getY(a)||p.getZ(i)!==p.getZ(a))return;
      }
    }
  }
  const colors=new T.BufferAttribute(new Uint16Array(p.count*3),3,true);
  const palette=ink.map(hex=>new T.Color(parseInt(hex,16)));
  const sum=new T.Vector3(),v=new T.Vector3();
  const row=[-1,0,0,1],middle=[-1,-1,0,0,0,0,1,1];
  for(let start=0;start<p.count;start+=stride){
    const angle=start/stride*2.4,cos=Math.cos(angle),sin=Math.sin(angle);
    const cx=(p.getX(start)+p.getX(start+21))*.5,cz=(p.getZ(start)+p.getZ(start+21))*.5;
    for(let j=0;j<stride;j++){
      const i=start+j,c=palette[Math.floor(uv.getX(i)*16)];
      if(j<base){
        const band=Math.floor(j/84),top=j%84>=42?1:0;
        const dx=p.getX(i)-cx,dz=p.getZ(i)-cz,r=Math.hypot(dx,dz);
        // Radial normals on the walls only. Keep the split cap edges.
        if(Math.abs(n.getY(i))<.99){
          const s=Math.sqrt(1-n.getY(i)**2)/r;
          n.setXYZ(i,dx*s,n.getY(i),dz*s);
        }
        const u=.5+.5*(dx*cos+dz*sin)/r;
        const coord=band===4?soilUV(dx/.57,dz/.57):band===2?glazeUV(u,top):clayUV(u,top);
        uv.setXY(i,...coord);
        colors.setXYZ(i,c.r,c.g,c.b);
      }else{
        const k=(j-base)%32,tip=k>=28,edge=k<4||tip;
        const t=tip?1:Math.floor((k+4)/8)/4;
        const s=edge?row[k%4]*.04:middle[(k-4)%8]*(t===.5?1:.78);
        const light=(.52+.55*Math.min(1,1.7*t))*(1-.07*Math.abs(s));
        uv.setXY(i,...bladeUV(s,t));
        colors.setXYZ(i,Math.min(1,c.r*light),Math.min(1,c.g*light),Math.min(1,c.b*light));
      }
    }
    // Weld shading along the five rows of each sheet without welding
    // positions, changing the index stream or rounding across nearby leaves.
    for(let b=start+base;b<start+stride;b+=32){
      for(const [k,count] of splits){
        sum.setScalar(0);
        for(let j=0;j<count;j++)sum.add(v.fromBufferAttribute(n,b+k+j));
        sum.normalize();
        for(let j=0;j<count;j++)n.setXYZ(b+k+j,sum.x,sum.y,sum.z);
      }
    }
  }
  g.setAttribute('color',colors);
  return planterMaterial();
}
