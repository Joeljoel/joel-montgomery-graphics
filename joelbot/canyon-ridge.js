import * as T from './vendor/three.module.min.js';
import {group,part,bake} from './models.js?v=0.10.0';

// Local x follows the boundary and local +z faces Canyon Passage.
export function canyonRidge(parent,d){
  const g=group(parent);
  const leaf=new T.IcosahedronGeometry(1),rock=new T.DodecahedronGeometry(1);
  const p=rock.attributes.position;
  for(let j=0;j<p.count;j++){
    const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
    const round=v=>Math.sign(v)*Math.sqrt(Math.abs(v));
    p.setXYZ(j,round(x),.9*round(y)+.08*x,round(z));
  }
  rock.computeVertexNormals();
  let n=0;
  for(const line of [d.canyon.north,d.canyon.outer]){
  const wet=line===d.canyon.north;
  for(let i=1;i<line.length;i++){
    const [x,z,h]=line[i-1],[X,Z,H]=line[i];
    const dx=X-x,dz=Z-z,len=Math.hypot(dx,dz),a=-Math.atan2(dz,dx);
    if(!len)continue;
    const core=new T.BoxGeometry(len+.12,1,1.6),v=core.attributes.position;
    for(let j=0;j<v.count;j++)
      v.setY(j,v.getY(j)<0?-1:v.getX(j)<0?h:H);
    core.computeVertexNormals();
    part(g,core,0x955434,x+dx/2,0,z+dz/2).rotation.y=a;
    const count=Math.ceil(len/5.8),w=len/count;
    for(let j=0;j<count;j++,n++){
      const t=(j+.5)/count,top=h+(H-h)*t;
      function lump(shape,c,offset,y,width,height,depth){
        const m=part(g,shape,c,x+dx*t-dz*offset/len,y,z+dz*t+dx*offset/len);
        m.rotation.y=a;m.scale.set(width,height,depth);
      }
      const seam=.38+.09*Math.sin(1.7*n);
      lump(rock,[0xb9663c,0xc8844d,0xa85635][n%3],.86,top*seam*.5,.7*w,top*seam*.74+.6,1.53);
      lump(rock,0xe2ac73,1,top*seam,.61*w,.31+.04*top,1.48);
      lump(rock,[0xd2925c,0xcc7845,0xe4a166][n%3],.55,top*(1+seam)*.5,.67*w,top*(1-seam)*.57,1.26);
      if(wet){
      lump(rock,[0x82785b,0x78694f,0x74745a][n%3],-.85,top*.4,.7*w,top*.65,1.64);
      lump(rock,0x587337,-.87,top*.86,.64*w,top*.15,1.27);
      lump(leaf,[0x549636,0x328449,0x7db636][n%3],-1.41,top*.87,.55*w,Math.min(2,top*.22),1.14);
      lump(leaf,0x388548,-1.77,top*seam,.36*w,1.05,.81);
      }
      if(n%4===1)lump(leaf,0x93933f,1.89,top*seam+.26,.94,.61,.66);
    }
  }
  }
  const mesh=bake(g);
  if(mesh){
    mesh.castShadow=mesh.receiveShadow=false;
    mesh.material.shininess=5;mesh.material.specular.setHex(0x101010);
  }
}

// Same footprint as the playable floor. Sink its sides below the ledges.
export function canyonFloor(parent,d){
  const shape=new T.Shape();
  d.canyon.fan.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));
  shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth:12,bevelEnabled:false});
  geo.rotateX(-Math.PI/2);
  part(parent,geo,0xe1ad6a,0,d.orange.pad.h-12,0).castShadow=false;
  canyonRidge(parent,d);
}
