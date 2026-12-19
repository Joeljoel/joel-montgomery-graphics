// Mineral fans follow the two quiet lagoon puddles under the dry-only parent.
import * as T from './vendor/three.module.min.js';

export function bedMarks(parent,d){
  const {groundAt,levels}=d.geom;
  const xyz=[],rgb=[],color=new T.Color();
  function tri(a,b,c,tone){
    if(!a||!b||!c)return;
    xyz.push(...a,...b,...c);
    color.setHex(tone);
    for(let i=0;i<3;i++)rgb.push(color.r,color.g,color.b);
  }
  for(const [x,z,r] of [[213,-54,1.95],[204,-70,2.45]]){
    function point(i,k){
      const a=i*Math.PI/16;
      const radius=r*(k+Math.min(1.21,1.55-.27*k)*(.14*Math.cos(3*a+x)+.07*Math.sin(5*a+z)));
      const u=x+radius*Math.cos(a),v=z+.64*radius*Math.sin(a);
      const h=groundAt(u,v);
      if(Math.abs(h-levels.lagoonBed)>.012)return null;
      return [u,h+.023,v];
    }
    function band(i,lo,hi,tone){
      const a=point(i,lo(i)),b=point(i+1,lo(i)),c=point(i,hi(i)),e=point(i+1,hi(i));
      tri(a,b,e,tone);tri(a,e,c,tone);
    }
    const tide=i=>1.48+.1*Math.sin(i*Math.PI/4+x);
    for(let i=0;i<32;i++){
      band(i,()=>1.16,tide,0xb48b60);
      band(i,tide,j=>tide(j)+.06,0xeac692);
      if((i+x)%9<6){
        const edge=j=>1.95+.09*Math.cos(j*Math.PI/8);
        band(i,edge,j=>edge(j)+.038,0xc09a6b);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.computeVertexNormals();
  parent.add(new T.Mesh(geo,new T.MeshPhongMaterial({vertexColors:true,shininess:6})));
}
