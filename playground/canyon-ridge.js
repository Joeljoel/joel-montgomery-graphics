import {staticSpatialBatchSliced,retireSpatialBatch} from './spatial-batch.js?v=0.1199.0-dev';
import {parkAsset} from './park-assets.js?v=0.263.0-dev';
import * as T from './vendor/three.module.min.js';
import {group,part,bake} from './models.js?v=0.1314.0-dev';

// Local x follows the boundary and local +z faces Canyon Passage.
export function canyonRidge(parent,d){
  const g=group(parent),backup=group(parent);
  backup.name='Ridge backup';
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
    // Only the Palm-facing bend and the landing fan beside the tram.
    // Keep the remaining cliffs in the same procedural sequence.
    const target=(!wet || i>=7) ? backup : g;
    const core=new T.BoxGeometry(len+.12,1,1.6),v=core.attributes.position;
    for(let j=0;j<v.count;j++)
      v.setY(j,v.getY(j)<0?-1:v.getX(j)<0?h:H);
    core.computeVertexNormals();
    part(target,core,0x955434,x+dx/2,0,z+dz/2).rotation.y=a;
    const count=Math.ceil(len/5.8),w=len/count;
    for(let j=0;j<count;j++,n++){
      const t=(j+.5)/count,top=h+(H-h)*t;
      function lump(shape,c,offset,y,width,height,depth){
        const m=part(target,shape,c,x+dx*t-dz*offset/len,y,z+dz*t+dx*offset/len);
        m.rotation.y=a;m.scale.set(width,height,depth);
      }
      const seam=.38+.09*Math.sin(1.7*n);
      lump(rock,[0xb9663c,0xc8844d,0xa85635][n%3],.86,top*seam*.5,.7*w,top*seam*.74+.6,1.53);
      lump(rock,0xe2ac73,1,top*seam,.61*w,.31+.04*top,1.48);
      lump(rock,[0xd2925c,0xcc7845,0xe4a166][n%3],.55,top*(1+seam)*.5,.67*w,top*(1-seam)*.57,1.26);
      // Bed broken sandstone into the fan's floor, inside the existing toe.
      if(!wet || (i>=7 && i<=11)){
        const rise=.74+.46*Math.cos(n*2.3);
        lump(rock,n%2?0xb46840:0xc17b4a,1.48,9.52,.61*w,rise+.46,.96);
        lump(rock,0xe1a566,1.61,9.56+rise,.48*w,.23,.75);
        if(n%3!==0)lump(rock,0xd28b51,1.92,9.55,.28*w,.45,.58);
      }
        if(wet){
        lump(rock,[0x82785b,0x78694f,0x74745a][n%3],-.85,top*.4,.7*w,top*.65,1.64);
        lump(rock,0x587337,-.87,top*.86,.64*w,top*.15,1.27);
        lump(leaf,[0x549636,0x328449,0x7db636][n%3],-1.41,top*.87,.55*w,Math.min(2,top*.22),1.14);
        lump(leaf,0x388548,-1.77,top*seam,.36*w,1.05,.81);
        // Join the speckled moss below the guest-side slide span.
        if(i>=6 && i<=10){
          const y=12.2+1.12*Math.sin(n*1.7);
          lump(rock,0x526b3c,-1.87,y,.66*w,1.24,.72);
          lump(leaf,n%2?0x448e43:0x629e36,-2.13,y+.63,.54*w,1.17,.72);
          lump(leaf,0x307840,-2.32,y-.56,.25*w,1.73,.48);
        }
      }
      if(n%4===1)lump(leaf,0x93933f,1.89,top*seam+.26,.94,.61,.66);
    }
  }
  }
  for(const batch of [g,backup]){
    const mesh=bake(batch);
    if(!mesh)continue;
    mesh.castShadow=mesh.receiveShadow=false;
    mesh.material.shininess=5;mesh.material.specular.setHex(0x101010);
  }
  // The entrance ridge, moving tram, spill and gates own their own geometry.
  parkAsset('Wings',asset=>{
    for(const name of ['Strata','Foliage']){
      const piece=asset.getObjectByName(name);
      if(!piece?.isMesh||!piece.geometry.attributes.color)throw Error('Incomplete ridge section: '+name);
      piece.castShadow=false;
    }
    parent.add(asset);
    backup.visible=false;backup.removeFromParent();
    for(const mesh of backup.children)if(mesh.isMesh)mesh.geometry.dispose();
    backup.clear();
    for(const name of ['Strata','Foliage'])void staticSpatialBatchSliced(asset.getObjectByName(name),32,'Wings partition');
  },'0.388.0-dev');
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
