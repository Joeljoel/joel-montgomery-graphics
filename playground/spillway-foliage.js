import * as T from './vendor/three.module.min.js';

// gardenShape's folded strip, expanded twice with reversed winding.
// Smooth along the arch and retain a crease at the midrib.
const grid=[];
for(let row=0;row<4;row++)for(let side=0;side<2;side++){
  const i=3*row+side;
  grid.push(i,i+1,i+3,i+1,i+4,i+3);
}
function shadeBlade(n,c,start,sums,tmp){
  for(const s of sums)s.setScalar(0);
  for(let j=0;j<48;j++)sums[grid[j]].add(tmp.fromBufferAttribute(n,start+j));
  for(const s of sums)s.normalize();
  for(let j=0;j<48;j++){
    const k=grid[j],rib=k%3===1,t=Math.floor(k/3)/4;
    const light=(rib?1.17:.89)*(.52+.61*Math.min(1,1.6*t));
    const v=tmp.fromBufferAttribute(n,start+j).lerp(sums[k],rib?.68:.86).normalize();
    for(const i of [start+j,start+95-j]){
      const sign=i===start+j?1:-1;
      n.setXYZ(i,sign*v.x,sign*v.y,sign*v.z);
      const f=sign>0?light:light*.89;
      c.setXYZ(i,c.getX(i)*f*(.87+.27*t),c.getY(i)*f,c.getZ(i)*f*(1.12-.22*t));
    }
  }
}

// An existing solid-colour draw also carries non-plant surfaces. Only
// touch tagged corners after bakeStone has resolved the final part sizes.
export function shadeSpillway(mesh,sources){
  const {position,normal:n,color:c}=mesh.geometry.attributes;
  const size=o=>o.geometry.index?.count??o.geometry.attributes.position.count;
  if(mesh.geometry.index||sources.reduce((s,o)=>s+size(o),0)!==position.count)return;
  const sums=Array.from({length:15},()=>new T.Vector3()),tmp=new T.Vector3();
  let end=0;
  for(const o of sources){
    const start=end;end+=size(o);
    if(!o.userData.spillPlant)continue;
    if(o.geometry.type==='BufferGeometry'&&end-start===96){shadeBlade(n,c,start,sums,tmp);continue}
    const bud=o.geometry.type==='IcosahedronGeometry';
    if(!bud&&o.geometry.type!=='SphereGeometry')continue;
    const local=o.geometry.attributes.position;
    const normalMatrix=new T.Matrix3().getNormalMatrix(o.matrix);
    for(let i=start;i<end;i++){
      const id=o.geometry.index?.getX(i-start)??i-start;
      tmp.fromBufferAttribute(local,id);
      const h=.5+.5*tmp.y;
      if(bud){
        // The stamens, stems and petals use separate scaled copies of one bud.
        // Give each its own ellipsoid normal, retaining the original outline.
        tmp.applyNormalMatrix(normalMatrix);
        n.setXYZ(i,tmp.x,tmp.y,tmp.z);
        c.setXYZ(i,c.getX(i)*(.78+.24*h),c.getY(i)*(.55+.59*h),c.getZ(i)*(.82+.22*h));
      }else{
        // Soft, upward-biased canopy normals and deeper lower foliage.
        // Keep coincident corners identical, including the longitude seam.
        const lobe=Math.sin(7*tmp.x+o.position.x)*Math.cos(6*tmp.z+o.position.z);
        const light=.47+.68*h+.18*lobe;
        c.setXYZ(i,c.getX(i)*light*(.8+.65*h),c.getY(i)*light,c.getZ(i)*light*(1.22-.39*h));
        tmp.y+=.16+.19*lobe;
        tmp.applyNormalMatrix(normalMatrix);
        n.setXYZ(i,tmp.x,tmp.y,tmp.z);
      }
    }
  }
}
