import * as T from './vendor/three.module.min.js';
// The private static merge inputs use ordinary Float32 vec3 streams.
// Keep Three's exact arithmetic order and Float32 stores; the generic
// attribute path still handles other layouts and custom accessors.
export function exactStaticTransform(g,m,bend=false){
  const p=g.attributes.position,n=g.attributes.normal,f=bend?g.attributes._far:null;
  const plain=a=>a&&a.itemSize===3&&!a.normalized&&!a.isInterleavedBufferAttribute&&
    a.array instanceof Float32Array&&a.array.length===a.count*3&&
    a.getX===T.BufferAttribute.prototype.getX&&a.setXYZ===T.BufferAttribute.prototype.setXYZ&&
    a.applyMatrix4===T.BufferAttribute.prototype.applyMatrix4&&a.applyNormalMatrix===T.BufferAttribute.prototype.applyNormalMatrix;
  if(!plain(p)||n&&!plain(n)||bend&&!plain(f)||g.attributes.tangent||g.applyMatrix4!==T.BufferGeometry.prototype.applyMatrix4){
    if(bend)g.attributes._far.applyMatrix4(m);return g.applyMatrix4(m);
  }
  const direct=a=>{
    const e=m.elements,v=a.array;
    for(let i=0;i<v.length;i+=3){
      const x=v[i],y=v[i+1],z=v[i+2],w=1/(e[3]*x+e[7]*y+e[11]*z+e[15]);
      v[i]=(e[0]*x+e[4]*y+e[8]*z+e[12])*w;
      v[i+1]=(e[1]*x+e[5]*y+e[9]*z+e[13])*w;
      v[i+2]=(e[2]*x+e[6]*y+e[10]*z+e[14])*w;
    }
  };
  if(f)direct(f);direct(p);p.needsUpdate=true;
  if(n){
    const e=new T.Matrix3().getNormalMatrix(m).elements,v=n.array;
    for(let i=0;i<v.length;i+=3){
      const x=v[i],y=v[i+1],z=v[i+2],u=e[0]*x+e[3]*y+e[6]*z,w=e[1]*x+e[4]*y+e[7]*z,q=e[2]*x+e[5]*y+e[8]*z;
      const k=1/(Math.sqrt(u*u+w*w+q*q)||1);
      v[i]=u*k;v[i+1]=w*k;v[i+2]=q*k;
    }
    n.needsUpdate=true;
  }
  if(g.boundingBox)g.computeBoundingBox();if(g.boundingSphere)g.computeBoundingSphere();
  return g;
}
