// Indexed fabrication batches. Project grain in local metres after forming each
// part, so plates and fasteners share a finish without stretching its texels.
import * as T from './vendor/three.module.min.js';

export const ink=0x173443,teal=0x117478,light=0xa9c8c6,brass=0xfcb441,
  ivory=0xffebbe,oxide=0xca502a,iron=0x476170,black=0x10222c;
export const tau=Math.PI*2;
export function finishes(){
  let seed=301;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const n=128,data=new Uint8Array(n*n*4);
  for(let x=0;x<n;x++){
    const stain=random()**8;
    for(let y=0;y<n;y++){
      const i=(y*n+x)*4;
      const grain=201+random()*53-stain*(16+14*Math.sin(tau*y/n+x));
      data[i]=data[i+1]=data[i+2]=grain;data[i+3]=255;
    }
  }
  const map=new T.DataTexture(data,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true;
  const material=(metalness,roughness,bumpScale)=>new T.MeshStandardMaterial({
    vertexColors:true,map,roughnessMap:map,bumpMap:map,bumpScale,metalness,roughness
  });
  return {stone:material(.02,1,.055),steel:material(.43,.52,.012),paint:material(.21,.43,.008)};
}

const up=new T.Vector3(0,1,0),cube=new T.BoxGeometry();
// Twenty-four face corners, twelve bevels and eight corner triangles.
// Keep the large panels planar without subdividing their hidden backs.
function chamfer(w,h,d,r){
  const p=[],ix=[],points=[],faces=Array.from({length:6},()=>[]);
  function face(a,b,c){
    const u=points[b].clone().sub(points[a]),v=points[c].clone().sub(points[a]);
    if(u.cross(v).dot(points[a])>0)ix.push(a,b,c);else ix.push(a,c,b);
  }
  const quad=(a,b,c,d)=>{face(a,b,c);face(b,c,d)};
  for(let k=0;k<8;k++){
    for(let j=0;j<3;j++){
      const q=[w,h,d].map((span,i)=>(k&(1<<i)?1:-1)*(span*.5-(i===j?0:r)));
      faces[2*j+((k>>j)&1)].push(points.length);
      points.push(new T.Vector3(...q));p.push(...q);
    }
    face(k*3,k*3+1,k*3+2);
  }
  for(const f of faces)quad(...f);
  for(let k=0;k<8;k++)for(let j=0;j<3;j++)if(!(k&(1<<j))){
    const a=3*k,b=3*(k|(1<<j)),u=(j+1)%3,v=(j+2)%3;
    quad(a+u,a+v,b+u,b+v);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();
  return g;
}

export function batch(){
  const positions=[],normals=[],colors=[],uv=[],indices=[];
  const v=new T.Vector3(),normal=new T.Vector3(),tint=new T.Color();
  function add(g,c,x,y,z,rotation,w=1,h=1,d=1){
    const base=positions.length/3,{position:p,normal:n}=g.attributes;
    tint.setHex(c);
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i);v.set(v.x*w,v.y*h,v.z*d);
      normal.fromBufferAttribute(n,i);normal.set(normal.x/w,normal.y/h,normal.z/d).normalize();
      if(rotation){v.applyQuaternion(rotation);normal.applyQuaternion(rotation)}
      v.x+=x;v.y+=y;v.z+=z;
      positions.push(v.x,v.y,v.z);normals.push(normal.x,normal.y,normal.z);
      const shade=.92+.08*normal.y;
      colors.push(tint.r*shade,tint.g*shade,tint.b*shade);
      const side=Math.abs(normal.x)>.7,top=Math.abs(normal.y)>.7;
      uv.push((side?v.z:v.x)*.54,(top?v.z:v.y)*.54);
    }
    if(g.index)for(const i of g.index.array)indices.push(base+i);
    else for(let i=0;i<p.count;i++)indices.push(base+i);
  }
  function plate(c,x,y,z,w,h,d,r=0){
    if(r)add(chamfer(w,h,d,r),c,x,y,z);
    else add(cube,c,x,y,z,null,w,h,d);
  }
  function beam(c,a,b,width,depth,segments=10,end=width){
    const u=new T.Vector3(...a),dir=new T.Vector3(...b).sub(u),length=dir.length();
    u.addScaledVector(dir,.5);
    const q=new T.Quaternion().setFromUnitVectors(up,dir.normalize());
    if(depth)add(cube,c,u.x,u.y,u.z,q,width,length,depth);
    else add(new T.CylinderGeometry(end,width,length,segments,1,false),c,u.x,u.y,u.z,q);
  }
  function line(c,path,r){
    const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
    add(new T.TubeGeometry(curve,path.length*4,r,8),c,0,0,0);
  }
  // Turn a radial / axial section about +Z or +X. Follow the profile from
  // the back bore out to the shoulder and back in to the front bore.
  function turn(c,x,y,z,profile,count=48,axisX=false){
    const g=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),count);
    if(axisX)g.rotateZ(-Math.PI/2);else g.rotateX(Math.PI/2);
    add(g,c,x,y,z);
  }
  function collar(c,x,y,z,r,bore,d,axisX=false,n=32){
    const l=d/2,f=Math.min(.044,(r-bore)*.28,l*.5);
    turn(c,x,y,z,[[bore,-l],[r-f,-l],[r,-l+f],[r,l-f],[r-f,l],[bore,l],[bore,-l]],n,axisX);
  }
  function geometry(){
    const g=new T.BufferGeometry();
    for(const [k,a] of Object.entries({position:positions,normal:normals,color:colors,uv}))
      g.setAttribute(k,new T.Float32BufferAttribute(a,k==='uv'?2:3));
    g.setIndex(indices);g.computeBoundingSphere();
    return g;
  }
  function build(parent,name,material){
    const m=new T.Mesh(geometry(),material);m.name=name;m.castShadow=m.receiveShadow=true;parent.add(m);return m;
  }
  return {add,plate,beam,line,turn,collar,geometry,build};
}
