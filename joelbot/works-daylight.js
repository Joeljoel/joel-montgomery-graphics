import * as T from './vendor/three.module.min.js';

// Hall-local floor finish. One static colour/alpha batch under the aisle paint,
// cable and terminal feet. No shadow caster, light or texture allocation.
export function worksDaylight(parent,d){
  const xyz=[],rgba=[],indices=[];
  const sun=new T.Color(0xfff5cc),joint=new T.Color(0x785f4a);
  function panel(x0,z0,x1,z1,tint,alpha,soft=0){
    const start=xyz.length/3;
    function corners(inset,a){
      for(const [x,z] of [[x0+inset,z0+inset],[x0+inset,z1-inset],
                          [x1-inset,z1-inset],[x1-inset,z0+inset]]){
        xyz.push(x,0,z);
        rgba.push(tint.r,tint.g,tint.b,a);
      }
    }
    corners(soft,alpha);
    indices.push(start,start+1,start+2,start,start+2,start+3);
    if(!soft)return;
    corners(0,0);
    for(let i=0;i<4;i++){
      const a=start+i,b=start+(i+1)%4;
      indices.push(a+4,b+4,b,a+4,b,a);
    }
  }
  // Two long roof lights, offset toward the compressor wall. Every fourth
  // glazing bar is a deep steel truss. Keep the middle cable run in shade.
  for(let i=0;i<20;i++){
    const x=71+3*i,left=x+(i%4?.06:.44),right=x+3-(i%4===3?.44:.06);
    for(const [z,half,strength] of [[3.1,3.8,.49],[23,4.6,.73]]){
      panel(left,z-half,right,z-.09,sun,strength,.32);
      panel(left,z+.09,right,z+half,sun,strength,.32);
    }
  }
  // The floor ends at x=143. Expansion joints land between pump stations.
  for(let x=67;x<143;x+=8)panel(x-.023,-5.9,x+.023,29.9,joint,.24);
  for(let z=-3;z<30;z+=6)panel(65.1,z-.023,142.9,z+.023,joint,.24);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
  geo.setIndex(indices);
  const floor=new T.Mesh(geo,new T.MeshBasicMaterial({
    vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-1
  }));
  const {dx,dz}=d.works.site;
  floor.position.set(dx,8.008,dz);
  parent.add(floor);
}
