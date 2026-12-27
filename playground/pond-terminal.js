// Service casing for the back and sides of the Battery Pond case terminal only. The shared SocketPark
// model is not changed. Local space is the socket's own: its mating face is +Z, so every part here
// stays behind the mounting plate (z < .3) and inside the socket's own plinth, x +-.615, z > -.651.
import * as T from './vendor/three.module.min.js';

// Linear colours beside the socket's kiln enamel, anodized steel, elastomer and warm enamel.
const ENAMEL=[.014,.205,.25],SEAM=[.006,.02,.026],STEEL=[.2,.25,.27],CREAM=[.62,.5,.32];

export function pondTerminalCasing(){
  const position=[],normal=[],color=[];
  const a=new T.Vector3(),b=new T.Vector3(),n=new T.Vector3();
  // One flat face of a convex block about `centre`, wound to point away from it.
  const face=(centre,points,tint)=>{
    a.subVectors(points[1],points[0]);b.subVectors(points[2],points[0]);n.crossVectors(a,b).normalize();
    if(n.dot(a.subVectors(points[0],centre))<0){points.reverse();n.negate()}
    for(let i=1;i+1<points.length;i++)for(const p of [points[0],points[i],points[i+1]]){
      position.push(p.x,p.y,p.z);normal.push(n.x,n.y,n.z);color.push(...tint);
    }
  };
  // A block with chamfered edges and corners. `tilt` turns it about its own x axis.
  const block=(tint,x,y,z,w,h,d,bevel=.006,tilt=0)=>{
    const half=[w/2,h/2,d/2],centre=new T.Vector3(x,y,z),c=Math.cos(tilt),s=Math.sin(tilt);
    // The corner (signs) as it lies on the face across `axis`.
    const at=(signs,axis)=>{
      const [u,v,q]=signs.map((k,i)=>k*(half[i]-(i===axis?0:bevel)));
      return new T.Vector3(x+u,y+v*c-q*s,z+v*s+q*c);
    };
    const signs=(i,p,j,q,k,r)=>{const out=[];out[i]=p;out[j]=q;out[k]=r;return out};
    for(let i=0;i<3;i++){
      const j=(i+1)%3,k=(i+2)%3;
      for(const p of [-1,1]){
        face(centre,[[-1,-1],[1,-1],[1,1],[-1,1]].map(([q,r])=>at(signs(i,p,j,q,k,r),i)),tint);
        for(const q of [-1,1])face(centre,[[-1,i],[1,i],[1,j],[-1,j]].map(([r,axis])=>at(signs(i,p,j,q,k,r),axis)),tint);
      }
    }
    for(const u of [-1,1])for(const v of [-1,1])for(const q of [-1,1])
      face(centre,[0,1,2].map(axis=>at([u,v,q],axis)),tint);
  };

  // Back: a gasket seam round a raised cover, held by four cap screws.
  block(SEAM,0,.565,-.506,.88,.68,.02,.004);
  block(ENAMEL,0,.565,-.521,.84,.64,.034,.012);
  for(const x of [-.375,.375])for(const y of [.29,.84])block(STEEL,x,y,-.541,.04,.04,.018,.008);
  // Cooling louvres in a dark recess plate, low on the cover.
  block(SEAM,0,.455,-.538,.58,.27,.012,.004);
  for(let i=0;i<4;i++)block(STEEL,0,.36+i*.063,-.55,.54,.034,.012,.004,.5);
  // One blank warm strip ties the back to the cream mounting plate in front.
  block(CREAM,0,.725,-.541,.58,.05,.012,.004);

  for(const side of [-1,1]){
    // Steel straps down the back corners.
    block(STEEL,side*.505,.56,-.507,.06,.74,.022,.006);
    // Side covers: the same seam and cover, kept shallow so the target outline still clears them.
    block(SEAM,side*.584,.565,-.06,.018,.62,.66,.003);
    block(ENAMEL,side*.59,.565,-.06,.026,.58,.62,.006);
    // Brackets that hold the casing to its plinth.
    block(STEEL,side*.42,.183,-.57,.15,.022,.12,.005);
    block(STEEL,side*.42,.2,-.578,.045,.024,.045,.01);
  }
  // Lid: a shallow plate that stops short of the mounting plate.
  block(SEAM,0,.99,-.09,1.05,.014,.74,.003);
  block(ENAMEL,0,1.0,-.09,1.01,.022,.7,.006);

  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(color,3));
  geometry.computeBoundingBox();geometry.computeBoundingSphere();
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,metalness:.26,roughness:.4}));
  mesh.name='Pond case terminal · service casing';
  // The casting underneath already gives the silhouette. This adds no shadow draw.
  mesh.castShadow=false;mesh.receiveShadow=true;
  return mesh;
}
